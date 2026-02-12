export interface RepoConfig {
  name: string;
  inputPath: string;
  outputPath: string;
}

export const REPOS_TO_FETCH: RepoConfig[] = [
  {
    name: 'johnghioca.github.io',
    inputPath: '/*', // '/*' for all root-level files, or 'docs' for a specific folder
    outputPath: 'docs/johnghiocagithubio',
  },
  {
    name: 'columns',
    inputPath: '/*',
    outputPath: 'docs/columns',
  }
  // Add more repos here:
  // {
  //   name: 'another-repo',
  //   inputPath: 'docs',
  //   outputPath: 'docs/another-repo',
  // },
];
