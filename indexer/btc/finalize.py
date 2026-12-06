"""Snapshot the UTXO set and count how much bitcoin sits behind a revealed key.

Steps: pause the node's networking, wait for scan.py to reach the same tip,
dumptxoutset, resume networking, then classify every unspent output:
  structural  key visible in the output itself (P2PK, P2TR, bare multisig)
  revealed    hidden-key type whose identity was spent before (scan.py log),
              or whose key appears in an unspent P2PK output
  hidden      everything else
Writes OUT/btc-exposure-<height>.json.
"""
import glob, json, os, struct, sys, time
from collections import defaultdict
import numpy as np
from common import RPC, OUT, classify_spk, ids_for_output, ident, hash160, HIDDEN, STRUCTURAL

P = 2**256 - 2**32 - 977


def varint(f):
    n = 0
    while True:
        b = f.read(1)[0]
        n = (n << 7) | (b & 0x7F)
        if b & 0x80:
            n += 1
        else:
            return n


def compact(f):
    b = f.read(1)[0]
    if b < 253: return b
    return int.from_bytes(f.read({253: 2, 254: 4, 255: 8}[b]), "little")


def decompress_amount(x):
    if x == 0: return 0
    x -= 1; e = x % 10; x //= 10
    if e < 9:
        d = x % 9 + 1; x //= 9; n = x * 10 + d
    else:
        n = x + 1
    return n * 10**e


def decompress_script(f):
    size = varint(f)
    if size == 0: return b"\x76\xa9\x14" + f.read(20) + b"\x88\xac"
    if size == 1: return b"\xa9\x14" + f.read(20) + b"\x87"
    if size in (2, 3): return b"\x21" + bytes([size]) + f.read(32) + b"\xac"
    if size in (4, 5):
        x = int.from_bytes(f.read(32), "big")
        y = pow((x**3 + 7) % P, (P + 1) // 4, P)
        if y % 2 != size - 4: y = P - y
        return b"\x41\x04" + x.to_bytes(32, "big") + y.to_bytes(32, "big") + b"\xac"
    return f.read(size - 6)


def coins(path):
    with open(path, "rb", buffering=1 << 24) as f:
        magic = f.read(5)
        assert magic == b"utxo\xff", magic
        version = struct.unpack("<H", f.read(2))[0]
        f.read(4)  # network magic
        base = f.read(32)[::-1].hex()
        total = struct.unpack("<Q", f.read(8))[0]
        yield ("header", base, total)
        left = total
        while left:
            f.read(32)  # txid
            for _ in range(compact(f)):
                compact(f)  # vout
                code = varint(f)
                value = decompress_amount(varint(f))
                spk = decompress_script(f)
                left -= 1
                yield (code >> 1, value, spk)


# --- address encoding for the top list ---
B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
def b58check(payload):
    import hashlib
    raw = payload + hashlib.sha256(hashlib.sha256(payload).digest()).digest()[:4]
    n = int.from_bytes(raw, "big"); s = ""
    while n: n, r = divmod(n, 58); s = B58[r] + s
    return "1" * (len(raw) - len(raw.lstrip(b"\0"))) + s
CH = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"
def bech32(witver, prog):
    def polymod(v):
        g = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]; c = 1
        for x in v:
            b = c >> 25; c = (c & 0x1ffffff) << 5 ^ x
            for i in range(5): c ^= g[i] if (b >> i) & 1 else 0
        return c
    acc = bits = 0; data = [witver]
    for b in prog:
        acc = (acc << 8) | b; bits += 8
        while bits >= 5: bits -= 5; data.append((acc >> bits) & 31)
    if bits: data.append((acc << (5 - bits)) & 31)
    const = 1 if witver == 0 else 0x2bc830a3
    hrp = [ord(c) >> 5 for c in "bc"] + [0] + [ord(c) & 31 for c in "bc"]
    pm = polymod(hrp + data + [0] * 6) ^ const
    return "bc1" + "".join(CH[d] for d in data + [(pm >> 5 * (5 - i)) & 31 for i in range(6)])
def address(t, spk):
    if t == "p2pkh": return b58check(b"\x00" + spk[3:23])
    if t == "p2sh": return b58check(b"\x05" + spk[2:22])
    if t in ("p2wpkh", "p2wsh"): return bech32(0, spk[2:])
    if t == "p2tr": return bech32(1, spk[2:])
    if t == "p2pk": return "pk:" + spk[1:-1].hex()
    return "script:" + spk.hex()[:40]


