# sh go.sh <folder with fast.mjs, plan.mjs and base2.json>: the two H courses and the three planner runs H, H125, H080, all at once.
here=$(cd "$(dirname "$0")" && pwd); cd "$1" || exit 1
for st in sound amber; do node fast.mjs "$(cat "$here/H-$st.arg")" c-H-$st.json > c-H-$st.txt 2>&1 & done
for n in H H125 H080; do python3 "$here/try.py" . $n > try-$n.txt 2>&1 & done
wait; cat c-H-*.txt try-H*.txt
