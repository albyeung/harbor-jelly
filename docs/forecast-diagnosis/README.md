# Why the forecast is too hopeful about a port with bigger lorries

Recordings and scripts of the diagnosis made on 2026-12-27 against commit 9956175. Nothing here is part of the game, and the game was not changed.

**Found.** At Jelly Sound with twelve lines the averages (`src/sim/outlook.ts`) promise $153.2k a minute with three-box lorries and faster tractors and gate; played it is
$129.8k (5 runs). Bigger lorries alone: promised +$9k, played -$8k to -$12k, give or take about $2k. One port, not a law.

1. The averages have a yard crane load a lorry with as many boxes at a time as fit. It is nearly always one (1.1 to 1.4 a lift), because the boxes whose time has come seldom lie on one another.
2. They make too little of how busy yard cranes are, and too much of what it costs in waiting once they are very busy. The two hid each other.
3. None of the 71 ports in `bench/accuracy.json` has both bigger lorries and bigger yard lifts.

**Not good enough.** Mending the first alone brought the mean error of income at the port it was found at from 13.4% to 4.2%, and at five fresh ports foretold before they were played it went from 5.8% to **11.2%**.

| | |
|---|---|
| `unpack.sh`, `bundle.mjs` | sets all this up in an empty folder, beside a copy of the game as it was |
| `outlook.patch` | the averages with switches (`TRY`) for each thing tried, and their inner sums laid open |
| `runs/runs1`, `runs2` | Jelly Sound: 5 setups, 18 runs of 15 minutes to settle and 60 measured (`run.ts`; `runs1` has no visits and its waits offshore are wrong) |
| `runs/runs3` | 13 ports made up by chance (`draw.ts`), 15 and 45 minutes (`run2.ts`). #40 is too short to tell whether its yard fills up |
| `runs/runs4` | 5 fresh ports, 15 and 35 minutes, chosen and foretold in `said/fresh-before.txt` before they were played |
| `said/` | what the reading scripts print: `read`, `sign`, `variants`, `facts`, `wait`, `paper` |
| `budget.txt` | game hours used |

```sh
sh docs/forecast-diagnosis/unpack.sh /tmp/why && cd /tmp/why
node bundle.mjs wait.ts wait.mjs && node wait.mjs            # reads the recordings
node bundle.mjs run2.ts run2.mjs && node run2.mjs "#43" 1 15 35   # plays one again, to the same last digit
```
