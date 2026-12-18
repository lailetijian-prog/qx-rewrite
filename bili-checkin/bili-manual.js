/* B站签到 + 扫码登录 —— 构建产物，请勿直接编辑；源文件：qrcode.js + main.js */
/* QR Code Model 2 encoder, adapted from Nayuki QR-Code-generator (MIT).
 * This self-contained ES5/ES6 implementation emits byte-mode UTF-8 QR matrices.
 * Copyright (c) Project Nayuki; https://www.nayuki.io/page/qr-code-generator-library
 * MIT License: https://opensource.org/licenses/MIT
 */
(function(root){
"use strict";
var ECC=[
[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
[-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30],
[-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]
];
var BLOCKS=[
[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
[-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
[-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]
];
var ECL={L:0,M:1,Q:2,H:3};
function utf8(s){var a=[],i=0,c,d; s=String(s); while(i<s.length){c=s.charCodeAt(i++); if(c>=55296&&c<=56319&&i<s.length){d=s.charCodeAt(i); if(d>=56320&&d<=57343){i++;c=65536+((c-55296)<<10)+(d-56320);}else c=65533;}else if(c>=56320&&c<=57343)c=65533;
if(c<128)a.push(c);else if(c<2048)a.push(192|(c>>6),128|(c&63));else if(c<65536)a.push(224|(c>>12),128|((c>>6)&63),128|(c&63));else a.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63));} return a;}
function rawModules(v){var r=(16*v+128)*v+64;if(v>=2){var n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36;}return r;}
function dataWords(v,e){return Math.floor(rawModules(v)/8)-ECC[e][v]*BLOCKS[e][v];}
function bits(v,n,a){for(var i=n-1;i>=0;i--)a.push((v>>>i)&1);}
function gf(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^(((z>>>7)&1)*285);z^=((y>>>i)&1)*x;}return z;}
function rsDiv(deg){var r=[],i,j;for(i=0;i<deg;i++)r.push(0);r[deg-1]=1;var root=1;for(i=0;i<deg;i++){for(j=0;j<deg;j++){r[j]=gf(r[j],root);if(j+1<deg)r[j]^=r[j+1];}root=gf(root,2);}return r;}
function rsRem(dat,div){var res=[],i,j;for(i=0;i<div.length;i++)res.push(0);for(i=0;i<dat.length;i++){var f=dat[i]^res[0];for(j=0;j<res.length-1;j++)res[j]=res[j+1];res[res.length-1]=0;for(j=0;j<res.length;j++)res[j]^=gf(div[j],f);}return res;}
function qr(text,ecl){var by=utf8(text),el=ecl==null?1:ECL[String(ecl).toUpperCase()];if(el===undefined)throw Error('ecl must be L, M, Q, or H');var ver,used;
for(ver=1;ver<=40;ver++){used=4+(ver<10?8:16)+by.length*8;if(used<=dataWords(ver,el)*8)break;}if(ver>40)throw Error('Data too long');
var b=[];bits(4,4,b);bits(by.length,ver<10?8:16,b);for(var i=0;i<by.length;i++)bits(by[i],8,b);var cap=dataWords(ver,el)*8;for(i=0;i<Math.min(4,cap-b.length);i++)b.push(0);while(b.length%8)b.push(0);for(var pad=236;b.length<cap;pad^=236^17)bits(pad,8,b);
var data=[];for(i=0;i<b.length;i+=8){var val=0;for(var j=0;j<8;j++)val=(val<<1)|b[i+j];data.push(val);}
var nb=BLOCKS[el][ver],eccn=ECC[el][ver],raw=Math.floor(rawModules(ver)/8),shortN=nb-raw%nb,shortLen=Math.floor(raw/nb),blocks=[],k=0,div=rsDiv(eccn);
for(i=0;i<nb;i++){var cnt=shortLen-eccn+(i<shortN?0:1),dat=data.slice(k,k+cnt);k+=cnt;var ec=rsRem(dat,div);if(i<shortN)dat.push(0);blocks.push(dat.concat(ec));}
var all=[];for(i=0;i<blocks[0].length;i++)for(j=0;j<nb;j++)if(i!=shortLen-eccn||j>=shortN)all.push(blocks[j][i]);
var n=ver*4+17,m=[],f=[];for(i=0;i<n;i++){m.push([]);f.push([]);for(j=0;j<n;j++){m[i].push(false);f[i].push(false);}}
function set(x,y,d){m[y][x]=!!d;f[y][x]=true;}
for(i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
function finder(cx,cy){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var x=cx+dx,y=cy+dy;if(x>=0&&x<n&&y>=0&&y<n){var z=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,z!==2&&z!==4);}}}
finder(3,3);finder(n-4,3);finder(3,n-4);
var align=[];if(ver>1){var na=Math.floor(ver/7)+2,step=Math.floor((ver*8+na*3+5)/(na*4-4))*2;align=[6];for(var pos=n-7;align.length<na;pos-=step)align.splice(1,0,pos);}
for(i=0;i<align.length;i++)for(j=0;j<align.length;j++)if(!(i===0&&j===0||i===0&&j===align.length-1||i===align.length-1&&j===0)){for(var dy2=-2;dy2<=2;dy2++)for(var dx2=-2;dx2<=2;dx2++)set(align[i]+dx2,align[j]+dy2,Math.max(Math.abs(dx2),Math.abs(dy2))!==1);}
function format(mask){var fmt=[1,0,3,2][el]*8+mask,rem=fmt;for(var z=0;z<10;z++)rem=(rem<<1)^((rem>>>9)*1335);var val=((fmt<<10)|rem)^21522;function bit(x,i){return ((x>>>i)&1)!==0;}for(var q=0;q<=5;q++)set(8,q,bit(val,q));set(8,7,bit(val,6));set(8,8,bit(val,7));set(7,8,bit(val,8));for(q=9;q<15;q++)set(14-q,8,bit(val,q));for(q=0;q<8;q++)set(n-1-q,8,bit(val,q));for(q=8;q<15;q++)set(8,n-15+q,bit(val,q));set(8,n-8,true);}
format(0);
if(ver>=7){var rv=ver;for(i=0;i<12;i++)rv=(rv<<1)^((rv>>>11)*7973);var vv=(ver<<12)|rv;for(i=0;i<18;i++){var cl=((vv>>>i)&1)!==0,x=n-11+i%3,y=Math.floor(i/3);set(x,y,cl);set(y,x,cl);}}
var bitidx=0;for(var right=n-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<n;vert++)for(j=0;j<2;j++){var xx=right-j,up=((right+1)&2)===0,yy=up?n-1-vert:vert;if(!f[yy][xx]&&bitidx<all.length*8){m[yy][xx]=((all[bitidx>>>3]>>>(7-(bitidx&7)))&1)!==0;bitidx++;}}}
function masked(mask,x,y){switch(mask){case 0:return (x+y)%2===0;case 1:return y%2===0;case 2:return x%3===0;case 3:return (x+y)%3===0;case 4:return (Math.floor(x/3)+Math.floor(y/2))%2===0;case 5:return x*y%2+x*y%3===0;case 6:return (x*y%2+x*y%3)%2===0;default:return ((x+y)%2+x*y%3)%2===0;}}
function penalty(){var score=0,x,y,c,run,rc,hist;function addhist(h,r){h.unshift(r);h.pop();}function count(h){var n1=h[1],core=n1>0&&h[2]===n1&&h[3]===n1&&h[4]===n1&&h[5]===n1;return (core&&h[0]>=n1*4&&h[6]>=n1?1:0)+(core&&h[6]>=n1*4&&h[0]>=n1?1:0);}function terminate(color,r,h){if(color){addhist(h,r);r=0;}addhist(h,r);return count(h);}
for(var axis=0;axis<2;axis++)for(var line=0;line<n;line++){rc=false;run=0;hist=[0,0,0,0,0,0,0];for(var t=0;t<n;t++){x=axis?line:t;y=axis?t:line;c=m[y][x];if(c===rc){run++;if(run===5)score+=3;else if(run>5)score++;}else{addhist(hist,run);if(!rc)score+=count(hist)*40;rc=c;run=1;}}score+=terminate(rc,run,hist)*40;}
for(y=0;y<n-1;y++)for(x=0;x<n-1;x++)if(m[y][x]===m[y][x+1]&&m[y][x]===m[y+1][x]&&m[y][x]===m[y+1][x+1])score+=3;
var dark=0;for(y=0;y<n;y++)for(x=0;x<n;x++)if(m[y][x])dark++;score+=(Math.ceil(Math.abs(dark*20-n*n*10)/(n*n))-1)*10;return score;}
var best=0,bestScore=1e9;for(var mask=0;mask<8;mask++){for(y=0;y<n;y++)for(x=0;x<n;x++)if(!f[y][x]&&masked(mask,x,y))m[y][x]=!m[y][x];format(mask);var sc=penalty();if(sc<bestScore){bestScore=sc;best=mask;}for(y=0;y<n;y++)for(x=0;x<n;x++)if(!f[y][x]&&masked(mask,x,y))m[y][x]=!m[y][x];}for(y=0;y<n;y++)for(x=0;x<n;x++)if(!f[y][x]&&masked(best,x,y))m[y][x]=!m[y][x];format(best);
var rows=[];for(y=0;y<n;y++){var s='';for(x=0;x<n;x++)s+=m[y][x]?'1':'0';rows.push(s);}return {size:n,rows:rows};}
function optsQuiet(o,d){if(o&&o.quiet!==undefined){var q=Number(o.quiet);if(q<0||q!==Math.floor(q))throw Error('quiet must be a nonnegative integer');return q;}return d;}
function cell(a,x,y){return y>=0&&y<a.size&&x>=0&&x<a.size&&a.rows[y].charAt(x)==='1';}
function text(a,o){o=o||{};var q=optsQuiet(o,2),d=o.dark===undefined?'██':String(o.dark),l=o.light===undefined?'  ':String(o.light),out=[];for(var y=-q;y<a.size+q;y++){var s='';for(var x=-q;x<a.size+q;x++)s+=cell(a,x,y)?d:l;out.push(s);}return out.join('\n');}
function half(a,o){o=o||{};var q=optsQuiet(o,2),out=[],h=a.size+2*q,w=h;for(var y=-q;y<a.size+q;y+=2){var s='';for(var x=-q;x<a.size+q;x++){var t=cell(a,x,y),b=cell(a,x,y+1);s+=t?(b?'█':'▀'):(b?'▄':' ');}out.push(s);}return out.join('\n');}
function bytesPng(a,scale,o){o=o||{};var q=optsQuiet(o,4);scale=scale==null?6:Number(scale);if(scale<1||scale!==Math.floor(scale))throw Error('scale must be a positive integer');var w=(a.size+2*q)*scale,h=w,rowbytes=Math.ceil(w/8),raw=[];for(var y=0;y<h;y++){raw.push(0);var line=[];for(var k=0;k<rowbytes;k++)line.push(255);for(var x=0;x<w;x++){var dark=cell(a,Math.floor(x/scale)-q,Math.floor(y/scale)-q);if(dark)line[x>>>3]&=~(128>>(x&7));}for(k=0;k<rowbytes;k++)raw.push(line[k]);}
var z=[120,1],p=0;while(p<raw.length){var n=Math.min(65535,raw.length-p),last=p+n===raw.length;z.push(last?1:0,n&255,(n>>>8)&255,(~n)&255,((~n)>>>8)&255);for(var r=0;r<n;r++)z.push(raw[p+r]);p+=n;}var s1=1,s2=0;for(p=0;p<raw.length;p++){s1=(s1+raw[p])%65521;s2=(s2+s1)%65521;}z.push((s2>>>8)&255,s2&255,(s1>>>8)&255,s1&255);
function crc(a1){var c=4294967295;for(var ii=0;ii<a1.length;ii++){c^=a1[ii];for(var jj=0;jj<8;jj++)c=(c>>>1)^((c&1)?3988292384:0);}return (c^4294967295)>>>0;}function chunk(type,data){var t=[];for(var ii=0;ii<type.length;ii++)t.push(type.charCodeAt(ii));var v=t.concat(data),len=data.length;return [(len>>>24)&255,(len>>>16)&255,(len>>>8)&255,len&255].concat(v,[(crc(v)>>>24)&255,(crc(v)>>>16)&255,(crc(v)>>>8)&255,crc(v)&255]);}function be32(n){return [(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];}
var png=[137,80,78,71,13,10,26,10].concat(chunk('IHDR',be32(w).concat(be32(h),[1,0,0,0,0])),chunk('IDAT',z),chunk('IEND',[]));var alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',b64='';for(p=0;p<png.length;p+=3){var v=(png[p]<<16)|((png[p+1]||0)<<8)|(png[p+2]||0);b64+=alphabet[(v>>>18)&63]+alphabet[(v>>>12)&63]+(p+1<png.length?alphabet[(v>>>6)&63]:'=')+(p+2<png.length?alphabet[v&63]:'=');}return b64;}
var lib={qr_matrix:qr,qr_to_text:text,qr_to_halfblock:half,qr_to_png_base64:bytesPng};root.QRLIB=lib;if(typeof module!=='undefined'&&module.exports)module.exports=lib;
})(typeof globalThis!=='undefined'?globalThis:(typeof global!=='undefined'?global:this));

