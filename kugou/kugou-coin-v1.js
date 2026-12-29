// 酷狗概念版轻量版 v1（圈X）
// 上游参考：yang7758258/ohhh_QL-Script kugou_concept_daily.js v1.7-align（签名/接口照抄，逻辑轻量化）
// 功能：签到（裸签，无广告双倍）+ 全任务 check_risk→submit + 2191 进度/补领 + 抽奖/好礼只读
//       + 提现档位只读提示（不自动提现、无 openid，手动在 App 提）
// 定时金币 1105 由 kugou-coin-v1.js 单独每 10 分钟轻量跑（本文件 MODE=main）。
// 凭据复用探针本机存储 kugou_probe_cred，抓取只存本机，日志/通知只显示字段长度，不露全值。
console.log("[kugou-coin] v1-qx start");

var MODE = "coin";
var CRED_KEY = "kugou_probe_cred";
var HOST = "gateway.kugou.com";
var SALT = "NVPh5oo715z5DIWAeQlhMDsWXXQV4hwt";
var DEF = { appid: "3114", srcappid: "2919", clientver: "12530" };
var P = {
  userInfo: "/yutc/youth/v1/user/info",
  signState: "/yutc/youth/v1/task/sign_state",
  signon: "/yutc/youth/v1/task/signon",
  infos: "/yutc/youth/v1/system/infos",
  checkRisk: "/yutc/youth/v1/task/check_risk",
  submit: "/yutc/youth/v1/task/submit",
  taskInfo: "/yutc/youth/v1/task/info",
  lotteryInfo: "/yutc/youth/v1/lottery/info",
  giftList: "/yutc/youth/v1/gift/list",
  wdLevels: "/yutc/youth/v1/withdraw/levels"
};

function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(k) { try { return JSON.parse($prefs.valueForKey(k) || "null"); } catch (e) { return null; } }
function log(s) { console.log("[kugou-coin] v1-qx " + s); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function parseQuery(url) {
  var q = {}, i = String(url || "").indexOf("?");
  if (i < 0) return q;
  String(url).slice(i + 1).split("&").forEach(function (p) {
    var j = p.indexOf("=");
    if (j > 0) { try { q[p.slice(0, j)] = decodeURIComponent(p.slice(j + 1)); } catch (e) { q[p.slice(0, j)] = p.slice(j + 1); } }
  });
  return q;
}

function md5cycle(x, k) {
  var a = x[0], b = x[1], c = x[2], d = x[3];
  function ff(a, b, c, d, x, s, t) { a = (a + (b & c | ~b & d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function gg(a, b, c, d, x, s, t) { a = (a + (b & d | c & ~d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function hh(a, b, c, d, x, s, t) { a = (a + (b ^ c ^ d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function ii(a, b, c, d, x, s, t) { a = (a + (c ^ (b | ~d)) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586); c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
  a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426); c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
  a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417); c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
  a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101); c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);
  a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632); c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
  a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083); c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
  a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690); c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
  a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784); c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);
  a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463); c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
  a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353); c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
  a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222); c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
  a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835); c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);
  a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415); c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
  a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606); c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
  a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744); c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
  a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379); c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);
  x[0] = (x[0] + a) | 0; x[1] = (x[1] + b) | 0; x[2] = (x[2] + c) | 0; x[3] = (x[3] + d) | 0;
}
function md5(s) {
  var bytes = unescape(encodeURIComponent(s)), n = bytes.length, state = [1732584193, -271733879, -1732584194, 271733878], i, k = [];
  for (i = 64; i <= bytes.length; i += 64) {
    for (var j = 0; j < 16; j++) k[j] = bytes.charCodeAt(i - 64 + j * 4) | (bytes.charCodeAt(i - 63 + j * 4) << 8) | (bytes.charCodeAt(i - 62 + j * 4) << 16) | (bytes.charCodeAt(i - 61 + j * 4) << 24);
    md5cycle(state, k);
  }
  bytes = bytes.slice(i - 64);
  var tail = new Array(16).fill(0);
  for (i = 0; i < bytes.length; i++) tail[i >> 2] |= bytes.charCodeAt(i) << ((i % 4) << 3);
  tail[i >> 2] |= 0x80 << ((i % 4) << 3);
  if (i > 55) { md5cycle(state, tail); tail = new Array(16).fill(0); }
  tail[14] = n * 8; md5cycle(state, tail);
  return state.map(function (v) { var h = ""; for (var j = 0; j < 4; j++) h += ("0" + ((v >> (j * 8)) & 255).toString(16)).slice(-2); return h; }).join("");
}


