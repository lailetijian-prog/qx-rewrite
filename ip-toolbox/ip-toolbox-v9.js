/* QX 合并版 v1：纯净度 / 解锁能力 / 入口落地依次跑，结果合并成一条通知。
   请求走圈X当前分流（无长按指定节点）；结果用通知显示（无弹窗/html）。 */
console.log('[ip-toolbox] v9-purity');
var __qxPolicy=(typeof $environment!=='undefined'&&$environment&&typeof $environment.params==='string'&&$environment.params)?$environment.params:'';
console.log('[ip-toolbox] policy=' + (__qxPolicy||'(current)'));
var $argument = (typeof $environment !== 'undefined' && $environment && $environment.sourcePath && $environment.sourcePath.indexOf('#') !== -1)
  ? $environment.sourcePath.slice($environment.sourcePath.indexOf('#') + 1) : '';
var $httpClient = {
  get: function (o, cb) { qxFetch('GET', o, cb); },
  post: function (o, cb) { qxFetch('POST', o, cb); }
};
function qxFetch(method, o, cb) {
  var opts = { url: o.url, method: method, headers: o.headers || {} };
  var __pol = o.node ? (String(o.node).toUpperCase()==='DIRECT' ? 'direct' : o.node) : __qxPolicy;
  if (__pol) opts.opts = { policy: __pol };
  if (o.body !== undefined && o.body !== null) opts.body = o.body;
  $task.fetch(opts).then(function (r) {
    cb(null, { status: r.statusCode, headers: r.headers || {} }, o['binary-mode'] ? r.bodyBytes : r.body);
  }, function (e) { cb(String((e && e.error) || e || 'fetch error')); });
}
/* 合并版：抑制各段自己的通知，最后统一发一条合并通知 */
var $notification = { post: function () {} };
var $persistentStore = {
  read: function (k) { return $prefs.valueForKey(k); },
  write: function (v, k) { return $prefs.setValueForKey(v, k); }
};
/* 合并版：拦截各段 $done 收集结果，全部跑完再合并通知并真正结束 */
var __qxSections = [];
var __qxSectionResolve = null;
var __qxDone = null;
try {
  __qxDone = $done;
  $done = function (out) { /* v3: sections return their result; swallow per-section $done */ };
} catch (e) {}
/* AES-GCM 解密（纯 JS，CTR 部分；不验 tag），供 IPFinal 用 */
var $crypto = { aes: { decrypt: function (cipher, o) { return aesGcmDecrypt(cipher, o.key, o.iv); } } };
function aesGcmDecrypt(cipher, key, iv) {
  var sbox = aesSbox(), w = aesKeyExpand(key, sbox);
  var ctr = new Uint8Array(16); ctr.set(iv.slice(0, 12)); ctr[15] = 1;
  var out = new Uint8Array(cipher.length);
  for (var off = 0; off < cipher.length; off += 16) {
    ctr[15]++; if (ctr[15] === 0) { ctr[14]++; if (ctr[14] === 0) ctr[13]++; }
    var ks = aesBlock(ctr, w, sbox);
    for (var i = 0; i < 16 && off + i < cipher.length; i++) out[off + i] = cipher[off + i] ^ ks[i];
  }
  return out;
}
function aesSbox() {
  var p = 1, q = 1, s = new Uint8Array(256);
  do {
    p = p ^ ((p << 1) & 255) ^ (p & 128 ? 27 : 0);
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255;
    if (q & 128) q ^= 9; q &= 255;
    var x = q, y = q;
    y = ((y << 1) | (y >> 7)) & 255; x ^= y;
    y = ((y << 1) | (y >> 7)) & 255; x ^= y;
    y = ((y << 1) | (y >> 7)) & 255; x ^= y;
    y = ((y << 1) | (y >> 7)) & 255; x ^= y;
    s[p] = (x ^ 99) & 255;
  } while (p !== 1);
  s[0] = 99;
  return s;
}
function aesKeyExpand(key, sbox) {
  var Nk = key.length / 4, Nr = Nk + 6, w = new Uint8Array(16 * (Nr + 1));
  w.set(key);
  var rcon = 1;
  for (var i = Nk; i < 4 * (Nr + 1); i++) {
    var t = [w[4*i-4], w[4*i-3], w[4*i-2], w[4*i-1]];
    if (i % Nk === 0) {
      t = [sbox[t[1]] ^ rcon, sbox[t[2]], sbox[t[3]], sbox[t[0]]];
      rcon = ((rcon << 1) ^ (rcon & 128 ? 27 : 0)) & 255;
    } else if (Nk > 6 && i % Nk === 4) {
      t = [sbox[t[0]], sbox[t[1]], sbox[t[2]], sbox[t[3]]];
    }
    for (var j = 0; j < 4; j++) w[4*i+j] = w[4*(i-Nk)+j] ^ t[j];
  }
  return w;
}
function aesBlock(input, w, sbox) {
  var Nr = w.length / 16 - 1, s = new Uint8Array(16), i, r, c;
  for (i = 0; i < 16; i++) s[i] = input[i] ^ w[i];
  function xtime(x) { return ((x << 1) ^ (x & 128 ? 27 : 0)) & 255; }
  for (r = 1; r <= Nr; r++) {
    for (i = 0; i < 16; i++) s[i] = sbox[s[i]];
    var t = new Uint8Array(16);
    for (c = 0; c < 4; c++) for (i = 0; i < 4; i++) t[c*4+i] = s[((c+i)%4)*4+i];
    s = t;
    if (r < Nr) {
      for (c = 0; c < 4; c++) {
        var a0=s[c*4],a1=s[c*4+1],a2=s[c*4+2],a3=s[c*4+3];
        s[c*4]   = xtime(a0) ^ (xtime(a1)^a1) ^ a2 ^ a3;
        s[c*4+1] = a0 ^ xtime(a1) ^ (xtime(a2)^a2) ^ a3;
        s[c*4+2] = a0 ^ a1 ^ xtime(a2) ^ (xtime(a3)^a3);
        s[c*4+3] = (xtime(a0)^a0) ^ a1 ^ a2 ^ xtime(a3);
      }
    }
    for (i = 0; i < 16; i++) s[i] ^= w[r*16+i];
  }
  return s;
}
/*
 * ip-purity.js — Loon 通用脚本（Generic Script）
 *
 * 从 7 个 IP 纯净度站点聚合查询指定 IP（默认：当前节点的出口 IP）：
 *   CleanIP / CheckMyIP / cdnping / IPPure / Net.Coffee / ping123 / IPFinal
 *
 * 触发方式：Loon 节点列表长按任意节点 -> 「IP 纯净度检测 / IP 解锁能力检测 / 入口落地查询」
 * 长按节点时从 $environment.params.node / nodeInfo 读取节点名，检测请求固定走该节点。
 * 需要 Loon 3.5.1 Build 988+（IPFinal 的响应解密使用 $crypto.aes）。
 */

'use strict';

// 预设模式：仅 ip-purity-unlock.js / ip-purity-route.js 两个入口文件会把它改为
// 'unlock' / 'route'，主文件保持空字符串（纯净度检测）。
var PRESET_MODE = '';

