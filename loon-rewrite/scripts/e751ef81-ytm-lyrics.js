// Loon compatibility shim for Quantumult X scripts (added 2026-12-24)
if (typeof $prefs === "undefined") { var $prefs = { valueForKey: function(k){ return $persistentStore.read(k); }, setValueForKey: function(v,k){ return $persistentStore.write(v,k); }, removeValueForKey: function(k){ return $persistentStore.write(null,k); } }; }
if (typeof $notify === "undefined") { var $notify = function(t,s,b){ $notification.post(t||"",s||"",b||""); }; }
if (typeof $task === "undefined") { var $task = { fetch: function(o){ return new Promise(function(resolve,reject){ var m=(o.method||"GET").toLowerCase(); var cb=function(err,resp,data){ if(err) reject(err); else resolve({statusCode:resp.status,headers:resp.headers,body:data}); }; if($httpClient[m]) $httpClient[m](o,cb); else $httpClient.get(o,cb); }); } }; }
if (typeof $response !== "undefined" && $response && typeof $response.bodyBytes === "undefined" && $response.body && typeof $response.body !== "string") { try { $response.bodyBytes = $response.body; } catch(e) {} }
/*
 * YouTube Music 歌词双语翻译（Quantumult X）
 * 只拦截 music.youtube.com 的 browse 响应，找到歌词段落后逐行翻译，
 * 原文一行、简体中文一行。不碰 www.youtube.com 的 timedtext，
 * 与 Hey-sayiwanna 双语字幕不冲突。
 * 翻译：Google 优先，失败自动切微软免鉴权接口。
 */
var TARGET = "zh-CN";

function isChinese(s) {
  var cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk > 0 && cjk / s.replace(/\s/g, "").length > 0.5;
}

// 递归找歌词 shelf：musicDescriptionShelfRenderer.description.runs
function findLyricsShelves(node, out) {
  if (!node || typeof node !== "object") return;
  if (node.musicDescriptionShelfRenderer &&
      node.musicDescriptionShelfRenderer.description &&
      Array.isArray(node.musicDescriptionShelfRenderer.description.runs)) {
    out.push(node.musicDescriptionShelfRenderer);
  }
  for (var k in node) findLyricsShelves(node[k], out);
}

function fetchJSON(opts) {
  return $task.fetch(opts).then(function (r) { return r; });
}

function translateGoogle(lines) {
  var q = encodeURIComponent(lines.join("\n"));
  var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
    TARGET + "&dt=t&q=" + q;
  return fetchJSON({ url: url, method: "GET" }).then(function (r) {
    var d = JSON.parse(r.body);
    var text = (d[0] || []).map(function (seg) { return seg[0] || ""; }).join("");
    var out = text.split("\n");
    if (out.length !== lines.length) throw new Error("google line mismatch");
    return out;
  });
}

function translateMicrosoft(lines) {
  return fetchJSON({ url: "https://edge.microsoft.com/translate/auth", method: "GET" })
    .then(function (r) {
      var token = (r.body || "").trim();
      return fetchJSON({
        url: "https://api-edge.cognitive.microsofttranslator.com/translate?api-version=3.0&to=zh-Hans",
        method: "POST",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(lines.map(function (t) { return { Text: t }; }))
      });
    }).then(function (r) {
      var d = JSON.parse(r.body);
      return d.map(function (item) {
        return (item.translations && item.translations[0] && item.translations[0].text) || "";
      });
    });
}

function translate(lines) {
  return translateGoogle(lines).catch(function () {
    return translateMicrosoft(lines);
  });
}


