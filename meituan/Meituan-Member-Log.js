/**
 * 美团会员签到候选接口调试（Quantumult X）
 * 仅记录 reportUserEvent 的 JSON 请求/响应正文；不修改原始流量。
 * 敏感字段递归脱敏；非 JSON 正文不输出原文。
 */
(() => {
  const url = ($request && $request.url) || "";
  const method = ($request && $request.method) || "UNKNOWN";
  if (!/^https?:\/\/cube\.meituan\.com\/topcube\/api\/toc\/taskCenter\/reportUserEvent(?:\?|$)/i.test(url)) {
    if (typeof $response !== "undefined" && $response && typeof $response.body === "string") {
      $done($response.body);
    } else {
      $done(($request && $request.body) || "");
    }
    return;
  }

  const sensitive = /(token|cookie|authorization|password|passwd|mobile|phone|userid|user_id|deviceid|device_id|uuid|session|openid|unionid|credential|secret)/i;

  function scrub(value) {
    if (Array.isArray(value)) return value.map(scrub);
    if (value && typeof value === "object") {
      const out = {};
      Object.keys(value).forEach(key => {
        out[key] = sensitive.test(key) ? "[已脱敏]" : scrub(value[key]);
      });
      return out;
    }
    return value;
  }

  function safeBody(raw) {
    if (!raw) return "[空正文]";
    try {
      const parsed = JSON.parse(raw);
      return JSON.stringify(scrub(parsed)).slice(0, 6000);
    } catch (_) {
      return "[非 JSON 正文，长度 " + String(raw).length + "；为避免泄露隐私，未记录原文]";
    }
  }

  if (typeof $response !== "undefined" && $response && typeof $response.body === "string") {
    console.log("[美团签到候选接口][响应] HTTP " + ($response.statusCode || "未知") + " " + safeBody($response.body));
    $done($response.body);
  } else {
    const body = ($request && $request.body) || "";
    console.log("[美团签到候选接口][请求] " + method + " " + safeBody(body));
    $done(body);
  }
})();
