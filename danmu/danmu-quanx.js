/**
 * 弹幕本地优先 · Quantumult X 入口
 * 加载兼容层与上游业务脚本，并将 Loon 的 response 包装转换为 QX echo-response 格式。
 */
(async function () {
  function log(message) { console.log("[本地弹幕] " + message); }
  try {
    var adapterUrl = "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/adapter.js";
    var originUrl = "https://raw.githubusercontent.com/buyikun/myown/main/Plugin/Loon/Danmu/danmu.js";

    var adapterResponse = await $task.fetch({ url: adapterUrl });
    if (!adapterResponse || adapterResponse.statusCode !== 200) {
      log("适配层下载失败，HTTP " + (adapterResponse && adapterResponse.statusCode));
      $done({});
      return;
    }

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
      'var local = null;\\nif (localB || localT || localY || localQ || localM) local = (localB || []).concat(localT || []).concat(localY || []).concat(localQ || []).concat(localM || []);',
      'var local = null;\\nif (localB || localT || localY || localQ || localM) local = (localB || []).concat(localQ || []).concat(localT || []).concat(localY || []).concat(localM || []);'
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

    log("适配层与上游脚本加载完成，开始处理请求");
    eval(String(adapterResponse.body || "") + "\n" + origin);
  } catch (error) {
    log("执行异常: " + (error && error.message ? error.message : error));
    $done({});
  }
})();