// ---- protobuf 诊断：统计各字段路径下的字符串 ----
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
function _parseFields(buf, start, end) {
  var fields = [], pos = start;
  while (pos < end) {
    var t = _readVarint(buf, pos); if (!t) return null;
    var tag = t[0]; pos = t[1];
    var num = Math.floor(tag / 8), wire = tag % 8;
    if (num <= 0 || num > 536870911) return null;
    if (wire === 0) {
      var v = _readVarint(buf, pos); if (!v) return null;
      fields.push({ num: num, wire: wire }); pos = v[1];
    } else if (wire === 2) {
      var l = _readVarint(buf, pos); if (!l) return null;
      var len = l[0]; pos = l[1];
      if (len < 0 || pos + len > end) return null;
      fields.push({ num: num, wire: wire, start: pos, end: pos + len });
      pos += len;
    } else if (wire === 1) {
      if (pos + 8 > end) return null;
      fields.push({ num: num, wire: wire, start: pos, end: pos + 8 }); pos += 8;
    } else if (wire === 5) {
      if (pos + 4 > end) return null;
      fields.push({ num: num, wire: wire, start: pos, end: pos + 4 }); pos += 4;
    } else return null;
  }
  return pos === end ? fields : null;
}
function _utf8(buf, s, e) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf.subarray(s, e)); }
  catch (err) { return null; }
}
function _printable(str) {
  if (!str || str.length < 2) return false;
  var ok = 0;
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c >= 0x20 && c !== 0x7f) ok++;
  }
  return ok / str.length > 0.95;
}
function _collect(buf, start, end, path, depth, stats) {
  if (depth > 14) return;
  var fields = _parseFields(buf, start, end);
  if (!fields) return;
  fields.forEach(function (f) {
    if (f.wire !== 2) return;
    var p = path + "." + f.num;
    var str = _utf8(buf, f.start, f.end);
    var nested = _parseFields(buf, f.start, f.end);
    if (str !== null && _printable(str) &&
        (!nested || str.indexOf(" ") >= 0 || /[\u4e00-\u9fff]/.test(str))) {
      if (!stats[p]) stats[p] = { count: 0, samples: [] };
      stats[p].count++;
      if (stats[p].samples.length < 2 && str.length > 10) {
        stats[p].samples.push(str.slice(0, 50));
      }
    }
    if (nested) _collect(buf, f.start, f.end, p, depth + 1, stats);
  });
}
function protoDiagnose() {
  try {
    var bb = $response.bodyBytes;
    if (!bb) { console.log("[YTM歌词] 无 bodyBytes"); return; }
    var buf = new Uint8Array(bb);
    var stats = {};
    _collect(buf, 0, buf.length, "", 0, stats);
    var top = _parseFields(buf, 0, buf.length) || [];
    console.log("[YTM歌词] 顶层字段：" + top.map(function (f) {
      return f.num + "(w" + f.wire + (f.end ? "," + (f.end - f.start) + "B" : "") + ")";
    }).join(" "));
    var keys = Object.keys(stats).filter(function (k) {
      return stats[k].count >= 3 || stats[k].samples.some(function (x) { return x.indexOf(" ") >= 0; });
    });
    keys.sort(function (a, b) { return stats[b].count - stats[a].count; });
    console.log("[YTM歌词] protobuf 字符串字段统计（count>=5）：");
    keys.slice(0, 40).forEach(function (k) {
      console.log("[YTM歌词] " + k + " x" + stats[k].count +
        (stats[k].samples.length ? " 例：" + stats[k].samples.join(" | ") : ""));
    });
  } catch (e) {
    console.log("[YTM歌词] 诊断失败：" + (e && e.message ? e.message : e));
  }
}


// ---- protobuf 歌词行替换 ----
var LYRIC_PATH = ".2.138681066.3.153515154.172660663.1.168777401.5.465160965.4.1.1";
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
// 收集目标路径下的字符串节点（记录位置），返回 [{start,end,text}]
function _findLyricNodes(buf, start, end, path, depth, out) {
  if (depth > 16) return;
  var fields = _parseFields(buf, start, end);
  if (!fields) return;
  fields.forEach(function (f) {
    if (f.wire !== 2) return;
    var p = path + "." + f.num;
    if (p === LYRIC_PATH) {
      var str = _utf8(buf, f.start, f.end);
      if (str !== null) out.push({ start: f.start, end: f.end, text: str });
      return;
    }
    if (LYRIC_PATH.indexOf(p + ".") === 0) {
      _findLyricNodes(buf, f.start, f.end, p, depth + 1, out);
    }
  });
}
// 按替换表重建：transform(buf,start,end,path) 返回新 Uint8Array 或 null(未改)
function _rebuild(buf, start, end, path, depth, replacements) {
  if (depth > 16) return null;
  var fields = _parseFields(buf, start, end);
  if (!fields) return null;
  var changed = false;
  var parts = [];
  // 需要原始字段的完整字节范围：重新解析带偏移
  var pos = start;
  fields.forEach(function (f) {
    var fieldStart = pos;
    // 跳过 tag
    var t = _readVarint(buf, pos); pos = t[1];
    if (f.wire === 0) { var v = _readVarint(buf, pos); pos = v[1]; }
    else if (f.wire === 2) { var l = _readVarint(buf, pos); pos = l[1] + l[0]; }
    else if (f.wire === 1) pos += 8;
    else if (f.wire === 5) pos += 4;
    var fieldEnd = pos;
    var p = path + "." + f.num;
    if (f.wire === 2 && p === LYRIC_PATH && replacements[f.start] != null) {
      var enc = new TextEncoder().encode(replacements[f.start]);
      parts.push(new Uint8Array(_encVarint(f.num * 8 + 2)));
      parts.push(new Uint8Array(_encVarint(enc.length)));
      parts.push(enc);
      changed = true;
    } else if (f.wire === 2 && LYRIC_PATH.indexOf(p + ".") === 0) {
      var inner = _rebuild(buf, f.start, f.end, p, depth + 1, replacements);
      if (inner) {
        parts.push(new Uint8Array(_encVarint(f.num * 8 + 2)));
        parts.push(new Uint8Array(_encVarint(inner.length)));
        parts.push(inner);
        changed = true;
      } else {
        parts.push(buf.subarray(fieldStart, fieldEnd));
      }
    } else {
      parts.push(buf.subarray(fieldStart, fieldEnd));
    }
  });
  return changed ? _concat(parts) : null;
}
function protoTranslateLyrics() {
  var bb = $response.bodyBytes;
  if (!bb) { $done({}); return; }
  var buf = new Uint8Array(bb);
  var nodes = [];
  _findLyricNodes(buf, 0, buf.length, "", 0, nodes);
  console.log("[YTM歌词 v7] 找到歌词行 " + nodes.length + " 行");
  if (!nodes.length) { $done({}); return; }
  var todo = nodes.filter(function (n) { return n.text.trim() && !isChinese(n.text); });
  if (!todo.length) { $done({}); return; }
  var lines = todo.map(function (n) { return n.text.trim(); });
  var batches = [];
  for (var i = 0; i < lines.length; i += 40) batches.push(lines.slice(i, i + 40));
  var chain = Promise.resolve([]);
  batches.forEach(function (batch) {
    chain = chain.then(function (acc) {
      return translate(batch).then(function (res) { return acc.concat(res); });
    });
  });
  chain.then(function (translated) {
    var replacements = {};
    todo.forEach(function (n, i) {
      var tr = (translated[i] || "").trim();
      if (tr && tr !== n.text.trim()) replacements[n.start] = n.text + "\n" + tr;
    });
    var out = _rebuild(buf, 0, buf.length, "", 0, replacements);
    if (out) {
      console.log("[YTM歌词 v7] 已注入译文 " + Object.keys(replacements).length + " 行");
      $done({ bodyBytes: out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) });
    } else {
      $done({});
    }
  }).catch(function (e) {
    console.log("[YTM歌词 v7] 翻译失败，放行原文：" + (e && e.message ? e.message : e));
    $done({});
  });
}

