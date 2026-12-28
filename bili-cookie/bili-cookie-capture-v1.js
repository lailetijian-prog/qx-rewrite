/* B站 Cookie 抓取 v1：抓到后直接写入 danmu-qx 设置，日志只显示状态不露值。
 * Safari 打开 bilibili.com（已登录）触发 nav 接口即可。
 */
console.log("[bili-cookie] v1 capture");
var KEY = "danmu-qx:env-overrides";
function header(name) {
  var h = ($request && $request.headers) || {};
  for (var k in h) if (k.toLowerCase() === name) return h[k];
  return "";
}
function readOv() {
  try { var raw = $prefs.valueForKey(KEY); if (raw) { var o = JSON.parse(raw); if (o && typeof o === "object") return o; } } catch (e) {}
  return {};
}
try {
  var cookie = (header("cookie") || "").trim();
  var keys = cookie.split(";").map(function(s){ return s.split("=")[0].trim(); }).filter(Boolean);
  var has = keys.indexOf("SESSDATA") >= 0;
  console.log("[bili-cookie] v1 keys=" + keys.join(",") + " len=" + cookie.length + " sessdata=" + (has ? "yes" : "no"));
  if (cookie && has) {
    var ov = readOv();
    if (ov.BILIBILI_COOKIE !== cookie) {
      ov.BILIBILI_COOKIE = cookie;
      $prefs.setValueForKey(JSON.stringify(ov), KEY);
      $prefs.setValueForKey(JSON.stringify({updated: Date.now(), keys: keys, len: cookie.length}), "bili-cookie:status");
      console.log("[bili-cookie] v1 saved-to-danmu-qx");
      $notify("B站 Cookie", "✅ 已抓取并填入弹幕设置", "共 " + keys.length + " 项，长度 " + cookie.length + "（日志不显示值）");
    } else {
      console.log("[bili-cookie] v1 unchanged");
    }
  }
} catch (e) { console.log("[bili-cookie] v1 error " + e); }
$done({});
