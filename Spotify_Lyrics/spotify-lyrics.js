/*
 * Spotify 歌词双语翻译（Quantumult X）v6
 * iOS color-lyrics 响应是 protobuf:
 *   ColorLyricsResponse.1 = lyrics (LyricsResponse)
 *   LyricsResponse.2 = lines (repeated LyricsLine), .9 = alternatives, .10 = language
 *   LyricsLine.1 = startTimeMs (varint), .2 = words (string)
 * 逐行翻译后把译文追加到 words（原文\n译文），并附加 alternatives(z1)。
 * 翻译：百度（BoxJS 填的 AppID/securityKey）优先，失败切 Google，再切微软。
 * 任何失败都放行原文。
 */
var VER = "v6";

function isChinese(s) {
  var cjk = (s.match(/[一-鿿]/g) || []).length;
  return cjk > 0 && cjk / s.replace(/\s/g, "").length > 0.5;
}
function needsTranslate(s) {
  var t = (s || "").trim();
  return !!t && t !== "♪" && !isChinese(t);
}

// ---- MD5 (QX 无 crypto，纯 JS 实现，输入按 UTF-8) ----
function md5(input) {
  var bytes = new TextEncoder().encode(input);
  var origLen = bytes.length;
  var padded = [];
  for (var i = 0; i < origLen; i++) padded.push(bytes[i]);
  padded.push(0x80);
  while (padded.length % 64 !== 56) padded.push(0);
  var bitLen = origLen * 8;
  for (var j = 0; j < 8; j++) padded.push(Math.floor(bitLen / Math.pow(2, 8 * j)) % 256);
  var S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
           5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
           4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
           6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  var K = [];
  for (var k = 0; k < 64; k++) K.push(Math.floor(Math.abs(Math.sin(k + 1)) * 4294967296));
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  function rol(x, c) { return (x << c) | (x >>> (32 - c)); }
  for (var chunk = 0; chunk < padded.length; chunk += 64) {
    var M = [];
    for (var m = 0; m < 16; m++) {
      var o = chunk + m * 4;
      M.push(padded[o] | (padded[o+1] << 8) | (padded[o+2] << 16) | (padded[o+3] << 24));
    }
    var A = a0, B = b0, C = c0, D = d0;
    for (var i2 = 0; i2 < 64; i2++) {
      var F, g;
      if (i2 < 16) { F = (B & C) | (~B & D); g = i2; }
      else if (i2 < 32) { F = (D & B) | (~D & C); g = (5 * i2 + 1) % 16; }
      else if (i2 < 48) { F = B ^ C ^ D; g = (3 * i2 + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i2) % 16; }
      F = (F + A + K[i2] + M[g]) | 0;
      A = D; D = C; C = B;
      B = (B + rol(F, S[i2])) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  function hexLE(x) {
    var s = "";
    for (var b = 0; b < 4; b++) {
      var byte = (x >>> (8 * b)) & 0xff;
      s += (byte < 16 ? "0" : "") + byte.toString(16);
    }
    return s;
  }
  return hexLE(a0) + hexLE(b0) + hexLE(c0) + hexLE(d0);
}

// ---- 翻译：百度 -> Google -> 微软 ----
function translateBaidu(lines) {
  var appid = "", key = "";
  try {
    if (typeof $prefs !== "undefined") {
      appid = $prefs.valueForKey("AppID") || "";
      key = $prefs.valueForKey("securityKey") || "";
    }
  } catch (e) {}
  if (!appid || !key) return Promise.reject(new Error("no baidu keys"));
  var q = lines.join("\n");
  var salt = String(Date.now());
  var sign = md5(appid + q + salt + key);
  var body = "q=" + encodeURIComponent(q) + "&from=auto&to=zh&appid=" +
    encodeURIComponent(appid) + "&salt=" + salt + "&sign=" + sign;
  return $task.fetch({
    url: "https://fanyi-api.baidu.com/api/trans/vip/translate",
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body
  }).then(function (r) {
    var d = JSON.parse(r.body);
    if (!d.trans_result) throw new Error("baidu " + (d.error_code || "?") + " " + (d.error_msg || ""));
    var out = d.trans_result.map(function (x) { return x.dst || ""; });
    if (out.length !== lines.length) throw new Error("baidu line mismatch");
    return out;
  });
}
function translateGoogle(lines) {
  var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" +
    encodeURIComponent(lines.join("\n"));
  return $task.fetch({ url: url, method: "GET" }).then(function (r) {
    var d = JSON.parse(r.body);
    var text = (d[0] || []).map(function (seg) { return seg[0] || ""; }).join("");
    var out = text.split("\n");
    if (out.length !== lines.length) throw new Error("google line mismatch");
    return out;
  });
}
function translateMicrosoft(lines) {
  return $task.fetch({ url: "https://edge.microsoft.com/translate/auth", method: "GET" })
    .then(function (r) {
      return $task.fetch({
        url: "https://api-edge.cognitive.microsofttranslator.com/translate?api-version=3.0&to=zh-Hans",
        method: "POST",
        headers: { "Authorization": "Bearer " + (r.body || "").trim(), "Content-Type": "application/json" },
        body: JSON.stringify(lines.map(function (t) { return { Text: t }; }))
      });
    }).then(function (r) {
      return JSON.parse(r.body).map(function (item) {
        return (item.translations && item.translations[0] && item.translations[0].text) || "";
      });
    });
}
// 返回 {map: {原文: 译文}, source}
function translateAll(texts) {
  var uniq = [], seen = {};
  texts.forEach(function (t) { if (!seen[t]) { seen[t] = 1; uniq.push(t); } });
  var batches = [];
  for (var i = 0; i < uniq.length; i += 30) batches.push(uniq.slice(i, i + 30));
  var source = "";
  var chain = Promise.resolve([]);
  batches.forEach(function (batch) {
    chain = chain.then(function (acc) {
      return translateBaidu(batch).then(function (res) { source = source || "百度"; return acc.concat(res); })
        .catch(function () {
          return translateGoogle(batch).then(function (res) { source = source || "Google"; return acc.concat(res); });
        })
        .catch(function () {
          return translateMicrosoft(batch).then(function (res) { source = source || "微软"; return acc.concat(res); });
        });
    });
  });
  return chain.then(function (res) {
    var map = {};
    uniq.forEach(function (t, idx) { map[t] = (res[idx] || "").trim(); });
    return { map: map, source: source || "?" };
  });
}

// ---- protobuf 通用解析/重建（未知字段原样保留） ----
function _readVarint(buf, pos) {
  var result = 0, shift = 0;
  while (pos < buf.length) {
    var b = buf[pos++];
    result += (b & 0x7f) * Math.pow(2, shift);
    if (!(b & 0x80)) return [result, pos];
    shift += 7;
    if (shift > 56) return null;
  }
  return null;
}
// 返回 [{num, wire, start, end, fieldStart, fieldEnd, value?}]，start/end 为 payload 范围
function _parseFields(buf, start, end) {
  var fields = [], pos = start;
  while (pos < end) {
    var fieldStart = pos;
    var t = _readVarint(buf, pos); if (!t) return null;
    var tag = t[0]; pos = t[1];
    var num = Math.floor(tag / 8), wire = tag % 8;
    if (num <= 0 || num > 536870911) return null;
    var f = { num: num, wire: wire, fieldStart: fieldStart };
    if (wire === 0) {
      var v = _readVarint(buf, pos); if (!v) return null;
      f.value = v[0]; f.start = pos; pos = v[1]; f.end = pos;
    } else if (wire === 2) {
      var l = _readVarint(buf, pos); if (!l) return null;
      pos = l[1];
      if (l[0] < 0 || pos + l[0] > end) return null;
      f.start = pos; f.end = pos + l[0]; pos = f.end;
    } else if (wire === 1) {
      if (pos + 8 > end) return null;
      f.start = pos; f.end = pos + 8; pos = f.end;
    } else if (wire === 5) {
      if (pos + 4 > end) return null;
      f.start = pos; f.end = pos + 4; pos = f.end;
    } else return null;
    f.fieldEnd = pos;
    fields.push(f);
  }
  return pos === end ? fields : null;
}
function _utf8(buf, s, e) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf.subarray(s, e)); }
  catch (err) { return null; }
}
function _encVarint(n) {
  var out = [];
  do {
    var b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b += 128;
    out.push(b);
  } while (n > 0);
  return out;
}
function _concat(parts) {
  var total = 0;
  parts.forEach(function (p) { total += p.length; });
  var out = new Uint8Array(total), off = 0;
  parts.forEach(function (p) { out.set(p, off); off += p.length; });
  return out;
}
function _encLenField(num, payload) {
  return _concat([new Uint8Array(_encVarint(num * 8 + 2)),
                  new Uint8Array(_encVarint(payload.length)), payload]);
}
function _encStrField(num, str) {
  return _encLenField(num, new TextEncoder().encode(str));
}
function _encVarintField(num, val) {
  return new Uint8Array(_encVarint(num * 8).concat(_encVarint(val)));
}

