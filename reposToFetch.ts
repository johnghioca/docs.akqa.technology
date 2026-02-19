export interface RepoConfig {
  name: string;
  inputPath: string;
  outputPath: string; // Path inside OUTPUT_BASE_DIR (can include subdirectories)
}

export const OUTPUT_BASE_DIR = 'docs';

export const REPOS_TO_FETCH: RepoConfig[] = [
  {
    name: 'johnghioca.github.io',
    inputPath: '/*', // '/*' for all root-level files, or 'docs' for a specific folder
    outputPath: 'johnghiocagithubio',
  },
  {
    name: 'columns',
    inputPath: '/*',
    outputPath: 'columns',
  },
  // Add more repos here:
  // {
  //   name: 'my-repo-name',
  //   inputPath: 'docs',
  //   outputPath: 'my-repo',
  // },
];
