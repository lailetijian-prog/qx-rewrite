/*
 * B站分享请求诊断脚本（Quantumult X）
 * 仅记录官方分享完成接口的必要诊断字段，不修改请求、不自动分享。
 * 不记录 Cookie、Authorization、access_key、SESSDATA、bili_jct 等凭证。
 */

function log(message) {
  console.log("[B站分享诊断] " + message);
}

function decodeForm(body) {
  const out = {};
  String(body || "").split("&").forEach(function (part) {
    if (!part) return;
    const index = part.indexOf("=");
    const key = index >= 0 ? part.slice(0, index) : part;
    const value = index >= 0 ? part.slice(index + 1) : "";
    try {
      out[decodeURIComponent(key.replace(/\+/g, " "))] =
        decodeURIComponent(value.replace(/\+/g, " "));
    } catch (_) {
      out[key] = value;
    }
  });
  return out;
}

if (typeof $response !== "undefined" && $response) {
  // 响应阶段：只记录状态码和服务端业务结果
  const status = $response.statusCode || "unknown";
  let result = "响应体为空或非 JSON";
  try {
    const json = JSON.parse($response.body || "{}");
    result = JSON.stringify({
      code: json.code,
      message: json.message,
      toast: json.data && json.data.toast,
      aid: json.data && json.data.aid
    });
  } catch (_) {
    result = String($response.body || "").slice(0, 300);
  }
  log("响应 status=" + status + " result=" + result);
  $done($response.body);
} else {
  // 请求阶段：仅记录分享参数，不输出任何请求头或 Cookie
  const params = decodeForm($request.body || "");
  log("请求 method=" + ($request.method || "unknown"));
  log("请求 URL=" + String($request.url || "").split("?")[0]);
  log("参数 aid=" + (params.aid || "(缺失)"));
  log("参数 share_channel=" + (params.share_channel || "(缺失)"));
  log("参数 share_trace_id=" + (params.share_trace_id ? "存在" : "缺失"));
  log("参数 from=" + (params.from || "(缺失)"));
  log("原始请求体长度=" + String($request.body || "").length);
  $done($request.body || "");
}
