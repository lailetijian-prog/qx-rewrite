/*
 * Spotify 歌词双语翻译（Quantumult X）
 * 拦截 spclient.wg.spotify.com 的 color-lyrics 响应，逐行翻译，
 * 原文一行、简体中文一行。翻译 Google 优先，失败切微软。
 */
var TARGET = "zh-CN";

function isChinese(s) {
  var cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk > 0 && cjk / s.replace(/\s/g, "").length > 0.5;
}
function translateGoogle(lines) {
  var q = encodeURIComponent(lines.join("\n"));
  var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
    TARGET + "&dt=t&q=" + q;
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
function translate(lines) {
  return translateGoogle(lines).catch(function () { return translateMicrosoft(lines); });
}

(function main() {
  var url = (typeof $request !== "undefined" && $request.url) || "";
  console.log("[Spotify歌词 v2] 命中 " + url);
  if (url.indexOf("color-lyrics") < 0 && url.indexOf("lyrics") < 0) { $done({}); return; }
  var json;
  try { json = JSON.parse($response.body); } catch (e) {
    console.log("[Spotify歌词 v2] 非JSON响应，放行");
    $done({}); return;
  }
  var lyrics = json.lyrics || (json.data && json.data.lyrics) || null;
  var lines = lyrics && Array.isArray(lyrics.lines) ? lyrics.lines : null;
  if (!lines) {
    console.log("[Spotify歌词 v2] 未找到歌词行，顶层键：" + Object.keys(json).join(","));
    $done({}); return;
  }
  console.log("[Spotify歌词 v2] 歌词 " + lines.length + " 行，syncType=" + (lyrics.syncType || "?"));
  var todo = lines.filter(function (l) {
    var t = (l.words || "").trim();
    return t && t !== "♪" && !isChinese(t);
  });
  if (!todo.length) { $done({}); return; }
  var texts = todo.map(function (l) { return l.words.trim(); });
  var batches = [];
  for (var i = 0; i < texts.length; i += 40) batches.push(texts.slice(i, i + 40));
  var chain = Promise.resolve([]);
  batches.forEach(function (batch) {
    chain = chain.then(function (acc) {
      return translate(batch).then(function (res) { return acc.concat(res); });
    });
  });
  chain.then(function (translated) {
    todo.forEach(function (l, i) {
      var tr = (translated[i] || "").trim();
      if (tr && tr !== l.words.trim()) l.words = l.words + "\n" + tr;
    });
    console.log("[Spotify歌词 v2] 已注入译文 " + todo.length + " 行");
    $done({ body: JSON.stringify(json) });
  }).catch(function (e) {
    console.log("[Spotify歌词 v2] 翻译失败，放行原文：" + (e && e.message ? e.message : e));
    $done({});
  });
})();
