/**
 * 弹幕本地优先 · QuanX 入口
 * 1) 加载本仓库适配层 2) 加载 buyikun 原版逻辑 3) 合并执行
 */
(async function () {
  function log(m) { console.log("[本地弹幕] " + m); }
  try {
    var adapterUrl = "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/adapter.js";
    var originUrl = "https://raw.githubusercontent.com/buyikun/myown/main/Plugin/Loon/Danmu/danmu.js";
    var a = await $task.fetch({ url: adapterUrl });
    if (!a || a.statusCode !== 200) { log("适配层加载失败 " + (a && a.statusCode)); $done({}); return; }
    var o = await $task.fetch({ url: originUrl });
    if (!o || o.statusCode !== 200) { log("原版脚本加载失败 " + (o && o.statusCode)); $done({}); return; }
    var origin = String(o.body || "").replace(
      /status:\s*200,(\s*headers:\s*\{\s*"Content-Type":\s*"application\/json)/,
      'status: "HTTP/1.1 200 OK",$1'
    );
    eval(String(a.body || "") + "\n" + origin);
  } catch (e) {
    log("执行失败: " + (e && e.message ? e.message : e));
    $done({});
  }
})();
