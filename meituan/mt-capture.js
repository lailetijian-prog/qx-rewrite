// 美团会员成长值签到 · 抓取（Quantumult X）
// 打开美团会员页时自动保存任务中心请求模板，供 mt-sign.js 每日重放。
// 只存到本机 $prefs，不外发。手动签到一次可抓到 reportUserEvent 模板。
(function () {
  var TAG = "[美团签到 v1]";
  try {
    var url = ($request && $request.url) || "";
    var isTask = url.indexOf("/taskCenter/getUserTaskByScene") >= 0;
    var isReport = url.indexOf("/taskCenter/reportUserEvent") >= 0;
    if (!isTask && !isReport) { $done({}); return; }

    var body = $request.body || "";
    if (!body) { $done({}); return; }

    // 清掉重放时会冲突的头，其余（含 Cookie/签名类）原样保留
    var headers = {};
    var raw = $request.headers || {};
    Object.keys(raw).forEach(function (k) {
      var lk = k.toLowerCase();
      if (lk === "host" || lk === "content-length" || lk === "connection" ||
          lk === "accept-encoding" || lk === "content-encoding") return;
      headers[k] = raw[k];
    });
    var headersStr = JSON.stringify(headers);

    var bodyKey = isTask ? "mt_task_body" : "mt_report_body";
    var headKey = isTask ? "mt_task_headers" : "mt_report_headers";
    var urlKey = isTask ? "mt_task_url" : "mt_report_url";
    var label = isTask ? "任务列表" : "签到上报";

    var changed = $prefs.valueForKey(bodyKey) !== body ||
                  $prefs.valueForKey(headKey) !== headersStr;
    if (changed) {
      var first = !$prefs.valueForKey(bodyKey);
      $prefs.setValueForKey(body, bodyKey);
      $prefs.setValueForKey(headersStr, headKey);
      $prefs.setValueForKey(url, urlKey);
      console.log(TAG + " 已抓取" + label + "模板" + (first ? "" : "（已更新）"));
      if (first) {
        $notify("美团签到", label + "模板抓取成功",
          isTask ? "再手动签到一次抓上报模板，即可开自动签到" : "自动签到模板已齐，可以开定时任务了");
      }
    }
  } catch (e) {
    console.log(TAG + " 抓取异常: " + e);
  }
  $done({});
})();
