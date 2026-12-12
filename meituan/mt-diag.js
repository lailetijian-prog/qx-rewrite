// 美团会员成长值诊断：记录任务中心请求/响应结构（不记录 token）
(function () {
  var url = $request.url || "";
  var path = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  if (typeof $response !== "undefined" && $response) {
    var body = ($response.body || "").slice(0, 3000);
    console.log("[美团诊断] 响应 " + path + " " + body);
  } else {
    var b = ($request.body || "").slice(0, 1000);
    console.log("[美团诊断] 请求 " + $request.method + " " + path + " body=" + b);
  }
  $done({});
})();
