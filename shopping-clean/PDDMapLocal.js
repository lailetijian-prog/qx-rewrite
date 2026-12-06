// PDD Map Local mock for Quantumult X (script-echo-response)
const url = ($request && $request.url) || "";
const json = (b) => ({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: b } });

if (/\/api\/cappuccino\/splash/.test(url)) $done(json("{}"));
if (/\/api\/growth\/nagato\/app\/index\/gather/.test(url)) $done(json('{"newer_index_banner":{"valid_data":false},"push_banner":{"valid_data":false}}'));
if (/\/api\/light\/live_tab\/query\/live_red_dot/.test(url)) $done(json('{"success":true,"error_code":1000000,"result":{"red_dot_result_list":[]}}'));
if (/\/api\/(?:aquarius|flow)\/hungary\//.test(url)) $done(json('{"result":{"list":[]},"list":[]}'));
if (/vlayer_tab_popup\.html|mhu_lucky_prefetch\.json/.test(url)) $done(json("{}"));
if (/search_hotquery|zaire_biz\/chat\/resource|caterham\/|aristotle\/|engels\/|brand-olay\/|buffon\/|alexa\/goods\/back_up|phantom\/|manufacturer\/cross\/shortcut|dunkirk\/liveactivity/.test(url))
  $done(json("{}"));
$done(json("{}"));
