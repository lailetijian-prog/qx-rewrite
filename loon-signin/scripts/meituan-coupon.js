// Loon compatibility shim for Quantumult X scripts (added 2026-12-24)
if (typeof $prefs === "undefined") { var $prefs = { valueForKey: function(k){ return $persistentStore.read(k); }, setValueForKey: function(v,k){ return $persistentStore.write(v,k); }, removeValueForKey: function(k){ return $persistentStore.write(null,k); } }; }
if (typeof $notify === "undefined") { var $notify = function(t,s,b){ $notification.post(t||"",s||"",b||""); }; }
if (typeof $task === "undefined") { var $task = { fetch: function(o){ return new Promise(function(resolve,reject){ var m=(o.method||"GET").toLowerCase(); var cb=function(err,resp,data){ if(err) reject(err); else resolve({statusCode:resp.status,headers:resp.headers,body:data}); }; if($httpClient[m]) $httpClient[m](o,cb); else $httpClient.get(o,cb); }); } }; }
// 美团每日领券 QX版 v1：首次手动领存请求，每天 8:30 重放
console.log("[meituan-coupon] v1");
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
  if (!raw) { $notify("美团领券", "还没存请求", "先手动领一次"); $done(); }
  else {
    var r = JSON.parse(raw);
    $task.fetch({ url: r.url, method: "POST", headers: r.headers, body: r.body }).then(function (resp) {
      $notify("美团领券", "完成 " + resp.statusCode, String(resp.body || "").slice(0, 120));
      $done();
    }, function (e) {
      $notify("美团领券", "失败", String(e && e.error || e));
      $done();
    });
  }
}
