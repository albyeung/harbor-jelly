# Where the archived results come from

Written on 2026-12-28 from the archives themselves, their READMEs and the history. **No run records its own commit or Node version.** Commits are what the READMEs and
protocols say. Runs and seeds were counted in the files.

**Node: v24.24.0 for every archive below, installed here, not recorded by the runs.** It is the one version found on the computer on 2026-12-28. The first audit's README says "Node 24";
the others name none.

`package-lock.json`, SHA-256: `530163573d70d6e8897c4e6f413890971c7272eb7e975c0992fa4c7228cf60e4` on `economy-proposal`, `economy-forecast` and `economy-audit-3`;
`321a852ac481d81323fc8defb68f76c64086ac4962a8af5a714b0beb6698dc35` on `economy-audit-1-archive`.

## The commits

| Short | Whole | What |
|---|---|---|
| `27e1276` | `27e1276283d4a3a2276c7168fca4591d0327da82` | the game as first audited |
| `76b315b` | `76b315b1d180cbedb1fb4acc52f856ce5211af5f` | crews out |
| `6760b8d` | `6760b8d157f8eaace6b11a0dbd1542e127e63454` | first new advice |
| `f8ffce3` | `f8ffce31ae603e2ad1c8f37249efcc848f527fa2` | `economy-baseline-2` |
| `72e66c7` | `72e66c741713a0ad7d19b9bc0ec9a2e4368f53a0` | `economy-baseline-3` |
| `4f734e7` | `4f734e79391420839fe70b878da94c2c71e4a8eb` | the third audit's players; same `src/` as `72e66c7` |
| `9956175` | `9956175aa7a7b01f665f6de315e9d8cfc493df82` | `economy-blind-spots`, the game of the forecast work |
| `b9d8132` | `b9d813243efedc3776f23b8a05d3cb6e43dba4f0` | `forecast-frozen-1`; same `src/` as `9956175` |

## First audit: branch `economy-audit-1-archive`, `docs/economy-audit-1/`

`runs/`, played at `27e1276` with `lean.patch`, which leaves out what is only drawn:

| File | Runs | Seeds |
|---|---|---|
| v-base2 | 132 | 1-12 |
| v-collapse | 240 | 1-3 |
| v-first | 432 | 1-8 |
| v-habits | 96 | 1-12 |
| v-overload | 126 | 1-6 |
| v-ports | 42 | 1-6 |
| v-purse | 360 | 1-2 |
| v-reopen | 384 | 1-2 |
| v-second | 216 | 1-12 |
| v-states | 8 | 1-4 |
| v-together | 684 | 1-3 |
| v-upgrades | 1192 | 1-4 |
| v-visits | 96 | 1-12 |
| v-workday | 16 | 1-4 |

`runs-older/`: **commit not recorded.** The README says only that they are from before `27e1276`. Replaced by the ones above, and in no figure of the report.

| File | Runs | Seeds | File | Runs | Seeds |
|---|---|---|---|---|---|
| always-rest | 65 | 1-12 | pairs | 684 | 1-3 |
| base | 144 | 1-12 | ports | 42 | 1-6 |
| chk | 8 | 1 | reopen-new | 384 | 1-2 |
| cliff | 126 | 1-6 | reopen-old | 384 | 1-2 |
| early | 120 | 13-24 | roi | 1240 | 1-4 |
| fleet2 | 12 | 1-12 | same | 6 | 7, 11, 12 |
| fps | 1 | 1 | second | 216 | 1-12 |
| habits | 96 | 1-12 | smoke | 8 | 1 |
| luck | 36 | 1-12 | smoke2 | 12 | 1-3 |
| m-col | 360 | 1-3 | states | 8 | 1-4 |
| m-first | 432 | 1-8 | step | 96 | 1-24 |
| m-purse | 360 | 1-2 | trap-reopened-partial | 121 | 1-4 |
| more | 1152 | 1-8 | trapstates | 10 | 1-6 |
| n-seed1 | 12 | 1 | v-base, v-frame, v-full | 8 each | 101-108 |
| n-visits | 96 | 1-12 | visits | 48 | 1-8 |
| n-workday | 40 | 1-8 | workday | 8 | 1-4 |
| z-full, z-lean | 4 each | 2 | z-step20 | 8 | 1 |

`v-states`, `states` and `trapstates` hold saves of the simulated players in them, 26 records in all. They are made by the runs, not by a person.

## Second audit: branch `economy-audit-3`, `docs/economy-audit-2/runs/`

`PROTOCOL.md` names the four versions in this order but does not number them; v1 to v4 are matched to them by that order and by the README's account of v1 and the harness patches.

| Version | Commit | always | glances | visits | workday | recover |
|---|---|---|---|---|---|---|
| v1 | `27e1276` | 132, 1-12 | 192, 1-24 | 192, 1-24 | 16, 1-4 | 128, none recorded |
| v2 | `76b315b` | 72, 1-12 | 72, 1-12 | 72, 1-12 | | |
| v3 | `6760b8d` | 72, 1-12 | 72, 1-12 | 72, 1-12 | | |
| v4 | `f8ffce3` | 132, 1-12 | 192, 1-24 | 192, 1-24 | 24, 1-6 | 128, none recorded |

