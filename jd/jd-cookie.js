// 京东 Cookie 抓取（QX）：打开京东 App 自动保存 pt_key/pt_pin
(function () {
  var headers = $request.headers || {};
  var cookie = headers.Cookie || headers.cookie || "";
  var ptKey = (cookie.match(/pt_key=([^;]+)/) || [])[1];
  var ptPin = (cookie.match(/pt_pin=([^;]+)/) || [])[1];
  if (ptKey && ptPin) {
    var value = "pt_key=" + ptKey + ";pt_pin=" + ptPin + ";";
    if ($prefs.valueForKey("CookieJD") !== value) {
      $prefs.setValueForKey(value, "CookieJD");
      $prefs.setValueForKey(value, "jd_cookie");
      $notify("京东 Cookie", "抓取成功", "pt_pin=" + decodeURIComponent(ptPin));
      console.log("[京东Cookie] 已保存 pt_pin=" + decodeURIComponent(ptPin));
    }
  }
  $done({});
})();
