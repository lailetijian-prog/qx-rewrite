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

(function main() {
  var body = $response.body;
  console.log("[YTM歌词 v6] 命中 " + (typeof $request !== "undefined" && $request.url || "") + " body长度=" + (body ? body.length : 0));
  var json;
  try { json = JSON.parse(body); } catch (e) {
    console.log("[YTM歌词] 非JSON响应（protobuf），开始诊断字段结构");
    protoDiagnose();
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
