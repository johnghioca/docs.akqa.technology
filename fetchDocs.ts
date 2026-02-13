import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { REPOS_TO_FETCH, OUTPUT_BASE_DIR, type RepoConfig } from './reposToFetch';
import 'dotenv/config';

const execAsync = promisify(exec);

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER;

if (!GITHUB_TOKEN) {
  console.error('Error: GITHUB_TOKEN environment variable is not set');
  process.exit(1);
}

if (!GITHUB_OWNER) {
  console.error('Error: GITHUB_OWNER environment variable is not set');
  process.exit(1);
}

async function fetchRepo(repo: RepoConfig): Promise<void> {
  const { name, inputPath, outputFolder } = repo;
  const outputPath = path.join(OUTPUT_BASE_DIR, outputFolder);

  console.log(`Fetching ${GITHUB_OWNER}/${name}...`);

  // Create temp directory
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `fetch-${name}-`));
  const repoDir = path.join(tempDir, 'repo');

  try {
    // Clone with sparse checkout (downloads only metadata, no files yet)
    await execAsync(
      `git clone --filter=blob:none --sparse --depth 1 ` +
      `https://${GITHUB_TOKEN}@github.com/${GITHUB_OWNER}/${name}.git "${repoDir}"`
    );

    // Set sparse checkout to only fetch the inputPath folder
    await execAsync(`git sparse-checkout set "${inputPath}"`, {
      cwd: repoDir,
    });

    // Determine source path ('/*' means root)
    const sourcePath = inputPath === '/*' ? '' : inputPath;
    const sourceBase = path.join(repoDir, sourcePath);

    // Check if source exists
    if (!fs.existsSync(sourceBase)) {
      console.error(`Warning: inputPath "${inputPath}" not found in ${GITHUB_OWNER}/${name}`);
      return;
    }

    // Ensure output directory exists
    fs.mkdirSync(outputPath, { recursive: true });

    // Copy .md and .mdx files recursively
    copyMarkdownFiles(sourceBase, outputPath);

    console.log(`✓ Completed ${GITHUB_OWNER}/${name} -> ${outputPath}`);
  } catch (error) {
    console.error(`Error fetching ${GITHUB_OWNER}/${name}:`, error);
  } finally {
    // Cleanup temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function copyMarkdownFiles(source: string, dest: string): void {
  const entries = fs.readdirSync(source, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      // Recursively process subdirectories
      fs.mkdirSync(destPath, { recursive: true });
      copyMarkdownFiles(sourcePath, destPath);
      
      // Remove empty directories
      if (fs.readdirSync(destPath).length === 0) {
        fs.rmdirSync(destPath);
      }
    } else if (entry.isFile() && /\.(md|mdx)$/i.test(entry.name)) {
      // Copy .md and .mdx files
      fs.copyFileSync(sourcePath, destPath);
    }
  }
}

async function main(): Promise<void> {
  console.log(`Fetching ${REPOS_TO_FETCH.length} repos in parallel...\n`);

  // Fetch all repos in parallel
  await Promise.all(REPOS_TO_FETCH.map(fetchRepo));

  console.log('\nDone!');
}

main(); // NOSONAR
