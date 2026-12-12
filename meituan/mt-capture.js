// 美团会员成长值签到 · 抓取（Quantumult X，多账号）
// 打开美团会员页时按 userId 保存任务中心请求模板，供 mt-sign.js 每日重放。
// 只存到本机 $prefs（mt_accounts），不外发。手动签到一次可抓到 reportUserEvent 模板。
(function () {
  var TAG = "[美团签到 v2]";
  function parseJSON(s, fb) { try { return JSON.parse(s); } catch (e) { return fb; } }
  function mask(uid) { uid = String(uid); return "账号…" + uid.slice(-4); }
  function loadAccounts() {
    var acc = parseJSON($prefs.valueForKey("mt_accounts") || "{}", {});
    if (!acc || typeof acc !== "object" || Array.isArray(acc)) acc = {};
    // 迁移 v1 单账号模板
    var oldBody = $prefs.valueForKey("mt_task_body");
    if (oldBody) {
      var oldObj = parseJSON(oldBody, {});
      var uid = oldObj && oldObj.userId;
      if (uid && !acc[uid]) {
        acc[uid] = {
          task_body: oldBody,
          task_headers: $prefs.valueForKey("mt_task_headers") || "{}",
          task_url: $prefs.valueForKey("mt_task_url") || "",
          report_body: $prefs.valueForKey("mt_report_body") || "",
          report_headers: $prefs.valueForKey("mt_report_headers") || "{}",
          report_url: $prefs.valueForKey("mt_report_url") || "",
          updated: Date.now()
        };
        $prefs.setValueForKey(JSON.stringify(acc), "mt_accounts");
        console.log(TAG + " 已迁移旧模板到 " + mask(uid));
      }
    }
    return acc;
  }
  try {
    var url = ($request && $request.url) || "";
    var isTask = url.indexOf("/taskCenter/getUserTaskByScene") >= 0;
    var isReport = url.indexOf("/taskCenter/reportUserEvent") >= 0;
    if (!isTask && !isReport) { $done({}); return; }
    var body = $request.body || "";
    if (!body) { $done({}); return; }
    var obj = parseJSON(body, {});
    var uid = obj && (obj.userId || obj.user_id);
    if (!uid) { console.log(TAG + " 请求里没找到 userId，跳过"); $done({}); return; }
    uid = String(uid);

    var headers = {};
    var raw = $request.headers || {};
    Object.keys(raw).forEach(function (k) {
      var lk = k.toLowerCase();
      if (lk === "host" || lk === "content-length" || lk === "connection" ||
          lk === "accept-encoding" || lk === "content-encoding") return;
      headers[k] = raw[k];
    });
    var headersStr = JSON.stringify(headers);

    var acc = loadAccounts();
    var a = acc[uid] || {};
    var bodyField = isTask ? "task_body" : "report_body";
    var headField = isTask ? "task_headers" : "report_headers";
    var urlField = isTask ? "task_url" : "report_url";
    var label = isTask ? "任务列表" : "签到上报";
    var changed = a[bodyField] !== body || a[headField] !== headersStr;
    if (changed) {
      var first = !a[bodyField];
      a[bodyField] = body;
      a[headField] = headersStr;
      a[urlField] = url;
      a.updated = Date.now();
      acc[uid] = a;
      $prefs.setValueForKey(JSON.stringify(acc), "mt_accounts");
      console.log(TAG + " " + mask(uid) + " 已抓取" + label + "模板" + (first ? "" : "（已更新）") +
        "，共 " + Object.keys(acc).length + " 个账号");
      if (first) {
        $notify("美团签到", mask(uid) + " " + label + "模板抓取成功",
          isTask ? "再手动签到一次抓上报模板，即可开自动签到" : "该账号自动签到模板已齐");
      }
    }
  } catch (e) {
    console.log(TAG + " 抓取异常: " + e);
  }
  $done({});
})();