Runs, then seeds. `v1/always` and `v1/workday` are the first audit's `v-base2` and `v-workday`, the same files.

## Third audit: branch `economy-audit-3`, `docs/economy-audit-3/runs/`

| File | Runs | Seeds | Commit |
|---|---|---|---|
| batch | 60 | 1-6 | game `72e66c7`, players `4f734e7` |
| recover | 14 | none recorded | the same |

`batch` is two batches put together, of 52 and 8 runs. Of 70 games planned for the first, 18 were not played: the advice follower at 3, 3.5 and 4 hours a day, six each.

## Forecast: branch `economy-forecast`, tag `forecast-frozen-1`

| File | Runs | Seeds | Commit |
|---|---|---|---|
| forecast-diagnosis/runs1 | 12 | 1-3 | `9956175` |
| forecast-diagnosis/runs2 | 6 | 4-5 | `9956175` |
| forecast-diagnosis/runs3 | 13 | 1 | `9956175` |
| forecast-diagnosis/runs4 | 5 | 1 | `9956175` |
| forecast-correction/fit | 12 | 1-3 | `9956175` |
| forecast-correction/held | 27 | 7-22 | `9956175` |

`held.jsonl` unpacked, SHA-256: `622b363d0088ac7a4327b3fcbf1496b014cffbebe842807abe66b44b4334255d`.

## Proposal: `docs/economy-proposal/`

Worked out by the averages with the source of `b9d8132`; nothing was played and there is no list of seeds. One course a file.

| Files | Made by |
|---|---|
| `runs/base2`, `runs/c-*` | `run.ts`; the H courses with `aside/fast.patch`, for the J courses and `c-today-sound` it was not written down |
| `runs/f-H`, `f-H125`, `f-H080` | `plan.ts` as it is kept |
| `runs/f-today`, `aside/law-1.25.json`, `aside/rejected/f-A` to `f-E` | an earlier build of the planner, not kept |
| `aside/rejected/f-F`, `f-G` | `plan.ts` as it is kept. Rejected, like A to E |

SHA-256 of the originals, from before the folder was made an argument and before packing:

    4d3a088210d03da60a84a7e686d53d8f971bd9331141ea828e176609633e4769  try.py
    0cc1a437c114fbc89a35a424bcbdfaadc7b938ce2b00d51d4b8164eb857a5fc4  law.py
    ec2ffef76b6204dff21cb17c14b2bda56d8173646172f2bf1453936a60dc937e  law-1.25.json
    3e927421e4912a33295dc942b9f65c25575ebe9b2f2c775f8eaead69b7f2b9ac  H-sound.arg
    38db9b3193eeec8e52a1b8da66cfa2b654915d62f21583103619a29a786f5419  H-amber.arg
    0d99c558dc069d5099c15e191fc30ee9c8c9c3e573ecbdeaf7a2310aa576324d  J-sound.arg
    a64f9ca9ef4f582b0fbb762bdcfeb4d0b321286dcdf241f0176ab7f9bf324756  J-amber.arg
    4f728646b7a6f26c8196c2bf5e4c5fcb22fc5699bf83ad3d943844385ab9a898  go.sh
    dc374ead05b3263d09cfbb7ce6c8aeed63da1c599f285cfd4520b40cff4c1f28  fast.mjs (not kept here: see aside/fast.patch)
    2829e159c09c9f0b1849a519f01bc64a9b675b0760bccc72eeed43458beaff0d  sum.py
    268125b88fce50b548c60a88340ff2cee81606c2974ef9a3e77412e12f9ddfd7  show.py
    af0d3b93644e487b0ad0e0ca7659a58461e24876525de973f34a0f77960d88c7  f-A.json
    7f1a325acb6554b60591ad61c3ea27288b34d03c24b6356ba574c760f924baaf  f-B.json
    589cf1bf581c7464e7392a271be7bb90b0bbc1c44a117c776136e7bb0ee0f911  f-C.json
    7b985d86e4570f688bbac536e0adb687b973686e63708eb0709cadd83a65a81e  f-D.json
    d55372716bdbae9134b93e6a8c0a33c9031465d30aa417a6f5447f76d9025d1f  f-E.json
    6396222802e139da3450a0819a6e039eb47ed41e850209881acf387dda5973bb  f-F.json
    f9c23dc59a1bd194ef557c8ef32dd7c7e1b7cd39b82f89d8ba26ac84438a1c1e  f-G.json

## Company economy: branch `company-economy`, `docs/company-economy/runs/`

| File | Runs | Seeds | Commit |
|---|---|---|---|
| stall | 24 | 1-2 | `f8ffce3` |
| stall-new-advice | 6 | 1 | branch `advice-protocol` as it stood before 00:33 on 2026-12-27; the exact state was not recorded. Its first commit is `5473c2b03ead0d6b090524948734d92359b28a9b`, of 00:28 |

`ladder.json` and `curves/` are worked out by the averages at `f8ffce3`, not played.
