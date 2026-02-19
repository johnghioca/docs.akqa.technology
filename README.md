# Website

This website is built using [Docusaurus](https://docusaurus.io/), a modern static website generator.

## Installation

```bash
npm install
```

## Local Development

```bash
npm run start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

## Build

```bash
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

## Deployment

Using SSH:

```bash
USE_SSH=true npm run deploy
```

Not using SSH:

```bash
GIT_USER=<Your GitHub username> npm run deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.

## Fetching Documentation from External Repos

This project can aggregate documentation from multiple GitHub repositories that are under the AKQA-group. The custom `fetchDocs.ts` script we created fetches `.md` and `.mdx` files from specified repos and copies them into the `docs/` folder along with the folder structure.

### Setup

1. Create a `.env` file in the root with the following environment variables and ask the team for the AKQA-group personal access token (PAT):
   ```
   GITHUB_TOKEN=github_personal_access_token_from_AKQA-group
   GITHUB_OWNER=AKQA-group
   ```

2. Paste the PAT as the value for the `GITHUB_TOKEN`

### Adding a New Repo to fetch docs from

Edit `reposToFetch.ts` and add a new entry to the `REPOS_TO_FETCH` array:

```typescript
export const REPOS_TO_FETCH: RepoConfig[] = [
  {
    name: 'my-repo-name',        // Repository name (not the full URL)
    inputPath: 'docs',           // Folder to fetch from (see options below)
    outputPath: 'my-repo',       // Path inside docs/ (can include subdirectories)
  },
];
```

All fetched docs are placed inside the `docs/` directory (defined by `OUTPUT_BASE_DIR` constant). The `outputPath` is the path within `docs/` and can include subdirectories (e.g., `team/my-repo`).

#### `inputPath` Options

| Value | Description |
|-------|-------------|
| `'/*'` | Fetch all root-level files and folders |
| `'docs'` | Fetch only the `docs` folder |
| `'src/content'` | Fetch a nested folder |

### Running the Fetch

```bash
npm run fetch-docs
```

This is also run automatically before `npm run build`.

### Adding a new static sidebar nav item

#### Creating a static top level nav item in the sidebar

1. Create a folder in `/docs` and name it after the text you want to render, e.g., `/docs/studio-tech-handbook`
2. Create a `_category_.json` file inside the folder you created (optional but helps render the text nicely)

Example:

**docs/studio-tech-handbook/_category_.json**

```json
{
  "label": "Studio Tech Handbook",
  "position": 4
}
```

The value for `label` controls the copy that renders in the sidebar and the `position` value controls the placement. This same process can be used to create sub level nav items in the sidebar within any sub folder or level.

#### How to create a static document link in the sidebar

1. Create a `.md` or `.mdx` file in the folder you want the document in, e.g., `docs/studio-tech-handbook/welcome.md`
2. You have the option of controlling the sidebar position at the top of the markdown file you created with `sidebar_position`

Example:

**docs/studio-tech-handbook/welcome.md**

```markdown
---
sidebar_position: 1
---

Lorem ipsum dolor sit amet
...
```

## How does the fetchDocs.ts script work?

It fetches documentation from multiple GitHub repositories in parallel using Git's sparse checkout feature. Instead of cloning entire repos, it downloads only the specified folders (via --filter=blob:none --sparse --depth 1), then extracts just the .md and .mdx files while preserving the folder structure. This minimizes bandwidth and speeds up builds.

1. Parallel Execution

- Uses `Promise.all()` with async `execAsync` to fetch multiple repos concurrently
- All repos start fetching at the same time, reducing total wait time

2. Minimal Download (Sparse Checkout)
```bash
git clone --filter=blob:none --sparse --depth 1
```
- --filter=blob:none — downloads only git metadata, no file contents yet
- --sparse — enables sparse checkout mode
- --depth 1 — fetches only the latest commit (no history)

Then:
```bash
git sparse-checkout set "<inputPath>"
```
- Downloads only the specified folder's contents (e.g., docs, content, or /* for root)

3. Selective File Copy

- Recursively walks the downloaded folder structure
- Copies only .md and .mdx files
- Preserves directory structure
- Removes empty directories after filtering

4. Cleanup

- Each repo is cloned to a temp directory (os.tmpdir())
- Temp directory is always deleted in the finally block, even if errors occur

**Flow Diagram**

```
For each repo (in parallel):
  ┌─────────────────────────────────────────────────┐
  │ 1. Create temp directory                        │
  │ 2. Sparse clone (metadata only)                 │
  │ 3. Sparse checkout (download only inputPath)    │
  │ 4. Copy .md/.mdx files to outputPath            │
  │ 5. Delete temp directory                        │
  └─────────────────────────────────────────────────┘
```

This approach is bandwidth-efficient since you only download the files you actually need, not the entire repository.

## Here are notes on the current fetchDocs strategy:

### No Caching or Incremental Updates

- Fresh clone every time — No caching; re-downloads everything on each run

### Limited File Handling

- Extension-only filtering — Only filters by .md/.mdx; doesn't exclude specific files (e.g., CHANGELOG.md)
- No content transformation — Files copied as-is; relative links or image paths may break in Docusaurus context
- Potential overwrites — If two repos have conflicting outputPath values, files could overwrite
- Fetched docs are gitignored — These docs are tracked in dedicated repos, so it's redundant to track changes again

### Security & Error Handling

- No retry logic — Failed repos are skipped, but no automatic retry
- Silent partial failures — Script continues if one repo fails; you must check logs

### Performance

- Metadata still downloaded — Sparse checkout still downloads full git metadata before filtering
- No parallelism limit — Many repos could overwhelm network/memory (no concurrency cap)

## Other Implementation Strategies That Were Researched

### docusaurus-plugin-remote-content

This plugin can be configured to fetch remote Markdown content, though managing frequent updates can require triggering full rebuilds.

In our case, we would have to use this plugin multiple times (for each repo). We can assign a unique `id` to plugins in Docusaurus, which is required for using the same plugin multiple times (multi-instance). By adding an id property to the plugin configuration in docusaurus.config.js, you can differentiate instances, such as having multiple blogs or documentation sections. 

```js
module.exports = {
  plugins: [
    ['docusaurus-plugin-remote-content', { id: 'docs1', sourceBaseUrl: 'https://github.com/AKQA-group/project-a', outDir: 'docs1', documents: ["my-file.md", "README.md"] }],
    ['docusaurus-plugin-remote-content', { id: 'docs2', sourceBaseUrl: 'https://github.com/AKQA-group/project-b', outDir: 'docs2', documents: ["my-file.md", "README.md"] }],
  ],
};
```

The main reason why we didn't go with this strategy is because you have to list out ALL the files you want to retrieve. We have repos with 20+ docs and there is no option to pass in a wildcard or global pattern to get all the files that match a certain pattern. This is noted in https://github.com/rdilweb/docusaurus-plugin-remote-content/issues/37

### Git submodules ###

This strategy enables a Git repository to incorporate and track version history of external code. Submodules are not automatically updated when you pull changes in the main repository. Developers must explicitly run `git submodule update` (or use the --recurse-submodules flag with certain commands) to fetch the correct version of the submodule's code. And a parent repository doesn't track the submodule's branch, but rather a specific commit SHA-1. Also, there is potential to accidentally roll back a change someone else made with `git add` if you are unaware.

Pros of Git Submodules: Version Pinning, Separation of Concerns, Code Reusability, Decentralized Development

Cons of Git Submodules: Workflow Complexity, Potential for User Error (Forgetting a crucial step can lead to confusing issues), Difficult Merging, Tool Support, Manual Updates.

The reason we didn't go with this strategy is because it came with too many cons.

## Triggering Rebuilds

There are several strategies to trigger rebuilds when source repositories change:

### Option 1: Scheduled Builds (Simplest)

Run the build on a schedule (e.g., weekly):

```yaml
# .github/workflows/build.yml
on:
  schedule:
    - cron: '0 6 * * 1'  # Weekly on Monday at 6 AM UTC
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm install
      - run: npm run build
        env:
          GITHUB_TOKEN: ${{ secrets.DOCS_PAT }}
          GITHUB_OWNER: AKQA-group
```

### Option 2: Repository Dispatch (Real-time)

Source repos trigger the docs build via GitHub API.

**In the docs repo** (`.github/workflows/build.yml`):

```yaml
on:
  repository_dispatch:
    types: [docs-updated]
```

**In each source repo** (`.github/workflows/notify-docs.yml`):

```yaml
on:
  push:
    paths:
      - 'docs/**'
      - '*.md'

jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -X POST \
            -H "Authorization: token ${{ secrets.DOCS_REPO_PAT }}" \
            -H "Accept: application/vnd.github.v3+json" \
            https://api.github.com/repos/AKQA-group/docs-repo/dispatches \
            -d '{"event_type":"docs-updated","client_payload":{"repo":"${{ github.repository }}"}}'
```

### Option 3: Webhook (External Service)

Use a service like Netlify or Vercel that supports build hooks, then add the hook URL to source repos.

**Recommendation:** Start with Option 1 (scheduled builds) — it's simple and catches all changes. Add Option 2 (repository dispatch) later if you need real-time updates.