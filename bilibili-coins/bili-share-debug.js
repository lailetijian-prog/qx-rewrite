/*
 * B站官方客户端请求诊断（Quantumult X）
 * 临时诊断 app.bilibili.com 的请求路径，定位真实分享接口。
 * 仅记录请求方法、URL路径、少量白名单参数及响应业务码。
 * 不记录请求头、Cookie、Authorization、access_key、SESSDATA 或原始响应体。
 */
function log(s) { console.log("[B站分享诊断] " + s); }
function decodeForm(body) {
  const out = {};
  String(body || "").split("&").forEach(function (part) {
    if (!part) return;
    const i = part.indexOf("=");
    const k = i >= 0 ? part.slice(0, i) : part;
    const v = i >= 0 ? part.slice(i + 1) : "";
    try {
      out[decodeURIComponent(k.replace(/\+/g, " "))] =
        decodeURIComponent(v.replace(/\+/g, " "));
    } catch (_) { out[k] = ""; }
  });
  return out;
}
function safePath(url) {
  return String(url || "").replace(/^https?:\/\/[^/]+/i, "").split("?")[0] || "/";
}
function safeQuery(url) {
  const s = String(url || "").split("?")[1] || "";
  const q = decodeForm(s.split("#")[0]);
  const allowed = ["aid", "avid", "share_channel", "share_trace_id", "from", "platform", "build", "ts"];
  const picked = {};
  allowed.forEach(function (k) {
    if (q[k] !== undefined) picked[k] = k === "share_trace_id" ? (q[k] ? "present" : "empty") : q[k];
  });
  return picked;
}
if (typeof $response !== "undefined" && $response) {
  let info = {};
  try {
    const j = JSON.parse($response.body || "{}");
    info = {
      code: typeof j.code === "number" ? j.code : undefined,
      message: typeof j.message === "string" ? j.message.slice(0, 100) : undefined,
      toast: j.data && typeof j.data.toast === "string" ? j.data.toast.slice(0, 100) : undefined
    };
  } catch (_) { info = { body: "non-json-or-empty" }; }
  log("响应 path=" + safePath($request.url) +
      " status=" + ($response.statusCode || "unknown") +
      " result=" + JSON.stringify(info));
  $done($response.body);
} else {
  const p = decodeForm($request.body || "");
  const allowed = ["aid", "avid", "share_channel", "share_trace_id", "from", "platform", "build", "ts"];
  const picked = {};
  allowed.forEach(function (k) {
    if (p[k] !== undefined) picked[k] = k === "share_trace_id" ? (p[k] ? "present" : "empty") : p[k];
  });
  log("请求 method=" + ($request.method || "unknown") +
      " path=" + safePath($request.url) +
      " query=" + JSON.stringify(safeQuery($request.url)) +
      " bodyParams=" + JSON.stringify(picked) +
      " bodyLength=" + String($request.body || "").length);
  $done($request.body || "");
}
