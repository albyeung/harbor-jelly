# Reads the runs of the third audit and prints every figure of the report.   python3 read.py [part ...]
import gzip, json, random, statistics as st, sys
from collections import defaultdict
from pathlib import Path
HERE = Path(__file__).parent
DAY, HOUR = 86400, 3600
def load(name):
    with gzip.open(HERE / 'runs' / f'{name}.jsonl.gz', 'rt') as f: return [json.loads(line) for line in f]
RUNS = load('batch') if (HERE / 'runs' / 'batch.jsonl.gz').exists() else []
med = st.median
def of(player, hours='day 3.5h', founds=False, least=0): return {r['plan']['seed']: r for r in RUNS if r['plan']['player'] == player and r['plan']['hours'] == hours and r['plan']['founds'] == founds and r['plan']['length'] >= least}
def spread(v):  # 95% of the resampled medians; with six runs a rough guide and no more
    rng = random.Random(7); v = list(v)
    m = sorted(med(rng.choices(v, k=len(v))) for _ in range(4000)); return m[100], m[3899]
def wilson(k, n, z=1.96):
    p = k / n; c = (p + z * z / 2 / n) / (1 + z * z / n); h = z * ((p * (1 - p) / n + z * z / 4 / n / n) ** .5) / (1 + z * z / n); return max(0, c - h), min(1, c + h)
def money(x): return f'${x/1e6:.2f}M' if abs(x) >= 1e6 else f'${x/1e3:.0f}k' if abs(x) >= 1e4 else f'${x:,.0f}'
def upto(day): return (day - 1) * DAY + 8 * HOUR  # a run that long has all of that day's play in it
def end(r, day):  # the last look at the port before that day is over
    return [s for s in r['samples'] if s['elapsed'] <= day * DAY][-1]
