/* B站签到 QX版 v5：去掉二维码登录，Safari 打开 bilibili.com 登录刷新抓全量 Cookie（nav 拦截），App push/report 亦可补全。 */
console.log("[bili-daily] v5 start");
var $persistentStore={read:function(k){return $prefs.valueForKey(k)},write:function(v,k){return $prefs.setValueForKey(v,k)}};
var $notification={post:function(t,s,b,opt){var o={}; if(opt&&(opt.url||opt.openUrl))o["open-url"]=opt.url||opt.openUrl; if(opt&&opt.mediaUrl)o["media-url"]=opt.mediaUrl; $notify(t,s||"",b||"",o)}};
var $httpClient={};
["get","post","put","delete","head","patch"].forEach(function(m){$httpClient[m]=function(opts,cb){
  var o={url:opts.url,method:m.toUpperCase(),headers:opts.headers||{}};
  if(opts.body!==undefined)o.body=opts.body;
  $task.fetch(o).then(function(r){cb(null,{status:r.statusCode,headers:r.headers},r.body)}).catch(function(e){cb(String(e&&e.error||e),null,null)});
}});
/* 参数：入口脚本设 __biliMode=auto|manual|status；面板参数经重写抓取写入 bili_daily_cfg_v2。
   Cookie 抓取：Safari bilibili.com 登录后刷新命中 nav(src=web)，或 B站 App 命中 push/report(src=app)，
   全量 Cookie 合并存 bili_ck_v1；网站抓取且 Cookie 有变化时通知「Cookie 获取成功」。 */
(function(){
  var mode=(typeof __biliMode==="string"&&__biliMode)?__biliMode:"auto",arg=typeof $argument==="string"?$argument:"";
  var cfg={}; try{cfg=JSON.parse($prefs.valueForKey("bili_daily_cfg_v2")||"{}")}catch(e){}
  if(typeof $request!=="undefined"){
    var a={}; arg.split("&").forEach(function(kv){var i=kv.indexOf("="); if(i>0)a[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1))});
    if(a.share!==undefined){cfg={share:a.share,coin:a.coin,notifyFail:a.notifyFail}; $prefs.setValueForKey(JSON.stringify(cfg),"bili_daily_cfg_v2");}
    try{var hd=$request.headers||{},ck="";Object.keys(hd).forEach(function(k){if(k.toLowerCase()==="cookie")ck=hd[k]});
    if(ck&&ck.indexOf("SESSDATA=")>=0&&ck.indexOf("bili_jct=")>=0){
      var o={};try{o=JSON.parse($prefs.valueForKey("bili_ck_v1")||"{}")}catch(e){}
      var changed=(o.cookie!==ck);
      o.cookie=ck;o.at=Math.floor(Date.now()/1000);o.invalid=false;o.src=(a.src||"web");
      $prefs.setValueForKey(JSON.stringify(o),"bili_ck_v1");
      console.log("[bili-daily] v5 cookie captured src="+(a.src||"web")+" len="+ck.length+" changed="+changed);
      if(a.src==="web"&&changed){try{$notify("B站签到","Cookie 获取成功","全量 Cookie 已保存到本机，可跑「B站立即签到」验证。",{})}catch(e){}}
    } else if(a.src==="web"){console.log("[bili-daily] v5 web capture no login cookie");}
    }catch(e){}
    mode="trigger";
    console.log("[bili-daily] v5 capture-trigger src="+(a.src||""));
  }
  $argument=[mode,"true",cfg.share||"true",(cfg.coin===undefined||cfg.coin===null)?"1":cfg.coin,"",cfg.notifyFail||"true","false","-"].join("|");
})();
/* B站每日签到（网站 Cookie 抓取版） */
'use strict';

