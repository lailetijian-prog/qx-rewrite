console.log('[jd-signin] v2-qx capture');
try {
  const headers = $request.headers || {};
  const url = $request.url || '';
  let cookie = '';
  for (const k in headers) if (k.toLowerCase() === 'cookie') cookie = headers[k];
  const ptKey = (cookie.match(/pt_key=([^;]+)/) || [])[1];
  const ptPin = (cookie.match(/pt_pin=([^;]+)/) || [])[1];
  if (ptKey && ptPin) {
    const clean = 'pt_key=' + ptKey + ';pt_pin=' + ptPin + ';';
    const old = $prefs.valueForKey('JD_COOKIE_V2') || '';
    $prefs.setValueForKey(clean, 'JD_COOKIE_V2');
    // 兼容旧 SignIn 存储：构造标准 signBeanAct 地址，不再依赖手动签到那一次请求
    const body = encodeURIComponent(JSON.stringify({fp:'-1',shshshfp:'-1',shshshfpa:'-1',referUrl:'-1',userAgent:'-1',jda:'-1',rnVersion:'3.9'}));
    const signUrl = 'https://api.m.jd.com/client.action?functionId=signBeanAct&body=' + body + '&appid=ld&client=apple&clientVersion=10.0.4&networkType=wifi&osVersion=14.8.1';
    $prefs.setValueForKey(signUrl, 'JD_URL');
    $prefs.setValueForKey(JSON.stringify({Cookie: clean, 'User-Agent': 'jdapp;iPhone;10.0.4;;;M/5.0;Mozilla/5.0 (iPhone; CPU iPhone OS 14_8_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'}), 'JD_HEADERS');
    if (old !== clean) $notify('京东签到', 'Cookie写入成功！', '之后每天 00:01 自动签到');
    console.log('[jd-signin] v2 capture ok, changed=' + (old !== clean));
  } else {
    console.log('[jd-signin] v2 capture no pt_key/pt_pin in cookie');
  }
} catch (e) { console.log('[jd-signin] v2 capture error ' + e); }
$done({});
