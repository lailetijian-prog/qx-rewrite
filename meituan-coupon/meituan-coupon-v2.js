// 美团每日领券 QX版 v1：首次手动领存请求，每天 8:30 重放
console.log("[meituan-coupon] v2");
// [arg] 通知开关（面板 #notify=）：抓取时写入 $prefs "meituan_coupon_notify"，定时任务读它决定是否弹通知；默认开，抓取成功通知不受影响
var __isCapture = (typeof $request !== "undefined" && $request && $request.url);
var __notifyOn = (function () {
  try {
    if (__isCapture && typeof $argument === "string" && typeof $prefs !== "undefined") {
      var m = $argument.match(/(?:^|&)notify=(true|false)(?:&|$)/);
      if (m) $prefs.setValueForKey(m[1], "meituan_coupon_notify");
    }
    return typeof $prefs === "undefined" || $prefs.valueForKey("meituan_coupon_notify") !== "false";
  } catch (e) { return true; }
})();
var __taskNotify = function (t, s, b, o) { if (__notifyOn) $notify(t, s, b, o); else console.log("[notify-off] " + [t, s, b].filter(Boolean).join(" ")); };
var KEY = "meituan_coupon_req";
if (typeof $request !== "undefined" && $request && $request.url) {
  var h = {}; var src = $request.headers || {};
  Object.keys(src).forEach(function (k) { if (k[0] !== ":") h[k] = src[k]; });
  var val = JSON.stringify({ url: $request.url, headers: h, body: $request.body || "" });
  if ($prefs.valueForKey(KEY) !== val) {
    $prefs.setValueForKey(val, KEY);
    $notify("美团领券", "请求已保存", "每天 8:30 自动领券");
  }
  $done({});
} else {
  var raw = $prefs.valueForKey(KEY);
  if (!raw) { __taskNotify("美团领券", "还没存请求", "先手动领一次"); $done(); }
  else {
    var r = JSON.parse(raw);
    $task.fetch({ url: r.url, method: "POST", headers: r.headers, body: r.body }).then(function (resp) {
      __taskNotify("美团领券", "完成 " + resp.statusCode, String(resp.body || "").slice(0, 120));
      $done();
    }, function (e) {
      __taskNotify("美团领券", "失败", String(e && e.error || e));
      $done();
    });
  }
}
