/**
 * 滴滴充电 · 会员中心每日签到（圈X版，由 xiaokaig/loon-scripts 转换）
 *
 * 用法（同一个脚本两种模式）：
 *   1) http-request 模式：拦截 energy.xiaojukeji.com 的任何请求，自动抓取 ticket 并保存；
 *      顺带触发一次签到检查（同一分钟内的其他请求不会重复触发）。
 *   2) cron 模式：每天定时用已保存的 ticket 调用签到接口。
 *
 * 说明：该接口只校验 ticket（Alipay 小程序身份票据），wsgsig 实测非必需。
 */

var KEY_TICKET = 'didi_charge_ticket';
var KEY_SIGNED = 'didi_charge_signed_date';
var KEY_TRY = 'didi_charge_last_try';

var CENTER_URL = 'https://energy.xiaojukeji.com/am/marketing/api/member/facade/charge/member/center?source=9&ttid=ali';
var SIGN_URL = 'https://energy.xiaojukeji.com/am/marketing/api/member/charge/activity/sign/doSign?source=9&ttid=ali';
var UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/24C5037i ChannelId(18) Ariver/1.1.0 AliApp(AP/12.12.62.6000) Nebula WK';

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function todayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function nowSec() { return Math.floor(Date.now() / 1000); }
function log(msg) { console.log('[didi-charge] ' + msg); }
console.log('[didi-charge] v1-qx');
function notify(subtitle, body) { $notify('滴滴充电签到', subtitle, body || ''); }

function postJSON(url, ticket, obj) {
  return $task.fetch({
    url: url,
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'ticket': ticket,
      'accept': '*/*',
      'user-agent': UA
    },
    body: JSON.stringify(obj)
  }).then(function (resp) {
    try {
      return JSON.parse(resp.body);
    } catch (e) {
      throw new Error('响应非 JSON: ' + String(resp.body).slice(0, 120));
    }
  }, function (err) {
    throw new Error('网络错误: ' + (err && err.error ? err.error : err));
  });
}

function captureTicket() {
  var headers = $request.headers || {};
  var ticket = '';
  Object.keys(headers).forEach(function (k) {
    if (k.toLowerCase() === 'ticket') ticket = headers[k];
  });
  if (!ticket) {
    var m = String($request.url || '').match(/[?&]ticket=([^&]+)/);
    if (m) ticket = decodeURIComponent(m[1]);
  }
  if (ticket && ticket !== 'undefined' && ticket !== $prefs.valueForKey(KEY_TICKET)) {
    $prefs.setValueForKey(ticket, KEY_TICKET);
    log('ticket 已更新');
    notify('ticket 已保存', '之后每天 08:05 自动签到');
  }
  return ticket || $prefs.valueForKey(KEY_TICKET) || '';
}

// 返回 Promise；quietWhenSigned=true 时“今日已签到”只写日志不弹通知
function doCheckIn(ticket, quietWhenSigned) {
  var today = todayStr();
  return postJSON(CENTER_URL, ticket, {
    source: 9,
    ticket: ticket,
    token: ticket,
    tokenId: ticket,
    hasLocationAccess: false,
    fromWeChat: false,
    amChannel: '20009',
    cityId: '1',
    ttid: 'ali'
  }).then(function (center) {
    if (center.status === 10008 || center.code === 'TICKET ERROR') {
      notify('ticket 已失效', '请打开支付宝里的「滴滴充电」小程序一次，ticket 会自动刷新');
      return;
    }
    var rights = center.data && center.data.memberSignRightsDetail;
    if (!rights) {
      notify('查询签到状态失败', (center.code || '') + ' ' + (center.msg || '') + ' [' + center.status + ']');
      return;
    }
    var list = rights.signInfo || [];
    var sign = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].excitationId) { sign = list[i]; break; }
    }
    if (!sign) { notify('未找到签到活动', '会员中心返回里没有 signInfo'); return; }

    var task = sign.signTaskDTO || {};
    var records = task.signRecordDTOList || [];
    var signedToday = records.some(function (r) { return r.signDate === today; });
    var days = task.continuousDays != null ? task.continuousDays : records.length;

    if (signedToday) {
      $prefs.setValueForKey(today, KEY_SIGNED);
      log('今日 ' + today + ' 已签到，连续 ' + days + ' 天，跳过');
      if (!quietWhenSigned) notify('今日已签到', '已连续签到 ' + days + ' 天');
      return;
    }

    var prize = '';
    (task.signPrizeDTOList || []).forEach(function (p) {
      if (p.prizeDate === today && p.prizeDTOList && p.prizeDTOList.length) {
        prize = p.prizeDTOList.map(function (x) { return x.prizeName; })
          .filter(function (x) { return !!x; }).join('、');
      }
    });

    return postJSON(SIGN_URL, ticket, {
      source: 9,
      ticket: ticket,
      token: ticket,
      tokenId: ticket,
      cityId: '1',
      excitationId: sign.excitationId,
      ttid: 'ali'
    }).then(function (res) {
      if (res.success) {
        var sr = (res.data && res.data.signResult) || {};
        var nd = sr.continuousDays != null ? sr.continuousDays : (days + 1);
        $prefs.setValueForKey(today, KEY_SIGNED);
        var msg = '已连续签到 ' + nd + ' 天';
        if (prize) msg += '｜今日奖励：' + prize;
        notify('签到成功', msg);
        log('签到成功：' + msg);
      } else {
        notify('签到失败', (res.msg || '未知错误') + ' [' + (res.code || '') + ' ' + res.status + ']');
        log('签到失败：' + (res.code || '') + ' ' + (res.msg || '') + ' [' + res.status + ']');
      }
    });
  }).catch(function (e) {
    notify('签到异常', e && e.message ? e.message : String(e));
  });
}

(function main() {
  if (typeof $request !== 'undefined' && $request) {
    // ---- http-request 模式：抓 ticket，并在冷却时间外用新 ticket 尝试签到 ----
    var ticket = captureTicket();
    var last = parseInt($prefs.valueForKey(KEY_TRY) || '0', 10);
    var signed = $prefs.valueForKey(KEY_SIGNED);
    var canTry = !!ticket && signed !== todayStr() && (nowSec() - last > 60);
    if (canTry) {
      $prefs.setValueForKey(String(nowSec()), KEY_TRY);
      doCheckIn(ticket, true).then(function () { $done({}); }, function () { $done({}); });
    } else {
      $done({});
    }
    return;
  }

  // ---- cron 模式：定时签到 ----
  var t = $prefs.valueForKey(KEY_TICKET);
  if (!t) {
    notify('未获取到 ticket', '请先在支付宝里打开一次「滴滴充电」小程序');
    $done();
    return;
  }
  doCheckIn(t, true).then(function () { $done(); }, function () { $done(); });
})();
