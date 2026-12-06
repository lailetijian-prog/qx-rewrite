/**
 * 弹幕本地优先 · Quantumult X 入口
 * 加载兼容层与上游业务脚本，并将 Loon 的 response 包装转换为 QX echo-response 格式。
 */
(async function () {
  function log(message) { console.log("[本地弹幕] " + message); }
  try {
    var adapterUrl = "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/adapter.js";
    var originUrl = "https://raw.githubusercontent.com/buyikun/myown/main/Plugin/Loon/Danmu/danmu.js";
    var renrenUrl = "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/renren/renren-source.js";

    var adapterResponse = await $task.fetch({ url: adapterUrl });
    if (!adapterResponse || adapterResponse.statusCode !== 200) {
      log("适配层下载失败，HTTP " + (adapterResponse && adapterResponse.statusCode));
      $done({});
      return;
    }

    var renrenResponse = await $task.fetch({ url: renrenUrl });
    if (!renrenResponse || renrenResponse.statusCode !== 200) { log("人人视频模块下载失败"); $done({}); return; }

    var originResponse = await $task.fetch({ url: originUrl });
    if (!originResponse || originResponse.statusCode !== 200) {
      log("上游脚本下载失败，HTTP " + (originResponse && originResponse.statusCode));
      $done({});
      return;
    }

    var origin = String(originResponse.body || "");
    // 搜索结果优先级：B站 > 爱奇艺 > 腾讯 > 优酷 > 芒果。
    var priorityBefore = origin;
    origin = origin.replace(
      'var local = null;\nif (localB || localT || localY || localQ || localM) local = (localB || []).concat(localT || []).concat(localY || []).concat(localQ || []).concat(localM || []);',
      'var local = null;\nif (localB || localT || localY || localQ || localM) local = (localB || []).concat(localQ || []).concat(localT || []).concat(localY || []).concat(localM || []);'
    );
    if (origin === priorityBefore) {
      log("搜索源排序调整失败，已停止执行");
      $done({});
      return;
    }

    var before = origin;
    origin = origin.replace(
      /function doneJSON\(obj\)\s*\{\s*\$done\(\{\s*response:\s*\{\s*status:\s*200,\s*headers:\s*\{\s*"Content-Type":\s*"application\/json; charset=utf-8"\s*\},\s*body:\s*JSON\.stringify\(obj\)\s*\}\s*\}\);\s*\}/,
      'function doneJSON(obj) { $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(obj) }); }'
    );
    if (origin === before) {
      log("上游响应格式转换失败，已停止执行以避免返回错误格式");
      $done({});
      return;
    }

    // 将人人视频模块注入上游 main() 的局部作用域，使其可复用 ID 映射、持久化注册表和 Marker 配置。
    var sourceAnchor = "function doSearch(keyword, light) {";
    if (origin.indexOf(sourceAnchor) < 0) { log("找不到上游搜索函数，停止注入"); $done({}); return; }
    origin = origin.replace(sourceAnchor, String(renrenResponse.body || "") + "\n" + sourceAnchor);

    // 注入人人视频源：加入搜索结果，并把 rr: 本地弹幕 ID 路由到人人视频弹幕接口。
    var searchOld = 'Promise.all([biliSearch(keyword), tencentSearch(keyword), youkuSearch(keyword), iqiyiSearch(keyword), mangoSearch(keyword), mergeOn ? fetchServerSearch() : Promise.resolve(null)]).then(function (six) {\nvar localB = six[0], localT = six[1], localY = six[2], localQ = six[3], localM = six[4], remote = six[5];';
    var searchNew = 'Promise.all([biliSearch(keyword), tencentSearch(keyword), youkuSearch(keyword), iqiyiSearch(keyword), mangoSearch(keyword), renrenSearch(keyword), mergeOn ? fetchServerSearch() : Promise.resolve(null)]).then(function (six) {\nvar localB = six[0], localT = six[1], localY = six[2], localQ = six[3], localM = six[4], localR = six[5], remote = six[6];
function tagSource(list, name) { return (list || []).map(function (item) { var copy = {}; for (var k in item) copy[k] = item[k]; var title = String(copy.animeTitle || ""); title = title.replace(/【弹幕源：[】]*[^】]*】/g, "").replace(/\s*from\s+(bilibili|tencent|youku|iqiyi|imgo|renren)\s*$/i, "").trim(); copy.animeTitle = title + "【弹幕源：" + name + "】"; return copy; }); }
localB = tagSource(localB, "哔哩哔哩"); localT = tagSource(localT, "腾讯视频"); localY = tagSource(localY, "优酷"); localQ = tagSource(localQ, "爱奇艺"); localM = tagSource(localM, "芒果TV"); localR = tagSource(localR, "人人视频");';
    if (origin.indexOf(searchOld) < 0) { log("上游搜索入口不匹配，停止注入"); $done({}); return; }
    origin = origin.replace(searchOld, searchNew);
    origin = origin.replace(
      'if (localB || localT || localY || localQ || localM) local = (localB || []).concat(localT || []).concat(localY || []).concat(localQ || []).concat(localM || []);',
      'if (localB || localT || localY || localQ || localM || localR) local = (localB || []).concat(localT || []).concat(localY || []).concat(localQ || []).concat(localM || []).concat(localR || []);'
    );
    origin = origin.replace(
      '+ (localM ? ((localB || localT || localY || localQ) ? "+imgo" : "imgo") : "") + (remote ?',
      '+ (localM ? ((localB || localT || localY || localQ) ? "+imgo" : "imgo") : "") + (localR ? ((localB || localT || localY || localQ || localM) ? "+renren" : "renren") : "") + (remote ?'
    );
    origin = origin.replace(
      'else if (localEp.indexOf("mg:") === 0) { src = mango; localEp = localEp.slice(3); srcName = "芒果"; }',
      'else if (localEp.indexOf("mg:") === 0) { src = mango; localEp = localEp.slice(3); srcName = "芒果"; }\nelse if (localEp.indexOf("rr:") === 0) { src = { getComments: renrenGetComments }; localEp = localEp.slice(3); srcName = "人人视频"; }'
    );
    if (origin.indexOf('srcName = "人人视频"') < 0) { log("人人视频弹幕路由注入失败"); $done({}); return; }
    // 在统一搜索输出口标注平台：同时覆盖实时搜索与 Redis 缓存命中。
    var emitAnchor = "function emitSearch(animes, sourceName, light) {";
    var emitInject = emitAnchor + "\\nvar sourceLabels = {bilibili:\\"哔哩哔哩\\",tencent:\\"腾讯视频\\",youku:\\"优酷\\",iqiyi:\\"爱奇艺\\",mango:\\"芒果TV\\",renren:\\"人人视频\\"}; animes = (animes || []).map(function(item){ if(!item || !item.__local) return item; var label=sourceLabels[String(item.source || \\"\\").toLowerCase()]; if(!label) return item; var copy={}; for(var key in item) copy[key]=item[key]; copy.animeTitle=String(copy.animeTitle || \\"\\").replace(/【弹幕源：[^】]*】/g, \\"\\").trim()+\\"【弹幕源：\\"+label+\\"】\\"; return copy; });";
    if (origin.indexOf(emitAnchor) < 0) { log("搜索结果出口不匹配，停止注入"); $done({}); return; }
    origin = origin.replace(emitAnchor, emitInject);
    log("适配层、人人视频模块与上游脚本加载完成，开始处理请求");
    eval(String(adapterResponse.body || "") + "\n" + origin);
  } catch (error) {
    log("执行异常: " + (error && error.message ? error.message : error));
    $done({});
  }
})();
