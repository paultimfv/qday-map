#!/bin/bash
# Start the Q-Day Map Bitcoin node and the exposure scanner. Safe to re-run; both resume.
set -e
BIN=${QDAY_BITCOIN_BIN:-$HOME/qday-node/dl/bitcoin-32.1/bin}
DATA=$HOME/qday-node/data; OUT=$HOME/qday-node/out
mkdir -p "$DATA" "$OUT"
[ -f "$DATA/bitcoin.conf" ] || printf 'server=1\nprune=1\ndbcache=6000\nblocksonly=1\nlisten=0\nmaxmempool=50\nrpcthreads=8\nrpcworkqueue=64\n' > "$DATA/bitcoin.conf"
pgrep -x bitcoind >/dev/null || "$BIN/bitcoind" -datadir="$DATA" -daemon
until "$BIN/bitcoin-cli" -datadir="$DATA" getblockcount >/dev/null 2>&1; do sleep 2; done
cd "$(dirname "$0")"
pgrep -f "indexer/btc/scan.py|python3 scan.py" >/dev/null || nohup python3 scan.py >> "$OUT/scan.log" 2>&1 &
echo "node and scanner running. Progress: tail -f $OUT/scan.log"