function signWeb(params, bodyStr) {
  var keys = Object.keys(params).filter(function (k) { return k !== "signature"; }).sort();
  var s = keys.map(function (k) { return k + "=" + params[k]; }).join("");
  return md5(SALT + s + (bodyStr || "") + SALT);
}

var cred = null;
function request(method, apiPath, extra, body) {
  var params = {
    srcappid: cred.srcappid || DEF.srcappid,
    clientver: cred.clientver || DEF.clientver,
    clienttime: String(Date.now()),
    mid: cred.mid, uuid: cred.mid, dfid: cred.dfid,
    appid: cred.appid || DEF.appid,
    userid: cred.userid, token: cred.token, from: "client"
  };
  if (extra) Object.keys(extra).forEach(function (k) { params[k] = extra[k]; });
  var bodyStr = body ? JSON.stringify(body) : "";
  params.signature = signWeb(params, bodyStr);
  var qs = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
  var headers = {
    "User-Agent": "IPhone-" + (cred.clientver || DEF.clientver) + "-WebACKGetData",
    "KG-THash": "000000010dc79eac", "KG-Rec": "1", "KG-RC": "1", "KG-RFB": "0",
    "KG-FAKE": cred.userid, "UNI-UserAgent": "iOS27.2-Phone12530-1008-0-WiFi",
    Accept: "*/*"
  };
  if (body) headers["Content-Type"] = "application/json";
  var opt = { url: "https://" + HOST + apiPath + "?" + qs, method: method, headers: headers };
  if (body) opt.body = bodyStr;
  return $task.fetch(opt).then(function (r) {
    var j = null;
    try { j = JSON.parse(r.body || "null"); } catch (e) {}
    return { http: r.statusCode, json: j };
  }, function (e) {
    return { http: 0, json: null, raw: String(e).slice(0, 120) };
  });
}
function get(p, extra) { return request("GET", p, extra, null); }
function post(p, body) { return request("POST", p, {}, body); }
function dataOf(r) { return (r && r.json && r.json.data) || null; }
function okOf(r) { return !!(r && r.json && (r.json.errcode === 0 || r.json.status === 1)); }
function errOf(r) {
  if (!r) return "no response";
  if (r.http === 0) return r.raw || "network error";
  var j = r.json || {};
  return String(j.error || j.errmsg || j.msg || ("errcode=" + j.errcode + " http=" + r.http)).slice(0, 80);
}

async function userInfo() {
  var r = await get(P.userInfo, { spec: "31", h5: "1" });
  var d = dataOf(r);
  return {
    ok: okOf(r), err: errOf(r),
    balance: d && d.account ? Number(d.account.balance_coins || 0) : 0,
    rate: (d && Number(d.coin_rmb_rate)) || 10000
  };
}
async function checkRisk(taskid) {
  var r = await get(P.checkRisk, { taskid: String(taskid) });
  return { tk: (r.json && r.json.tk) || "", err: errOf(r) };
}
async function submitTask(taskid, tk, extraBody) {
  var body = { actionType: "1", taskid: String(taskid), tk: tk };
  if (extraBody) Object.keys(extraBody).forEach(function (k) { body[k] = extraBody[k]; });
  var r = await post(P.submit, body);
  var d = dataOf(r) || {};
  var st = d.state || {}, aw = d.awards || {};
  return { ok: okOf(r), coins: Number(aw.coins || st.coins || 0), err: errOf(r) };
}

