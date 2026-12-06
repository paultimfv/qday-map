# Indexer

## Bitcoin exposed supply (own node)

`btc/run.sh` starts Bitcoin Core (manual pruning, so disk stays small) and `scan.py`, which logs the identity of every output spent since genesis. When the node reaches the tip, `python3 btc/finalize.py` snapshots the UTXO set and writes `~/qday-node/out/btc-exposure-<height>.json`:

- structural: key visible in the output (P2PK, P2TR, bare multisig)
- revealed: P2PKH/P2WPKH/P2SH/P2WSH whose key hash or script hash was spent before
- top 100 exposed addresses

Every unspent output is counted. No third-party data.
