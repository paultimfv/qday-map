"""Shared helpers for the Bitcoin exposure indexer.

Identity model: an output's key material is "revealed" once any output with the
same identity has been spent. Identities:
  pkh:<hash160>   P2PKH and P2WPKH (and P2SH-P2WPKH via its redeem script)
  sh:<hash160>    P2SH
  wsh:<sha256>    P2WSH (and P2SH-P2WSH)
P2PK, P2TR and bare multisig expose keys in the output itself (structural).
"""
import base64, hashlib, http.client, json, os

DATADIR = os.path.expanduser(os.environ.get("QDAY_BTC_DATADIR", "~/qday-node/data"))
OUT = os.path.expanduser(os.environ.get("QDAY_BTC_OUT", "~/qday-node/out"))


def ident(kind: bytes, payload: bytes) -> int:
    return int.from_bytes(hashlib.blake2b(kind + payload, digest_size=8).digest(), "little")


def hash160(b: bytes) -> bytes:
    sha = hashlib.sha256(b).digest()
    try:
        return hashlib.new("ripemd160", sha).digest()
    except ValueError:
        return _ripemd160(sha)


def classify_spk(spk: bytes):
    """Return (type, identity_payload_or_None)."""
    n = len(spk)
    if n == 25 and spk[:3] == b"\x76\xa9\x14" and spk[23:] == b"\x88\xac":
        return "p2pkh", spk[3:23]
    if n == 23 and spk[:2] == b"\xa9\x14" and spk[22] == 0x87:
        return "p2sh", spk[2:22]
    if n == 22 and spk[:2] == b"\x00\x14":
        return "p2wpkh", spk[2:22]
    if n == 34 and spk[:2] == b"\x00\x20":
        return "p2wsh", spk[2:34]
    if n == 34 and spk[:2] == b"\x51\x20":
        return "p2tr", spk[2:34]
    if (n == 35 and spk[0] == 33 and spk[-1] == 0xAC) or (n == 67 and spk[0] == 65 and spk[-1] == 0xAC):
        return "p2pk", spk[1:-1]
    if n and spk[-1] == 0xAE:
        return "multisig", None
    if n and spk[0] == 0x6A:
        return "op_return", None
    if n >= 4 and 0x51 <= spk[0] <= 0x60 and spk[1] + 2 == n:
        return "witness_other", None
    return "other", None


HIDDEN = {"p2pkh", "p2sh", "p2wpkh", "p2wsh"}
STRUCTURAL = {"p2pk", "p2tr", "multisig"}


def ids_for_output(t, payload):
    if t in ("p2pkh", "p2wpkh"):
        return [ident(b"pkh", payload)]
    if t == "p2sh":
        return [ident(b"sh", payload)]
    if t == "p2wsh":
        return [ident(b"wsh", payload)]
    return []


class RPC:
    def __init__(self):
        user, pw = open(os.path.join(DATADIR, ".cookie")).read().strip().split(":", 1)
        self.auth = "Basic " + base64.b64encode(f"{user}:{pw}".encode()).decode()
        self.conn = None

    def call(self, method, *params):
        body = json.dumps({"jsonrpc": "1.0", "id": 0, "method": method, "params": list(params)})
        for attempt in range(5):
            try:
                if self.conn is None:
                    self.conn = http.client.HTTPConnection("127.0.0.1", 8332, timeout=600)
                self.conn.request("POST", "/", body, {"Authorization": self.auth, "Content-Type": "application/json"})
                r = json.loads(self.conn.getresponse().read())
                if r.get("error"):
                    raise RuntimeError(r["error"])
                return r["result"]
            except (ConnectionError, http.client.HTTPException, OSError):
                self.conn = None
                if attempt == 4:
                    raise


# Pure-python RIPEMD-160, used only if OpenSSL lacks it (rare: P2PK spends only).
def _ripemd160(msg: bytes) -> bytes:
    import struct
    r1 = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,7,4,13,1,10,6,15,3,12,0,9,5,2,14,11,8,3,10,14,4,9,15,8,1,2,7,0,6,13,11,5,12,1,9,11,10,0,8,12,4,13,3,7,15,14,5,6,2,4,0,5,9,7,12,2,10,14,1,3,8,11,6,15,13]
    r2 = [5,14,7,0,9,2,11,4,13,6,15,8,1,10,3,12,6,11,3,7,0,13,5,10,14,15,8,12,4,9,1,2,15,5,1,3,7,14,6,9,11,8,12,2,10,0,4,13,8,6,4,1,3,11,15,0,5,12,2,13,9,7,10,14,12,15,10,4,1,5,8,7,6,2,13,14,0,3,9,11]
    s1 = [11,14,15,12,5,8,7,9,11,13,14,15,6,7,9,8,7,6,8,13,11,9,7,15,7,12,15,9,11,7,13,12,11,13,6,7,14,9,13,15,14,8,13,6,5,12,7,5,11,12,14,15,14,15,9,8,9,14,5,6,8,6,5,12,9,15,5,11,6,8,13,12,5,12,13,14,11,8,5,6]
    s2 = [8,9,9,11,13,15,15,5,7,7,8,11,14,14,12,6,9,13,15,7,12,8,9,11,7,7,12,7,6,15,13,11,9,7,15,11,8,6,6,14,12,13,5,14,13,13,7,5,15,5,8,11,14,14,6,14,6,9,12,9,12,5,15,8,8,5,12,9,12,5,14,6,8,13,6,5,15,13,11,11]
    K1 = [0, 0x5A827999, 0x6ED9EBA1, 0x8F1BBCDC, 0xA953FD4E]
    K2 = [0x50A28BE6, 0x5C4DD124, 0x6D703EF3, 0x7A6D76E9, 0]
    def f(j, x, y, z):
        if j < 16: return x ^ y ^ z
        if j < 32: return (x & y) | (~x & z)
        if j < 48: return (x | ~y) ^ z
        if j < 64: return (x & z) | (y & ~z)
        return x ^ (y | ~z)
    rol = lambda x, n: ((x << n) | (x >> (32 - n))) & 0xFFFFFFFF
    h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0]
    ml = len(msg) * 8
    msg += b"\x80" + b"\x00" * ((55 - len(msg)) % 64) + struct.pack("<Q", ml)
    for i in range(0, len(msg), 64):
        X = struct.unpack("<16I", msg[i:i + 64])
        al, bl, cl, dl, el = h; ar, br, cr, dr, er = h
        for j in range(80):
            t = (rol((al + f(j, bl, cl, dl) + X[r1[j]] + K1[j // 16]) & 0xFFFFFFFF, s1[j]) + el) & 0xFFFFFFFF
            al, el, dl, cl, bl = el, dl, rol(cl, 10), bl, t
            t = (rol((ar + f(79 - j, br, cr, dr) + X[r2[j]] + K2[j // 16]) & 0xFFFFFFFF, s2[j]) + er) & 0xFFFFFFFF
            ar, er, dr, cr, br = er, dr, rol(cr, 10), br, t
        t = (h[1] + cl + dr) & 0xFFFFFFFF
        h[1] = (h[2] + dl + er) & 0xFFFFFFFF; h[2] = (h[3] + el + ar) & 0xFFFFFFFF
        h[3] = (h[4] + al + br) & 0xFFFFFFFF; h[4] = (h[0] + bl + cr) & 0xFFFFFFFF; h[0] = t
    return struct.pack("<5I", *h)
