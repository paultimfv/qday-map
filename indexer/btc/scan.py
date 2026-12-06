"""Follow the node from genesis and log the identity of every output ever spent.

Each spend reveals the key behind its output, so this file is the complete list of
revealed identities. Writes 8-byte ids to OUT/spent/<bucket>.bin, prunes blocks it
has finished with (node runs with prune=1, manual), and resumes from OUT/scan.state.
Run until it reaches the tip and idles; finalize.py does the rest.
"""
import os, sys, time, threading, json
from array import array
from concurrent.futures import ThreadPoolExecutor
from common import RPC, OUT, classify_spk, ids_for_output, ident, hash160

try:
    import orjson
    loads = orjson.loads
except ImportError:
    loads = json.loads

STATE = os.path.join(OUT, "scan.state")
SPENT = os.path.join(OUT, "spent")
os.makedirs(SPENT, exist_ok=True)
BUCKET = 50_000
WORKERS = int(os.environ.get("QDAY_WORKERS", "8"))
local = threading.local()


def rpc():
    if not hasattr(local, "r"):
        local.r = RPC()
    return local.r


def fetch(h):
    r = rpc()
    bh = r.call("getblockhash", h)
    return r.call("getblock", bh, 3)


def last_push(script: bytes):
    i, last = 0, None
    while i < len(script):
        op = script[i]; i += 1
        if 1 <= op <= 75: n = op
        elif op == 76: n = script[i]; i += 1
        elif op == 77: n = int.from_bytes(script[i:i + 2], "little"); i += 2
        elif op == 78: n = int.from_bytes(script[i:i + 4], "little"); i += 4
        else:
            last = None; continue
        last = script[i:i + n]; i += n
    return last


def spent_ids(block):
    out = []
    for tx in block["tx"]:
        for vin in tx["vin"]:
            p = vin.get("prevout")
            if not p:
                continue  # coinbase
            spk = bytes.fromhex(p["scriptPubKey"]["hex"])
            t, payload = classify_spk(spk)
            out += ids_for_output(t, payload)
            if t == "p2pk":
                out.append(ident(b"pkh", hash160(payload)))
            elif t == "p2sh":
                rs = last_push(bytes.fromhex(vin.get("scriptSig", {}).get("hex", "")))
                if rs:
                    it, ip = classify_spk(rs)
                    if it in ("p2wpkh", "p2wsh"):
                        out += ids_for_output(it, ip)
    return out


def main():
    start = int(open(STATE).read()) + 1 if os.path.exists(STATE) else 0
    r = RPC()
    pool = ThreadPoolExecutor(WORKERS)
    h = start
    t0, n0 = time.time(), h
    while True:
        tip = r.call("getblockcount")
        if h > tip:
            info = r.call("getblockchaininfo")
            if not info["initialblockdownload"]:
                print(f"at tip {tip}; idle", flush=True)
            time.sleep(30)
            continue
        end = min(tip, h + WORKERS * 4 - 1)
        futs = [(x, pool.submit(fetch, x)) for x in range(h, end + 1)]
        buf = {}
        for x, f in futs:
            ids = spent_ids(f.result())
            buf.setdefault(x // BUCKET, array("Q")).extend(ids)
        for b, arr in buf.items():
            with open(os.path.join(SPENT, f"{b:04d}.bin"), "ab") as fh:
                arr.tofile(fh)
        with open(STATE + ".tmp", "w") as fh:
            fh.write(str(end))
        os.replace(STATE + ".tmp", STATE)
        h = end + 1
        if h % 2000 < WORKERS * 4:
            try:
                r.call("pruneblockchain", max(0, end - 100))
            except RuntimeError:
                pass
            rate = (h - n0) / max(1, time.time() - t0)
            print(f"{time.strftime('%H:%M:%S')} scanned to {end} / tip {tip} ({rate:.1f} blk/s)", flush=True)


if __name__ == "__main__":
    main()
