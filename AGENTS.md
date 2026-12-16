# Aftershift releases

Use a branch from the latest `main` for each update. The playable source lives in `docs/`. Keep changes from separate previews scoped to the game and its tests. Leave hosting metadata, credentials and local files out of this public repository.

Run `node --test tests/*.mjs` and try changed gameplay in a browser. Summarize the changes, test results and any limitations for the owner. Open a pull request for review and wait for the owner's approval of that version before merging. Green checks alone do not authorize release.

When the owner approves in chat, verify the pull request still matches the reviewed changes and merge the checked head once the required checks pass. If the owner merged on GitHub, skip the merge. Verify the Pages deployment for the resulting commit and check the live game at https://benrossen.github.io/aftershift/. Report the result and link to the pull request.
