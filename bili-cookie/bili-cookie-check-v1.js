/* B站 Cookie 状态检查 v1：手动跑，日志/通知只显示状态不露值。 */
console.log("[bili-cookie] v1 check");
var KEY = "danmu-qx:env-overrides";
function readOv() {
  try { var raw = $prefs.valueForKey(KEY); if (raw) { var o = JSON.parse(raw); if (o && typeof o === "object") return o; } } catch (e) {}
  return {};
}
var ov = readOv();
var cookie = (ov.BILIBILI_COOKIE || "").trim();
var keys = cookie ? cookie.split(";").map(function(s){ return s.split("=")[0].trim(); }).filter(Boolean) : [];
var status = "";
try { status = $prefs.valueForKey("bili-cookie:status") || ""; } catch (e) {}
var updated = "";
try { var st = JSON.parse(status); if (st.updated) updated = new Date(st.updated).toLocaleString(); } catch (e) {}
console.log("[bili-cookie] v1 stored=" + (cookie ? "yes" : "no") + " keys=" + keys.join(",") + " len=" + cookie.length + (updated ? " updated=" + updated : ""));
if (!cookie) {
  $notify("B站 Cookie", "❌ 还没抓到", "Safari 打开 bilibili.com 登录后刷新，再跑本任务");
  $done();
} else {
  $task.fetch({ url: "https://api.bilibili.com/x/web-interface/nav", headers: { "Cookie": cookie, "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15" } }).then(function(resp) {
    var isLogin = false, code = "?";
    try { var j = JSON.parse(resp.body); code = j.code; isLogin = !!(j.data && j.data.isLogin); } catch (e) {}
    console.log("[bili-cookie] v1 nav code=" + code + " isLogin=" + isLogin);
    $notify("B站 Cookie", isLogin ? "✅ 有效，已填入弹幕设置" : "⚠️ 已存但登录态无效", keys.length + " 项，长度 " + cookie.length + (updated ? "，抓取于 " + updated : ""));
    $done();
  }, function(err) {
    console.log("[bili-cookie] v1 nav fetch error");
    $notify("B站 Cookie", "⚠️ 已存，验证请求失败", keys.length + " 项，长度 " + cookie.length);
    $done();
  });
}
