console.log('[jd-signin] v2-qx sign');
const cookie = $prefs.valueForKey('JD_COOKIE_V2') || '';
if (!cookie) {
  $notify('京东签到', 'Cookie读取失败！', '打开京东 App 或京豆页面一次抓取');
  $done();
} else {
  const body = encodeURIComponent(JSON.stringify({fp:'-1',shshshfp:'-1',shshshfpa:'-1',referUrl:'-1',userAgent:'-1',jda:'-1',rnVersion:'3.9'}));
  const url = 'https://api.m.jd.com/client.action?functionId=signBeanAct&body=' + body + '&appid=ld&client=apple&clientVersion=10.0.4&networkType=wifi&osVersion=14.8.1';
  $task.fetch({url, method:'GET', headers:{Cookie: cookie, 'User-Agent':'jdapp;iPhone;10.0.4;;;M/5.0;Mozilla/5.0 (iPhone; CPU iPhone OS 14_8_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'}}).then(r => {
    const res = r.body || '';
    console.log('[jd-signin] v2 sign status=' + r.statusCode + ' code0=' + (res.indexOf('"code":"0"') > -1));
    if (res.indexOf('签到成功') > -1 || res.indexOf('恭喜您获得连签奖励') > -1) {
      const n = (res.match(/"beanCount":"(\d+)"/) || [])[1] || '?';
      $notify('京东签到', '🎉签到成功！', '本次获得' + n + '京豆');
    } else if (res.indexOf('今天已签到') > -1 || res.indexOf('已签到') > -1) {
      $notify('京东签到', '今天已签到', '');
    } else {
      $notify('京东签到', '签到失败', '详情见脚本日志，Cookie 可能失效，重新打开京东抓取');
    }
    $done();
  }, e => { console.log('[jd-signin] v2 sign fetch error'); $notify('京东签到','签到失败','网络错误'); $done(); });
}
