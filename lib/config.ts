import 'dotenv/config';

export const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
export const GITHUB_OWNER = process.env.GITHUB_OWNER;

// Cross-platform shell for exec commands
export const SHELL = process.platform === 'win32' ? 'cmd.exe' : '/bin/sh';

export function validateEnv(): void {
  if (!GITHUB_TOKEN) {
    console.error('Error: GITHUB_TOKEN environment variable is not set');
    process.exit(1);
  }

  if (!GITHUB_OWNER) {
    console.error('Error: GITHUB_OWNER environment variable is not set');
    process.exit(1);
  }
}