var ARG = {};
function parseArgString(str) {
    var out = {};
    if (typeof str !== 'string') return out;
    str = str.trim();
    if ((str.charAt(0) === '"' && str.charAt(str.length - 1) === '"') || (str.charAt(0) === "'" && str.charAt(str.length - 1) === "'")) {
        str = str.slice(1, -1);
    }
    var parts = str.split(/[&;,?]/);
    for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!part || part.indexOf('=') === -1) continue;
        var eq = part.indexOf('=');
        var k = part.slice(0, eq).trim();
        var v = part.slice(eq + 1).trim();
        try { k = decodeURIComponent(k); } catch (e1) {}
        try { v = decodeURIComponent(v); } catch (e2) {}
        if (k) out[k] = v;
    }
    return out;
}
function mergeArgPairs(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (var k in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
        var v = obj[k];
        if (typeof v !== 'string' || !/[&;,?]/.test(v) || v.indexOf('=') === -1) continue;
        // 兼容旧版把多个 k=v 拼在同一个字符串里的参数形式
        var nested = parseArgString(v);
        var firstKey = k;
        var firstVal = v;
        var sepAt = firstVal.search(/[&;,?]/);
        if (sepAt !== -1) firstVal = firstVal.slice(0, sepAt);
        if (firstVal.indexOf('=') !== -1) {
            var fv = parseArgString(firstVal);
            for (var fk in fv) if (Object.prototype.hasOwnProperty.call(fv, fk)) ARG[fk] = fv[fk];
        } else {
            ARG[firstKey] = firstVal;
        }
        for (var nk in nested) if (Object.prototype.hasOwnProperty.call(nested, nk)) ARG[nk] = nested[nk];
    }
}
if (typeof $argument === 'string') {
    var parsedArg = parseArgString($argument);
    for (var pk in parsedArg) if (Object.prototype.hasOwnProperty.call(parsedArg, pk)) ARG[pk] = parsedArg[pk];
} else if (typeof $argument === 'object' && $argument !== null) {
    for (var ak in $argument) if (Object.prototype.hasOwnProperty.call($argument, ak)) ARG[ak] = $argument[ak];
    mergeArgPairs($argument);
}
function argBool(v) {
    if (v === true || v === 1) return true;
    var s = String(v == null ? '' : v).trim().toLowerCase();
    return s === 'true' || s === '1' || s === 'yes' || s === 'on';
}
var MODE = String(PRESET_MODE || ARG.mode || '').trim().toLowerCase();
var CONFIG = {
    timeoutMs: Math.max(1000, Math.min(30000, (Number(ARG.timeoutSec) || 6) * 1000)),
    debug: argBool(ARG.debugLog),
    targetIP: (typeof ARG.targetIP === 'string') ? ARG.targetIP.trim() : '',
    maskIP: ARG.maskIP===undefined ? true : argBool(ARG.maskIP),
    mcpToken: (typeof ARG.mcpToken === 'string') ? ARG.mcpToken.trim() : '',
    notify: argBool(ARG.notify)
};

var ENV = (typeof $environment !== 'undefined' && $environment) ? $environment : {};
var PARAMS = ENV.params || {};
function normalizeNodeInfo(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') {
        var s = raw.trim();
        if (!s) return null;
        if (s.charAt(0) === '{') {
            try {
                var parsed = JSON.parse(s);
                if (parsed && typeof parsed === 'object') return parsed;
            } catch (e) {}
        }
        return { name: s };
    }
    return typeof raw === 'object' ? raw : null;
}
var NODE_INFO = normalizeNodeInfo(PARAMS.nodeInfo);
var RAW_NODE = (typeof PARAMS.node === 'string' && PARAMS.node) ? PARAMS.node : (NODE_INFO || normalizeNodeInfo(PARAMS.node));
var NODE_NAME = '';
if (typeof RAW_NODE === 'string') NODE_NAME = RAW_NODE;
else if (RAW_NODE && typeof RAW_NODE === 'object') NODE_NAME = RAW_NODE.name || RAW_NODE.node || RAW_NODE.id || '';
NODE_NAME = String(NODE_NAME || '').trim();
if (!NODE_NAME && typeof PARAMS === 'string') NODE_NAME = PARAMS;
if (!NODE_NAME && PARAMS.policyGroup) NODE_NAME = String(PARAMS.policyGroup);
if (!NODE_NAME && typeof __qxPolicy==='string') NODE_NAME = __qxPolicy;

var UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1';

function dbg(message) {
    if (CONFIG.debug) console.log('[IP-Purity] ' + message);
}

function getHeader(headers, name) {
    if (!headers) return '';
    var wanted = String(name).toLowerCase();
    for (var k in headers) {
        if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === wanted) {
            var v = headers[k];
            return Array.isArray(v) ? v[0] : (v == null ? '' : String(v));
        }
    }
    return '';
}

/* ------------------------------------------------------------------ */
/* UTF-8 / bytes helpers                                               */
/* ------------------------------------------------------------------ */

function utf8Encode(str) {
    str = String(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
        var c = str.charCodeAt(i);
        if (c < 0x80) {
            out.push(c);
        } else if (c < 0x800) {
            out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
        } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
            var c2 = str.charCodeAt(i + 1);
            if (c2 >= 0xdc00 && c2 <= 0xdfff) {
                var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
                out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
                i++;
                continue;
            }
            out.push(0xef, 0xbf, 0xbd);
        } else {
            out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
        }
    }
    return new Uint8Array(out);
}

function utf8Decode(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) {
        s += '%' + (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    }
    try { return decodeURIComponent(s); } catch (e) { return String.fromCharCode.apply(null, bytes); }
}

function bytesToHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return out;
}

function hexToBytes(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
}

function dataToText(data) {
    if (typeof data === 'string') return data;
    if (typeof TextDecoder !== 'undefined') {
        try { return new TextDecoder('utf-8').decode(data); } catch (e) {}
    }
    if (data && typeof data.length === 'number') return utf8Decode(data);
    return String(data);
}

/* ------------------------------------------------------------------ */
/* SHA-256 (pure JS; JavaScriptCore has no WebCrypto)                 */
/* ------------------------------------------------------------------ */

var SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function rotr(v, n) { return (v >>> n) | (v << (32 - n)); }

function sha256Bytes(msg) {
    var len = msg.length;
    var paddedLen = (((len + 8) >> 6) + 1) << 6;
    var p = new Uint8Array(paddedLen);
    p.set(msg);
    p[len] = 0x80;

    var bitLen = len * 8;
    var hi = Math.floor(bitLen / 4294967296);
    var lo = bitLen >>> 0;
    p[paddedLen - 8] = (hi >>> 24) & 255;
    p[paddedLen - 7] = (hi >>> 16) & 255;
    p[paddedLen - 6] = (hi >>> 8) & 255;
    p[paddedLen - 5] = hi & 255;
    p[paddedLen - 4] = (lo >>> 24) & 255;
    p[paddedLen - 3] = (lo >>> 16) & 255;
    p[paddedLen - 2] = (lo >>> 8) & 255;
    p[paddedLen - 1] = lo & 255;

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var W = new Array(64);

    for (var off = 0; off < paddedLen; off += 64) {
        for (var i = 0; i < 16; i++) {
            W[i] = ((p[off + i * 4] << 24) | (p[off + i * 4 + 1] << 16) | (p[off + i * 4 + 2] << 8) | p[off + i * 4 + 3]) >>> 0;
        }
        for (i = 16; i < 64; i++) {
            var w15 = W[i - 15], w2 = W[i - 2];
            var s0 = (rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3)) >>> 0;
            var s1 = (rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10)) >>> 0;
            W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
        }

        var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
        for (i = 0; i < 64; i++) {
            var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
            var ch = ((e & f) ^ ((~e) & g)) >>> 0;
            var temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
            var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
            var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
            var temp2 = (S0 + maj) >>> 0;

            h = g; g = f; f = e; e = (d + temp1) >>> 0;
            d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
        }
        H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
        H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) {
        out[i * 4] = (H[i] >>> 24) & 255;
        out[i * 4 + 1] = (H[i] >>> 16) & 255;
        out[i * 4 + 2] = (H[i] >>> 8) & 255;
        out[i * 4 + 3] = H[i] & 255;
    }
    return out;
}

