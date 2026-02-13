import { REPOS_TO_FETCH } from './reposToFetch';
import { validateEnv } from './lib/config';
import { fetchRepo } from './lib/fetchRepo';

async function main(): Promise<void> {
  console.log(`Fetching ${REPOS_TO_FETCH.length} repos in parallel...\n`);

  // Fetch all repos in parallel
  await Promise.all(REPOS_TO_FETCH.map(fetchRepo));

  console.log('\nDone!');
}

// Validate required environment variables
validateEnv();

main(); // NOSONAR
