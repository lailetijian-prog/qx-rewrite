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

(function main() {
  var body = $response.body;
  console.log("[YTM歌词] 命中 " + (typeof $request !== "undefined" && $request.url || "") + " body长度=" + (body ? body.length : 0));
  var json;
  try { json = JSON.parse(body); } catch (e) {
    console.log("[YTM歌词] 非JSON响应（可能是protobuf），前80字符：" + String(body).slice(0, 80));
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
