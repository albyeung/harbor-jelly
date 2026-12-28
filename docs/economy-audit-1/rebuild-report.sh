#!/bin/bash
# Builds the report again from the results, and says whether it comes out as the one that was delivered.
cd "$(dirname "$0")" && ./unpack.sh && (cd report && node data.mjs && node extra.mjs && node fill.mjs && node build.mjs) >/dev/null && cmp report/economy-audit.html ../economy-audit.html && echo "the same, byte for byte"