def when(r, test):
    s = next((s for s in r['samples'] if test(s, s['each'][0])), None); return s and (s['played'] / HOUR, int(s['elapsed'] // DAY) + 1)
WAYS = ['advice', 'advice seldom', 'enthusiast', 'enthusiast seldom']
MARKS = [('port 2 affordable', lambda s, e: s['company'] >= 75000), ('3 lines', lambda s, e: e['lines'] >= 3), ('5 lines', lambda s, e: e['lines'] >= 5), ('8 lines', lambda s, e: e['lines'] >= 8), ('10 lines', lambda s, e: e['lines'] >= 10),
         *((f'{money(x)} a minute', lambda s, e, x=x: e['able'] >= x) for x in (1000, 3000, 10000, 30000, 100000)),
         *((f'goods building {n}', lambda s, e, n=n: e['goods'] >= 8 * n) for n in (1, 2, 3, 4)), ('town complete', lambda s, e: e['town'] >= 53), ('goods and town complete', lambda s, e: e['goods'] >= 32 and e['town'] >= 53)]
def days():
    print('\n## By day, one port, 3.5 hours a day: median (lowest to highest)')
    for what, get in (('takings so far', lambda s: s['earned']), ('income, long run, a minute', lambda s: s['each'][0]['able']), ('reliability', lambda s: s['each'][0]['trust']), ('lines', lambda s: s['each'][0]['lines']), ('quay steps', lambda s: s['each'][0]['quay']), ('goods steps of 32', lambda s: s['each'][0]['goods']), ('town steps of 53', lambda s: s['each'][0]['town'])):
        print('\n' + what)
        for way in WAYS:
            row = []
            for d in range(1, 8):
                v = [get(end(r, d)) for r in of(way, least=upto(d)).values()]
                f = money if 'takings' in what or 'income' in what else lambda x: f'{x:.0f}'
                row.append(f'{f(med(v))} ({f(min(v))}-{f(max(v))})')
            print(f'  {way:18}', ' | '.join(row))
def marks():
    print('\n## When: median hours of play (range), and the day; runs that got there')
    for name, test in MARKS:
        row = []
        for way in WAYS:
            v = [when(r, test) for r in of(way, least=3 * DAY).values()]; n = len(v); v = [x for x in v if x]
            row.append(f'{med(x for x, _ in v):5.1f} h ({min(x for x, _ in v):.1f}-{max(x for x, _ in v):.1f}) day {med_low([d for _, d in v])} {len(v)}/{n}' if v else f'- 0/{n}')
        print(f'  {name:24}', ' | '.join(row))
med_low = st.median_low
def gaps():
    print('\n## The same six seeds against each other: how many times as much, median (rough 95%), and in how many of the runs more')
    for a, b, why in (('enthusiast', 'advice', 'strategy, looking all the time'), ('enthusiast seldom', 'advice seldom', 'strategy, looking seldom'), ('advice', 'advice seldom', 'attention, by the advice'), ('enthusiast', 'enthusiast seldom', 'attention, as an expert'), ('enthusiast', 'advice seldom', 'both')):
        print(' ', why)
        for what, get in (('takings', lambda s: s['earned']), ('income', lambda s: s['each'][0]['able'])):
            row = []
            for d in (1, 2, 4, 7):
                A, B = of(a, least=upto(d)), of(b, least=upto(d)); v = [get(end(A[k], d)) / get(end(B[k], d)) for k in A if k in B]; lo, hi = spread(v)
                row.append(f'day {d}: x{med(v):.2f} ({lo:.2f}-{hi:.2f}) {sum(x > 1 for x in v)}/{len(v)}')
            print(f'    {what:8}', ' | '.join(row))
        row = []; A, B = of(a), of(b)
        for name, test in MARKS:
            v = [(when(A[k], test), when(B[k], test)) for k in A if k in B]; v = [y[0] - x[0] for x, y in v if x and y]
            if len(v) >= 3: row.append(f'{name} {med(v):+.1f} h')
        print('     hours of play sooner:', ', '.join(row))
def second():
    print('\n## Port 2 affordable ($75,000 with the company)')
    for hours in ('day 3h', 'day 3.5h', 'day 4h'):
        R = of('advice', hours); v = [when(r, MARKS[0][1]) for r in R.values()]; n = len(v)
        for name, ok in (('by the end of day 1', lambda x: x and x[1] == 1), ('by the end of day 2', lambda x: x and x[1] <= 2)):
            k = sum(bool(ok(x)) for x in v); lo, hi = wilson(k, n); print(f'  {hours} {name}: {k}/{n} ({lo:.0%}-{hi:.0%})')
        got = [x for x in v if x]; print('     hours of play', [round(x, 1) for x, _ in sorted(got)], 'company at the end of day 2', [round(end(r, 2)['company'] / 1000) for r in R.values()])
    for way in WAYS[1:] + ['by eye', 'cheapest']:
        v = [when(r, MARKS[0][1]) for r in of(way).values()]; print(' ', way, 'day', [x and x[1] for x in v], 'hours', [x and round(x[0], 1) for x in v])
def away():
    print('\n## How much of the takings came from time away')
    for way in WAYS:
        for d in (2, 7):
            v = [end(r, d)['by']['offline'] / end(r, d)['earned'] for r in of(way, least=upto(d)).values()]; print(f'  {way:18} by day {d}: {med(v):.0%} ({min(v):.0%}-{max(v):.0%})')
def low():
    print('\n## Who looks seldom')
    for way, hours in (('spectator', 'workday'), ('casual', 'visits'), ('advice seldom', 'day 3.5h'), ('enthusiast seldom', 'day 3.5h'), ('advice', 'day 3.5h'), ('enthusiast', 'day 3.5h')):
        R = of(way, hours, least=DAY); print(f'  {way}, {hours}')
        for k, r in R.items():
            S = [(s, s['each'][0]) for s in r['samples']]; e = S[-1][1]
            bad = sum(x['trust'] < 60 for _, x in S) / len(S); away = e['late'] + e['diverted']; total = away + e['onTime']
            still, best, t0 = 0, 0, 0
            for s, x in S:
                if x['able'] > best * 1.05: best, t0 = x['able'], s['played']
                still = max(still, s['played'] - t0)
            print(f"    seed {k:2} late or away {away / max(1, total):5.1%}  below 60: {bad:4.0%} of the time  lowest {min(x['trust'] for s, x in S if s['played'] > 1800):3}  at the end {e['trust']:3}  lines {e['lines']}  income {money(e['able'])}  takings {money(r['earned'])}  longest without growing {still / HOUR:.1f} h of {S[-1][0]['played'] / HOUR:.0f}  lines let go {sum(x['kind'] == 'drop' for x in r['log'])}")
def signed():
    print('\n## Lines signed as safe, and what became of the port in the next hour and a half of play')
    for way in ('advice', 'advice seldom', 'spectator', 'casual', 'enthusiast'):
        T = []
        for r in RUNS:
            if r['plan']['player'] != way or r['plan']['founds']: continue
            for x in r['log']:
                if x['kind'] != 'sign': continue
                S = [s for s in r['samples'] if x['at'] < s['played'] <= x['at'] + 5400]
                if len(S) < 9: continue
                a, b = S[0]['each'][0], S[-1]['each'][0]; late = b['late'] + b['diverted'] - a['late'] - a['diverted']; n = late + b['onTime'] - a['onTime']
                T.append((a['lines'], late / max(1, n), min(s['each'][0]['trust'] for s in S)))
        for lo, hi, name in ((1, 2, 'second line'), (3, 5, 'third to fifth'), (6, 99, 'sixth and on')):
            v = [t for t in T if lo <= t[0] <= hi]
            if v: print(f'  {way:14} {name:15} {len(v):4} signed, more than a fifth late after it: {sum(x[1] > .2 for x in v):3} ({sum(x[1] > .2 for x in v) / len(v):.0%}), reliability below 60 at some time: {sum(x[2] < 60 for x in v) / len(v):.0%}')
def ages():
    print('\n## The second port and the first, by hours of play since each was theirs')
    R = of('advice', founds=True)
    for k, r in R.items():
        E = defaultdict(dict)
        for s in r['samples']:
            for e in s['each']: E[e['id']][round(e['played'] / 300)] = e
        ids = list(E); print(f'  seed {k}: ports {len(ids)}', [(i, round(next(s['played'] for s in r['samples'] if any(e["id"] == i for e in s["each"])) / HOUR, 1)) for i in ids][:6])
        for age in (1, 2, 4, 8, 12, 16, 20):
            n = age * 12; a, b = (next((E[i][n + j] for j in (0, 1, -1) if n + j in E[i]), None) for i in ids[:2])
            if a and b: print(f"    {age:2} h: first {money(a['able'])}, second {money(b['able'])} = x{b['able'] / a['able']:.2f}; lines {a['lines']} {b['lines']}; reliability {a['trust']} {b['trust']}; days since theirs {a['elapsed'] / DAY:.1f} {b['elapsed'] / DAY:.1f}")
def apart():
    print('\n## The advice against players who never read it, the same seeds, two days')
    A = of('advice', least=DAY)
    for who in ('advice', 'by eye', 'cheapest', 'enthusiast'):
        R = of(who, least=DAY)
        for d in (1, 2):
            v = [end(R[k], d) for k in R if k in A and k <= 4]; x = [s['earned'] / end(A[k], d)['earned'] for k, s in ((k, end(R[k], d)) for k in R if k in A and k <= 4)]
            f = lambda get: f"{med(map(get, v)):,.0f} ({min(map(get, v)):,.0f}-{max(map(get, v)):,.0f})"
            print(f"  {who:10} day {d}: takings {f(lambda s: s['earned'])}, x{med(x):.2f} of the follower's; income {f(lambda s: s['each'][0]['able'])}; lines {f(lambda s: s['lines'])}; reliability {f(lambda s: s['trust'])}; late or away {med((s['late'] + s['diverted']) / (s['late'] + s['diverted'] + s['onTime']) for s in v):.0%}; quay/goods/town {med(s['each'][0]['quay'] for s in v):.0f}/{med(s['each'][0]['goods'] for s in v):.0f}/{med(s['each'][0]['town'] for s in v):.0f}")
        w = [when(r, MARKS[0][1]) for r in R.values()]; print('      port 2 affordable:', [x and f'day {x[1]}, {x[0]:.1f} h' for x in w])
def kept():
    print('\n## What the averages promise against what was really taken, half hours in the open game with nothing bought or signed in them, single ports')
    B = defaultdict(list)
    for r in RUNS:
        if r['plan']['founds']: continue
        S = r['samples']; acts = [x['at'] for x in r['log'] if x['kind'] in ('buy', 'sign', 'drop', 'sail')]
        for a, b in zip(S, S[6:]):
            if round(a['played']) % 1800 or b['elapsed'] - a['elapsed'] > 1801 or any(a['played'] - 600 < x <= b['played'] for x in acts): continue
            got = (b['earned'] - b['by']['offline'] - a['earned'] + a['by']['offline']) / 30; e = b['each'][0]
            B[next(m for m in (3e3, 3e4, 9e4, 1e9) if e['able'] < m)].append((got / e['able'], r['plan']['player'], r['plan']['seed'], round(a['played'] / HOUR, 1)))
    for m, v in sorted(B.items()):
        x = sorted(q[0] for q in v); n = len(x); print(f"  income under {money(m)}: {n} half hours, really x{med(x):.2f} of what is promised, nine in ten within {x[int(n * .05)]:.2f}-{x[int(n * .95) if int(n * .95) < n else -1]:.2f}, under half: {sum(q < .5 for q in x)}", [q[1:] for q in v if q[0] < .5][:8])
def every():
    print('\n## Every port by the hours of play since it was the player\'s: middle of the runs, and the hours and days until its goods yard and town were complete')
    P = defaultdict(lambda: defaultdict(list)); done = defaultdict(list)
    for name, R in (('alone', of('advice', least=3 * DAY)), ('with others', of('advice', founds=True))):
        for r in R.values():
            order = []; full = set()
            for s in r['samples']:
                for e in s['each']:
                    if e['id'] not in order: order.append(e['id'])
                    who = (name, order.index(e['id']) + 1, e['id'])
                    P[who][round(e['played'] / 300)].append(e)
                    if e['goods'] >= 32 and e['town'] >= 53 and e['id'] not in full: full.add(e['id']); done[who].append((e['played'] / HOUR, e['elapsed'] / DAY))
    for who, by in sorted(P.items(), key=lambda x: (x[0][0], x[0][1])):
        row = [f"{age} h {money(med(e['able'] for e in by[age * 12]))}" for age in (1, 2, 4, 6, 8, 10, 12, 16) if len(by.get(age * 12, [])) >= 3]
        d = done[who]; print(f"  {who[0]:12} port {who[1]} {who[2]:9}", ', '.join(row), '| complete', f'after {med(x for x, _ in d):.1f} h, {med(x for _, x in d):.1f} days ({len(d)} runs)' if d else 'not yet')
def recovery():
    print('\n## Getting over harm')
    for r in load('recover'):
        p = r['plan']; b = r['before']
        if 'cannot' in r: print(' ', p['prior'], p['harm'], r['cannot']); continue
        print(f"  seed {p['prior']['seed']} at {p['prior']['until']:3} min, {p['harm']:5} {str(p['who']):9} before {money(b['able'])} {b['trust']:.0f}% {b['lines']} lines | came {r['came']['trust']:.0f}% {money(r['came']['able'])} | well after {r['healed'] and round(r['healed']['played'] / 60)} min | end {r['end']['trust']:.0f}% {money(r['end']['able'])} {r['end']['lines']} lines {money(r['end']['money'])}")
PARTS = dict(days=days, marks=marks, gaps=gaps, second=second, away=away, low=low, signed=signed, ages=ages, every=every, kept=kept, apart=apart, recovery=recovery)
if __name__ == '__main__':
    for name in sys.argv[1:] or PARTS: PARTS[name]()