var BILI_APP = (function () {

  var API = {
    main: 'https://api.bilibili.com',
    live: 'https://api.live.bilibili.com',
    pass: 'https://passport.bilibili.com'
  };
  var UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
  var K = {
    ck: 'bili_ck_v1',
    busy: 'bili_busy_v1',
    seen: 'bili_seen_v1',
    hist: 'bili_hist_v1'
  };

  /* ---------------------------------------------------------------- 基础工具 */
  function nowSec() { return Math.floor(Date.now() / 1000); }
  function sget(k) { try { return $persistentStore.read(k); } catch (e) { return null; } }
  function sset(k, v) { try { return $persistentStore.write(v, k) === true; } catch (e) { return false; } }
  function jget(k) {
    var s = sget(k);
    if (!s) return null;
    try { return JSON.parse(s); } catch (e) { return null; }
  }
  function jset(k, o) { return sset(k, JSON.stringify(o)); }
  function busy() {
    var o = jget(K.busy);
    return !!(o && (nowSec() - num(o.at, 0)) < 20);
  }
  function setBusy() { jset(K.busy, { at: nowSec() }); }
  function clearBusy() { jset(K.busy, { at: 0 }); }
  function log() {
    var a = Array.prototype.slice.call(arguments);
    try { console.log(a.join(' ')); } catch (e) {}
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function hms(d) {
    d = d || new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function num(v, d) {
    var n = parseInt(v, 10);
    return isNaN(n) ? d : n;
  }
  function esc(s) { return String(s === undefined || s === null ? '' : s); }
  function notify(title, sub, body, opt) {
    try { $notification.post(title, sub || '', body || '', opt || {}); } catch (e) {}
  }
  function finish(result) { try { $done(result || {}); } catch (e) {} }

  /* ------------------------------------------------------------ 参数与配置 */
  function conf() {
    var p = (typeof $argument === 'string' ? $argument : '').split('|');
    var cookieRaw = esc(p[7]);
    if (cookieRaw === '-' || cookieRaw === '') cookieRaw = '';
    return {
      mode: esc(p[0]) || 'auto',
      auto: esc(p[1]) !== 'false',
      share: esc(p[2]) === 'true',
      coin: num(p[3], 0),
      time: esc(p[4]),
      notifyFail: esc(p[5]) !== 'false',
      cookie: cookieRaw
    };
  }
  function trigger() {
    try { return (typeof $trigger === 'string') ? $trigger : ''; } catch (e) { return ''; }
  }

  /* ---------------------------------------------------------------- 网络层 */
  function http(o, cb) {
    var opts = { url: o.url, headers: o.headers || {}, timeout: o.timeout || 12 };
    if (o.body !== undefined && o.body !== null) opts.body = o.body;
    if (o.full) opts['full-header-mode'] = true;
    if (o.rawCookie) opts['auto-cookie'] = false;
    var method = o.method || 'get';
    var fn = ($httpClient && $httpClient[method]) ? $httpClient[method] : $httpClient.get;
    var closed = false;
    setBusy();
    var timer = setTimeout(function () {
      if (closed) return;
      closed = true;
      clearBusy();
      cb('请求超时');
    }, (opts.timeout + 4) * 1000);
    fn.call($httpClient, opts, function (err, resp, data) {
      if (closed) return;
      closed = true;
      clearBusy();
      if (typeof clearTimeout === 'function') {
        try { clearTimeout(timer); } catch (e) {}
      }
      cb(err, resp, data);
    });
  }

  function breq(o, cb) {
    var headers = {
      'User-Agent': o.ua || UA,
      'Referer': o.referer || 'https://www.bilibili.com/',
      'Origin': 'https://www.bilibili.com',
      'X-Surge-Skip-Scripting': 'true'
    };
    if (o.cookie) headers['Cookie'] = o.cookie;
    if (o.headers) {
      for (var k in o.headers) {
        if (Object.prototype.hasOwnProperty.call(o.headers, k)) headers[k] = o.headers[k];
      }
    }
    http({
      method: o.method || 'get',
      url: o.url,
      headers: headers,
      body: o.body,
      full: o.full,
      rawCookie: o.rawCookie,
      timeout: o.timeout || 12
    }, function (err, resp, data) {
      if (err) return cb(esc(err));
      var json = null;
      try { json = JSON.parse(data); } catch (e) { json = null; }
      cb(null, {
        status: resp ? resp.status : 0,
        headers: resp ? resp.headers : null,
        text: data,
        json: json
      });
    });
  }

  /* ------------------------------------------------------------ Cookie 处理 */
  function headerList(h) {
    var out = [];
    if (!h) return out;
    if (Object.prototype.toString.call(h) === '[object Array]') {
      for (var i = 0; i < h.length; i++) {
        if (h[i] && h[i].field !== undefined) {
          out.push({ field: String(h[i].field).toLowerCase(), value: String(h[i].value) });
        }
      }
      return out;
    }
    for (var k in h) {
      if (!Object.prototype.hasOwnProperty.call(h, k)) continue;
      var v = h[k];
      if (Object.prototype.toString.call(v) === '[object Array]') {
        for (var j = 0; j < v.length; j++) out.push({ field: k.toLowerCase(), value: String(v[j]) });
      } else {
        out.push({ field: k.toLowerCase(), value: String(v) });
      }
    }
    return out;
  }

  function pickCookies(resp, jumpUrl) {
    var jar = {};
    var list = headerList(resp && resp.headers);
    for (var i = 0; i < list.length; i++) {
      if (list[i].field !== 'set-cookie') continue;
      var parts = list[i].value.split(/,\s*(?=[^=;,\s]+=)/);
      for (var j = 0; j < parts.length; j++) {
        var pair = parts[j].split(';')[0] || '';
        var eq = pair.indexOf('=');
        if (eq <= 0) continue;
        var name = pair.slice(0, eq).replace(/^\s+|\s+$/g, '');
        var val = pair.slice(eq + 1).replace(/^\s+|\s+$/g, '');
        if (name && val) jar[name] = val;
      }
    }
    if (jumpUrl) {
      var q = String(jumpUrl).split('?')[1] || '';
      var segs = q.split('&');
      for (var s = 0; s < segs.length; s++) {
        var kv = segs[s].split('=');
        if (kv.length < 2) continue;
        var key = decodeURIComponent(kv[0]);
        if (!/^(SESSDATA|bili_jct|DedeUserID|DedeUserID__ckMd5|sid)$/i.test(key)) continue;
        if (jar[key]) continue;
        var value = kv.slice(1).join('=');
        try { value = decodeURIComponent(value); } catch (e) {}
        jar[key] = value;
      }
    }
    return jar;
  }
  function cookieString(jar) {
    var keys = ['SESSDATA', 'bili_jct', 'DedeUserID', 'DedeUserID__ckMd5', 'sid'];
    var out = [];
    for (var i = 0; i < keys.length; i++) {
      if (jar[keys[i]]) out.push(keys[i] + '=' + jar[keys[i]]);
    }
    return out.join('; ');
  }
  function hasTicket(jar) { return !!(jar && jar.SESSDATA && jar.bili_jct); }
  function csrfOf(cookie) {
    var m = /(?:^|;\s*)bili_jct=([^;]+)/.exec(String(cookie || ''));
    return m ? m[1] : '';
  }
  function maskCookie(cookie) {
    var s = esc(cookie);
    if (s.length <= 16) return s ? '(已设置)' : '(无)';
    return s.slice(0, 6) + '...' + s.slice(-4) + '（共 ' + s.length + ' 字符）';
  }
  function loadCk() {
    var o = jget(K.ck);
    if (o && o.cookie) return o;
    return null;
  }
  function saveCk(cookie, extra) {
    var o = loadCk() || {};
    o.cookie = cookie;
    o.at = nowSec();
    o.invalid = false;
    o.checkedAt = o.at;
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    jset(K.ck, o);
    return o;
  }

  /* ------------------------------------------------------------ B站 接口 */
  function apiNav(cookie, cb) {
    breq({ url: API.main + '/x/web-interface/nav', cookie: cookie }, function (err, r) {
      if (err) return cb('网络错误：' + err);
      var j = r.json;
      if (!j) return cb('登录态校验失败：返回内容无法解析');
      if (j.code !== 0 || !j.data || !j.data.isLogin) {
        return cb('登录态已失效' + (j.message ? '（' + j.message + '）' : ''));
      }
      var d = j.data;
      cb(null, {
        uname: d.uname || '',
        mid: d.mid || 0,
        coins: typeof d.money === 'number' ? d.money : null,
        level: (d.level_info && d.level_info.current_level) || 0,
        vip: d.vipStatus === 1
      });
    });
  }

  function apiSignInfo(cookie, cb) {
    breq({
      url: API.live + '/xlive/web-ucenter/v1/sign/WebGetSignInfo',
      cookie: cookie,
      referer: 'https://link.bilibili.com/p/center/index'
    }, function (err, r) {
      if (err) return cb('网络错误：' + err);
      var j = r.json;
      if (!j || j.code !== 0) return cb('直播签到状态查询失败' + (j && j.message ? '（' + j.message + '）' : ''));
      var d = j.data || {};
      cb(null, {
        status: num(d.status, 0),
        text: esc(d.text),
        hadDays: num(d.hadSignDays, 0),
        allDays: num(d.allDays, 0)
      });
    });
  }

  function apiDoSign(cookie, cb) {
    breq({
      url: API.live + '/xlive/web-ucenter/v1/sign/DoSign',
      cookie: cookie,
      referer: 'https://link.bilibili.com/p/center/index'
    }, function (err, r) {
      if (err) return cb('网络错误：' + err);
      var j = r.json;
      if (!j) return cb('直播签到失败：返回内容无法解析');
      if (j.code === 0) {
        var d = j.data || {};
        return cb(null, {
          ok: true,
          text: esc(d.text) || '签到成功',
          hadDays: num(d.hadSignDays, 0),
          allDays: num(d.allDays, 0)
        });
      }
      if (j.code === 1011040) return cb(null, { ok: true, text: '今日已签到', already: true });
      if (j.message && /下线|已结束|不可用|不支持/.test(j.message)) {
        return cb(null, { ok: true, retired: true, text: esc(j.message) });
      }
      cb(null, { ok: false, code: j.code, text: esc(j.message) || '签到失败' });
    });
  }

  function apiReward(cookie, cb) {
    breq({
      url: API.main + '/x/member/web/exp/reward',
      cookie: cookie,
      referer: 'https://account.bilibili.com/account/home'
    }, function (err, r) {
      if (err) return cb('网络错误：' + err);
      var j = r.json;
      if (!j || j.code !== 0) return cb('每日任务查询失败' + (j && j.message ? '（' + j.message + '）' : ''));
      var d = j.data || {};
      cb(null, { login: !!d.login, watch: !!d.watch, coins: !!d.coins, share: !!d.share });
    });
  }

  function apiPopular(cookie, cb) {
    breq({ url: API.main + '/x/web-interface/popular?ps=30&pn=1', cookie: cookie }, function (err, r) {
      if (err) return cb('网络错误：' + err);
      var list = (r.json && r.json.data && r.json.data.list) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].bvid) {
          return cb(null, { aid: list[i].aid, bvid: list[i].bvid, title: esc(list[i].title), list: list.filter(function(x){return x&&x.bvid;}).slice(0,8) });
        }
      }
      cb('未取到可操作的视频');
    });
  }

  function ensureBuvid(cookie, cb) {
    if (/buvid3=/.test(cookie)) return cb(cookie);
    var cached = '';
    try { cached = $prefs.valueForKey('bili_daily_buvid_v4') || ''; } catch (e) {}
    if (cached) return cb(cookie + '; ' + cached);
    breq({ url: API.main + '/x/frontend/finger/spi' }, function (err, r) {
      var d = (!err && r && r.json && r.json.data) || {};
      if (d.b_3) {
        var extra = 'buvid3=' + d.b_3 + (d.b_4 ? '; buvid4=' + d.b_4 : '');
        try { $prefs.setValueForKey(extra, 'bili_daily_buvid_v4'); } catch (e) {}
        return cb(cookie + '; ' + extra);
      }
      cb(cookie);
    });
  }

  function apiHeartbeat(cookie, v, cb) {
    var csrf = csrfOf(cookie);
    ensureBuvid(cookie, function (ck) {
      breq({ method: 'post', url: API.main + '/x/click-interface/web/heartbeat', cookie: ck,
        body: 'bvid=' + encodeURIComponent(v.bvid) + '&played_time=30&csrf=' + encodeURIComponent(csrf),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        referer: 'https://www.bilibili.com/' }, function () { cb(); });
    });
  }

  function apiShare(cookie, v, cb) {
    var csrf = csrfOf(cookie);
    if (!csrf) return cb('Cookie 缺少 bili_jct，无法执行分享任务');
    ensureBuvid(cookie, function (ck) {
      var body = 'bvid=' + encodeURIComponent(v.bvid) + '&csrf=' + encodeURIComponent(csrf);
      breq({
        method: 'post',
        url: API.main + '/x/web-interface/share/add',
        cookie: ck,
        body: body,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        referer: 'https://www.bilibili.com/video/' + v.bvid
      }, function (err, r) {
        if (err) return cb('网络错误：' + err);
        var j = r.json;
        if (j && j.code === 0) return cb(null, { ok: true, text: '分享成功' });
        cb(null, { ok: false, text: ((j && esc(j.message)) || '分享失败') + (j ? ' code=' + j.code : ''), code: j ? j.code : -1 });
      });
    });
  }

  function apiCoin(cookie, v, n, cb, selectLike) {
    var csrf = csrfOf(cookie);
    if (!csrf) return cb('Cookie 缺少 bili_jct，无法执行投币任务');
    ensureBuvid(cookie, function (ck) {
      var body = 'bvid=' + encodeURIComponent(v.bvid) + '&multiply=' + n + '&select_like=' + (selectLike ? 1 : 0) + '&csrf=' + encodeURIComponent(csrf);
      breq({
        method: 'post',
        url: API.main + '/x/web-interface/coin/add',
        cookie: ck,
        body: body,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        referer: 'https://www.bilibili.com/video/' + v.bvid
      }, function (err, r) {
        if (err) return cb('网络错误：' + err);
        var j = r.json;
        if (j && j.code === 0) return cb(null, { ok: true, text: '投币 ' + n + ' 枚成功' });
        cb(null, { ok: false, text: ((j && esc(j.message)) || '投币失败') + (j ? ' code=' + j.code : ''), code: j ? j.code : -1 });
      });
    });
  }

  /* -------------------------------------------------------- 签到主流程 */
  function runSteps(list, ctx, done) {
    var i = 0;
    function next() {
      if (i >= list.length) return done(null, ctx);
      var fn = list[i++];
      try {
        fn(ctx, function (err) {
          if (err) return done(err, ctx);
          next();
        });
      } catch (e) {
        done('执行异常：' + esc(e && e.message ? e.message : e), ctx);
      }
    }
    next();
  }

  function histLoad() { return jget(K.hist) || {}; }

  function doCheckin(c, manual, cb) {
    var ctx = { conf: c, lines: [], cookie: '', user: null, live: '', reward: null, tasks: [], failed: false, ran: false };

    runSteps([
      function (x, next) {
        if (c.cookie) { x.cookie = c.cookie; x.src = '模块参数'; return next(); }
        var s = loadCk();
        if (s && s.cookie) { x.cookie = s.cookie; x.src = '网站抓取'; return next(); }
        return next('NO_COOKIE');
      },
      function (x, next) {
        apiNav(x.cookie, function (err, info) {
          if (err) { x.authErr = err; return next('AUTH'); }
          x.user = info;
          next();
        });
      },
      function (x, next) {
        if (!c.auto) { x.live = '直播签到：已关闭（开启自动签到后执行）'; return next(); }
        apiSignInfo(x.cookie, function (err, info) {
          if (err) { x.live = '直播签到：状态查询失败（' + err + '）'; x.failed = true; return next(); }
          if (info.status === 1) {
            x.live = '直播签到：今日已签（本月 ' + info.hadDays + '/' + info.allDays + '）';
            x.liveSigned = true;
            return next();
          }
          apiDoSign(x.cookie, function (err2, res) {
            if (err2) { x.live = '直播签到：失败（' + err2 + '）'; x.failed = true; return next(); }
            if (res && res.ok) {
              x.liveSigned = true;
              if (res.retired) {
                x.live = '直播签到：B站已下线该活动，已自动跳过';
              } else {
                x.live = '直播签到：成功' + (res.already ? '（今日已签）' :
                         '（本月 ' + res.hadDays + '/' + res.allDays + (res.text ? '，' + res.text : '') + '）');
              }
            } else {
              x.live = '直播签到：失败' + (res && res.text ? '（' + res.text + '）' : '');
              x.failed = true;
            }
            next();
          });
        });
      },
      function (x, next) {
        apiReward(x.cookie, function (err, t) {
          if (err) { x.tasks.push('每日任务：查询失败（' + err + '）'); return next(); }
          x.reward = t;
          x.tasks.push('每日任务：登录' + (t.login ? '✓' : '✗') + ' 观看' + (t.watch ? '✓' : '✗') +
                       ' 投币' + (t.coins ? '✓' : '✗') + ' 分享' + (t.share ? '✓' : '✗'));
          next();
        });
      },
      function (x, next) {
        if (!c.share) return next();
        if (!x.reward) { x.tasks.push('分享任务：跳过（任务状态未知）'); return next(); }
        if (x.reward.share) { x.tasks.push('分享任务：已完成'); return next(); }
        apiPopular(x.cookie, function (err, v) {
          if (err) { x.tasks.push('分享任务：跳过（' + err + '）'); return next(); }
          apiHeartbeat(x.cookie, v, function () {
            var idx = 0;
            (function tryShare() {
              var vv = (v.list && v.list[idx]) || v;
              apiShare(x.cookie, vv, function (err2, res) {
                if ((!err2 && res && res.ok) || ++idx >= 3 || !(v.list && v.list[idx])) {
                  x.tasks.push('分享任务：' + (err2 ? '失败（' + err2 + '）' : (res.ok ? '成功' : '失败（' + res.text + '）')));
                  if (!res || !res.ok) x.failed = true;
                  next();
                } else tryShare();
              });
            })();
          });
        });
      },
      function (x, next) {
        if (!c.coin || c.coin <= 0) return next();
        if (!x.reward) { x.tasks.push('投币任务：跳过（任务状态未知）'); return next(); }
        if (x.reward.coins) { x.tasks.push('投币任务：已完成'); return next(); }
        apiPopular(x.cookie, function (err, v) {
          if (err) { x.tasks.push('投币任务：跳过（' + err + '）'); return next(); }
          var idx = 0;
          (function tryCoin() {
            var vv = (v.list && v.list[idx]) || v;
            apiCoin(x.cookie, vv, c.coin, function (err2, res) {
              if ((!err2 && res && res.ok) || ++idx >= 5 || !(v.list && v.list[idx])) {
                x.tasks.push('投币任务：' + (err2 ? '失败（' + err2 + '）' : (res.ok ? '成功（投出 ' + c.coin + ' 枚）' : '失败（' + res.text + '）')));
                if (!res || !res.ok) x.failed = true;
                next();
              } else tryCoin();
            });
          })();
        });
      }
    ], ctx, function (err) {
      if (err === 'NO_COOKIE') {
        ctx.result = 'no_cookie';
        ctx.lines.push('未找到登录态，请用 Safari 打开 bilibili.com 登录后刷新，看到「Cookie 获取成功」即可。');
      } else if (err === 'AUTH') {
        ctx.result = 'auth_failed';
        ctx.lines.push('登录态不可用：' + ctx.authErr);
        ctx.lines.push('请用 Safari 打开 bilibili.com 重新登录刷新重抓 Cookie。');
        if (ctx.src === '网站抓取') {
          var ckObj = loadCk();
          if (ckObj) { ckObj.invalid = true; ckObj.err = ctx.authErr; jset(K.ck, ckObj); }
        }
      } else if (err) {
        ctx.result = 'error';
        ctx.lines.push('执行中断：' + err);
      } else {
        ctx.result = 'done';
        ctx.lines.push('账号：' + (ctx.user.uname || '未知') + '（UID ' + ctx.user.mid + '，Lv' + ctx.user.level + '）');
        ctx.lines.push(ctx.live);
        for (var i = 0; i < ctx.tasks.length; i++) ctx.lines.push(ctx.tasks[i]);
        if (ctx.user.coins !== null) ctx.lines.push('硬币余额：' + ctx.user.coins);
      }
      ctx.ran = true;
      ctx.at = nowSec();

      if (ctx.result === 'done' || ctx.result === 'auth_failed' || ctx.result === 'no_cookie') {
        var h = histLoad();
        h.date = ymd();
        h.at = ctx.at;
        h.result = ctx.result;
        h.user = ctx.user ? (ctx.user.uname || '') : '';
        h.live = ctx.live || '';
        h.tasks = ctx.tasks || [];
        h.lines = ctx.lines;
        h.auto = !manual;
        jset(K.hist, h);
      }
      log('[bili] ' + ctx.lines.join(' / '));
      cb(ctx);
    });
  }

  function checkinNotify(ctx, c) {
    var title = 'B站签到';
    var sub = '';
    var body = ctx.lines.join('\n');
    if (ctx.result === 'done') {
      sub = ctx.failed ? '部分完成' : '已完成';
    } else if (ctx.result === 'auth_failed' || ctx.result === 'no_cookie') {
      sub = '需要重新登录';
    } else {
      sub = '失败';
    }
    var isFail = (ctx.result !== 'done') || ctx.failed;
    if (isFail && !c.notifyFail) {
      log('[bili] 失败通知已关闭，跳过通知');
      return;
    }
    notify(title, sub, body);
  }

  function autoFlow(c, manual) {
    var h = histLoad();
    var hasArg = (typeof $argument === 'string' && $argument.length > 0);
    /* 在 Surge 脚本编辑器里点运行/模拟 cron 时往往没有 $argument，此时视为手动调试，强制执行并弹通知 */
    if (!hasArg) {
      manual = true;
      log('[bili] 检测到未传入 $argument（脚本编辑器模拟运行），强制执行签到并发送通知');
    }
    if (!manual && c.auto === false) {
      log('[bili] 自动签到已关闭，跳过');
      return finish();
    }
    if (!manual && h.date === ymd() && h.auto) {
      log('[bili] 今日已自动执行过，跳过');
      return finish();
    }
    doCheckin(c, manual, function (ctx) {
      checkinNotify(ctx, c);
      finish();
    });
  }

  function ruleDone() { finish({ matched: false }); }

  function manualStatus(c) {
    var s = loadCk();
    var h = histLoad();
    if (!s || !s.cookie) {
      notify('B站签到状态', '尚未登录',
        '用 Safari 打开 bilibili.com 登录后刷新，看到「Cookie 获取成功」即可。');
      return finish();
    }
    apiNav(s.cookie, function (err, user) {
      var lines = [];
      if (err) {
        lines.push('登录态不可用：' + err);
        lines.push('用 Safari 打开 bilibili.com 重新登录刷新重抓 Cookie。');
        notify('B站签到状态', '需要重新登录', lines.join('\n'));
        return finish();
      }
      lines.push('账号：' + (user.uname || '未知') + '（UID ' + user.mid + '，Lv' + user.level + '）');
      lines.push('硬币：' + (user.coins === null ? '未知' : user.coins) + (user.vip ? '　大会员' : ''));
      lines.push('登录态保存于：' + (s.at ? new Date(s.at * 1000).toLocaleString() : '未知'));
      if (h.date === ymd() && h.lines && h.lines.length) {
        lines.push('—— 今日执行 ——');
        for (var i = 0; i < h.lines.length; i++) {
          if (i === 0 && /^账号：/.test(h.lines[i])) continue;
          lines.push(h.lines[i]);
        }
        lines.push('时间：' + ymd(new Date(h.at * 1000)) + ' ' + hms(new Date(h.at * 1000)));
      } else {
        lines.push('今日尚未执行签到。');
      }
      notify('B站签到状态', '正常', lines.join('\n'));
      finish();
    });
  }

  function triggerFlow(c) { return ruleDone(); }

  function main() {
    var c = conf();
    log('[bili] mode=' + c.mode + ' trigger=' + trigger() + ' auto=' + c.auto +
        ' share=' + c.share + ' coin=' + c.coin);
    try {
      if (c.mode === 'trigger') return triggerFlow(c);
      if (c.mode === 'status') return manualStatus(c);
      if (c.mode === 'manual') return autoFlow(c, true);
      return autoFlow(c, false);
    } catch (e) {
      log('[bili] 异常：' + (e && e.message ? e.message : e));
      if (c.mode === 'trigger') return ruleDone();
      return finish();
    }
  }

  return {
    main: main,
    _test: {
      conf: conf,
      pickCookies: pickCookies,
      cookieString: cookieString,
      hasTicket: hasTicket,
      csrfOf: csrfOf,
      headerList: headerList,
      ymd: ymd,
      num: num,
      maskCookie: maskCookie,
      doCheckin: doCheckin,
      triggerFlow: triggerFlow,
      manualStatus: manualStatus,
      apiNav: apiNav
    }
  };
})();

BILI_APP.main();
