# Stage 2: what came of it, 2026-12-28

Played at 1c78e7b (marks committed before), Node v24.24.0, linux x64. 8 games, 112 game hours, 1040 CPU-seconds. All results: `runs/stage2.jsonl.gz`.

## The verdict

    advice 1          | company, end of days 1 and 2: $63.5k $373.2k | bought a day: 89 21 22 7 | longest without: 2.0 h | takes a minute, end of each day: $6.1k $20.1k $32.8k $37.4k | lines 11, reliability 100 | trouble 0 min
    advice 2          | company, end of days 1 and 2: $48.6k $337.3k | bought a day: 80 29 20 13 | longest without: 1.2 h | takes a minute, end of each day: $5.3k $19.4k $26.2k $39.4k | lines 11, reliability 100 | trouble 0 min
    advice 3          | company, end of days 1 and 2: $63.6k $395.3k | bought a day: 82 33 18 7 | longest without: 2.0 h | takes a minute, end of each day: $7.1k $20.4k $32.8k $37.4k | lines 11, reliability 100 | trouble 0 min
    advice seldom 1   | company, end of days 1 and 2: $34.6k $271.4k | bought a day: 69 38 24 3 | longest without: 2.3 h | takes a minute, end of each day: $6.1k $21.0k $32.6k $44.5k | lines 11, reliability 99 | trouble 0 min
    advice seldom 2   | company, end of days 1 and 2: $33.7k $284.0k | bought a day: 67 41 24 2 | longest without: 2.0 h | takes a minute, end of each day: $5.9k $21.2k $32.8k $44.5k | lines 11, reliability 98 | trouble 0 min
    by eye 1          | company, end of days 1 and 2: $7.5k $89.2k | bought a day: 68 41 25 14 | longest without: 1.3 h | takes a minute, end of each day: $2.2k $7.4k $14.0k $16.3k | lines 9, reliability 100 | trouble 0 min
    by eye 2          | company, end of days 1 and 2: $6.2k $72.5k TOO LITTLE | bought a day: 63 46 24 15 | longest without: 1.5 h | takes a minute, end of each day: $1.2k $6.3k $13.9k $16.3k | lines 9, reliability 100 | trouble 30 min
    by eye 3          | company, end of days 1 and 2: $8.9k $99.9k | bought a day: 73 36 25 14 | longest without: 1.4 h | takes a minute, end of each day: $3.1k $6.3k $14.0k $16.3k | lines 9, reliability 100 | trouble 0 min

    8 games of 8
    PASS every follower can pay for port 2 by the end of day 2
    PASS nobody has a day without buying anything
    PASS nobody is stuck

**All three marks are met.** No price of the game was changed.

## Beside the marks

- **The averages foretold it well for the follower.** End of days 1 to 4, taken a minute: foretold $4.9k, $20.6k, $34.1k, $38.5k; `advice` $5.3k to $7.1k, $19.4k to $20.4k, $26.2k to $32.8k, $37.4k to $39.4k.
- **Day 4 is thin.** `advice seldom` buys two or three things that day, one of them the fourth dredging, after 12.5 and 12.8 hours. `advice`, which looks every minute, had not dredged by the end of day 4 in any of three games: it bought smaller things and ended with $1.9M to $6.3M in hand. So whoever
  looks less often stood better by the end ($44.5k against $37.4k to $39.4k). Why was not looked into.
- **`by eye` makes well under half** of what a follower does ($16.3k). Not a mark for this player: port 2 could be paid for by the end of day 2 in two games of three, and was $2,500 short in the third.
- Trouble was seen once, 30 minutes for `by eye` with seed 2, and it passed.