function sha256Hex(text) { return bytesToHex(sha256Bytes(utf8Encode(text))); }

function hmacSha256Hex(message, key) {
    var k = utf8Encode(key);
    if (k.length > 64) k = sha256Bytes(k);
    var pad = new Uint8Array(64);
    var i, ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (i = 0; i < 64; i++) { pad[i] = k[i] || 0; ipad[i] = pad[i] ^ 0x36; opad[i] = pad[i] ^ 0x5c; }
    var inner = new Uint8Array(64 + message.length);
    inner.set(ipad); inner.set(utf8Encode(message), 64);
    var innerHash = sha256Bytes(inner);
    var outer = new Uint8Array(64 + 32);
    outer.set(opad); outer.set(innerHash, 64);
    return bytesToHex(sha256Bytes(outer));
}

/* ------------------------------------------------------------------ */
/* HTTP helper ($httpClient)                                           */
/* ------------------------------------------------------------------ */

function httpRequest(opts) {
    return new Promise(function (resolve) {
        var settled = false;
        var totalTimeout = (opts.timeout || CONFIG.timeoutMs) + 2000;
        var timer = setTimeout(function () {
            if (!settled) { settled = true; resolve({ ok: false, status: 0, error: 'timeout', data: '' }); }
        }, totalTimeout);

        function finish(result) {
            if (settled) return;
            settled = true;
            if (typeof clearTimeout === 'function') try { clearTimeout(timer); } catch (e) {}
            resolve(result);
        }

        var payload = {
            url: opts.url,
            timeout: opts.timeout || CONFIG.timeoutMs,
            headers: opts.headers || {}
        };
        if (opts.body !== undefined && opts.body !== null) payload.body = opts.body;
        if (opts.binary) payload['binary-mode'] = true;
        if (opts.node) payload.node = opts.node;
        else if (NODE_NAME) payload.node = NODE_NAME;

        try {
            var methodName = (opts.method || 'get').toLowerCase();
            var httpMethod = $httpClient[methodName];
            if (typeof httpMethod !== 'function') throw new Error('不支持的请求方法: ' + methodName);
            httpMethod.call($httpClient, payload, function (error, response, data) {
                if (error) { finish({ ok: false, status: 0, error: String(error), data: '' }); return; }
                finish({
                    ok: true,
                    status: (response && response.status) || 0,
                    headers: (response && response.headers) || {},
                    data: data
                });
            });
        } catch (e) {
            finish({ ok: false, status: 0, error: (e && e.message) || String(e), data: '' });
        }
    });
}

function getJson(url, headers, node) {
    var opts = { url: url, headers: headers || {} };
    if (node) opts.node = node;
    return httpRequest(opts).then(function (r) {
        if (r.status < 200 || r.status >= 300) throw new Error('HTTP ' + r.status);
        return JSON.parse(dataToText(r.data));
    });
}

/* ------------------------------------------------------------------ */
/* Source 1: CleanIP — SSR HTML + v2 JSON API fallback                 */
/* ------------------------------------------------------------------ */

// v9: CleanIP 分数被 Turnstile 人机验证挡住时脚本无解（需浏览器过验证或付费
// API Key）；能做的是：持久化 cleanip_vid cookie 保持访客身份一致、成功分数
// 缓存 12 小时少烧匿名额度、429 只试一次不再重试触发 blocked。
var cleanipVid = '';
try { cleanipVid = $persistentStore.read('ip-toolbox-cleanip-vid') || ''; } catch (e) {}
function cleanipHeaders(h) {
    if (cleanipVid) h['Cookie'] = 'cleanip_vid=' + cleanipVid;
    return h;
}
function cleanipSaveCookie(headers) {
    var sc = getHeader(headers, 'set-cookie');
    var m = sc && sc.match(/cleanip_vid=([A-Za-z0-9_-]+)/);
    if (m && m[1] !== cleanipVid) {
        cleanipVid = m[1];
        try { $persistentStore.write(cleanipVid, 'ip-toolbox-cleanip-vid'); } catch (e) {}
    }
}
function cleanipCacheGet(ip) {
    try {
        var c = JSON.parse($persistentStore.read('ip-toolbox-cleanip-cache') || 'null');
        if (c && c.ip === ip && typeof c.score === 'number' && Date.now() - c.ts < 12 * 3600 * 1000) return c;
    } catch (e) {}
    return null;
}
function cleanipCachePut(ip, score, grade, ipType) {
    try {
        $persistentStore.write(JSON.stringify({ ip: ip, score: score, grade: grade || '', ipType: ipType || '', ts: Date.now() }), 'ip-toolbox-cleanip-cache');
    } catch (e) {}
}

function cleanipResult(score, grade, ipType, url) {
    return {
        key: 'cleanip', name: 'CleanIP', ok: true, url: url, purity: score,
        scoreText: score + '/100' + (grade ? ' · ' + grade : ''),
        detail: (ipType ? 'IP 类型 ' + ipType : '') || 'CleanIP 纯净度评分'
    };
}

// CleanIP 对新 IP 的 SSR 页面只返回「系统打分中」占位（没有 data-score）。
// 页面前端随后走 /api/v2/challenge -> /api/v2/token（SHA-256 PoW）-> /api/v2/{ip}
// 取 assessment。这里复刻同一流程。
function solveCleanipNonce(seed, difficulty) {
    var d = Number(difficulty) || 0;
    var prefix = '';
    for (var i = 0; i < d; i++) prefix += '0';
    for (var n = 0; n < 5000000; n++) {
        if (sha256Hex(seed + ':' + n).indexOf(prefix) === 0) return String(n);
    }
    throw new Error('CleanIP PoW 无解');
}

