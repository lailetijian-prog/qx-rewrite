// Loon compatibility shim for Quantumult X scripts (added 2026-12-24)
if (typeof $prefs === "undefined") { var $prefs = { valueForKey: function(k){ return $persistentStore.read(k); }, setValueForKey: function(v,k){ return $persistentStore.write(v,k); }, removeValueForKey: function(k){ return $persistentStore.write(null,k); } }; }
if (typeof $notify === "undefined") { var $notify = function(t,s,b){ $notification.post(t||"",s||"",b||""); }; }
if (typeof $task === "undefined") { var $task = { fetch: function(o){ return new Promise(function(resolve,reject){ var m=(o.method||"GET").toLowerCase(); var cb=function(err,resp,data){ if(err) reject(err); else resolve({statusCode:resp.status,headers:resp.headers,body:data}); }; if($httpClient[m]) $httpClient[m](o,cb); else $httpClient.get(o,cb); }); } }; }
if (typeof $response !== "undefined" && $response && typeof $response.bodyBytes === "undefined" && $response.body && typeof $response.body !== "string") { try { $response.bodyBytes = $response.body; } catch(e) {} }
// bilibili 每日硬币（圈X修复版 v2）
// 抓取: 打开哔哩哔哩 App 任意页面 / Safari 登录 m.bilibili.com 后刷新
// 任务: 每天跑一次查硬币余额（登录本身触发每日硬币）
const KEY = "cookie_bilibili";
function notify(t, s, b) { if (typeof $notify !== "undefined") $notify(t, s, b); console.log(t + " " + s + " " + b); }

if (typeof $request !== "undefined") {
  const h = $request.headers || {};
  const cookie = h["Cookie"] || h["cookie"] || "";
  const m = cookie.match(/DedeUserID=\d+/);
  if (m && /SESSDATA=/.test(cookie)) {
    $prefs.setValueForKey(cookie, KEY);
    notify("💰bilibiliCoins v2", "🍪Cookie写入成功 🎉", m[0]);
  }
  $done({});
} else {
  const cookie = $prefs.valueForKey(KEY);
  if (!cookie) { notify("💰bilibiliCoins v2", "⚠️当前缺少Cookie", "打开哔哩哔哩App或登录m.bilibili.com抓取"); $done(); }
  else {
    $task.fetch({
      url: "https://api.bilibili.com/x/web-interface/nav",
      method: "GET",
      headers: { "Cookie": cookie, "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Referer": "https://www.bilibili.com/" }
    }).then(resp => {
      try {
        const d = JSON.parse(resp.body);
        if (d.code === 0 && d.data && d.data.isLogin) {
          notify("💰bilibiliCoins v2", "🎉" + d.data.uname + ", 你硬币有了", "💰硬币余额 " + d.data.money);
        } else {
          notify("💰bilibiliCoins v2", "❌Cookie已失效", "code=" + d.code + " " + (d.message || "") + "，重新打开App抓取");
        }
      } catch (e) { notify("💰bilibiliCoins v2", "❌访问失败", String(e)); }
      $done();
    }, err => { notify("💰bilibiliCoins v2", "❌网络失败", String(err && err.error || err)); $done(); });
  }
}