(function main() {
  var body = $response.body;
  console.log("[YTM歌词 v7] 命中 " + (typeof $request !== "undefined" && $request.url || "") + " body长度=" + (body ? body.length : 0));
  var json;
  try { json = JSON.parse(body); } catch (e) {
    var reqUrl = (typeof $request !== "undefined" && $request.url) || "";
    if (reqUrl.indexOf("/get_panel") >= 0) { protoTranslateLyrics(); return; }
    $done({}); return;
    $done({}); return;
  }
  console.log("[YTM歌词] JSON顶层键：" + Object.keys(json).join(","));

  var shelves = [];
  findLyricsShelves(json, shelves);
  if (!shelves.length) {
    var raw = JSON.stringify(json);
    var hints = ["timedLyrics", "lyrics", "musicDescriptionShelf", "descriptionShelf"]
      .filter(function (k) { return raw.indexOf(k) >= 0; });
    console.log("[YTM歌词] 未找到歌词shelf，响应含关键词：" + (hints.join(",") || "无"));
    $done({}); return;
  }

  var shelf = shelves[0];
  var fullText = shelf.description.runs.map(function (r) { return r.text || ""; }).join("");
  var lines = fullText.split("\n");
  var todoIdx = [];
  var todo = [];
  lines.forEach(function (line, i) {
    var t = line.trim();
    if (t && !isChinese(t)) { todoIdx.push(i); todo.push(t); }
  });
  if (!todo.length) { $done({}); return; }

  // 分批翻译，避免单请求过长
  var batches = [];
  for (var i = 0; i < todo.length; i += 40) batches.push(todo.slice(i, i + 40));

  var chain = Promise.resolve([]);
  batches.forEach(function (batch) {
    chain = chain.then(function (acc) {
      return translate(batch).then(function (res) { return acc.concat(res); });
    });
  });

  chain.then(function (translated) {
    var map = {};
    todoIdx.forEach(function (lineIdx, i) { map[lineIdx] = translated[i]; });
    var outLines = [];
    lines.forEach(function (line, i) {
      outLines.push(line);
      if (map[i] && map[i].trim() && map[i].trim() !== line.trim()) {
        outLines.push(map[i].trim());
      }
    });
    shelf.description.runs = [{ text: outLines.join("\n") }];
    console.log("[YTM歌词] 已翻译 " + todo.length + " 行");
    $done({ body: JSON.stringify(json) });
  }).catch(function (e) {
    console.log("[YTM歌词] 翻译失败，放行原文：" + (e && e.message ? e.message : e));
    $done({});
  });
})();