// 收集歌词行：[{startMs, wordsStart, text}]
function collectLines(buf) {
  var lines = [];
  var top = _parseFields(buf, 0, buf.length);
  if (!top) return lines;
  top.forEach(function (f) {
    if (f.num !== 1 || f.wire !== 2) return;
    var lyrics = _parseFields(buf, f.start, f.end);
    if (!lyrics) return;
    lyrics.forEach(function (lf) {
      if (lf.num !== 2 || lf.wire !== 2) return;
      var parts = _parseFields(buf, lf.start, lf.end);
      if (!parts) return;
      var line = { startMs: null, wordsStart: -1, text: null };
      parts.forEach(function (pf) {
        if (pf.num === 1 && pf.wire === 0) line.startMs = pf.value;
        if (pf.num === 2 && pf.wire === 2) {
          line.wordsStart = pf.start;
          line.text = _utf8(buf, pf.start, pf.end);
        }
      });
      if (line.text !== null) lines.push(line);
    });
  });
  return lines;
}

// 重建：replacements {wordsStart: 新文本}；altField 为要追加到 .1 的完整 field9 字节（或 null）
function _rebuild(buf, start, end, path, replacements, altField, state) {
  var fields = _parseFields(buf, start, end);
  if (!fields) return null;
  var changed = false, parts = [];
  fields.forEach(function (f) {
    var p = path + "." + f.num;
    if (f.wire === 2 && p === ".1.2.2" && replacements[f.start] != null) {
      parts.push(_encStrField(f.num, replacements[f.start]));
      changed = true;
    } else if (f.wire === 2 && (p === ".1" || p === ".1.2")) {
      var inner = _rebuild(buf, f.start, f.end, p, replacements, altField, state);
      if (inner) {
        parts.push(_encLenField(f.num, inner));
        changed = true;
      } else {
        parts.push(buf.subarray(f.fieldStart, f.fieldEnd));
      }
    } else {
      parts.push(buf.subarray(f.fieldStart, f.fieldEnd));
    }
  });
  if (path === ".1" && altField && !state.altAdded) {
    parts.push(altField);
    state.altAdded = true;
    changed = true;
  }
  return changed ? _concat(parts) : null;
}

