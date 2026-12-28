// bilibili Cookie 抓取 v3（基于 bilibiliCoins v2 改日志显示）
// 抓取: 打开哔哩哔哩 App 任意页面 / Safari 登录 m.bilibili.com 后刷新
// 日志只显示状态（键名/长度/是否有效），不显示 Cookie 值；
// 抓到后同时写入 danmu-qx 设置 BILIBILI_COOKIE，不用手动填。
console.log("[bili-cookie] v3 start");
const KEY = "cookie_bilibili";
const DANMU_KEY = "danmu-qx:env-overrides";
function keysOf(cookie){ return cookie.split(";").map(s=>s.split("=")[0].trim()).filter(Boolean); }
function readOv(){ try{ const raw=$prefs.valueForKey(DANMU_KEY); if(raw){ const o=JSON.parse(raw); if(o&&typeof o==="object") return o; } }catch(e){} return {}; }
if (typeof $request !== "undefined") {
  const h = $request.headers || {};
  let cookie = "";
  for (const k in h) if (k.toLowerCase() === "cookie") cookie = h[k];
  cookie = (cookie || "").trim();
  const keys = keysOf(cookie);
  const has = keys.indexOf("SESSDATA") >= 0 && /DedeUserID=\d+/.test(cookie);
  console.log("[bili-cookie] v3 capture keys=" + keys.join(",") + " len=" + cookie.length + " sessdata=" + (has ? "yes" : "no"));
  if (cookie && has) {
    const old = $prefs.valueForKey(KEY);
    if (old !== cookie) {
      $prefs.setValueForKey(cookie, KEY);
      const ov = readOv(); ov.BILIBILI_COOKIE = cookie;
      $prefs.setValueForKey(JSON.stringify(ov), DANMU_KEY);
      $prefs.setValueForKey(JSON.stringify({updated: Date.now(), keys: keys, len: cookie.length}), "bili-cookie:status");
      console.log("[bili-cookie] v3 saved cookie_bilibili + danmu-qx");
      $notify("B站 Cookie", "✅ 已抓取并填入弹幕设置", keys.length + " 项，长度 " + cookie.length + "（日志不显示值）");
    } else {
      console.log("[bili-cookie] v3 unchanged");
    }
  }
  $done({});
} else {
  const cookie = ($prefs.valueForKey(KEY) || "").trim();
  const keys = cookie ? keysOf(cookie) : [];
  let updated = "";
  try { const st = JSON.parse($prefs.valueForKey("bili-cookie:status") || "{}"); if (st.updated) updated = new Date(st.updated).toLocaleString(); } catch(e){}
  console.log("[bili-cookie] v3 check stored=" + (cookie ? "yes" : "no") + " keys=" + keys.join(",") + " len=" + cookie.length + (updated ? " updated=" + updated : ""));
  if (!cookie) { $notify("B站 Cookie", "❌ 还没抓到", "打开哔哩哔哩App或登录m.bilibili.com抓取"); $done(); }
  else {
    $task.fetch({ url: "https://api.bilibili.com/x/web-interface/nav", method: "GET",
      headers: { "Cookie": cookie, "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Referer": "https://www.bilibili.com/" }
    }).then(resp => {
      let code = "?", isLogin = false, money = "";
      try { const d = JSON.parse(resp.body); code = d.code; isLogin = !!(d.data && d.data.isLogin); if (isLogin) money = d.data.money; } catch(e){}
      console.log("[bili-cookie] v3 nav code=" + code + " isLogin=" + isLogin + (money !== "" ? " money=" + money : ""));
      $notify("B站 Cookie", isLogin ? "✅ 有效，已填入弹幕设置" : "⚠️ 已存但登录态无效", keys.length + " 项，长度 " + cookie.length + (updated ? "，抓取于 " + updated : ""));
      $done();
    }, err => { console.log("[bili-cookie] v3 nav fetch error"); $notify("B站 Cookie", "⚠️ 已存，验证请求失败", keys.length + " 项，长度 " + cookie.length); $done(); });
  }
}
