/* B站硬币 ClydeTime 精简版 v1（QX）
 * 源自 ClydeTime BiliBili.js V1.5，只保留：TV扫码登录、登录/观看尝试、银瓜子转硬币、余额通知。
 * 无分享/投币/大会员/B币券/充电。每日登录+1 是否触发未知，试运行看余额变化。
 */
(function () {
  var MODE = 'manual';
  console.log('[bili-clyde] v1 ' + MODE + ' start');
  var UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4_1 like Mac OS X) AppleWebKit/621.1.15.10.7 (KHTML, like Gecko) Mobile/22E252 BiliApp/84400100 os/ios model/iPhone 16 Pro Max mobi_app/iphone build/84400100';
  var APPKEY = '27eb53fc9058f8c3', SECRET = 'c2ed53a74eeefe3cf99fbd01d8c9c375';
  var done = false;
  function finish(v) { if (!done) { done = true; try { $done(v || {}); } catch (e) {} } }
  function sget(k) { try { return $prefs.valueForKey(k); } catch (e) { return null; } }
  function sset(k, v) { try { return $prefs.setValueForKey(v, k); } catch (e) { return false; } }
  function notify(t, s, b, o) { try { $notify(t, s || '', b || '', o || {}); } catch (e) {} }
  function qs(o) { return Object.keys(o).sort().map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function sign(o) { return md5(Object.keys(o).sort().map(function (k) { return k + '=' + o[k]; }).join('&') + SECRET); }
  function cookieObj(s) { var o = {}; String(s || '').split(/;\s*/).forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); }); return o; }
  function loadCookie() {
    var c = sget('bili_clyde_cookie');
    if (c) return c;
    var old = sget('cookie_bilibili');
    if (old) return old;
    try { var cfg = JSON.parse(sget('bilibili_daily_bonus') || 'null'); if (cfg && cfg.cookieStr) return cfg.cookieStr; } catch (e) {}
    return '';
  }
  function http(method, url, cookie, body) {
    var headers = { 'User-Agent': UA, 'Referer': 'https://www.bilibili.com/' };
    if (cookie) headers['Cookie'] = cookie;
    if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    return $task.fetch({ url: url, method: method, headers: headers, body: body, timeout: 15 }).then(function (r) {
      var j = null; try { j = JSON.parse(r.body); } catch (e) {}
      return { status: r.statusCode, json: j, text: r.body };
    });
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // cookie 抓取（重写触发）
  if (typeof $request !== 'undefined' && $request && $request.headers) {
    var ck = $request.headers.Cookie || $request.headers.cookie || '';
    var o = cookieObj(ck);
    if (o.DedeUserID && o.SESSDATA) {
      var str = ['DedeUserID', 'DedeUserID__ckMd5', 'SESSDATA', 'bili_jct', 'sid'].filter(function (k) { return o[k]; }).map(function (k) { return k + '=' + o[k]; }).join('; ');
      if (str !== sget('bili_clyde_cookie')) { sset('bili_clyde_cookie', str); notify('B站硬币', 'cookie 已保存', ''); console.log('[bili-clyde] cookie captured'); }
    }
    return finish({});
  }

  function scanLogin() {
    var body = { appkey: APPKEY, local_id: 0, ts: Math.floor(Date.now() / 1000), mobi_app: 'iphone' };
    body.sign = sign(body);
    return http('POST', 'https://passport.bilibili.com/x/passport-tv-login/qrcode/auth_code', '', qs(body)).then(function (r) {
      if (!r.json || r.json.code !== 0) { notify('B站硬币', '二维码获取失败', (r.json && r.json.message) || ''); return false; }
      var code = r.json.data.auth_code;
      var url = 'https://tool.lu/qrcode/basic.html?text=' + encodeURIComponent('https://passport.bilibili.com/x/passport-tv-login/h5/qrcode/auth?auth_code=' + code + '&mobi_app=iphone');
      notify('B站扫码登录', '用B站App扫码确认', '长按通知放大二维码，60秒内完成', { 'open-url': url, 'media-url': url });
      console.log('[bili-clyde] qr ready, polling');
      var tries = 0;
      function poll() {
        var b = { appkey: APPKEY, auth_code: code, local_id: 0, ts: Math.floor(Date.now() / 1000) };
        b.sign = sign(b);
        return http('POST', 'https://passport.bilibili.com/x/passport-tv-login/qrcode/poll', '', qs(b)).then(function (pr) {
          if (pr.json && pr.json.code === 0) {
            var cookieStr = pr.json.data.cookie_info.cookies.map(function (c) { return c.name + '=' + c.value; }).join('; ');
            sset('bili_clyde_cookie', cookieStr);
            if (pr.json.data.access_token) sset('bili_clyde_key', pr.json.data.access_token);
            notify('B站硬币', '扫码登录成功', '登录态已保存');
            console.log('[bili-clyde] tv login ok');
            return true;
          }
          if (pr.json && pr.json.code === 86038) { notify('B站硬币', '二维码已失效', '重新运行扫码任务'); return false; }
          if (++tries >= 12) { notify('B站硬币', '扫码超时', '重新运行扫码任务'); return false; }
          return wait(5000).then(poll);
        });
      }
      return wait(5000).then(poll);
    });
  }

  function nav(cookie) {
    return http('GET', 'https://api.bilibili.com/x/web-interface/nav', cookie).then(function (r) {
      return (r.json && r.json.code === 0 && r.json.data && r.json.data.isLogin) ? r.json.data : null;
    });
  }

  function tasks(cookie) {
    var o = cookieObj(cookie), before = null, loginBefore = null;
    return nav(cookie).then(function (u) {
      if (!u) { notify('B站硬币', '登录态失效', '运行扫码任务重新登录'); console.log('[bili-clyde] cookie invalid'); return null; }
      before = Math.floor(u.money);
      console.log('[bili-clyde] balance before ' + before);
      return http('GET', 'https://api.bilibili.com/x/member/web/exp/reward', cookie);
    }).then(function (r) {
      if (!r) return null;
      loginBefore = r.json && r.json.data ? !!r.json.data.login : null;
      console.log('[bili-clyde] exp/reward login=' + loginBefore + ' watch=' + (r.json && r.json.data && r.json.data.watch));
      // 观看尝试：取一条动态视频发 heartbeat
      return http('GET', 'https://api.vc.bilibili.com/dynamic_svr/v1/dynamic_svr/dynamic_new?uid=' + o.DedeUserID + '&type_list=8&from=&platform=web', cookie);
    }).then(function (r) {
      var cards = r && r.json && r.json.data && r.json.data.cards;
      if (!cards || !cards.length) { console.log('[bili-clyde] no dynamic cards'); return null; }
      var item = cards[Math.floor(Math.random() * cards.length)];
      var card = {}; try { card = JSON.parse(item.card); } catch (e) {}
      var b = { aid: item.desc.rid, cid: card.cid, bvid: item.desc.bvid, mid: o.DedeUserID, csrf: o.bili_jct, played_time: 1, real_played_time: 1, realtime: 1, start_ts: Math.floor(Date.now() / 1000), type: 3, dt: 2, play_type: 0, from_spmid: 0, spmid: 0, auto_continued_play: 0, refer_url: 'https%3A%2F%2Ft.bilibili.com%2F', bsource: '' };
      return http('POST', 'https://api.bilibili.com/x/click-interface/web/heartbeat', cookie, qs(b));
    }).then(function (r) {
      if (r) console.log('[bili-clyde] heartbeat code=' + (r.json && r.json.code));
      return http('POST', 'https://api.live.bilibili.com/xlive/revenue/v1/wallet/silver2coin', cookie, qs({ csrf: o.bili_jct, csrf_token: o.bili_jct }));
    }).then(function (r) {
      if (r) console.log('[bili-clyde] silver2coin code=' + (r.json && r.json.code) + ' ' + ((r.json && r.json.message) || ''));
      return nav(cookie);
    }).then(function (u) {
      if (!u) return;
      var after = Math.floor(u.money);
      return http('GET', 'https://api.bilibili.com/x/member/web/exp/reward', cookie).then(function (r) {
        var loginAfter = r.json && r.json.data ? !!r.json.data.login : null;
        console.log('[bili-clyde] balance after ' + after + ' login=' + loginAfter);
        notify('B站硬币', '余额 ' + after + (after !== before ? '（' + (after > before ? '+' : '') + (after - before) + '）' : ''),
          '今日登录任务：' + (loginAfter ? '已完成' : '未完成（脚本未触发，开App才给）'));
      });
    });
  }

  var today = new Date().toDateString();
  if (MODE === 'auto' && sget('bili_clyde_hist') === today) {
    console.log('[bili-clyde] today done, skip');
    return finish({});
  }
  var cookie = loadCookie();
  var flow = cookie ? nav(cookie).then(function (u) { return u ? tasks(cookie) : scanLogin().then(function (ok) { return ok ? tasks(loadCookie()) : null; }); })
                    : scanLogin().then(function (ok) { return ok ? tasks(loadCookie()) : null; });
  flow.then(function () { sset('bili_clyde_hist', today); finish({}); })
      .catch(function (e) { console.log('[bili-clyde] error ' + (e && e.message || e)); notify('B站硬币', '执行失败', String(e && e.message || e)); finish({}); });
})();
function md5(r){function n(r,n){return r<<n|r>>>32-n}function t(r,n){var t,o,e,u,f;return e=2147483648&r,u=2147483648&n,t=1073741824&r,o=1073741824&n,f=(1073741823&r)+(1073741823&n),t&o?2147483648^f^e^u:t|o?1073741824&f?3221225472^f^e^u:1073741824^f^e^u:f^e^u}function o(r,n,t){return r&n|~r&t}function e(r,n,t){return r&t|n&~t}function u(r,n,t){return r^n^t}function f(r,n,t){return n^(r|~t)}function i(r,e,u,f,i,a,c){return r=t(r,t(t(o(e,u,f),i),c)),t(n(r,a),e)}function a(r,o,u,f,i,a,c){return r=t(r,t(t(e(o,u,f),i),c)),t(n(r,a),o)}function c(r,o,e,f,i,a,c){return r=t(r,t(t(u(o,e,f),i),c)),t(n(r,a),o)}function C(r,o,e,u,i,a,c){return r=t(r,t(t(f(o,e,u),i),c)),t(n(r,a),o)}function g(r){for(var n,t=r.length,o=t+8,e=(o-o%64)/64,u=16*(e+1),f=Array(u-1),i=0,a=0;a<t;)n=(a-a%4)/4,i=a%4*8,f[n]=f[n]|r.charCodeAt(a)<<i,a++;return n=(a-a%4)/4,i=a%4*8,f[n]=f[n]|128<<i,f[u-2]=t<<3,f[u-1]=t>>>29,f}function h(r){var n,t,o="",e="";for(t=0;t<=3;t++)n=r>>>8*t&255,e="0"+n.toString(16),o+=e.slice(-2);return o}function d(r){r=r.replace(/\r\n/g,"\n");for(var n="",t=0;t<r.length;t++){var o=r.charCodeAt(t);o<128?n+=String.fromCharCode(o):o>127&&o<2048?(n+=String.fromCharCode(o>>6|192),n+=String.fromCharCode(63&o|128)):(n+=String.fromCharCode(o>>12|224),n+=String.fromCharCode(o>>6&63|128),n+=String.fromCharCode(63&o|128))}return n}var m,S,v,l,A,s,y,p,w,L=Array(),b=7,j=12,k=17,q=22,x=5,z=9,B=14,D=20,E=4,F=11,G=16,H=23,I=6,J=10,K=15,M=21;for(r=d(r),L=g(r),s=1732584193,y=4023233417,p=2562383102,w=271733878,m=0;m<L.length;m+=16)S=s,v=y,l=p,A=w,s=i(s,y,p,w,L[m+0],b,3614090360),w=i(w,s,y,p,L[m+1],j,3905402710),p=i(p,w,s,y,L[m+2],k,606105819),y=i(y,p,w,s,L[m+3],q,3250441966),s=i(s,y,p,w,L[m+4],b,4118548399),w=i(w,s,y,p,L[m+5],j,1200080426),p=i(p,w,s,y,L[m+6],k,2821735955),y=i(y,p,w,s,L[m+7],q,4249261313),s=i(s,y,p,w,L[m+8],b,1770035416),w=i(w,s,y,p,L[m+9],j,2336552879),p=i(p,w,s,y,L[m+10],k,4294925233),y=i(y,p,w,s,L[m+11],q,2304563134),s=i(s,y,p,w,L[m+12],b,1804603682),w=i(w,s,y,p,L[m+13],j,4254626195),p=i(p,w,s,y,L[m+14],k,2792965006),y=i(y,p,w,s,L[m+15],q,1236535329),s=a(s,y,p,w,L[m+1],x,4129170786),w=a(w,s,y,p,L[m+6],z,3225465664),p=a(p,w,s,y,L[m+11],B,643717713),y=a(y,p,w,s,L[m+0],D,3921069994),s=a(s,y,p,w,L[m+5],x,3593408605),w=a(w,s,y,p,L[m+10],z,38016083),p=a(p,w,s,y,L[m+15],B,3634488961),y=a(y,p,w,s,L[m+4],D,3889429448),s=a(s,y,p,w,L[m+9],x,568446438),w=a(w,s,y,p,L[m+14],z,3275163606),p=a(p,w,s,y,L[m+3],B,4107603335),y=a(y,p,w,s,L[m+8],D,1163531501),s=a(s,y,p,w,L[m+13],x,2850285829),w=a(w,s,y,p,L[m+2],z,4243563512),p=a(p,w,s,y,L[m+7],B,1735328473),y=a(y,p,w,s,L[m+12],D,2368359562),s=c(s,y,p,w,L[m+5],E,4294588738),w=c(w,s,y,p,L[m+8],F,2272392833),p=c(p,w,s,y,L[m+11],G,1839030562),y=c(y,p,w,s,L[m+14],H,4259657740),s=c(s,y,p,w,L[m+1],E,2763975236),w=c(w,s,y,p,L[m+4],F,1272893353),p=c(p,w,s,y,L[m+7],G,4139469664),y=c(y,p,w,s,L[m+10],H,3200236656),s=c(s,y,p,w,L[m+13],E,681279174),w=c(w,s,y,p,L[m+0],F,3936430074),p=c(p,w,s,y,L[m+3],G,3572445317),y=c(y,p,w,s,L[m+6],H,76029189),s=c(s,y,p,w,L[m+9],E,3654602809),w=c(w,s,y,p,L[m+12],F,3873151461),p=c(p,w,s,y,L[m+15],G,530742520),y=c(y,p,w,s,L[m+2],H,3299628645),s=C(s,y,p,w,L[m+0],I,4096336452),w=C(w,s,y,p,L[m+7],J,1126891415),p=C(p,w,s,y,L[m+14],K,2878612391),y=C(y,p,w,s,L[m+5],M,4237533241),s=C(s,y,p,w,L[m+12],I,1700485571),w=C(w,s,y,p,L[m+3],J,2399980690),p=C(p,w,s,y,L[m+10],K,4293915773),y=C(y,p,w,s,L[m+1],M,2240044497),s=C(s,y,p,w,L[m+8],I,1873313359),w=C(w,s,y,p,L[m+15],J,4264355552),p=C(p,w,s,y,L[m+6],K,2734768916),y=C(y,p,w,s,L[m+13],M,1309151649),s=C(s,y,p,w,L[m+4],I,4149444226),w=C(w,s,y,p,L[m+11],J,3174756917),p=C(p,w,s,y,L[m+2],K,718787259),y=C(y,p,w,s,L[m+9],M,3951481745),s=t(s,S),y=t(y,v),p=t(p,l),w=t(w,A);return(h(s)+h(y)+h(p)+h(w)).toLowerCase()}
