# Stage 1: what came of it, 2026-12-28

Played at d292ef0 (marks, ports and forecasts committed before), Node v24.24.0, linux x64. 181 runs, 338.5 game hours, 2729 CPU-seconds. Every run with its command, hash and result: `runs/stage1.jsonl.gz`.

## The verdict: repeats 1 and 2, by the marks of README.md

    PASS  Fourth dredging, Jelly Sound: gain 12.0k = 0.98 of 12.2k, pays back in 21 h
    PASS  Fifth dredging, Jelly Sound: gain 21.1k = 0.80 of 26.4k, pays back in 59 h
    PASS  Three crane drives, Jelly Sound: gain 14.4k = 1.60 of 9.0k, pays back in 27 h
    PASS  Big loads and more sailings, Jelly Sound: gain 29.5k = 1.10 of 26.9k, pays back in 34 h
    PASS  Fifth dredging, Amber: gain 24.7k = 0.71 of 34.8k, pays back in 71 h
    PASS  Three crane drives, Amber: gain 17.8k = 1.73 of 10.3k, pays back in 19 h
    PASS  Church bells and paintings, Jelly Sound: gain 110.1k = 0.97 of 113.3k, pays back in 30 h

**All seven passed.** Nothing was changed because of it: no price, no forecast.

## What sixteen repeats say

| Project | Mean of 16 | Share of forecast | 95% | Spread of one repeat, paired | the same unpaired | Pairs of seeds that would fail | Seeds for +-10% of forecast |
|---|---|---|---|---|---|---|---|
| Fourth dredging, Jelly Sound | $12.4k | 102% | $12.0k to $12.8k | $0.8k | $1.1k | 0 of 120 | 4 |
| Fifth dredging, Jelly Sound | $21.9k | 83% | $20.4k to $23.4k | $2.8k | $3.1k | 0 of 120 | 7 |
| Three crane drives, Jelly Sound | $10.8k | 121% | $9.4k to $12.2k | $2.7k | $3.6k | 0 of 120 | 38 |
| Big loads and more sailings, Jelly Sound | $29.1k | 108% | $27.2k to $31.0k | $3.5k | $4.3k | 0 of 120 | 10 |
| Fifth dredging, Amber | $23.2k | 67% | $20.4k to $25.9k | $5.2k | $4.9k | 8 of 120 | 12 |
| Three crane drives, Amber | $17.8k | 174% | $15.6k to $20.1k | $4.3k | $5.0k | 0 of 120 | 70 |
| Church bells and paintings, Jelly Sound | $107.3k | 95% | $105.3k to $109.3k | $3.7k | $6.4k | 0 of 120 | 3 |
| Fifth dredging and three drives, Jelly Sound | $32.7k | 92% | $31.2k to $34.2k | $2.9k | $3.3k | 0 of 120 | 6 |
| Fifth dredging and three drives, Amber | $41.0k | 91% | $39.6k to $42.4k | $2.6k | $4.2k | 0 of 120 | 4 |

| Port | Foretold | Played, mean of 16 | In time |
|---|---|---|---|
| sound-A | $36.3k | $36.0k | 100%, foretold 100% |
| sound-B | $48.5k | $48.4k | 99%, foretold 100% |
| sound-C | $96.8k | $96.1k | 99%, foretold 100% |
| sound-D | $123.2k | $118.1k | 90%, foretold 96% |
| sound-E | $132.2k | $128.9k | 98%, foretold 100% |
| sound-F | $159.0k | $158.0k | 96%, foretold 98% |
| amber-C | $125.0k | $123.1k | 99%, foretold 100% |
| amber-D | $159.8k | $146.2k | 85%, foretold 97% |
| amber-E | $170.1k | $164.1k | 99%, foretold 100% |
| none | $153.8k | $150.4k | 98%, foretold 100% |
| licences | $267.1k | $257.7k | 96%, foretold 100% |


- They agree with the verdict on every project. The one that two seeds could have got wrong is the fifth dredging at Amber: 8 of the 120 pairs of these repeats would have failed it.
- **The fifth dredging brings 67% to 83% of what is foretold by itself,** because one ship in seven to ten is then late, where the averages expect one in 25 to 33. The three crane drives put that right and so bring more than foretold. Together the two bring 91% and 92%.
- The last column is by the spread seen here, for ports like these. It says nothing about whole games of several days.

## Luck

The terminal's own luck changed nothing at the port tried (sound-D, repeat 1: the same to the last digit), nor for the advice follower (four games of 3.5 hours, all the same). Neither takes rush jobs or ships asking to call, and Jelly Sound has no typhoons.
So this does not say how much luck matters to a player who takes them, or at Shanghai.

> **Put right on 2026-12-28.** The fourth project is two things in one. By the averages, at the port of stage 1: more sailings alone, which cost nothing, +$13.1k a minute; the loads alone +$0.9k; both +$26.8k. So the $60M of loads bring $13.7k on top of the sailings and are paid back in some 73 hours, not 34. The played gain was never split up.
