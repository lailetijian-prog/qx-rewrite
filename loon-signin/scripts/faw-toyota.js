// Loon compatibility shim for Quantumult X scripts (added 2026-12-24)
if (typeof $prefs === "undefined") { var $prefs = { valueForKey: function(k){ return $persistentStore.read(k); }, setValueForKey: function(v,k){ return $persistentStore.write(v,k); }, removeValueForKey: function(k){ return $persistentStore.write(null,k); } }; }
if (typeof $notify === "undefined") { var $notify = function(t,s,b){ $notification.post(t||"",s||"",b||""); }; }
if (typeof $task === "undefined") { var $task = { fetch: function(o){ return new Promise(function(resolve,reject){ var m=(o.method||"GET").toLowerCase(); var cb=function(err,resp,data){ if(err) reject(err); else resolve({statusCode:resp.status,headers:resp.headers,body:data}); }; if($httpClient[m]) $httpClient[m](o,cb); else $httpClient.get(o,cb); }); } }; }
// 一汽丰田丰享汇签到 Quantumult X 版 v1-qx
// 抓取：打开丰享汇微信小程序自动保存凭证；任务：每天 8 点签到
const KEY = "faw_toyota_fxh_credentials_v1";
const BASE = "https://fxh.ftms.com.cn";
console.log("[faw-toyota] v1-qx");

function header(headers, name) {
  if (!headers) return "";
  const k = Object.keys(headers).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? String(headers[k]).trim() : "";
}
function load() {
  try { return JSON.parse($prefs.valueForKey(KEY) || "{}"); } catch (e) { return {}; }
}

if (typeof $request !== "undefined" && $request && $request.headers) {
  const auth = header($request.headers, "Authorization");
  const session = header($request.headers, "sessionKey");
  const token = auth || session;
  if (token) {
    const prev = load();
    const next = {
      authorization: auth || prev.authorization || token,
      sessionKey: session || prev.sessionKey || auth || token,
      userAgent: header($request.headers, "User-Agent") || prev.userAgent || "",
      referer: header($request.headers, "Referer") || prev.referer || "",
    };
    const changed = prev.authorization !== next.authorization;
    $prefs.setValueForKey(JSON.stringify(next), KEY);
    if (changed) $notify("一汽丰田签到", "Token 抓取成功", "已保存凭证，每天 8 点自动签到");
  }
  $done({});
} else {
  const creds = load();
  if (!creds.authorization) {
    $notify("一汽丰田签到", "缺少 Token", "请打开丰享汇微信小程序抓取凭证");
    $done();
  } else {
    const headers = {
      "Content-Type": "application/json",
      Authorization: creds.authorization,
      sessionKey: creds.sessionKey || creds.authorization,
      "User-Agent": creds.userAgent || "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 MicroMessenger/8.0.48",
      Referer: creds.referer || "https://servicewechat.com/wxdc0171c19d8ff575/0/page-frame.html",
    };
    const points = () => $task.fetch({ url: BASE + "/fxh-bff/app/membership/pointsSum", method: "GET", headers })
      .then((r) => { try { const j = JSON.parse(r.body); return j.data && j.data.FTMSPoints; } catch (e) { return null; } })
      .catch(() => null);
    $task.fetch({ url: BASE + "/fxh-bff/app/membership/signIn", method: "POST", headers, body: "{}" })
      .then(async (r) => {
        let j = null;
        try { j = JSON.parse(r.body); } catch (e) {}
        if (r.statusCode === 401 || r.statusCode === 403) {
          $notify("一汽丰田签到", "Token 已失效", "请重新打开丰享汇小程序刷新凭证");
        } else if (j && (j.success === true || Number(j.code) === 200)) {
          const pts = await points();
          const suffix = pts != null ? "，厂家积分 " + pts : "";
          if (j.data && j.data.reachLimitTimes) {
            $notify("一汽丰田签到", "今日已签到", "今日已签到" + suffix);
          } else {
            const reward = j.data && j.data.point ? "+" + j.data.point + " 积分" : "签到成功";
            $notify("一汽丰田签到", "签到成功", reward + suffix);
          }
        } else {
          $notify("一汽丰田签到", "签到失败", "HTTP " + r.statusCode + " " + String(r.body || "").slice(0, 120));
        }
        $done();
      })
      .catch((e) => { $notify("一汽丰田签到", "请求失败", String(e)); $done(); });
  }
}