/* B站硬币 v1（Quantumult X 版，源自 zhiaon Surge 模块 bili-checkin v1.2.2，硬币专用精简）
 * 只保留：扫码保存登录态、直播签到尝试、银瓜子换硬币、硬币余额通知。
 * 已去掉：分享、投币（花硬币）、观看/任务状态。
 * 注意：网页 Cookie 请求触发不了每日登录 +1 硬币，只有打开 B站 App 才行；
 *       直播签到活动 B站已下线，脚本会识别并跳过。银瓜子足够时每天可换 1 硬币。
 * 模式（脚本 URL #fragment）：#mode=scan 扫码登录 / #mode=auto 定时 / #mode=manual 手动
 *                            #mode=status 状态 / 无 fragment 且有 $request 时为打开App触发
 */
(function () {
  'use strict';
  var VERSION = 'v3-manual';
  console.log('[bili-coin] ' + VERSION + ' start');
  var API = { main: 'https://api.bilibili.com', live: 'https://api.live.bilibili.com', pass: 'https://passport.bilibili.com' };
  var UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
  var K = { ck: 'bili_ck_v1', qr: 'bili_qr_v1', tip: 'bili_tip_v1', hist: 'bili_coin_hist_v1' };
  var done = false;
  function finish(v) { if (done) return; done = true; try { $done(v || {}); } catch (e) {} }
  function sget(k) { try { return $prefs.valueForKey(k); } catch (e) { return null; } }
  function sset(k, v) { try { return $prefs.setValueForKey(v, k); } catch (e) { return false; } }
  function jget(k) { var s = sget(k); if (!s) return null; try { return JSON.parse(s); } catch (e) { return null; } }
  function jset(k, o) { return sset(k, JSON.stringify(o)); }
  function notify(t, s, b, opt) { try { $notify(t, s || '', b || '', opt || {}); } catch (e) {} }
  function nowSec() { return Math.floor(Date.now() / 1000); }
  function params() {
    var out = {}, src = '';
    try { src = ($environment && $environment.sourcePath) || ''; } catch (e) {}
    var frag = src.split('#')[1] || (src.split('?')[1] || '').split('#')[0];
    frag.split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) out[p[0]] = decodeURIComponent(p.slice(1).join('=') || ''); });
    return out;
  }
  function http(o) {
    var headers = { 'User-Agent': UA, 'Referer': o.referer || 'https://www.bilibili.com/', 'Origin': 'https://www.bilibili.com' };
    if (o.cookie) headers['Cookie'] = o.cookie;
    if (o.body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    return $task.fetch({ url: o.url, method: o.method || 'GET', headers: headers, body: o.body, timeout: o.timeout || 15 })
      .then(function (r) {
        var json = null; try { json = JSON.parse(r.body); } catch (e) {}
        return { status: r.statusCode, headers: r.headers || {}, text: r.body, json: json };
      });
  }
  function csrfOf(ck) { var m = /(?:^|;\s*)bili_jct=([^;]+)/.exec(ck || ''); return m ? m[1] : ''; }
  function loadCookie() {
    var o = jget(K.ck);
    if (o && o.cookie) return o.cookie;
    var old = sget('cookie_bilibili'); /* 兼容旧 bilibiliCoins 抓取 */
    if (old) {
      if (/SESSDATA=/.test(old)) return old;
      try { var j = JSON.parse(old); if (j && /SESSDATA=/.test(j.cookie || '')) return j.cookie; } catch (e) {}
    }
    return '';
  }
  function apiNav(ck) {
    return http({ url: API.main + '/x/web-interface/nav', cookie: ck }).then(function (r) {
      var j = r.json;
      if (!j || j.code !== 0 || !j.data || !j.data.isLogin) throw new Error('登录态已失效' + (j && j.message ? '（' + j.message + '）' : ''));
      return { coins: typeof j.data.money === 'number' ? j.data.money : null };
    });
  }
  function liveSign(ck) {
    return http({ url: API.live + '/xlive/web-ucenter/v1/sign/WebGetSignInfo', cookie: ck, referer: 'https://link.bilibili.com/p/center/index' })
      .then(function (r) {
        var j = r.json;
        if (!j || j.code !== 0) return '直播签到：状态查询失败' + (j && j.message ? '（' + j.message + '）' : '');
        if (j.data && j.data.status === 1) return '直播签到：今日已签';
        return http({ url: API.live + '/xlive/web-ucenter/v1/sign/DoSign', cookie: ck, referer: 'https://link.bilibili.com/p/center/index' })
          .then(function (r2) {
            var j2 = r2.json;
            if (j2 && j2.code === 0) return '直播签到：成功' + (j2.data && j2.data.text ? '（' + j2.data.text + '）' : '');
            if (j2 && j2.code === 1011040) return '直播签到：今日已签';
            if (j2 && j2.message && /下线|已结束|不可用|不支持/.test(j2.message)) return '直播签到：活动已下线，跳过';
            return '直播签到：失败' + (j2 && j2.message ? '（' + j2.message + '）' : '');
          });
      }).catch(function (e) { return '直播签到：网络错误'; });
  }
  function silver2coin(ck) {
    var csrf = csrfOf(ck);
    if (!csrf) return Promise.resolve('银瓜子换硬币：Cookie 缺 bili_jct，跳过');
    return http({ method: 'POST', url: API.live + '/xlive/revenue/v1/wallet/silver2coin', cookie: ck,
      body: 'csrf=' + encodeURIComponent(csrf) + '&csrf_token=' + encodeURIComponent(csrf),
      referer: 'https://link.bilibili.com/p/center/index' })
      .then(function (r) {
        var j = r.json;
        if (j && j.code === 0) return '银瓜子换硬币：成功 +' + ((j.data && j.data.coin) || 1);
        return '银瓜子换硬币：未兑换' + (j && j.message ? '（' + j.message + '）' : '');
      }).catch(function () { return '银瓜子换硬币：网络错误'; });
  }
  function coinFlow(manual) {
    var ck = loadCookie();
    if (!ck) { notify('B站硬币', '尚未登录', '先运行「B站扫码登录」任务，或打开 B站 App 触发弹码。'); return finish(); }
    var today = new Date().toDateString(), h = jget(K.hist) || {};
    if (!manual && h.date === today) { console.log('[bili-coin] 今日已执行，跳过'); return finish(); }
    apiNav(ck).then(function (before) {
      return liveSign(ck).then(function (live) {
        return silver2coin(ck).then(function (silver) {
          return apiNav(ck).catch(function () { return before; }).then(function (after) {
            var lines = [live, silver];
            if (before.coins !== null && after.coins !== null)
              lines.push('硬币：' + before.coins + ' → ' + after.coins + (after.coins > before.coins ? '（+' + (after.coins - before.coins) + '）' : ''));
            lines.push('每日登录 +1 需打开 B站 App，脚本触发不了。');
            jset(K.hist, { date: today, at: nowSec(), lines: lines });
            console.log('[bili-coin] ' + lines.join(' / '));
            notify('B站硬币', after.coins > before.coins ? '硬币 +' + (after.coins - before.coins) : '已执行', lines.join('\n'));
            finish();
          });
        });
      });
    }).catch(function (e) {
      notify('B站硬币', '需要重新登录', String(e && e.message || e) + '\n运行「B站扫码登录」任务重新扫码。');
      finish();
    });
  }
  /* ---- 扫码登录 ---- */
  function pickCookies(headers, jumpUrl) {
    var jar = {}, sc = '';
    for (var k in headers) if (k.toLowerCase() === 'set-cookie') sc = headers[k];
    String(sc || '').split(/,\\s*(?=[^=;,\\s]+=)/).forEach(function (part) {
      var pair = part.split(';')[0] || '', eq = pair.indexOf('=');
      if (eq > 0) jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
    });
    if (jumpUrl) String(jumpUrl).split('?')[1] && String(jumpUrl).split('?')[1].split('&').forEach(function (seg) {
      var kv = seg.split('='), key = decodeURIComponent(kv[0] || '');
      if (/^(SESSDATA|bili_jct|DedeUserID|DedeUserID__ckMd5|sid)$/i.test(key) && !jar[key]) {
        var v = kv.slice(1).join('='); try { v = decodeURIComponent(v); } catch (e) {} jar[key] = v;
      }
    });
    return jar;
  }
  function qrGenerate() {
    return http({ url: API.pass + '/x/passport-login/web/qrcode/generate?source=main-fe-header' }).then(function (r) {
      var j = r.json;
      if (!j || j.code !== 0 || !j.data || !j.data.qrcode_key) throw new Error('生成二维码失败');
      return { key: j.data.qrcode_key, url: j.data.url, ts: nowSec() };
    });
  }
  function qrPollOnce(st) {
    return http({ url: API.pass + '/x/passport-login/web/qrcode/poll?qrcode_key=' + encodeURIComponent(st.key) + '&source=main-fe-header' })
      .then(function (r) {
        var j = r.json, d = (j && j.data) || {};
        if (d.code === 0) {
          var jar = pickCookies(r.headers, d.url);
          if (!jar.SESSDATA || !jar.bili_jct) { notify('B站扫码登录', '未取到完整登录态', '请重新扫码。'); return 'fail'; }
          var ck = ['SESSDATA', 'bili_jct', 'DedeUserID', 'DedeUserID__ckMd5', 'sid']
            .filter(function (k) { return jar[k]; }).map(function (k) { return k + '=' + jar[k]; }).join('; ');
          jset(K.ck, { cookie: ck, at: nowSec() });
          jset(K.qr, {});
          notify('B站扫码登录', '登录成功', '登录态已保存到本机。');
          return 'ok';
        }
        if (d.code === 86038) { jset(K.qr, {}); return 'expired'; }
        if (d.code === 86090 && !st.scanned) { st.scanned = true; jset(K.qr, st); notify('B站扫码登录', '已扫码', '请在哔哩哔哩 App 内确认。'); }
        return 'wait';
      });
  }
  function postQr(st) {
    var png = '';
    try { png = QRLIB.qr_to_png_base64(QRLIB.qr_matrix(st.url, 'L'), 6); } catch (e) {}
    var opt = { 'open-url': st.url };
    if (png) opt['media-url'] = 'data:image/png;base64,' + png;
    notify('B站扫码登录', '用哔哩哔哩 App 扫一扫', '二维码约 3 分钟有效，扫完在 App 内确认。图片不显示就点通知。', opt);
    sset(K.tip, String(nowSec()));
  }
  function scanFlow() {
    qrGenerate().then(function (st) {
      jset(K.qr, st); postQr(st);
      var tries = 0;
      (function loop() {
        if (++tries > 36) { notify('B站扫码登录', '二维码过期', '重新运行扫码任务。'); return finish(); }
        setTimeout(function () {
          qrPollOnce(st).then(function (s) { if (s === 'wait') loop(); else finish(); })
            .catch(function () { loop(); });
        }, 3000);
      })();
    }).catch(function (e) { notify('B站扫码登录', '生成失败', String(e && e.message || e)); finish(); });
  }
  function triggerFlow() {
    /* 打开 B站 App（nav 请求）时：已有登录态不打扰；没有才弹码，之后每次 nav 轮询一次 */
    if (loadCookie()) return finish({});
    var st = jget(K.qr), t = nowSec();
    if (st && st.key && t - (st.ts || 0) < 120) {
      if (t - (parseInt(sget(K.tip) || '0', 10) || 0) >= 20) postQr(st);
      return qrPollOnce(st).then(function () { finish({}); }).catch(function () { finish({}); });
    }
    qrGenerate().then(function (st2) { jset(K.qr, st2); postQr(st2); finish({}); })
      .catch(function () { finish({}); });
  }
  function statusFlow() {
    var ck = loadCookie();
    if (!ck) { notify('B站硬币状态', '尚未登录', '运行「B站扫码登录」任务。'); return finish(); }
    apiNav(ck).then(function (u) {
      var h = jget(K.hist) || {};
      notify('B站硬币状态', '正常', '硬币：' + (u.coins === null ? '未知' : u.coins) +
        (h.lines ? '\n' + h.lines.join('\n') : '\n今日尚未执行。'));
      finish();
    }).catch(function (e) { notify('B站硬币状态', '登录失效', String(e && e.message || e)); finish(); });
  }
  var p = params(), mode = 'manual';
  try {
    if (mode === 'scan') scanFlow();
    else if (mode === 'status') statusFlow();
    else if (mode === 'manual') coinFlow(true);
    else if (mode === 'auto') coinFlow(false);
    else if (typeof $request !== 'undefined' && $request) triggerFlow();
    else coinFlow(false);
  } catch (e) { console.log('[bili-coin] 异常 ' + (e && e.message || e)); finish({}); }
})();
