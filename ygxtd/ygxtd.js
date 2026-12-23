/**
 * 阳光天地自动签到（圈X版 v1-qx）
 * 上游: cmkachun/ygxtd zhima.js（Loon 版），适配 $task/$prefs/$notify，逻辑不变。
 * 抓取: 进入小程序「每日签到」或「积分明细」页，保存 Authorization 与签名头。
 * 任务: 每天 00:07 签到。注意签名/nonce/时间戳为抓取时原样重放，可能有时效，
 *       失效时重新进入小程序签到页刷新凭证。
 */

const isGetCookie = typeof $request !== "undefined" && $request && $request.headers;
console.log("[ygxtd] v1-qx " + (isGetCookie ? "capture" : "sign"));

if (isGetCookie) {
  const headers = $request.headers;
  const auth = headers["Authorization"] || headers["authorization"];
  const sign = headers["X-ZHIMA-SIGNATURE"] || headers["x-zhima-signature"];

  if (auth && sign) {
    const nonce = headers["X-ZHIMA-NONCE"] || headers["x-zhima-nonce"] || "";
    const time = headers["X-ZHIMA-TIMESTAMP"] || headers["x-zhima-timestamp"] || "";
    const oldAuth = $prefs.valueForKey("ygxtd_auth");
    if (auth !== oldAuth) {
      $prefs.setValueForKey(auth, "ygxtd_auth");
      $prefs.setValueForKey(sign, "ygxtd_sign");
      $prefs.setValueForKey(nonce, "ygxtd_nonce");
      $prefs.setValueForKey(time, "ygxtd_time");
      $notify("阳光天地", "✅ 凭证更新成功", "已捕获最新签名，每日 00:07 将执行自动签到");
      console.log("[ygxtd] 抓取成功");
    }
  }
  $done({});
} else {
  const auth = $prefs.valueForKey("ygxtd_auth");
  const sign = $prefs.valueForKey("ygxtd_sign");
  const nonce = $prefs.valueForKey("ygxtd_nonce") || "";
  const time = $prefs.valueForKey("ygxtd_time") || "";

  if (!auth || !sign) {
    $notify("阳光天地", "❌ 签到失败", "本地缺失凭证，请先手动进入小程序签到页");
    $done();
  } else {
    $task.fetch({
      url: "https://a.china-smartech.com/restful/mall/2407/checkInRecord",
      method: "POST",
      headers: {
        "Authorization": auth,
        "X-ZHIMA-SIGNATURE": sign,
        "X-ZHIMA-NONCE": nonce,
        "X-ZHIMA-TIMESTAMP": time,
        "X-ZHIMA-VERSION": "V2.4.16",
        "X-ZHIMA-URL": "restful%2Fmall%2F2407%2FcheckInRecord",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.68(0x18004426) NetType/WIFI Language/zh_CN",
        "Referer": "https://servicewechat.com/wxa085ef8c613ab410/176/page-frame.html"
      },
      body: JSON.stringify({ latitude: 0, longitude: 0 })
    }).then((resp) => {
      console.log("[ygxtd] checkInRecord -> " + resp.statusCode + " " + String(resp.body || "").slice(0, 300));
      try {
        const res = JSON.parse(resp.body);
        if (res.code === 200) {
          $notify("阳光天地", "🎉 签到成功", "积分已自动发放");
        } else {
          $notify("阳光天地", "ℹ️ 任务状态", res.msg || "今日已签到");
        }
      } catch (e) {
        $notify("阳光天地", "❌ 响应解析错误", "返回内容异常，详情见脚本日志");
      }
      $done();
    }, (err) => {
      $notify("阳光天地", "❌ 网络异常", String((err && err.error) || err || ""));
      $done();
    });
  }
}