function fetchCleanipApi(ip) {
    var baseHeaders = cleanipHeaders({ 'User-Agent': UA, 'Accept': 'application/json', 'Accept-Language': 'zh-CN,zh-Hans;q=0.9', 'Referer': 'https://cleanip.io/' });
    return httpRequest({ url: 'https://cleanip.io/api/v2/challenge', headers: baseHeaders }).then(function (r) {
        cleanipSaveCookie(r.headers);
        if (r.status !== 200) throw new Error('challenge HTTP ' + r.status);
        var c = JSON.parse(dataToText(r.data));
        if (!c.ok || !c.seed) throw new Error('challenge 响应异常');
        var nonce = solveCleanipNonce(c.seed, c.difficulty);
        var tokenHeaders = cleanipHeaders({ 'User-Agent': UA, 'Accept': 'application/json', 'Accept-Language': 'zh-CN,zh-Hans;q=0.9', 'Referer': 'https://cleanip.io/', 'Content-Type': 'application/json' });
        return httpRequest({
            url: 'https://cleanip.io/api/v2/token',
            method: 'post',
            headers: tokenHeaders,
            body: JSON.stringify({ seed: c.seed, nonce: nonce })
        });
    }).then(function (r) {
        cleanipSaveCookie(r.headers);
        if (r.status !== 200) throw new Error('token HTTP ' + r.status);
        var tk = JSON.parse(dataToText(r.data));
        if (!tk.ok || !tk.token) throw new Error('token 响应异常');
        return httpRequest({
            url: 'https://cleanip.io/api/v2/' + encodeURIComponent(ip),
            headers: cleanipHeaders({
                'User-Agent': UA, 'Accept': 'application/json', 'Accept-Language': 'zh-CN,zh-Hans;q=0.9', 'Referer': 'https://cleanip.io/' + encodeURIComponent(ip),
                'x-anti-bot-token': tk.token
            })
        });
    }).then(function (r) {
        cleanipSaveCookie(r.headers);
        var j = null;
        try { j = JSON.parse(dataToText(r.data)); } catch (e) {}
        // 429 = 触发人机验证限流，响应里带 free 免费数据；有分数就用，
        // 没分数至少把 IP 类型带回来，不再整行失败。
        var a = (j && (j.assessment || (j.free && j.free.assessment))) || {};
        var score = Number(a.score);
        if (a.score !== null && a.score !== undefined && isFinite(score)) {
            cleanipCachePut(ip, score, a.grade || '', a.ip_type || '');
            return cleanipResult(score, a.grade || '', a.ip_type || '', 'https://cleanip.io/' + encodeURIComponent(ip));
        }
        if (r.status === 429) {
            var reason = (j && (j.reason || j.code)) || (j && j.free && j.free.reason) || '';
            var reasonText = reason === 'anon_daily_budget' ? '今日免费额度用完'
                : reason === 'crawler_lite' ? '被识别为爬虫'
                : '需人机验证';
            var band = a.score_band && a.score_band !== 'unknown' ? a.score_band : '';
            return {
                key: 'cleanip', name: 'CleanIP', ok: true,
                url: 'https://cleanip.io/' + encodeURIComponent(ip),
                purity: null, scoreText: band ? '评分档 ' + band : reasonText,
                detail: (a.ip_type ? 'IP 类型 ' + a.ip_type + ' · ' : '') + '官网过人机验证后显示分数'
            };
        }
        throw new Error('report HTTP ' + r.status);
    });
}

function fetchCleanip(ip) {
    var url = 'https://cleanip.io/' + encodeURIComponent(ip);
    var cached = cleanipCacheGet(ip);
    if (cached) {
        var cr = cleanipResult(cached.score, cached.grade, cached.ipType, url);
        cr.detail += ' · 缓存';
        return Promise.resolve(cr);
    }
    var htmlPromise = httpRequest({
        url: url,
        headers: cleanipHeaders({ 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'zh-CN,zh-Hans;q=0.9' })
    }).then(function (r) {
        cleanipSaveCookie(r.headers);
        if (r.status < 200 || r.status >= 300) return null;
        var html = dataToText(r.data);
        var m = html.match(/data-score="(\d+)"/);
        if (!m) return null;  // 「系统打分中」的新 IP：转 API 流程
        var score = Number(m[1]);
        var mt = html.match(/data-ip-type="([^"]*)"/);
        var ipType = mt ? mt[1] : '';
        var gradeMatch = html.match(/IP\s*纯净度评分\s*\d+\s*\/\s*100\s*,\s*([A-Za-z+]+)/);
        var grade = gradeMatch ? gradeMatch[1] : '';
        cleanipCachePut(ip, score, grade, ipType);
        return cleanipResult(score, grade, ipType, url);
    }).catch(function () { return null; });
    return htmlPromise.then(function (res) {
        if (res) return res;
        // v9: 只试一次。429 是人机验证/额度门，重试只会烧额度甚至触发 blocked。
        return fetchCleanipApi(ip);
    });
}

/* ------------------------------------------------------------------ */
/* Source 2: CheckMyIP — official JSON endpoint                        */
/* ------------------------------------------------------------------ */

var LEVEL_CN = { low: '低', moderate: '中等', medium: '中等', high: '高', critical: '极高' };

function levelCn(level) { return LEVEL_CN[String(level || '').toLowerCase()] || String(level || ''); }

function fetchCheckmyip(ip) {
    var url = 'https://checkmyip.com/json?ip=' + encodeURIComponent(ip);
    return getJson(url, { 'User-Agent': UA, 'Accept': 'application/json' }).then(function (j) {
        var risk = j.risk || {};
        var score = Number(risk.score);
        if (!isFinite(score)) throw new Error('无 risk.score');
        var cons = (j.geo && j.geo.consensus) || {};
        var net = j.network || {};
        var bits = [];
        if (risk.is_datacenter) bits.push('数据中心');
        if (risk.is_proxy) bits.push('代理');
        if (risk.is_vpn) bits.push('VPN');
        if (risk.is_tor) bits.push('Tor');
        if (risk.blacklist_hits) bits.push('黑名单 ' + risk.blacklist_hits + '/' + (risk.blacklists_checked || '?'));
        return {
            key: 'checkmyip', name: 'CheckMyIP', ok: true, url: url,
            purity: Math.max(0, 100 - score),
            scoreText: '风险 ' + score + '/100 · ' + levelCn(risk.level),
            detail: bits.join(' · ') || '未标记',
            geoText: [cons.country_name || cons.country || '', cons.region || '', cons.city || ''].filter(Boolean).join(' · '),
            geoCountryName: cons.country_name || cons.country || '',
            geoCode: String(cons.country || '').toUpperCase(),
            registryCountry: String(net.registry_country || '').toUpperCase(),
            registryRir: String(net.rir || '').toUpperCase(),
            riskReasons: risk.reasons || [],
            riskFactors: risk.factors || []
        };
    });
}

/* ------------------------------------------------------------------ */
/* Source 3: cdnping — official JSON API /json/{ip}                    */
/* ------------------------------------------------------------------ */

function fetchCdnping(ip) {
    var url = 'https://cdnping.org/json/' + encodeURIComponent(ip);
    return getJson(url, { 'User-Agent': UA, 'Accept': 'application/json' }).then(function (j) {
        var q = Number(j.quality);
        if (!isFinite(q)) throw new Error('无 quality');
        var typeMap = { hosting: '机房', isp: '宽带', mobile: '移动', tor: 'Tor', unknown: '未知' };
        var bits = [];
        if (j.type) bits.push(typeMap[j.type] || j.type);
        if (j.native === 'native') bits.push('原生');
        else if (j.native === 'broadcast') bits.push('非原生');
        if (j.flags && j.flags.proxy) bits.push('代理');
        if (j.flags && j.flags.tor) bits.push('Tor');
        return {
            key: 'cdnping', name: 'cdnping', ok: true, url: url, purity: q,
            scoreText: '纯净度 ' + q + '/100',
            detail: bits.join(' · ') || '—'
        };
    });
}