function buildAlternatives(lines, map) {
  var parts = [_encStrField(1, "z1")];
  lines.forEach(function (line) {
    var t = line.text.trim();
    var tr = needsTranslate(line.text) && map[t] ? map[t] : line.text;
    var lp = [];
    if (line.startMs != null) lp.push(_encVarintField(1, line.startMs));
    lp.push(_encStrField(2, tr));
    parts.push(_encLenField(2, _concat(lp)));
  });
  return _encLenField(9, _concat(parts));
}

function handleProto(buf) {
  var lines = collectLines(buf);
  console.log("[Spotify歌词 " + VER + "] protobuf 歌词 " + lines.length + " 行");
  if (!lines.length) {
    var top = _parseFields(buf, 0, buf.length) || [];
    console.log("[Spotify歌词 " + VER + "] 未找到 .1.2.2 歌词行，顶层字段：" +
      top.map(function (f) { return f.num + "(w" + f.wire + ")"; }).join(" "));
    $done({}); return;
  }
  var todo = lines.filter(function (l) { return needsTranslate(l.text); });
  if (!todo.length) { $done({}); return; }
  translateAll(todo.map(function (l) { return l.text.trim(); })).then(function (res) {
    var replacements = {}, injected = 0;
    todo.forEach(function (l) {
      var tr = res.map[l.text.trim()];
      if (tr && tr !== l.text.trim()) {
        replacements[l.wordsStart] = l.text + "\n" + tr;
        injected++;
      }
    });
    var alt = buildAlternatives(lines, res.map);
    var out = _rebuild(buf, 0, buf.length, "", replacements, alt, {});
    if (out) {
      console.log("[Spotify歌词 " + VER + "] 已注入译文 " + injected + " 行（" + res.source + "）+ alternatives(z1)");
      $done({ bodyBytes: out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) });
    } else {
      $done({});
    }
  }).catch(function (e) {
    console.log("[Spotify歌词 " + VER + "] 翻译失败，放行原文：" + (e && e.message ? e.message : e));
    $done({});
  });
}

function handleJSON(json) {
  var lyrics = json.lyrics || (json.data && json.data.lyrics) || null;
  var lines = lyrics && Array.isArray(lyrics.lines) ? lyrics.lines : null;
  if (!lines) { $done({}); return; }
  console.log("[Spotify歌词 " + VER + "] JSON 歌词 " + lines.length + " 行");
  var todo = lines.filter(function (l) { return needsTranslate(l.words || ""); });
  if (!todo.length) { $done({}); return; }
  translateAll(todo.map(function (l) { return l.words.trim(); })).then(function (res) {
    var injected = 0;
    todo.forEach(function (l) {
      var tr = res.map[l.words.trim()];
      if (tr && tr !== l.words.trim()) { l.words = l.words + "\n" + tr; injected++; }
    });
    console.log("[Spotify歌词 " + VER + "] 已注入译文 " + injected + " 行（" + res.source + "）");
    $done({ body: JSON.stringify(json) });
  }).catch(function (e) {
    console.log("[Spotify歌词 " + VER + "] 翻译失败，放行原文：" + (e && e.message ? e.message : e));
    $done({});
  });
}

(function main() {
  var url = (typeof $request !== "undefined" && $request.url) || "";
  var path = url.replace(/^https?:\/\/[^\/]+/, "");
  var bb = (typeof $response !== "undefined" && $response.bodyBytes) || null;
  var body = (typeof $response !== "undefined" && $response.body) || "";
  console.log("[Spotify歌词 " + VER + "] 命中 " + path +
    " bodyBytes=" + (bb ? bb.byteLength : 0) + " body长度=" + body.length);
  if (url.indexOf("color-lyrics") < 0) { $done({}); return; }
  var json = null;
  try { json = JSON.parse(body); } catch (e) {}
  if (json && (json.lyrics || (json.data && json.data.lyrics))) { handleJSON(json); return; }
  if (bb) { handleProto(new Uint8Array(bb)); return; }
  console.log("[Spotify歌词 " + VER + "] 非JSON且无 bodyBytes，放行");
  $done({});
})();
