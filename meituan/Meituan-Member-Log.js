/**
 * 美团会员成长值接口日志（Quantumult X）
 * 仅记录请求方法、主机名和路径；不记录查询参数、请求头、Cookie、Token 或响应内容。
 */
(() => {
  const raw = ($request && $request.url) || "";
  const method = ($request && $request.method) || "UNKNOWN";
  const m = raw.match(/^https?:\/\/([^/?#]+)(\/[^?#]*)?/i);
  if (m) {
    const host = m[1].toLowerCase();
    const path = (m[2] || "/").split("/").map(part => {
      if (/^\d{6,}$/.test(part) || /^[0-9a-f-]{24,}$/i.test(part)) return "{id}";
      return part;
    }).join("/");
    console.log("[美团会员日志] " + method + " " + host + path);
  }
})();
$done({});