def snapshot():
    r = RPC()
    state = os.path.join(OUT, "scan.state")
    r.call("setnetworkactive", False)
    try:
        while True:
            tip = r.call("getblockcount")
            done = int(open(state).read()) if os.path.exists(state) else -1
            if done >= tip: break
            print(f"waiting for scanner: {done} / {tip}", flush=True); time.sleep(20)
        path = os.path.join(OUT, f"utxo-{tip}.dat")
        if not os.path.exists(path):
            res = r.call("dumptxoutset", path, "latest")
            print("dumped", res, flush=True)
        return path, tip
    finally:
        r.call("setnetworkactive", True)


def main():
    path, height = (sys.argv[1], int(sys.argv[2])) if len(sys.argv) > 2 else snapshot()
    it = coins(path)
    _, base, total = next(it)
    print(f"{total:,} coins at {base}", flush=True)

    by_type = defaultdict(lambda: [0, 0])
    hid_ids = np.empty(total, dtype=np.uint64)
    hid_val = np.empty(total, dtype=np.uint64)
    k = 0
    p2pk_links = []
    supply = 0
    for i, (h, value, spk) in enumerate(it):
        supply += value
        t, payload = classify_spk(spk)
        by_type[t][0] += 1; by_type[t][1] += value
        if t in HIDDEN:
            hid_ids[k] = ids_for_output(t, payload)[0]; hid_val[k] = value; k += 1
        elif t == "p2pk":
            p2pk_links.append(ident(b"pkh", hash160(payload)))
        if i % 10_000_000 == 0: print(f"  pass 1: {i:,}", flush=True)
    hid_ids, hid_val = hid_ids[:k], hid_val[:k]

    U = np.unique(hid_ids)
    revealed = np.zeros(len(U), dtype=bool)
    def mark(ids):
        ids = np.unique(ids)
        idx = np.searchsorted(U, ids)
        ok = idx < len(U)
        idx, ids = idx[ok], ids[ok]
        revealed[idx[U[idx] == ids]] = True
    for fpath in sorted(glob.glob(os.path.join(OUT, "spent", "*.bin"))):
        mark(np.fromfile(fpath, dtype=np.uint64)); print("  marked", os.path.basename(fpath), flush=True)
    if p2pk_links: mark(np.array(p2pk_links, dtype=np.uint64))
    coin_rev = revealed[np.searchsorted(U, hid_ids)]
    rev_sats = int(hid_val[coin_rev].sum())
    rev_n = int(coin_rev.sum())

    # pass 2: per-type split and top exposed addresses
    split = defaultdict(lambda: [0, 0, 0, 0])  # n_rev, sats_rev, n_hidden, sats_hidden
    per_addr = defaultdict(int)
    it = coins(path); next(it)
    j = 0
    for h, value, spk in it:
        t, payload = classify_spk(spk)
        if t in HIDDEN:
            r_ = coin_rev[j]; j += 1
            s = split[t]
            if r_: s[0] += 1; s[1] += value; per_addr[(t, spk)] += value
            else: s[2] += 1; s[3] += value
        elif t in STRUCTURAL:
            per_addr[(t, spk)] += value
    top = sorted(per_addr.items(), key=lambda kv: -kv[1])[:100]
    structural = sum(by_type[t][1] for t in STRUCTURAL)

    out = {
        "height": height, "blockhash": base, "coins": total, "supply_btc": supply / 1e8,
        "exposed_btc": (structural + rev_sats) / 1e8,
        "structural_btc": structural / 1e8, "revealed_btc": rev_sats / 1e8, "revealed_coins": rev_n,
        "by_type": {t: {"coins": n, "btc": s / 1e8, **({"revealed_coins": split[t][0], "revealed_btc": split[t][1] / 1e8} if t in HIDDEN else {})} for t, (n, s) in sorted(by_type.items())},
        "top_exposed": [{"address": address(t, spk), "type": t, "btc": v / 1e8} for (t, spk), v in top],
        "method": "Own Bitcoin Core node. Every spent output's identity logged from genesis (scan.py); UTXO set from dumptxoutset; hidden-key outputs counted as exposed when the same key hash or script hash was spent before, or the key appears in an unspent P2PK output. Spends on other chains (BCH, BSV) are not counted.",
    }
    dest = os.path.join(OUT, f"btc-exposure-{height}.json")
    json.dump(out, open(dest, "w"), indent=1)
    print(json.dumps({k: out[k] for k in ("height", "supply_btc", "exposed_btc", "structural_btc", "revealed_btc")}, indent=1))
    print("wrote", dest)


if __name__ == "__main__":
    main()