/* ------------------------------------------------------------------ */
/* Source 4: IPPure — signed API (x-k / x-t anti-bot handshake)       */
/* ------------------------------------------------------------------ */

var IPPURE_ORIGIN = 'https://api.123169.xyz';
// v9: x-k 绑定签发时的出口 IP。持久化旧 x-k 换节点/换出口后必然失效还白烧
// 尝试次数，改为每次运行新鲜握手；出口轮换时靠快速连续重试撞同一出口。
var ippureAuth = { xk: '', serverTime: 0, localTime: 0 };

function ippureHeaders(extra) {
    var h = {
        'User-Agent': UA,
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh-Hans;q=0.9',
        'Origin': 'https://ippure.com',
        'Referer': 'https://ippure.com/'
    };
    for (var k in (extra || {})) h[k] = extra[k];
    return h;
}

/**
 * IPPure request with the site's own anti-bot 签名:
 *   上一个响应头 x-k = HMAC 密钥
 *   上一个响应头 x-t = 服务器时间(ms)
 *   请求头 x-t = `${ts}-${HMAC_SHA256(key=x-k, msg='GET-<url>--<ts>')}`
 * 第一次不带签名请求也会返回一组 x-k/x-t 作为握手。
 */
function ippureGet(path, attempt, maxAttempts) {
    attempt = attempt || 0;
    maxAttempts = maxAttempts || 8;
    var url = IPPURE_ORIGIN + path;
    var headers = ippureHeaders({});
    if (ippureAuth.xk) {
        var ts = Date.now() - ippureAuth.localTime + ippureAuth.serverTime;
        if (!ippureAuth.serverTime) ts = Date.now();
        headers['x-k'] = ippureAuth.xk;
        headers['x-t'] = ts + '-' + hmacSha256Hex('GET-' + url + '--' + ts, ippureAuth.xk);
    }
    return httpRequest({ url: url, headers: headers, timeout: 4500 }).then(function (r) {
        var hk = getHeader(r.headers, 'x-k');
        var ht = getHeader(r.headers, 'x-t');
        if (hk) ippureAuth.xk = hk;
        if (ht) { ippureAuth.serverTime = parseInt(ht, 10) || 0; ippureAuth.localTime = Date.now(); }
        if (r.status !== 200) throw new Error('HTTP ' + r.status);
        var j;
        try { j = JSON.parse(dataToText(r.data)); } catch (e) { j = null; }
        if (j && j.ok === true) return j;
        if (attempt + 1 < maxAttempts) {
            // 立刻用新 x-k 重签重试，间隔越短越可能还是同一出口/同一连接
            return new Promise(function (res) { setTimeout(res, 80); }).then(function () { return ippureGet(path, attempt + 1, maxAttempts); });
        }
        throw new Error('出口轮换签名对不上（已重试 ' + maxAttempts + ' 次）');
    });
}

function fetchIppure(ip) {
    return ippureGet('/api/info/ip-risk/' + encodeURIComponent(ip)).then(function (risk) {
        return ippureGet('/api/info/ip-basic/' + encodeURIComponent(ip), 0, 3).catch(function () { return {}; }).then(function (basic) {
            var score = Number(risk.data && risk.data.risk_score);
            if (!isFinite(score)) throw new Error('无 risk_score');
            var label = score < 15 ? '极度纯净' : score < 25 ? '纯净' : score < 40 ? '中性' : score < 50 ? '轻度风险' : score < 70 ? '中度风险' : '极度风险';
            var typ = basic.data && basic.data.asn && basic.data.asn.type ? basic.data.asn.type : '';
            var ptype = typ === 'hosting' ? '机房 IP' : typ === 'isp' ? '家庭宽带' : (typ || '');
            return {
                key: 'ippure', name: 'IPPure', ok: true,
                url: 'https://ippure.com/?ip=' + encodeURIComponent(ip),
                purity: Math.max(0, 100 - score),
                scoreText: '系数 ' + score + '% · ' + label,
                detail: ptype ? 'IP 属性：' + ptype : 'IPPure 系数'
            };
        });
    });
}

/* ------------------------------------------------------------------ */
/* Source 5: Net.Coffee — JSON API /api/ipv2/lookup/{ip}               */
/* ------------------------------------------------------------------ */

function fetchIpnetcoffee(ip) {
    var url = 'https://ip.net.coffee/api/ipv2/lookup/' + encodeURIComponent(ip);
    return getJson(url, { 'User-Agent': UA, 'Accept': 'application/json' }).then(function (j) {
        var score = Number(j.trust_score);
        if (!isFinite(score)) throw new Error('无 trust_score');
        var bits = [];
        if (j.is_datacenter) bits.push('机房');
        else if (j.isResidential) bits.push('住宅');
        if (j.is_vpn) bits.push('VPN');
        if (j.is_proxy) bits.push('代理');
        return {
            key: 'netcoffee', name: 'Net.Coffee', ok: true, url: 'https://ip.net.coffee/ip/' + encodeURIComponent(ip),
            purity: score,
            scoreText: '信任评分 ' + score + '/100',
            detail: bits.join(' · ') || (j.asOrganization || '—')
        };
    });
}

/* ------------------------------------------------------------------ */
/* Source 6: ping123.app — JSON API /api/lookup?q={ip}                 */
/* ------------------------------------------------------------------ */

function fetchPing123(ip, node) {
    var url = 'https://ping123.app/api/lookup?q=' + encodeURIComponent(ip);
    return getJson(url, { 'User-Agent': UA, 'Accept': 'application/json' }, node).then(function (j) {
        var risk = j.risk || {};
        var score = Number(risk.score);
        if (!isFinite(score)) throw new Error('无 risk.score');
        var bits = [];
        if (j.flags && j.flags.hosting) bits.push('机房');
        if (j.flags && j.flags.proxy) bits.push('代理');
        if (j.flags && j.flags.vpn) bits.push('VPN');
        if (j.flags && j.flags.tor) bits.push('Tor');
        return {
            key: 'ping123', name: 'ping123', ok: true, url: url,
            purity: Math.max(0, 100 - score),
            scoreText: '风险 ' + score + '/100 · ' + levelCn(risk.level),
            detail: bits.join(' · ') || (j.type || '—'),
            apps: j.apps || {},
            country: j.country || '', countryCode: j.countryCode || '', region: j.region || '', city: j.city || '', isp: j.isp || '', org: j.org || ''
        };
    });
}

/* ------------------------------------------------------------------ */
/* Source 7: IPFinal — PoW + AES-256-GCM encrypted report             */
/* ------------------------------------------------------------------ */

function leadingZeroBits(hex, difficulty) {
    var full = Math.floor(difficulty / 4);
    for (var i = 0; i < full; i++) if (hex.charAt(i) !== '0') return false;
    var rem = difficulty % 4;
    if (rem > 0) return parseInt(hex.charAt(full), 16) < (1 << (4 - rem));
    return true;
}

