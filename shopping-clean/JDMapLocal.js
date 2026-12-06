// JD Map Local mock for Quantumult X (script-echo-response)
const url = ($request && $request.url) || "";
const json = (b) => ({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: b } });
const html = (b) => ({ response: { status: 200, headers: { "Content-Type": "text/html" }, body: b || "" } });

if (/sh\.jd\.com\/j\//.test(url)) $done(json('{"code":"0","state":"1"}'));
if (/ccc-x\.jd\.com\/dsp\//.test(url)) $done(json('{"state":"1"}'));
if (/(?:mars|uranus|saturn)\.jd\.com\/log\/|perf(?:-lite)?\.m\.jd\.com\/app_monitor\/|ex\.m\.jd\.com\/exception_monitor\/|cactus\.jd\.com\/behavior_report|h5speed\.m\.jd\.com\/|cltm\.jd\.com\/event\/|anti-sdk-report\.m\.jd\.com\/|dsap\.jd\.com\/api\/|mllog\.jd\.com\/|policy\.jd\.com\/m\/log\/|sgm-w\.jd\.com\/h5|talos-transfer\.jd\.com\/upload/.test(url))
  $done(json('{"code":0,"c":"0","errCode":"0"}'));
if (/functionId=cfc_traces/.test(url)) $done(json('{"result":"请求成功","resultCode":"1"}'));
if (/3LdUeBmbQLYm1FK7rnv7E2tLuNLS/.test(url)) $done(html(""));
if (/functionId=(?:queryPagePopWindow|babelGetGuideTips|getWidget|stationPullService|pendant|videoRedPacket|hourOrder_entrance_bubble|discoverCorner|bottomNavigationCorner)/.test(url))
  $done(json('{"code":"0","subCode":"0","isShow":"0","msg":"success","result":{},"success":true}'));
if (/functionId=cornerCarousel/.test(url)) $done(json('{"code":"0","bizCode":"0","message":"success","data":{"cornerInfoList":[]}}'));
if (/functionId=getBubbleInfo/.test(url)) $done(json('{"code":"0","result":[]}'));
if (/functionId=searchBoxWord/.test(url)) $done(json('{"code":"0","data":[],"list":[]}'));
if (/functionId=search_recommendRanking/.test(url)) $done(json('{"code":"0","result":[]}'));
if (/storage\.jd\.com\/appcms\/.*homeLabel|storage\.360buyimg\.com\/appcartsoa\//.test(url)) $done(json("{}"));
$done(json('{"code":"0","success":true}'));
