// 九号出行自动签到 Quantumult X 版 v1-qx
// 原 Loon 脚本 v2 转换：接口 cn-cbu-gateway.ninebot.cn/app-api/api/user-sign/v2/*
// 抓取：打开九号出行 App 签到页，保存整套请求头；任务：每天 08:05 用保存的请求头签到
// 注意：原接口 body 为加密字段 a，原脚本签到/查询发 {}，服务端若校验加密 body 会失败，需看日志
const KEY_HEADERS = "ninebot_headers";
const BASE = "https://cn-cbu-gateway.ninebot.cn/app-api/api/user-sign/v2";
console.log("[ninebot] v1-qx");

function notify(t, s, b) { $notify(t, s || "", b || ""); }

if (typeof $request !== "undefined" && $request && $request.headers) {
  if ($request.url.indexOf("user-sign") !== -1) {
    const h = {};
    for (const k in $request.headers) {
      const lk = k.toLowerCase();
      if (lk === "content-length" || lk === "host" || lk === "accept-encoding") continue;
      h[k] = $request.headers[k];
    }
    const old = $prefs.valueForKey(KEY_HEADERS);
    const now = JSON.stringify(h);
    $prefs.setValueForKey(now, KEY_HEADERS);
    if (old !== now) notify("九号出行签到", "令牌已保存", "之后每天 08:05 自动签到。");
  }
  $done({});
} else {
  const saved = $prefs.valueForKey(KEY_HEADERS);
  if (!saved) {
    notify("九号出行签到", "还没有令牌", "请先打开九号出行 App 的签到页面一次。");
    $done();
  } else {
    let headers = {};
    try { headers = JSON.parse(saved); } catch (e) {}
    headers["content-type"] = "application/json";

    function call(path) {
      return $task.fetch({ url: BASE + path, method: "POST", headers: headers, body: "{}" })
        .then(function (r) {
          console.log("[ninebot] " + path + " -> " + r.statusCode + " " + String(r.body || "").slice(0, 300));
          return r;
        });
    }

    call("/my-page/status").then(function (r) {
      let json = null;
      try { json = JSON.parse(r.body); } catch (e) {}
      if (!json || json.code !== 0) {
        notify("九号出行签到", "状态查询失败", (json && (json.msg || json.code)) || ("HTTP " + r.statusCode + "，详情见脚本日志"));
        return $done();
      }
      const d = json.data || {};
      const days = d.consecutiveDays || d.signDays || 0;
      const doneToday = d.currentSignStatus === 1 || d.todaySigned === true || d.isSign === 1;
      if (doneToday) {
        notify("九号出行签到", "今日已签到", days ? "已连续签到 " + days + " 天" : "");
        return $done();
      }
      return call("/sign").then(function (r2) {
        let j2 = null;
        try { j2 = JSON.parse(r2.body); } catch (e) {}
        if (j2 && j2.code === 0) {
          notify("九号出行签到", "签到成功", days ? "已连续签到 " + (days + 1) + " 天" : "");
        } else {
          notify("九号出行签到", "签到失败", (j2 && (j2.msg || j2.code)) || ("HTTP " + r2.statusCode + "，详情见脚本日志"));
        }
        $done();
      });
    }).catch(function (e) {
      console.log("[ninebot] error " + String(e));
      notify("九号出行签到", "请求失败", String(e));
      $done();
    });
  }
}