function solveIpfinalPow(challenge, difficulty) {
    for (var n = 0; n < 2000000; n++) {
        var h = bytesToHex(sha256Bytes(utf8Encode(challenge + ':' + n)));
        if (leadingZeroBits(h, difficulty)) return String(n);
    }
    throw new Error('IPFinal PoW 无解');
}

function fetchIpfinal(ip) {
    var base = 'https://api.ipfinal.com/api';
    var h = { 'x-client': 'ip-risk-client', 'Origin': 'https://ipfinal.com', 'Referer': 'https://ipfinal.com/' };
    var challenge = '';
    return httpRequest({ url: base + '/pow', headers: h }).then(function (r) {
        if (r.status !== 200) throw new Error('pow HTTP ' + r.status);
        var j = JSON.parse(dataToText(r.data));
        if (!j.ok || !j.data) throw new Error('pow 响应异常');
        challenge = j.data.challenge;
        var nonce = solveIpfinalPow(challenge, Number(j.data.difficulty) || 0);
        var hh = {};
        for (var k in h) hh[k] = h[k];
        hh['x-pow-challenge'] = challenge;
        hh['x-pow-nonce'] = nonce;
        return httpRequest({ url: base + '/report/' + encodeURIComponent(ip), headers: hh, binary: true });
    }).then(function (r) {
        if (r.status !== 200) throw new Error('report HTTP ' + r.status);
        var ct = getHeader(r.headers, 'content-type');
        var text;
        if (ct.indexOf('application/x-ipf-enc') !== -1) {
            if (typeof $crypto === 'undefined' || !$crypto || !$crypto.aes || !$crypto.aes.decrypt) {
                throw new Error('需要 Loon 3.5.1 Build 988+（$crypto.aes）');
            }
            var buf = r.data;
            if (typeof ArrayBuffer !== 'undefined' && buf instanceof ArrayBuffer) buf = new Uint8Array(buf);
            if (typeof buf === 'string') {
                // 万一 Loon 把 binary-mode 的响应当成字符串（latin-1），按字节重建
                var arr = new Uint8Array(buf.length);
                for (var i = 0; i < buf.length; i++) arr[i] = buf.charCodeAt(i) & 255;
                buf = arr;
            }
            var iv = buf.slice(0, 12);
            var tag = buf.slice(buf.length - 16);
            var cipher = buf.slice(12, buf.length - 16);
            var key = sha256Bytes(utf8Encode('aes:' + challenge));
            var plain = $crypto.aes.decrypt(cipher, { mode: 'gcm', key: key, iv: iv, tag: tag });
            text = utf8Decode(plain);
        } else {
            text = dataToText(r.data);
        }
        var j = JSON.parse(text);
        var data = j.data || j;
        var sc = data.score || {};
        var total = Number(sc.total);
        if (!isFinite(total)) throw new Error('无 score.total');
        var details = [];
        if (data.isNative) details.push('原生 IP');
        if (data.ipType) details.push(data.ipType === 'hosting' ? '机房' : data.ipType === 'residential' ? '住宅' : data.ipType);
        var usageBySource = {};
        var usageVotes = data.usageVotes || [];
        for (var vi = 0; vi < usageVotes.length; vi++) usageBySource[usageVotes[vi].source] = usageVotes[vi].type;
        var dgeo = data.geo || {};
        return {
            key: 'ipfinal', name: 'IPFinal', ok: true,
            url: 'https://ipfinal.com/ip?q=' + encodeURIComponent(ip),
            purity: total,
            scoreText: '总分 ' + total + '/100' + (sc.level ? ' · ' + sc.level : ''),
            detail: details.join(' · ') || '—',
            geoCountry: dgeo.country || '', geoCountryCode: String(dgeo.countryCode || '').toUpperCase(),
            geoRegion: dgeo.region || '', geoCity: dgeo.city || '',
            isNative: !!data.isNative,
            scoreReasons: sc.reasons || [],
            scoreScenarios: sc.scenarios || [],
            usageBySource: usageBySource
        };
    });
}

/* ------------------------------------------------------------------ */
/* Auxiliary: IP2Location usage type, from its public demo page      */
/* ------------------------------------------------------------------ */

function fetchIp2locationType(ip) {
    var url = 'https://www.ip2location.com/demo/' + encodeURIComponent(ip);
    return httpRequest({
        url: url,
        headers: { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml' }
    }).then(function (r) {
        if (r.status < 200 || r.status >= 300) throw new Error('HTTP ' + r.status);
        var text = dataToText(r.data)
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/\s+/g, ' ');
        var m = text.match(/Usage Type\s*(\([A-Za-z0-9]+\)\s*[^]{0,80}?)\s+Address Type/i);
        if (!m) throw new Error('未找到 Usage Type');
        return m[1].trim();  // e.g. "(DCH) Data Center/Web Hosting/Transit"
    });
}

/* ------------------------------------------------------------------ */
/* Exit IP: auto-detect via IP echo (same node context)               */
/* ------------------------------------------------------------------ */

function validIp(ip) {
    return /^[0-9a-fA-F:.]+$/.test(ip) && (ip.indexOf('.') !== -1 || ip.indexOf(':') !== -1);
}

function validIpv4(ip) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
    if (!m) return false;
    for (var i = 1; i <= 4; i++) if (Number(m[i]) > 255) return false;
    return true;
}

function resolveExitIp() {
    var candidates = [
        { url: 'https://api4.ipify.org?format=json', pick: function (j) { return j.ip; } },
        { url: 'https://api.ipify.org?format=json', pick: function (j) { return j.ip; } },
        { url: 'https://ping123.app/api/me', pick: function (j) { return j.ip; } },
        { url: 'https://cdnping.org/json', pick: function (j) { return j.ip; } }
    ];
    // v3: race candidates in parallel; sequential hangs could eat the whole UIAction window
    return new Promise(function (resolve) {
        var pending = candidates.length, settled = false;
        function fail() { if (!settled && --pending <= 0) { settled = true; resolve(''); } }
        candidates.forEach(function (c) {
            httpRequest({ url: c.url, headers: { 'User-Agent': UA, 'Accept': 'application/json' }, timeout: 5000 }).then(function (r) {
                if (settled) return;
                if (r.status < 200 || r.status >= 300) return fail();
                var raw = dataToText(r.data).trim(), ip = '';
                try { ip = String(c.pick(JSON.parse(raw)) || '').trim(); } catch (e) {}
                if (!ip && /^[0-9.]+$/.test(raw)) ip = raw;
                if (validIpv4(ip)) { settled = true; resolve(ip); } else fail();
            }).catch(fail);
        });
    });
}

/* ------------------------------------------------------------------ */
/* Report assembly                                                    */
/* ------------------------------------------------------------------ */

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function maskIpForDisplay(ip) {
    ip = String(ip || '').trim();
    if (validIpv4(ip)) {
        var p = ip.split('.');
        return p[0] + '.**.**.' + p[3];
    }
    if (ip.indexOf(':') !== -1) {
        var seg = ip.split(':');
        if (seg.length >= 3) return seg[0] + ':****:****:' + seg[seg.length - 1];
        return '****:****';
    }
    return ip;
}

function showIp(ip) {
    return CONFIG.maskIP ? maskIpForDisplay(ip) : ip;
}

