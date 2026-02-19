import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { OUTPUT_BASE_DIR, type RepoConfig } from '../reposToFetch';
import { GITHUB_TOKEN, GITHUB_OWNER, SHELL } from './config';
import { sanitizeError } from './sanitizeError';
import { copyMarkdownFiles } from './copyMarkdownFiles';

const execAsync = promisify(exec);

/**
 * Fetches a single repository using sparse checkout,
 * copies .md/.mdx files to the output directory
 */
export async function fetchRepo(repo: RepoConfig): Promise<void> {
  const { name, inputPath, outputPath } = repo;
  const fullOutputPath = path.join(OUTPUT_BASE_DIR, outputPath);

  console.log(`Fetching ${GITHUB_OWNER}/${name}...`);

  // Create temp directory
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `fetch-${name}-`));
  const repoDir = path.join(tempDir, 'repo');

  try {
    // Clone with sparse checkout (downloads only metadata, no files yet)
    await execAsync(
      `git clone --filter=blob:none --sparse --depth 1 ` +
      `https://${GITHUB_TOKEN}@github.com/${GITHUB_OWNER}/${name}.git "${repoDir}"`,
      { shell: SHELL }
    );

    // Set sparse checkout to only fetch the inputPath folder
    await execAsync(`git sparse-checkout set "${inputPath}"`, {
      cwd: repoDir,
      shell: SHELL,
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
    fs.mkdirSync(fullOutputPath, { recursive: true });

    // Copy .md and .mdx files recursively
    copyMarkdownFiles(sourceBase, fullOutputPath);

    console.log(`✓ Completed ${GITHUB_OWNER}/${name} -> ${fullOutputPath}`);
  } catch (error) {
    console.error(`Error fetching ${GITHUB_OWNER}/${name}: ${sanitizeError(error)}`);
  } finally {
    // Cleanup temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}
