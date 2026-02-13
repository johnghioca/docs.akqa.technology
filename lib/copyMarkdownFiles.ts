import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Recursively copies .md and .mdx files from source to destination,
 * preserving directory structure and removing empty directories
 */
export function copyMarkdownFiles(source: string, dest: string): void {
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