function showHostAddress(addr) {
    addr = String(addr || '');
    if (!CONFIG.maskIP) return addr;
    return addr.replace(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?=:|$)/, '$1.**.**.$4');
}

// 把任意报告文本里出现的完整 IPv4 / IPv6 地址统一替换为部分遮掩形式，
// 覆盖风险原因、补充信息、错误信息等所有可能出现 IP 的位置。
function maskSensitiveText(text) {
    if (!CONFIG.maskIP) return text;
    var s = String(text == null ? '' : text);
    s = s.replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g, function (m, a, b, c, d) {
        return a + '.**.**.' + d;
    });
    s = s.replace(/\b(?:[0-9a-fA-F]{1,4}:){3,7}[0-9a-fA-F]{1,4}\b/g, function (m) {
        return maskIpForDisplay(m);
    });
    s = s.replace(/\b(?:[0-9a-fA-F]{1,4}:){1,7}:(?:[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{1,4}){0,5})?\b/g, function (m) {
        return maskIpForDisplay(m);
    });
    return s;
}

function safeText(s) {
    return maskSensitiveText(String(s == null ? '' : s));
}

function buildExtraHtml(extra) {
    if (!extra) return '';
    var parts = '';
    if (extra.fields && extra.fields.length) {
        parts += '<div style="margin-top:12px;border:1px solid #e5e5ea;border-radius:12px;overflow:hidden">' +
            '<div style="padding:6px 12px;background:#f2f2f7;font-size:13px;font-weight:700;color:#3a3a3c">IP 补充信息</div>';
        for (var i = 0; i < extra.fields.length; i++) {
            parts += '<div style="padding:7px 12px' + (i ? ';border-top:1px solid #ececee' : '') + '">' +
                '<div style="font-size:11px;color:#8e8e93">' + esc(extra.fields[i].label) + '</div>' +
                '<div style="margin-top:1px;font-size:13px;font-weight:600;color:#1c1c1e;word-break:break-word">' + esc(safeText(extra.fields[i].value)) + '</div>' +
                '</div>';
        }
        parts += '</div>';
    }
    if (extra.reasons && extra.reasons.length) {
        parts += '<div style="margin-top:10px">' +
            '<div style="font-size:14px;font-weight:700;color:#1c1c1e;margin:0 0 4px">IP 风险原因</div>';
        for (i = 0; i < extra.reasons.length; i++) {
            var rr = extra.reasons[i];
            var color = rr.tone === 'good' ? '#1f8f3c' : rr.tone === 'bad' ? '#c62828' : '#b26a00';
            var bg = rr.tone === 'good' ? '#ecfdf5' : rr.tone === 'bad' ? '#fef2f2' : '#fff7e6';
            var tag = rr.tone === 'good' ? '利好' : rr.tone === 'bad' ? '风险' : '⚠';
            parts += '<div style="margin-top:4px;padding:5px 8px;background:' + bg + ';border-left:3px solid ' + color + ';border-radius:4px;font-size:13px;line-height:1.45;word-break:break-word">' +
                '<span style="color:' + color + ';font-weight:700">' + tag + '</span>　' + esc(safeText(rr.text)) + '</div>';
        }
        parts += '</div>';
    }
    return parts;
}

function buildPlain(ip, node, results, avg, extra) {
    var lines = ['IP 纯净度检测 · ' + showIp(ip)];
    if (node) lines.push('节点：' + node);
    for (var i = 0; i < results.length; i++) {
        var r = results[i];
        lines.push((r.ok ? '[OK] ' : '[--] ') + r.name + '：' + (r.ok ? r.scoreText + (r.detail ? '（' + r.detail + '）' : '') : ('失败 - ' + r.error)));
    }
    if (extra && extra.fields && extra.fields.length) {
        lines.push('');
        lines.push('── IP 补充信息 ──');
        for (i = 0; i < extra.fields.length; i++) lines.push('  ' + extra.fields[i].label + '：' + extra.fields[i].value);
    }
    if (extra && extra.reasons && extra.reasons.length) {
        lines.push('');
        lines.push('── IP 风险原因 ──');
        for (i = 0; i < extra.reasons.length; i++) {
            var rr = extra.reasons[i];
            var mark = rr.tone === 'good' ? '✓ 利好：' : rr.tone === 'bad' ? '✕ 风险：' : '⚠ ';
            lines.push('  ' + mark + rr.text);
        }
    }
    if (avg !== null) lines.push('综合参考：' + avg + '/100（自算 100 分制均值，仅供参考）');
    return maskSensitiveText(lines.join('\n'));
}

function buildHtml(ip, node, results, avg, extra) {
    var rows = '';
    for (var i = 0; i < results.length; i++) {
        var r = results[i];
        var color = r.ok ? '#1f8f3c' : '#c62828';
        var nameCell = CONFIG.maskIP
            ? esc(r.name)
            : '<a href="' + esc(r.url) + '" style="color:#0a84ff;text-decoration:none">' + esc(r.name) + '</a>';
        var resultText = r.ok ? esc(safeText(r.scoreText)) : '失败';
        var detailText = r.ok ? esc(safeText(r.detail || '')) : esc(safeText(r.error || ''));
        rows += '<div style="padding:8px 0' + (i ? ';border-top:1px solid #ececee' : '') + '">' +
            '<table style="width:100%;border-collapse:collapse">' +
            '<tr>' +
            '<td style="padding:0;font-size:14px;font-weight:600">' + nameCell + '</td>' +
            '<td style="padding:0;text-align:right;font-size:14px;font-weight:600;color:' + color + ';white-space:nowrap">' + resultText + '</td>' +
            '</tr></table>' +
            (detailText ? '<div style="margin-top:1px;font-size:12px;color:#8e8e93;word-break:break-word">' + detailText + '</div>' : '') +
            '</div>';
    }
    var head = '<div style="font-size:21px;font-weight:700">IP 纯净度检测</div>' +
        '<div style="margin-top:3px;margin-bottom:6px;font-size:12px;color:#8e8e93;word-break:break-word">' + esc(showIp(ip)) + (node ? ' · 节点：' + esc(node) : '') + '</div>';
    var foot = avg !== null
        ? '<div style="margin-top:14px;padding-top:10px;border-top:1px solid #e5e5ea">' +
          '<span style="font-size:13px;color:#3a3a3c">综合参考</span>' +
          '<span style="font-size:20px;font-weight:700;color:#1c1c1e"> ' + avg + '</span><span style="font-size:12px;color:#8e8e93">/100</span>' +
          '<div style="margin-top:1px;font-size:11px;color:#8e8e93">各站换算 100 分制均值，仅供参考</div></div>'
        : '<div style="margin-top:10px;color:#c62828">全部来源失败，请检查节点或稍后重试。</div>';
    var extraHtml = buildExtraHtml(extra);
    return '<div style="max-width:100%;box-sizing:border-box;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;line-height:1.5;color:#1c1c1e">' + head +
        rows + extraHtml + foot +
        '<div style="margin-top:8px;color:#b0b0b5;font-size:11px">' + esc('生成：' + new Date().toISOString().replace('T', ' ').replace('Z', ' UTC')) + '</div></div>';
}