// 2191 惊喜好礼：广告进度只能靠广告票据推进（不可伪造），只报还差几次 + 进度满的自动补领
async function handleFreeGift(task) {
  var list = ((task && task.state) || {}).award_2191_list || [];
  var need = 0, claimed = 0, coins = 0;
  for (var i = 0; i < list.length; i++) {
    var a = list[i];
    if (Number(a.finish || 0) === 1 || Number(a.award_status || 0) > 0) continue;
    var left = Math.max(0, Number(a.req_view_ad_count || 0) - Number(a.finish_view_ad_count || 0)) +
      Math.max(0, Number(a.req_download_ad_count || 0) - Number(a.finish_download_ad_count || 0)) +
      Math.max(0, Number(a.req_video_ad_count || 0) - Number(a.finish_video_ad_count || 0));
    if (left > 0) { need += left; continue; }
    var bodies = [
      { award_id: a.id }, { gift_id: a.id }, {}
    ];
    for (var b = 0; b < bodies.length; b++) {
      var cr = await checkRisk("2191");
      if (!cr.tk) break;
      var sub = await submitTask("2191", cr.tk, bodies[b]);
      if (sub.ok) { claimed++; coins += sub.coins || Number(a.award_coins || 0); break; }
      await sleep(300);
    }
    await sleep(300);
  }
  return { need: need, claimed: claimed, coins: coins };
}

async function runCoin() {
  var r = await get(P.taskInfo, { taskid: "1105" });
  var d = dataOf(r) || {};
  var st = d.state || {}, pf = d.profile || {};
  var done = Number(st.done_count || 0), max = Number(st.max_done_count || 0);
  if (!okOf(r)) { log("coin task/info fail " + errOf(r)); return { ok: false, err: errOf(r) }; }
  if (max > 0 && done >= max) { log("coin done " + done + "/" + max); return { ok: true, coins: 0 }; }
  if (st.next_award_time && st.server_time && Number(st.next_award_time) > Number(st.server_time)) {
    log("coin wait " + (Number(st.next_award_time) - Number(st.server_time)) + "s " + done + "/" + max);
    return { ok: true, coins: 0 };
  }
  var cr = await checkRisk("1105");
  if (!cr.tk) { log("coin check_risk no tk " + cr.err); return { ok: false, err: cr.err }; }
  var sub = await submitTask("1105", cr.tk);
  log("coin submit ok=" + sub.ok + " coins=" + sub.coins + " " + done + "/" + max +
    " interval=" + (pf.interval || 6) + (sub.ok ? "" : " err=" + sub.err));
  return { ok: sub.ok, coins: sub.coins, err: sub.err };
}

