console.log('[jd-signin] v2-qx refresh');
// 保活：查京豆余额接口，不签到、不通知（失败才通知）
const cookie = $prefs.valueForKey('JD_COOKIE_V2') || '';
if (!cookie) { $done(); }
else {
  $task.fetch({url:'https://api.m.jd.com/client.action?functionId=BEAN_BALANCE&appid=ld&client=apple', method:'GET', headers:{Cookie: cookie}}).then(r => {
    console.log('[jd-signin] v2 refresh status=' + r.statusCode);
    $done();
  }, () => $done());
}
