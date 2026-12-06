// TaobaoFlash Map Local mock for Quantumult X (script-echo-response)
const url = ($request && $request.url) || "";
const json = (b) => ({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: b } });
const gif = () => ({
  response: {
    status: 200,
    headers: { "Content-Type": "image/gif" },
    body: "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    bodyBase64: true
  }
});

if (/\.mp4(?:\?|$)/.test(url) && /fuss10\.elemecdn\.com/.test(url)) $done(gif());
if (/poplayer\.template\.alibaba\.com/.test(url)) $done(json("{}"));
if (/bootup\.screen\.data\.get/.test(url))
  $done(json('{"data":{"code":0,"data":{"fields":{"cacheStrategy":1,"items":[],"ext":{},"content":{"compareThresholdValue":0}},"items":[]},"message":"SUCCESS"},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/trigger\.respond/.test(url))
  $done(json('{"data":{"code":"500","errorName":"TRIGGER_DECISION_EMPTY","isSuccess":false,"msg":"触点供给决策空"},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/trigger\.opportunity\.query/.test(url))
  $done(json('{"data":{"code":"200","data":{"events":{},"features":[],"opportunities":[]},"errorName":"SUCCESS","isSuccess":true,"msg":"请求成功"},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/carddatarecallfacade/.test(url))
  $done(json('{"data":{"data":{},"resulFlag":true,"resultMsg":"SUCCESS"},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/eleme\.secondfloor/.test(url) || /eleme\.cart\.feeds/.test(url))
  $done(json('{"data":{"data":{},"structure":{"root":[]}},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/eleme\.bottomtab/.test(url))
  $done(json('{"data":{"fields":{},"userTracks":{}},"ret":["SUCCESS::调用成功"],"v":"1.0"}'));
if (/mtop\.(?:o2o\.ad|life\.ad\.click|alsc\.kbtcdp|alsc\.notify\.marketbanner|alsc\.playgame|alsc\.eleme\.miniapp\.popup|eleme\.bulletin|taobao\.upp\.service)/.test(url))
  $done(json('{"data":{},"ret":["SUCCESS::调用成功"]}'));
if (/(?:acs|guide-acs)\.m\.taobao\.com\/gw\/mtop\./.test(url))
  $done(json('{"data":{},"ret":["SUCCESS::调用成功"]}'));
$done(json('{"data":{},"ret":["SUCCESS::调用成功"]}'));