async function runMain() {
  var lines = [];
  var u0 = await userInfo();
  if (!u0.ok) {
    log("user/info fail " + u0.err);
    $notify("酷狗概念版", "登录态失效 ❌", u0.err + "，重进概念版任务中心抓取");
    return;
  }
  log("balance before=" + u0.balance + " rate=" + u0.rate);

  // 签到（裸签，无广告双倍票据）
  var signLine = "";
  var ssr = await get(P.signState, {});
  var ss = dataOf(ssr) || {};
  var today = null;
  (ss.list || []).forEach(function (x) { if (Number(x.today) === 1) today = x; });
  if (!okOf(ssr)) { signLine = "签到状态读取失败：" + errOf(ssr); log(signLine); }
  else if (!today) { signLine = "签到：未返回今日条目"; log(signLine); }
  else if (Number(today.state) === 1) {
    signLine = "签到 今日已完成（" + (today.award_coins || 0) + " 金币）";
    log(signLine);
  } else {
    var sgr = await post(P.signon, { code: String(today.code), source: "1" });
    var sgd = dataOf(sgr) || {};
    var sgCoins = sgd.awards ? Number(sgd.awards.coins || 0) : 0;
    if (okOf(sgr)) { signLine = "签到 +" + sgCoins + " 金币"; }
    else { signLine = "签到未成功：" + errOf(sgr); }
    log(signLine);
    await sleep(600);
  }
  if (signLine) lines.push("📅 " + signLine);

  // 全任务
  var doneTasks = 0, taskCoins = 0, skipped = [], fgLine = "";
  var tir = await get(P.infos, {
    with_top_cards: "1", spec: "15", channel: cred.clientver || DEF.clientver,
    source: "1", appver: "1000", retain_task_count: "0", pagename: "netearn"
  });
  var tasks = (dataOf(tir) || {}).tasks || [];
  if (!okOf(tir)) {
    log("system/infos fail " + errOf(tir));
    lines.push("🎯 任务列表读取失败：" + errOf(tir));
  } else {
    log("tasks total=" + tasks.length);
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i], p = t.profile || {}, s = t.state || {};
      var taskid = String(p.taskid), name = p.name || taskid;
      var max = Number(s.max_done_count || 1), done = Number(s.done_count || 0);
      if (max > 0 && done >= max) continue;
      if (p.open === 0) continue;
      if (taskid === "2191") {
        var fg = await handleFreeGift(t);
        if (fg.claimed) {
          doneTasks += fg.claimed; taskCoins += fg.coins;
          fgLine = "🎁 免费领 补领 ×" + fg.claimed + " +" + fg.coins + " 金币";
          log(fgLine);
        }
        if (fg.need) {
          fgLine = "🎁 免费领 还差 " + fg.need + " 次广告（需真机观看）";
          log(fgLine);
          skipped.push("惊喜好礼(2191)还差" + fg.need + "次广告");
        }
        continue;
      }
      if (taskid === "1105") {
        var coin = await runCoin();
        if (coin.ok && coin.coins > 0) { doneTasks++; taskCoins += coin.coins; }
        continue;
      }
      var remain = Math.min(max > 0 ? max - done : 1, 100);
      var got = 0, gotCoins = 0, lastErr = "";
      for (var n = 0; n < remain; n++) {
        var cr = await checkRisk(taskid);
        if (!cr.tk) { lastErr = "check_risk无tk " + cr.err; break; }
        var sub = await submitTask(taskid, cr.tk);
        if (sub.ok) { got++; gotCoins += sub.coins; }
        else { lastErr = sub.err; break; }
        await sleep(300);
      }
      if (got > 0) {
        doneTasks += got; taskCoins += gotCoins;
        log("task " + name + "(" + taskid + ") x" + got + " +" + gotCoins);
      } else {
        log("task skip " + name + "(" + taskid + ") " + String(lastErr).slice(0, 60));
        skipped.push(name + "(" + taskid + ")");
      }
      await sleep(400);
    }
  }
  lines.push("🎯 任务 " + doneTasks + " 次 +" + taskCoins + " 金币");
  if (fgLine) lines.push(fgLine);
  if (skipped.length) lines.push("😴 待完成 " + skipped.length + " 项：" + skipped.slice(0, 3).join("、") + (skipped.length > 3 ? " …" : ""));

  // 抽奖/好礼只读
  var lot = await get(P.lotteryInfo, {});
  if (okOf(lot) && dataOf(lot)) {
    var ld = dataOf(lot);
    var chance = ld.chance !== undefined ? ld.chance : (ld.times !== undefined ? ld.times : ld.left_times);
    if (chance !== undefined && chance !== null) log("lottery chance=" + chance);
  }
  var gifts = await get(P.giftList, {});
  if (okOf(gifts) && dataOf(gifts)) log("gift list=" + ((dataOf(gifts).list || []).length));

  await sleep(800);
  var u1 = await userInfo();
  var bal1 = u1.ok ? u1.balance : u0.balance;
  var gained = bal1 - u0.balance;
  log("balance after=" + bal1 + " gained=" + gained);
  lines.push("💰 金币 " + u0.balance + " → " + bal1 + "（" + (gained >= 0 ? "+" : "") + gained + "）≈¥" + (bal1 / u0.rate).toFixed(2));

  // 提现档位只读提示（不自动提现）
  var lv = await get(P.wdLevels, { appver: "1000" });
  if (okOf(lv) && dataOf(lv)) {
    var list = dataOf(lv).list || [];
    var stock = list.filter(function (x) { return x.can_apply && !x.no_stock && x.level_id; })
      .sort(function (a, b) { return Number(b.coins) - Number(a.coins); });
    var afford = stock.filter(function (x) { return bal1 >= Number(x.coins); });
    log("withdraw stock=" + stock.map(function (x) { return x.coins; }).join("/") + " afford=" + afford.length);
    if (afford.length) lines.push("📦 可提现 " + afford[0].coins + " 金币档有库存，App 内手动提");
  } else {
    log("withdraw/levels fail " + errOf(lv));
  }

  log("done gained=" + gained + " tasks=" + doneTasks);
  $notify("酷狗概念版", "本轮 +" + gained + " 金币", lines.join("\n"));
}

