# Stage 0: reproduction, 2026-12-28

Node v24.24.0, linux x64, `npm ci --ignore-scripts`, package-lock 530163573d70... Scripts from commit 0d3f5ea. 88.92 game hours counted, 617 CPU-seconds.

- frozen.sha: 4 of 4 match. Verdict recomputed from the archived held-out runs: identical to said/verdict.txt, mark 1b still FAILS. Nothing refitted.
- 55 of 55 replays identical in every field to the archives (only `seconds`, the machine's own time, left out).
- Planner: H, H125, H080, F, G identical. A, B, C, D, E, today and law-1.25 differ, as expected of the lost build. See planner-comparison.txt.
- fast.patch: the six courses (H and J at both harbours, today, base2) are identical to the archive with and without it. It changed no purchase and no figure in them, so which bundle made them does not matter and cannot be told.

Corrections and incidents
- docs/economy-provenance.md gives 4f734e7 for all of the third audit. The players `by eye` and `cheapest` first exist in 4c80e0c (same src/); they were replayed there. The first attempt at 4f734e7 crashed before playing.
- unpack.sh does not copy held.txt, so that hash was checked in the repository.
- The runner hung on three finished games (75, 96 and 67 KB of results). They were read out of its memory, not played again; marked in manifest.jsonl. The runner is mended.
- The bundle of fast.patch does not have the SHA-256 recorded for fast.mjs.

`results.tar.gz` holds every replay, the planner courses and the scripts that compared them.
