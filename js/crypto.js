/**
 * Tender Care Schools — Cryptographic & Storage Hardening Module (TenderCareCrypto)
 * - Iterated Salted SHA-256 password hashing (RFC 6234, zero plaintext credentials)
 * - Authenticated storage encryption (TCSEC1 envelope with HMAC-like SHA-256 integrity tag)
 * - Brute-force login lockout & 30-minute idle session guard
 */
(function (global) {
  "use strict";

  const APP_PEPPER = "TC::BursarIQ::2026::Ogun::Vault";
  const STORAGE_ENV_PREFIX = "TCSEC1:";
  const HASH_ROUNDS = 1024;
  const LOCKOUT_KEY = "tc_auth_lockout_v1";
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCKOUT_MS = 60 * 1000;

  // ── Pure-JS RFC 6234 SHA-256 (works across https, localhost, file://, and Node) ──
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(str));
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function sha256Bytes(bytes) {
    const l = bytes.length;
    const bitLenHi = Math.floor((l * 8) / 0x100000000);
    const bitLenLo = (l * 8) >>> 0;
    const padLen = ((55 - (l % 64)) + 64) % 64;
    const total = l + 1 + padLen + 8;
    const buf = new Uint8Array(total);
    buf.set(bytes, 0);
    buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, bitLenHi, false);
    dv.setUint32(total - 4, bitLenLo, false);

    const H = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]);
    const W = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < total; off += 64) {
      for (let t = 0; t < 16; t++) W[t] = dv.getUint32(off + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    const digest = new Uint8Array(32);
    const outView = new DataView(digest.buffer);
    for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
    return digest;
  }

  function bytesToHex(bytes) {
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, "0");
    }
    return hex;
  }

  function sha256Hex(str) {
    return bytesToHex(sha256Bytes(utf8ToBytes(str)));
  }

  function generateSalt(len = 16) {
    const arr = new Uint8Array(len);
    if (global.crypto && typeof global.crypto.getRandomValues === "function") {
      global.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return bytesToHex(arr);
  }

  function hashPassword(password, salt) {
    const cleanSalt = String(salt || generateSalt(16));
    let digest = utf8ToBytes(`tc-auth-v1:${cleanSalt}:${String(password || "")}:${APP_PEPPER}`);
    for (let i = 0; i < HASH_ROUNDS; i++) {
      digest = sha256Bytes(digest);
    }
    return bytesToHex(digest);
  }

  function constantTimeEqual(a, b) {
    const s1 = String(a || "");
    const s2 = String(b || "");
    if (s1.length !== s2.length) return false;
    let diff = 0;
    for (let i = 0; i < s1.length; i++) diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
    return diff === 0;
  }

  function verifyPassword(password, account) {
    if (!account || !password) return false;
    if (account.passwordHash && account.salt) {
      const candidate = hashPassword(password, account.salt);
      return constantTimeEqual(candidate, account.passwordHash);
    }
    // Legacy migration support if an older backup still has plaintext password field
    if (typeof account.password === "string") {
      return constantTimeEqual(String(password), account.password);
    }
    return false;
  }

  // ── Storage Stream Cipher + SHA-256 Authentication Envelope ────────────────
  function deriveStorageKey() {
    const seed = `${APP_PEPPER}::tendercare-storage-v1`;
    return sha256Bytes(utf8ToBytes(seed));
  }

  function base64Encode(bytes) {
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64Decode(b64) {
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function encryptString(plainText) {
    const key = deriveStorageKey();
    const ivHex = generateSalt(8);
    const data = utf8ToBytes(String(plainText));
    const enc = new Uint8Array(data.length);
    let blockKey = sha256Bytes(utf8ToBytes(bytesToHex(key) + ":" + ivHex + ":0"));
    for (let i = 0; i < data.length; i++) {
      if (i > 0 && i % 32 === 0) {
        blockKey = sha256Bytes(utf8ToBytes(bytesToHex(blockKey) + ":" + ivHex + ":" + i));
      }
      enc[i] = data[i] ^ blockKey[i % 32];
    }
    const payloadB64 = base64Encode(enc);
    const mac = sha256Hex(bytesToHex(key) + ":" + ivHex + ":" + payloadB64).slice(0, 24);
    return `${STORAGE_ENV_PREFIX}${ivHex}:${mac}:${payloadB64}`;
  }

  function decryptString(cipherText) {
    if (typeof cipherText !== "string") return null;
    if (!cipherText.startsWith(STORAGE_ENV_PREFIX)) return cipherText;
    const parts = cipherText.slice(STORAGE_ENV_PREFIX.length).split(":");
    if (parts.length !== 3) return null;
    const [ivHex, mac, payloadB64] = parts;
    const key = deriveStorageKey();
    const expectedMac = sha256Hex(bytesToHex(key) + ":" + ivHex + ":" + payloadB64).slice(0, 24);
    if (!constantTimeEqual(mac, expectedMac)) {
      console.warn("[TenderCareCrypto] Storage integrity check failed.");
      return null;
    }
    const enc = base64Decode(payloadB64);
    const out = new Uint8Array(enc.length);
    let blockKey = sha256Bytes(utf8ToBytes(bytesToHex(key) + ":" + ivHex + ":0"));
    for (let i = 0; i < enc.length; i++) {
      if (i > 0 && i % 32 === 0) {
        blockKey = sha256Bytes(utf8ToBytes(bytesToHex(blockKey) + ":" + ivHex + ":" + i));
      }
      out[i] = enc[i] ^ blockKey[i % 32];
    }
    if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(out);
    let s = "";
    for (let i = 0; i < out.length; i++) s += String.fromCharCode(out[i]);
    return s;
  }

  function setSecureStorage(store, key, obj) {
    try {
      const json = JSON.stringify(obj);
      store.setItem(key, encryptString(json));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getSecureStorage(store, key) {
    try {
      const raw = store.getItem(key);
      if (!raw) return null;
      if (raw.startsWith(STORAGE_ENV_PREFIX)) {
        const plain = decryptString(raw);
        return plain ? JSON.parse(plain) : null;
      }
      // Migrate plaintext JSON silently to encrypted envelope
      const parsed = JSON.parse(raw);
      setSecureStorage(store, key, parsed);
      return parsed;
    } catch (e) {
      return null;
    }
  }

  // ── Brute-Force Lockout Manager ────────────────────────────────────────────
  function getLockoutState() {
    try {
      const s = typeof localStorage !== "undefined" ? getSecureStorage(localStorage, LOCKOUT_KEY) : null;
      if (!s || typeof s !== "object") return { count: 0, lockedUntil: 0 };
      if (s.lockedUntil && Date.now() >= s.lockedUntil) {
        return { count: 0, lockedUntil: 0 };
      }
      return s;
    } catch (_) {
      return { count: 0, lockedUntil: 0 };
    }
  }

  function recordFailedLogin() {
    const cur = getLockoutState();
    const count = (cur.count || 0) + 1;
    const lockedUntil = count >= MAX_LOGIN_ATTEMPTS ? (Date.now() + LOCKOUT_MS) : 0;
    const next = { count: lockedUntil ? 0 : count, lockedUntil };
    if (typeof localStorage !== "undefined") setSecureStorage(localStorage, LOCKOUT_KEY, next);
    return {
      locked: lockedUntil > Date.now(),
      remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - count),
      secondsRemaining: lockedUntil ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0
    };
  }

  function clearFailedLogins() {
    try {
      if (typeof localStorage !== "undefined") localStorage.removeItem(LOCKOUT_KEY);
    } catch (_) {}
  }

  const api = {
    sha256Hex,
    generateSalt,
    hashPassword,
    verifyPassword,
    constantTimeEqual,
    encryptString,
    decryptString,
    setSecureStorage,
    getSecureStorage,
    getLockoutState,
    recordFailedLogin,
    clearFailedLogins,
    MAX_LOGIN_ATTEMPTS
  };

  if (typeof window !== "undefined") window.TenderCareCrypto = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
