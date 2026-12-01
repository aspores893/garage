# Start here — master Codex development repository

This archive includes the unchanged Checkpoint 02 production application and both completed research libraries. Phase 0 is finished for development purposes, with explicitly documented visual and physical-execution limitations. No new app implementation or asset download has been performed by the master assembly.

1. Extract the ZIP into a new local folder. Open the inner `homebase-garage` folder containing `package.json` in VS Code. Use local Codex, not a new research chat.
2. Inspect `.gitignore` and establish a clean Git baseline (do not overwrite existing history or commit secrets). For a fresh extracted folder: `git init`, `git add .`, `git commit -m "Import Homebase Garage master development baseline"`.
3. Paste `CODEX-PROMPT.md` into Codex. It is the current implementation assignment. The agent should read `AGENTS.md` and `docs/IMPLEMENTATION-HANDOFF.md` before editing code.
4. Let Codex establish a disposable development database/media environment, start the app, and build the first coherent visual maintenance slice. Review it in the browser before continuing the roadmap.

Do not use the existing README's production deployment commands as the local development setup. The production README remains historical Checkpoint 02 deployment guidance. Do not deploy to Homebase until explicitly requested and release verification is complete.

## What's included
- Checkpoint 02 source, package/lockfile, database migrations, existing assets, tests, documentation and historical evidence.
- `research/automotive/` — complete systematic mechanical research archive, intact.
- `research/photography/` — complete practical-final photo reference archive, intact. Mostly URLs and retrieval instructions, not downloaded binaries.
- `docs/IMPLEMENTATION-HANDOFF.md` — current authority map, implementation priorities, photo/physical limitations.
- `docs/LOCAL-TRANSITION.md` — first local implementation slice.
- `docs/CODEX-ROADMAP.md` — finite development roadmap.
- `docs/MASTER-ASSEMBLY.md` — assembly checks and input archive hashes.
- `docs/historical-handoff/` — superseded prompts and instructions preserved verbatim. Do not execute them.

The four large offline factory-derived service manual archives are optional source references, not included in this master ZIP. Keep them separately on your computer, outside Git, for targeted source checks only. No need to extract/index entire manuals to begin coding. See implementation handoff for filenames.
