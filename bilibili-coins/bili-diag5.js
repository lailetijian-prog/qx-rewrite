// bilibili 硬币诊断日志 v5（只记录状态，不输出 Cookie 内容）
const KEY = "cookie_bilibili";
function log(s) { console.log("[bili-diag v5] " + s); }
function notify(s, b) { if (typeof $notify !== "undefined") $notify("🔍B站诊断 v5", s, b); log(s + " " + b); }

if (typeof $request !== "undefined") {
  const h = $request.headers || {};
  const cookie = h["Cookie"] || h["cookie"] || "";
  const hasSess = /SESSDATA=/.test(cookie);
  const hasUid = /DedeUserID=\d+/.test(cookie);
  log("抓取命中 nav, Cookie长度=" + cookie.length + " SESSDATA=" + hasSess + " DedeUserID=" + hasUid);
  if (hasSess && hasUid) {
    const changed = $prefs.valueForKey(KEY) !== cookie;
    if (changed) $prefs.setValueForKey(cookie, KEY);
    notify("🍪Cookie" + (changed ? "已更新" : "未变化"), "长度 " + cookie.length);
  } else {
    notify("⚠️Cookie不完整", "SESSDATA=" + hasSess + " DedeUserID=" + hasUid + " 长度=" + cookie.length);
  }
  $done({});
} else {
  const cookie = $prefs.valueForKey(KEY);
  if (!cookie) { notify("❌没有存到Cookie", "先 Safari 登录B站刷新页面抓取"); $done(); }
  else {
    log("任务模式, 已存Cookie长度=" + cookie.length);
    const headers = { "Cookie": cookie, "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Referer": "https://api.bilibili.com/x/space/myinfo" };
    $task.fetch({ url: "https://api.bilibili.com/x/web-interface/nav", method: "GET", headers })
    .then(resp => {
      log("nav HTTP=" + resp.statusCode + " body长度=" + (resp.body || "").length);
      let d = null; try { d = JSON.parse(resp.body); } catch (e) { log("nav JSON解析失败: " + resp.body.slice(0, 120)); }
      if (d) log("nav code=" + d.code + " message=" + d.message + " isLogin=" + (d.data && d.data.isLogin) + " money=" + (d.data && d.data.money));
      return $task.fetch({ url: "https://api.bilibili.com/x/member/web/exp/reward", method: "GET", headers });
    })
    .then(resp => {
      log("exp/reward(前) " + (resp.body || "").slice(0, 200));
      return $task.fetch({ url: "https://www.bilibili.com/", method: "GET", headers: Object.assign({}, headers, { "Referer": "https://www.bilibili.com/" }) });
    })
    .then(resp => {
      log("首页 HTTP=" + resp.statusCode + " body长度=" + (resp.body || "").length);
      return $task.fetch({ url: "https://space.bilibili.com/", method: "GET", headers });
    })
    .then(resp => {
      log("个人空间 HTTP=" + resp.statusCode + " body长度=" + (resp.body || "").length);
      return $task.fetch({ url: "https://api.bilibili.com/x/web-interface/nav", method: "GET", headers });
    })
    .then(resp => {
      let d = null; try { d = JSON.parse(resp.body); } catch (e) {}
      if (d) log("nav(后) isLogin=" + (d.data && d.data.isLogin) + " money=" + (d.data && d.data.money));
      return $task.fetch({ url: "https://api.bilibili.com/x/member/web/exp/reward", method: "GET", headers });
    })
    .then(resp => {
      log("exp/reward(后) " + (resp.body || "").slice(0, 200));
      notify("诊断完成", "把日志里 [bili-diag v5] 开头的行发我");
      $done();
    }, err => { notify("❌网络失败", String(err && err.error || err)); $done(); });
  }
}