if (typeof $request !== "undefined" && $request && $request.url) {
  // ---- 抓取模式 ----
  var q = parseQuery($request.url);
  if (q.userid && q.token && q.mid && q.dfid) {
    var old = load(CRED_KEY) || {};
    var nc = {
      userid: q.userid, token: q.token, mid: q.mid, dfid: q.dfid,
      appid: q.appid || old.appid || DEF.appid,
      srcappid: q.srcappid || old.srcappid || DEF.srcappid,
      clientver: q.clientver || old.clientver || DEF.clientver,
      updated: Date.now()
    };
    $prefs.setValueForKey(JSON.stringify(nc), CRED_KEY);
    var changed = !old.token || md5(old.userid + old.token + old.mid + old.dfid) !==
      md5(nc.userid + nc.token + nc.mid + nc.dfid);
    log("capture userid=" + yn(q.userid) + " token=" + yn(q.token) + " changed=" + changed);
    if (changed) $notify("酷狗概念版", "凭据已更新 ✅", "userid/token/mid/dfid 已存本机");
  }
  $done({});
} else {
  // ---- 定时模式 ----
  cred = load(CRED_KEY);
  if (!cred || !cred.userid || !cred.token || !cred.mid || !cred.dfid) {
    log("status stored=no mode=" + MODE);
    if (MODE === "main") $notify("酷狗概念版", "还没抓到凭据 ❌", "打开酷狗概念版任务中心停留几秒再跑");
    $done();
  } else {
    log("status stored=yes mode=" + MODE + " userid=" + yn(cred.userid) + " token=" + yn(cred.token) +
      " mid=" + yn(cred.mid) + " dfid=" + yn(cred.dfid) + " clientver=" + (cred.clientver || DEF.clientver));
    var run = (MODE === "coin") ? runCoin() : runMain();
    run.then(function (res) {
      if (MODE === "coin") {
        log("done coin ok=" + !!(res && res.ok) + " coins=" + ((res && res.coins) || 0));
        // 定时金币失败通知节流：6 小时最多一次，避免每 10 分钟刷屏
        if (res && !res.ok) {
          var last = Number($prefs.valueForKey("kugou_coin_notify_at") || 0);
          if (Date.now() - last > 6 * 3600 * 1000) {
            $prefs.setValueForKey(String(Date.now()), "kugou_coin_notify_at");
            $notify("酷狗概念版", "定时金币失败 ❌", String(res.err || "").slice(0, 60) + "，重进任务中心抓取");
          }
        }
      }
      $done();
    }, function (e) {
      log("fail " + String(e && e.message || e).slice(0, 120));
      if (MODE === "main") $notify("酷狗概念版", "运行异常 ❌", String(e && e.message || e).slice(0, 80));
      $done();
    });
  }
}
