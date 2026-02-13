export interface RepoConfig {
  name: string;
  inputPath: string;
  outputFolder: string; // Folder name inside OUTPUT_BASE_DIR
}

export const OUTPUT_BASE_DIR = 'docs';

export const REPOS_TO_FETCH: RepoConfig[] = [
  {
    name: 'johnghioca.github.io',
    inputPath: '/*', // '/*' for all root-level files, or 'docs' for a specific folder
    outputFolder: 'johnghiocagithubio',
  },
  {
    name: 'columns',
    inputPath: '/*',
    outputFolder: 'columns',
  },
  // Add more repos here:
  // {
  //   name: 'my-repo-name',
  //   inputPath: 'docs',
  //   outputFolder: 'my-repo',
  // },
];
