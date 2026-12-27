#!/bin/bash
# Unpacks the results beside their archives, and checks them against SHA256SUMS first.
cd "$(dirname "$0")" && shasum -a 256 -c SHA256SUMS --quiet && gunzip -kf runs/*.gz runs-older/*.gz && echo unpacked