function sourceFail(key, name, url, err) {
    return { key: key, name: name, ok: false, url: url, error: (err && err.message) || String(err) || 'unknown' };
}

function buildExtraInfo(results, ip2usage) {
    var cm = null, ipf = null;
    for (var i = 0; i < results.length; i++) {
        if (results[i].key === 'checkmyip') cm = results[i];
        if (results[i].key === 'ipfinal') ipf = results[i];
    }
    var fields = [];
    if (cm && cm.registryCountry) {
        fields.push({ label: 'IP 注册地址', value: cm.registryCountry + (cm.registryRir ? ' · ' + cm.registryRir : '') });
    }
    if (ipf && ipf.geoCountry) {
        var loc = [ipf.geoCountry, ipf.geoRegion, ipf.geoCity].filter(Boolean).join(' · ');
        var match = cm && cm.registryCountry && ipf.geoCountryCode && cm.registryCountry === ipf.geoCountryCode;
        fields.push({ label: 'IP 归属地检测', value: loc + (match ? '（与注册地一致 · 原生 IP）' : '（与注册地不一致 · 广播 IP）') });
    } else if (cm && cm.geoText) {
        fields.push({ label: 'IP 归属地检测', value: cm.geoText });
    }
    if (ip2usage) fields.push({ label: 'IP 类型 · IP2', value: ip2usage });
    if (ipf && ipf.usageBySource && ipf.usageBySource.abuseipdb) {
        var abu = ipf.usageBySource.abuseipdb;
        fields.push({ label: 'IP 类型 · ABU', value: abu + (abu === 'hosting' ? '（机房 / 托管）' : '') });
    }

    var reasons = [];
    if (ipf && ipf.scoreReasons && ipf.scoreReasons.length) {
        for (i = 0; i < ipf.scoreReasons.length; i++) {
            var sr = ipf.scoreReasons[i];
            reasons.push({ tone: sr.type || '', text: sr.text || '' });
        }
    }
    return { fields: fields, reasons: reasons };
}

// 顺序执行其余 6 个站点：Loon 的 $httpClient 同时并发 6 路时偶发 HTTP 0 超时，
// 逐个跑每个站点再各重试一次，结果更稳。
function runSequentialSources(ip) {
    var enc = encodeURIComponent(ip);
    var defs = [
        { key: 'checkmyip', name: 'CheckMyIP', fn: fetchCheckmyip, url: 'https://checkmyip.com/ip/' + enc },
        { key: 'cdnping', name: 'cdnping', fn: fetchCdnping, url: 'https://cdnping.org/ip/' + enc },
        { key: 'ippure', name: 'IPPure', fn: fetchIppure, url: 'https://ippure.com/?ip=' + enc },
        { key: 'netcoffee', name: 'Net.Coffee', fn: fetchIpnetcoffee, url: 'https://ip.net.coffee/ip/' + enc },
        { key: 'ping123', name: 'ping123', fn: fetchPing123, url: 'https://ping123.app/?q=' + enc },
        { key: 'ipfinal', name: 'IPFinal', fn: fetchIpfinal, url: 'https://ipfinal.com/ip?q=' + enc }
    ];
    // v3: QX $task.fetch parallel is fine; sequential+retry could exceed UIAction timeout
    return Promise.all(defs.map(function (d) {
        var tries = 0;
        var maxTries = d.key === 'ippure' ? 1 : 2;
        function attempt() {
            return d.fn(ip).catch(function (e) {
                tries++;
                if (tries < maxTries) {
                    return new Promise(function (res) { setTimeout(res, 700); }).then(attempt);
                }
                return sourceFail(d.key, d.name, d.url, e);
            });
        }
        return attempt();
    }));
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */

function main() {
    var ipPromise = CONFIG.targetIP ? Promise.resolve(CONFIG.targetIP) : resolveExitIp();
    return ipPromise.then(function (ip) {
        ip = String(ip || '').trim();
        if (!validIp(ip)) throw new Error('未获取到有效的出口 IP：' + (ip || 'empty'));

        // 先顺序跑 6 个轻量站点；CleanIP 的 challenge 可能要做同步 SHA-256 PoW，
        // 必须等其余 $httpClient 回调完成后再跑，避免阻塞事件循环把它们拖到超时。
        return runSequentialSources(ip).then(function (restResults) {
            return fetchCleanip(ip).catch(function (e) {
                return sourceFail('cleanip', 'CleanIP', 'https://cleanip.io/' + encodeURIComponent(ip), e);
            }).then(function (cleanipRes) {
                var results = [cleanipRes].concat(restResults);
                var nums = [];
                for (var i = 0; i < results.length; i++) if (results[i].ok && typeof results[i].purity === 'number' && isFinite(results[i].purity)) nums.push(results[i].purity);
                var avg = nums.length ? Math.round(nums.reduce(function (a, b) { return a + b; }, 0) / nums.length) : null;
                var okCount = 0;
                for (i = 0; i < results.length; i++) if (results[i].ok) okCount++;

                return fetchIp2locationType(ip).catch(function () { return ''; }).then(function (ip2usage) {
                    var extra = buildExtraInfo(results, ip2usage);
                    var plain = buildPlain(ip, NODE_NAME, results, avg, extra);
                    var html = buildHtml(ip, NODE_NAME, results, avg, extra);

                    if (CONFIG.notify) {
                        try {
                            if (typeof $notification !== 'undefined' && $notification && $notification.post) {
                                $notification.post('纯净度检测 · ' + showIp(ip),
                                    NODE_NAME ? '节点：' + NODE_NAME : '当前线路',
                                    okCount + '/' + results.length + ' 站成功' + (avg !== null ? ' · 综合参考 ' + avg + '/100' : ''),
                                    { clipboard: plain });
                            }
                        } catch (e) { dbg('notification failed: ' + e); }
                    }

                    // 不返回 title：Loon 会在弹窗最上面额外显示一行 title，和 htmlMessage 的标题重复。
                    var out = { title: 'IP 纯净度检测', content: plain, message: plain, htmlMessage: html };
                    dbg(plain);
                    $done(out);
                    return out;
                });
            });
        });
    }).catch(function (e) {
        var msg = maskSensitiveText('IP 纯净度检测失败：' + ((e && e.message) || e));
        console.log('[IP-Purity] ' + msg);
        $done({ content: msg });
        return { content: msg };
    });
}

/* v4 入口：只跑纯净度，htmlMessage 原样弹窗；25s 看门狗兜底 */
var __qxFinished=false;
function __qxFinish(out){
    if(__qxFinished) return; __qxFinished=true;
    if(__qxDone) __qxDone(out||{title:'IP 纯净度检测',htmlMessage:'<p>检测超时，请重试。</p>'});
}
setTimeout(function(){__qxFinish(null);},15000);
Promise.resolve().then(main).then(function(out){
    __qxFinish(out&&out.htmlMessage?{title:'IP 纯净度检测',htmlMessage:out.htmlMessage}:{title:'IP 纯净度检测',htmlMessage:'<p>'+String((out&&out.content)||'检测失败')+'</p>'});
}).catch(function(e){
    __qxFinish({title:'IP 纯净度检测',htmlMessage:'<p>检测失败：'+String((e&&e.message)||e)+'</p>'});
});
