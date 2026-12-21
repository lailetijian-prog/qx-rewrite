// 淘宝淘金币签到 QX版 v2：首次手动签存请求，每天 8:40 重放
console.log("[taobao-coin] v2");
var KEY = "taobao_coin_sign_req";
if (typeof $request !== "undefined" && $request && $request.url) {
  try { console.log("[taobao-coin] capture " + $request.url.split("?")[0]); } catch (e) {}
  var h = {}; var src = $request.headers || {};
  Object.keys(src).forEach(function (k) { if (k[0] !== ":") h[k] = src[k]; });
  var val = JSON.stringify({ url: $request.url, headers: h });
  if ($prefs.valueForKey(KEY) !== val) {
    $prefs.setValueForKey(val, KEY);
    $notify("淘宝签到", "请求已保存", "每天 8:40 自动签到");
  }
  $done({});
} else {
  var raw = $prefs.valueForKey(KEY);
  if (!raw) { $notify("淘宝签到", "还没存请求", "先手动签一次"); $done(); }
  else {
    var r = JSON.parse(raw);
    $task.fetch({ url: r.url, method: "GET", headers: r.headers }).then(function (resp) {
      $notify("淘宝签到", "完成 " + resp.statusCode, String(resp.body || "").slice(0, 120));
      $done();
    }, function (e) {
      $notify("淘宝签到", "失败", String(e && e.error || e));
      $done();
    });
  }
}
