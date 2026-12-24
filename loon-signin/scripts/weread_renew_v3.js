// Loon compatibility shim for Quantumult X scripts (added 2026-12-24)
if (typeof $prefs === "undefined") { var $prefs = { valueForKey: function(k){ return $persistentStore.read(k); }, setValueForKey: function(v,k){ return $persistentStore.write(v,k); }, removeValueForKey: function(k){ return $persistentStore.write(null,k); } }; }
if (typeof $notify === "undefined") { var $notify = function(t,s,b){ $notification.post(t||"",s||"",b||""); }; }
if (typeof $task === "undefined") { var $task = { fetch: function(o){ return new Promise(function(resolve,reject){ var m=(o.method||"GET").toLowerCase(); var cb=function(err,resp,data){ if(err) reject(err); else resolve({statusCode:resp.status,headers:resp.headers,body:data}); }; if($httpClient[m]) $httpClient[m](o,cb); else $httpClient.get(o,cb); }); } }; }
console.log('[weread] v3-qx renew');
/**
 * 微信读书 Cookie 每小时续期（圈X cron，独立文件无参数）
 * 只调 /web/login/renewal 并把新 wr_* 写回 store，不刷阅读时长。
 * 成功只打日志不弹通知；失败才通知，避免每小时打扰。
 */
const COOKIE_KEY = 'weread_cookie';
const UA_KEY = 'weread_ua';
const RENEW_URL = 'https://weread.qq.com/web/login/renewal';
const DEFAULT_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function replaceCookie(cookie, name, value) {
  const re = new RegExp('(;\\s*)' + name + '=[^;]*|^' + name + '=[^;]*');
  const part = name + '=' + value;
  if (re.test(cookie)) return cookie.replace(re, (m, prefix) => (prefix || '') + part);
  return cookie ? cookie + '; ' + part : part;
}

async function main() {
  const cookie = $prefs.valueForKey(COOKIE_KEY);
  if (!cookie || !cookie.trim()) {
    console.log('续期跳过：未抓到 Cookie');
    $done();
    return;
  }
  const ua = ($prefs.valueForKey(UA_KEY) || '').trim() || DEFAULT_UA;
  try {
    const resp = await $task.fetch({
      url: RENEW_URL,
      method: 'POST',
      headers: {
        'Cookie': cookie,
        'User-Agent': ua,
        'Referer': 'https://weread.qq.com/',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ rq: '%2Fweb%2Fbook%2Fread', ql: true }),
    });
    const hdrs = resp.headers || {};
    const setCookie = hdrs['set-cookie'] || hdrs['Set-Cookie'] || '';
    const raw = Array.isArray(setCookie) ? setCookie.join('; ') : String(setCookie);
    let out = cookie;
    let changed = false;
    const re = /(wr_[a-zA-Z0-9_]+)=([^;,\s]+)/g;
    let m;
    while ((m = re.exec(raw)) !== null) {
      if (m[2] && m[2] !== 'deleted') { out = replaceCookie(out, m[1], m[2]); changed = true; }
    }
    if (changed && out !== cookie) {
      $prefs.setValueForKey(out, COOKIE_KEY);
      console.log('续期成功，已写回新 Cookie');
    } else if (resp.statusCode === 200) {
      console.log('续期接口正常，Cookie 未换新');
    } else {
      console.log('续期失败 status=' + resp.statusCode);
      $notify('微信读书', '', 'Cookie 续期失败，重新打开网页版读一下重抓');
    }
  } catch (e) {
    console.log('续期异常：' + (e && e.message ? e.message : String(e)));
    $notify('微信读书', '', 'Cookie 续期异常，重新打开网页版读一下重抓');
  }
  $done();
}

main();
