# What the next ports would have to cost to meet the two aims, worked out from the measured week of one port. Sums only: nothing is played here.
#   aim 1: port 2 by the end of day 2 at three to four hours a day.   aim 2: port 10 after some seven days of saving, with nine ports halfway.
from read import *
SHARE, OPEN, SHUT, AWAY = .05, 210, 300 + 480, .5      # minutes a day; a night is paid for eight hours at most
RUN = OPEN + AWAY * SHUT                               # a port's day comes to so many minutes of its income
NOW = [75_000, 2e6, 8e6, 30e6, 75e6] + [30e6 * n for n in range(6, 10)]   # ports 2 to 10, at a port of size 1
FULL = lambda e: e['goods'] >= 32 and e['town'] >= 53
def series(r): return [(s['elapsed'] / DAY, s['played'] / HOUR, s['each'][0], s) for s in r['samples']]
def spent(r, till): return sum(x.get('cash') or 0 for x in r['log'] if x['at'] <= till)
def halves(r):
    S = series(r); done = next((x for x in S if FULL(x[2])), None)
    out = dict(seed=r['plan']['seed'], end=S[-1][2]['able'], goods=S[-1][2]['goods'], town=S[-1][2]['town'])
    if not done: return out
    # What a port with both complete makes, taken over the hour of play after it: one look can fall on a bad moment.
    full = med([x[2]['able'] for x in S if done[1] <= x[1] <= done[1] + 1]); money_ = spent(r, done[1] * HOUR)
    inc = next(x for x in S if x[2]['able'] >= full / 2); time = next(x for x in S if x[1] >= done[1] / 2); cash = next(x for x in S if spent(r, x[1] * HOUR) >= money_ / 2)
    return out | dict(day=done[0], hours=done[1], full=full, spent=money_, half={'half the income': (inc[1], inc[2]['able']), 'half the hours of play': (time[1], time[2]['able']), 'half the money': (cash[1], cash[2]['able'])})
def at(curve, age): return curve[min(len(curve) - 1, max(0, int(age * 10)))]
def curve(rs):  # the middle run's income by tenths of a day since the port was the player's; held where it ends after the last day measured
    out = []
    for k in range(64):
        v = []
        for r in rs:
            S = [x for x in series(r) if x[0] <= k / 10 + 1e-9] or series(r)[:1]; v.append(S[-1][2]['able'])
        out.append(med(v))
    return out
def pay(day_part):  # minutes paid for by that part of the day: two hours open, five shut, an hour and a half open, then a night of which eight hours count
    h = day_part * 24; seg = lambda a, b, w: w * 60 * max(0, min(h, b) - a)
    return seg(0, 2, 1) + seg(2, 7, AWAY) + seg(7, 8.5, 1) + seg(8.5, 16.5, AWAY)
def years(prices, c, slow=1, upto=90, step=.02):  # bought only while the game is open; returns the days, and how long the purse was saved for each
    ages, purse, when_, t = [0.0], 0.0, [], 0.0
    while len(when_) < len(prices) and t < upto:
        minutes = pay(1 if (t + step) % 1 < step / 2 else (t + step) % 1 or 1) - pay(t % 1) if (t % 1) + step <= 1 + 1e-9 else 0
        purse += SHARE * max(0, minutes) * sum(at(c, (t - a) / (1 if i == 0 else slow)) for i, a in enumerate(ages)); t = round(t + step, 6)
        h = t % 1 * 24
        if (h <= 2 or 7 <= h <= 8.5) and purse >= prices[len(ages) - 1]: purse -= prices[len(ages) - 1]; ages.append(t); when_.append(round(t, 1))
    return when_
def for_wait(prices, c, days):  # the price of the last port that makes the wait for it so long, the others as they are
    lo, hi = 1e6, 3e9
    for _ in range(30):
        mid = (lo * hi) ** .5; w = years(prices[:-1] + [mid], c)
        if len(w) == len(prices) and w[-1] - w[-2] < days: lo = mid
        else: hi = mid
    return lo
if __name__ == '__main__':
    print('## Goods and town complete, and halfway to it in three ways')
    K = {}
    for way in WAYS:
        for r in of(way, least=3 * DAY).values():
            h = halves(r)
            if 'half' not in h: print(f"  {way:18} seed {h['seed']}: NOT complete after the week (goods {h['goods']}/32, town {h['town']}/53, {money(h['end'])} a minute): halfway by time unresolved"); continue
            print(f"  {way:18} seed {h['seed']}: complete on day {h['day']+1:.0f}, after {h['hours']:.1f} h of play and {money(h['spent'])}, making {money(h['full'])} a minute (at the end of the week {money(h['end'])}) | " + ', '.join(f'{k} {a:.1f} h {money(b)}' for k, (a, b) in h['half'].items()))
            for k, (_, b) in h['half'].items(): K.setdefault((way, k), []).append(b)
    print('\n## Port 10: price that is seven days of saving with nine such ports, and the wait at today\'s $270M')
    for (way, k), v in K.items():
        p = lambda i: 7 * 9 * SHARE * RUN * i
        print(f'  {way:18} {k:24} {money(med(v))} a minute ({money(min(v))}-{money(max(v))}): {money(p(med(v)))} ({money(p(min(v)))}-{money(p(max(v)))}), now {270e6 / (9 * SHARE * RUN * med(v)):.0f} days')
    print('\n## Port 2: what the company has at the end of day 2, and the price nine in ten could pay')
    for hours in ('day 3h', 'day 3.5h', 'day 4h'):
        v = sorted(end(r, 2)['company'] for r in of('advice', hours).values()); print(f'  {hours}: {len(v)} runs, least {money(v[0])}, middle {money(med(v))}, all but the worst tenth {money(v[int(len(v) * .1)])}')
    for way in ('advice', 'advice seldom'):
        c = curve(list(of(way, least=3 * DAY).values())); print(f'\n## {way}: day each port could be founded, if every port grew like the first (held at its last measured income: beyond day 7 this is a guess)')
        mid = med([b for (w, k), v in K.items() if w == 'advice' for b in v]) if K else 0; ten = 7 * 9 * SHARE * RUN * mid
        ladders = [('today', NOW), (f'n^2 to {money(ten)}', [75_000] + [ten * (n / 9) ** 2 for n in range(2, 10)]), (f'n^3 to {money(ten)}', [75_000] + [ten * (n / 9) ** 3 for n in range(2, 10)])]
        for name, prices in ladders:
            for slow in (1, 1.5):
                w = years(prices, c, slow); gaps_ = [round(b - a, 1) for a, b in zip([0] + w, w)]; print(f'  {name:16} later ports {slow} times as slow: days {w}, waits {gaps_}')
            print(f"     port 10 at a real wait of seven days would cost {money(for_wait(prices, c, 7))}, and it brings its own company share back in {prices[-1] / (SHARE * RUN * c[-1]):.0f} days")
    print('\n## The sum against the games that founded ports')
    for r in of('advice', founds=True).values():
        first = {}
        for s in r['samples']:
            for e in s['each']: first.setdefault(e['id'], round(s['elapsed'] / DAY, 1))
        print('  seed', r['plan']['seed'], first, 'company', money(r['samples'][-1]['company']))
    print('  the sum, over the same week:', [d for d in years(NOW, curve(list(of('advice', least=3 * DAY).values()))) if d < 7])
