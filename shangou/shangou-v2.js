// 淘宝闪购/饿了么轻量版 v1（圈X）
// 上游：yang7758258/ohhh_QL-Script shangou_daily.js v1.7-miniprogram（Mist，青龙版）
// 轻量范围：免单签到 + 抽免单卡（最多 6 次）+ 幸运星签到。
// 不做：任务集合 2602/3112 打点领奖、助力（p2p，含作者位）、幸运星夺宝——节奏长/易撞滑块，手机版先关。
// 通道：waimai-guide.ele.me H5 mtop，sign=md5(token&t&appKey&data)，微信小程序环境伪装（上游默认）。
// 凭据复用探针已抓的本机 $prefs（shangou_probe_cred），只存本机，日志/通知不露全值。
// 坐标默认北京（上游默认，探针同坐标查询 SUCCESS）；投放对不上时再改。
console.log("[shangou] v2-qx start");
// [arg] 通知开关（面板 #notify=）：抓取时写入 $prefs "shangou_notify"，定时任务读它决定是否弹通知；默认开，抓取成功通知不受影响
var __isCapture = (typeof $request !== "undefined" && $request && $request.url);
var __notifyOn = (function () {
  try {
    if (__isCapture && typeof $argument === "string" && typeof $prefs !== "undefined") {
      var m = $argument.match(/(?:^|&)notify=(true|false)(?:&|$)/);
      if (m) $prefs.setValueForKey(m[1], "shangou_notify");
    }
    return typeof $prefs === "undefined" || $prefs.valueForKey("shangou_notify") !== "false";
  } catch (e) { return true; }
})();
var __taskNotify = function (t, s, b, o) { if (__notifyOn) $notify(t, s, b, o); else console.log("[notify-off] " + [t, s, b].filter(Boolean).join(" ")); };

var CRED_KEY = "shangou_probe_cred";
var COPY_KEY = "shangou_copy_id";
var APP_KEY = "12574478", JSV = "2.7.5";
var MP_APPID = "wxece3a9a4c82f58c9", MP_WXVER = "8.0.58", MP_VERSION = "12.8.8";
var LAT = 39.90923, LNG = 116.397428, CITY_ID = 126;
var DRAW_MAX = 6;

var ETMD = {
  bizScene: "ETMD", version: "1.10.29",
  signQuery: ["mtop.koubei.interactioncenter.sign.component.querysigninfo", "1.0", "alscTE55RJS59KBpKaL4kk"],
  signDo: ["mtop.koubei.interactioncenter.sign.component.recordsignin", "1.1", "alscTE55RJS59KBpKaL4kk"],
  home: ["mtop.alsc.interact.et.md.homepage", "1.0", "alsc6AD8Rni21gsqJ5rceg"],
  draw: ["mtop.ele.growth.fission.client.etmd.et.icondraw", "1.0", "alsc6AD8Rni21gsqJ5rceg"]
};
var LUCKY = {
  bizScene: "interact_center", pageVersion: "1.4.34",
  home: "mtop.alsc.interact.et.interact.center.homepage",
  signInReceive: "mtop.alsc.interact.playapp.signin.component.signinandreceive",
  signInOnly: "mtop.alsc.interact.playapp.signin.component.recordsignin",
  signQuery: "mtop.alsc.interact.playapp.signin.component.querysignin"
};
var ASAC_SIGNIN = "alsc3Lhy681SA5TT4iLHgL3";
var ASAC_PAGEVIEW = "alscFS8BNTO6jivYS7XOAM";
var CPN_CODES = ["PLAY_NOTICE_CPN", "INTERACT_RESOURCE_CPN", "MORE_MENU_CPN", "STAR_MSG_CONTENT_CPN",
  "PLAY_RESOURCE_CPN", "INTERACT_CENTER_SKIN_COMPONENT", "INTERACT_CENTER_BUBBLE", "INTERACT_CENTER_LOTTERY"];
var RISK_RE = /FAIL_BIZ_USER_RISK|RISK_USER|USER_RISK|risk_check_error|用户存在风险/;
var ALREADY_RE = /HAS_SIGN_IN|ALREADY|REPEAT|已经签到|已签到/;

function hget(h, n) { if (!h) return ""; n = n.toLowerCase(); for (var k in h) if (k.toLowerCase() === n) return h[k]; return ""; }
function parseCookie(s) { var c = {}; String(s || "").split(";").forEach(function (p) { var j = p.indexOf("="); if (j > 0) c[p.slice(0, j).trim()] = p.slice(j + 1).trim(); }); return c; }
function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(k) { try { return JSON.parse($prefs.valueForKey(k) || "null"); } catch (e) { return null; } }
function log(s) { console.log("[shangou] v1-qx " + s); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function pickNumber() { for (var i = 0; i < arguments.length; i++) { var n = Number(arguments[i]); if (isFinite(n) && n !== 0) return n; } return 0; }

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

if (typeof $request !== "undefined" && $request && $request.url) {
  // ---- 抓取模式（与探针同范围，凭据变化才通知） ----
  var headers = $request.headers || {};
  var cookie = String(hget(headers, "Cookie") || "");
  var ck = parseCookie(cookie);
  var umt = String(hget(headers, "x-umt") || ""), utdid = String(hget(headers, "x-utdid") || "");
  var eleUa = String(hget(headers, "x-ele-ua") || ""), ua = String(hget(headers, "User-Agent") || "");
  if (cookie && (ck.SID || ck.UTUSER || ck.unb)) {
    var old = load(CRED_KEY) || {};
    var cred = {
      cookie: cookie,
      umt: umt || old.umt || "", utdid: utdid || old.utdid || "",
      eleUa: eleUa || old.eleUa || "", ua: ua || old.ua || "", xtap: String(hget(headers, "x-tap") || "") || old.xtap || "",
      updated: Date.now()
    };
    $prefs.setValueForKey(JSON.stringify(cred), CRED_KEY);
    var changed = !old.cookie || md5(old.cookie) !== md5(cookie);
    log("capture SID=" + yn(ck.SID) + " _m_h5_tk=" + yn(ck._m_h5_tk) + " changed=" + changed);
    if (changed) $notify("闪购轻量版", "凭据已更新 ✅", "只存本机，每天自动签到+抽免单");
  }
  $done({});
} else {
  // ---- 定时/手动任务 ----
  var cred2 = load(CRED_KEY);
  if (!cred2 || !cred2.cookie) {
    log("cred stored=no");
    __taskNotify("闪购轻量版", "还没抓到凭据 ❌", "打开饿了么小程序/淘宝闪购赚钱页停留几秒，再跑本任务");
    $done();
  } else {
    var jar = parseCookie(cred2.cookie);
    var uid = jar.UTUSER || "";
    // 上游小程序伪装：按 Cookie 派生稳定的安卓微信小程序设备（真机未抓到 x-umt/x-utdid/x-ele-ua 时用这套）
    var devHash = md5(cred2.cookie + "|mp");
    var models = ["22081212C", "PHB110", "V2134A", "SM-S9080", "PJZ110", "LIO-AN00", "M2011K2C", "PGT-AN10"];
    var vers = ["13", "12", "14", "11"];
    var model = models[parseInt(devHash.slice(0, 2), 16) % models.length];
    var aver = vers[parseInt(devHash.slice(2, 4), 16) % vers.length];
    var mpUa = "Mozilla/5.0 (Linux; Android " + aver + "; " + model + " Build/TKQ1.220829.002; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/107.0.0.0 Mobile Safari/537.36 XWEB/1160 MMWEBSDK/20230805 MicroMessenger/" + MP_WXVER + " WeChat/arm64 Weixin NetType/WIFI Language/zh_CN ABI/arm64 MiniProgramEnv/android";
    var mpUtdid = (devHash + devHash).slice(0, 24);
    var mpEleUa = "RenderWay/miniProgram MiniAppId/" + MP_APPID + " MiniAppVersion/" + MP_VERSION + " DeviceId/" + uid + " AppName/Wechat Xiaomi/" + model + "/Android " + aver + " Wechat/" + MP_WXVER + " channel/wechat_app subChannel/wechat_app.default Longitude/" + LNG.toFixed(4) + " Latitude/" + LAT.toFixed(4);
    var dead = false, validate = false;

    function cookieStr() {
      return Object.keys(jar).filter(function (k) { return jar[k]; }).map(function (k) { return k + "=" + jar[k]; }).join("; ");
    }
    function tokenOf() { return jar._m_h5_tk ? jar._m_h5_tk.split("_")[0] : ""; }
    function persist() {
      cred2.cookie = cookieStr(); cred2.updated = Date.now();
      $prefs.setValueForKey(JSON.stringify(cred2), CRED_KEY);
    }
    function mpHeaders(asac) {
      var h = {
        "Cookie": cookieStr(), "accept": "application/json,text/plain,*/*",
        "accept-language": "zh-CN,zh;q=0.9", "content-type": "application/x-www-form-urlencoded",
        "referer": "https://servicewechat.com/" + MP_APPID + "/831/page-frame.html",
        "origin": "https://servicewechat.com", "x-tap": "wx",
        "user-agent": mpUa, "x-utdid": mpUtdid, "x-ele-ua": mpEleUa,
        "x-eleme-requestid": md5(String(Date.now()) + Math.random()).toUpperCase() + "|" + Date.now()
      };
      if (uid) h["x-uid"] = uid;
      if (asac) h["asac"] = asac;
      return h;
    }
    function absorb(respHeaders) {
      var sc = hget(respHeaders, "set-cookie");
      var scStr = Array.isArray(sc) ? sc.join("\n") : String(sc || "");
      var got = false;
      ["_m_h5_tk", "_m_h5_tk_enc"].forEach(function (name) {
        var m = new RegExp("(?:^|[\\n;,]\\s*)" + name + "=([^;,\\s]+)").exec(scStr);
        if (m) { jar[name] = m[1]; got = true; }
      });
      return got;
    }
    function retOf(body) {
      try {
        var d = JSON.parse(body || "{}");
        return { ret: Array.isArray(d.ret) ? (d.ret[0] || "") : String(d.ret || ""), data: (d.data && d.data.data) || d.data || {} };
      } catch (e) { return { ret: "non-json", data: {} }; }
    }
    function prime() {
      // 业务接口握手申领用户级令牌；响应回 TOKEN_EMPTY 属正常，看 Set-Cookie
      var savedTk = jar._m_h5_tk, savedEnc = jar._m_h5_tk_enc;
      delete jar._m_h5_tk; delete jar._m_h5_tk_enc;
      var api = "mtop.alsc.user.session.ele.check";
      var url = "https://waimai-guide.ele.me/h5/" + api + "/1.0/5.0/?jsv=" + JSV +
        "&appKey=" + APP_KEY + "&t=" + Date.now() + "&sign=0&api=" + api +
        "&v=1.0&type=originaljson&dataType=json&data=%7B%7D";
      return $task.fetch({ url: url, method: "POST", body: "", headers: mpHeaders("") }).then(function (r) {
        if (!absorb(r.headers) && savedTk) { jar._m_h5_tk = savedTk; if (savedEnc) jar._m_h5_tk_enc = savedEnc; }
      }, function () {
        if (savedTk) { jar._m_h5_tk = savedTk; if (savedEnc) jar._m_h5_tk_enc = savedEnc; }
      });
    }
    function call(api, ver, data, asac, attempt) {
      attempt = attempt || 1;
      var payload = JSON.stringify(data);
      var t = String(Date.now());
      var sign = md5(tokenOf() + "&" + t + "&" + APP_KEY + "&" + payload);
      var url = "https://waimai-guide.ele.me/h5/" + api + "/" + ver + "/5.0/?jsv=" + JSV + "&appKey=" + APP_KEY +
        "&t=" + t + "&sign=" + sign + "&api=" + api + "&v=" + ver + "&type=originaljson&dataType=json&data=" + encodeURIComponent(payload);
      return $task.fetch({ url: url, method: "POST", body: "", headers: mpHeaders(asac) }).then(function (r) {
        var gotTk = absorb(r.headers);
        var qr = retOf(r.body);
        var out = { ok: qr.ret.indexOf("SUCCESS") === 0, ret: qr.ret, data: qr.data, http: r.statusCode };
        if (/SESSION_EXPIRED|NOT_LOGIN|USER_STATUS_ERROR/i.test(qr.ret)) { dead = true; return out; }
        if (/FAIL_SYS_USER_VALIDATE/.test(qr.ret)) { validate = true; return out; }
        if (/TOKEN_EMPTY|TOKEN_EXPIRED|TOKEN_EXOIRED/i.test(qr.ret) && attempt < 3) {
          if (gotTk && attempt === 1) return call(api, ver, data, asac, attempt + 1);
          return prime().then(function () { return sleep(400); }).then(function () { return call(api, ver, data, asac, attempt + 1); });
        }
        return out;
      }, function (e) {
        return { ok: false, ret: "fetch-fail " + String(e).slice(0, 80), data: {}, http: 0 };
      });
    }
    function inner(d) { return (d && d.data) || d || {}; }
    function parsePrize(d) {
      var win = d.popupShareWinV2 || {};
      var cards = d.mainCard || d.cardList || [];
      var first = Array.isArray(cards) ? (cards[0] || {}) : {};
      var name = win.prizeName || first.couponName || first.cardName || d.prizeName || "";
      var amount = win.prizeValue || first.amount || first.number || "";
      return name ? String(name) + (amount ? " ×" + amount : "") : "已抽（未回奖品名）";
    }

    var lines = [];
    log("cred SID=" + yn(jar.SID) + " _m_h5_tk=" + yn(jar._m_h5_tk) + " enc=" + yn(jar._m_h5_tk_enc));

    // ---- 免单签到 ----
    call(ETMD.signQuery[0], ETMD.signQuery[1], { bizScene: ETMD.bizScene, latitude: LAT, longitude: LNG }, ETMD.signQuery[2])
      .then(function (q) {
        var sd = inner(q.data);
        log("etmd signQuery ret=" + q.ret.slice(0, 60) + " signIn=" + (sd.signIn === undefined ? "?" : sd.signIn));
        if (dead) { lines.push("会话失效，请重进小程序抓凭据"); return null; }
        if (!q.ok) { lines.push("免单签到查询失败 " + q.ret.slice(0, 40)); return null; }
        if (sd.signIn) {
          lines.push("免单今日已签（连签第 " + pickNumber(sd.index, 1) + "/" + pickNumber((sd.extInfo || {}).signInCycleDays, 5) + " 天）");
          return null;
        }
        return call(ETMD.signDo[0], ETMD.signDo[1], { bizScene: ETMD.bizScene, latitude: LAT, longitude: LNG }, ETMD.signDo[2])
          .then(function (rs) {
            var rd = inner(rs.data);
            log("etmd signDo ret=" + rs.ret.slice(0, 60));
            if (rs.ok) lines.push("免单签到成功，今日 +" + pickNumber((sd.extInfo || {}).remainToBounty, 1) + " 次机会");
            else if (ALREADY_RE.test(JSON.stringify(rd) + rs.ret)) lines.push("免单今日已签");
            else lines.push("免单签到未成 " + String(rd.errorMsg || rs.ret).slice(0, 40));
          });
      })
      // ---- 抽免单（机会数以服务端为准，抽到 errorCode 25/23 停） ----
      .then(function () {
        if (dead) return null;
        return call(ETMD.home[0], ETMD.home[1], { bizScene: ETMD.bizScene, version: ETMD.version, latitude: LAT, longitude: LNG }, ETMD.home[2])
          .then(function (home) {
            var hd = inner(home.data);
            var mainPage = (hd.mainPage && hd.mainPage.data) || {};
            var hit = /可抽(\d+)次|当前还有(\d+)次|还有(\d+)次|(\d+)次抽奖机会/.exec(JSON.stringify(mainPage || {}));
            var chances = hit ? Number(hit[1] || hit[2] || hit[3] || hit[4]) : -1;
            log("etmd home ret=" + home.ret.slice(0, 60) + " chances=" + chances);
            var draws = 0, won = [], note = "";
            function drawOnce(i) {
              if (i >= DRAW_MAX || dead || validate) return Promise.resolve();
              return call(ETMD.draw[0], ETMD.draw[1], {
                bizScene: ETMD.bizScene, version: ETMD.version, latitude: LAT, longitude: LNG,
                cityId: CITY_ID, districtId: 0, provinceId: 0, token: ""
              }, ETMD.draw[2]).then(function (r) {
                var d = inner(r.data);
                var code = String(d.errorCode || "");
                log("etmd draw#" + (i + 1) + " ret=" + r.ret.slice(0, 60) + " errorCode=" + (code || "-"));
                if (r.ok && !code) {
                  draws++; won.push(parsePrize(d));
                  return sleep(900 + Math.random() * 600).then(function () { return drawOnce(i + 1); });
                }
                note = code === "25" ? "机会已用尽" : code === "23" ? "今日券池已抽完" : String(d.errorMsg || code || r.ret).slice(0, 40);
                return null;
              });
            }
            return drawOnce(0).then(function () {
              if (draws > 0) lines.push("抽免单 " + draws + " 次：" + won.join("、") + (note ? "（" + note + "）" : ""));
              else lines.push("抽免单 0 次" + (note ? "（" + note + "）" : ""));
            });
          });
      })
      // ---- 幸运星签到 ----
      .then(function () {
        if (dead) return null;
        return call(LUCKY.home, "1.0", {
          bizScene: LUCKY.bizScene, version: LUCKY.pageVersion, latitude: LAT, longitude: LNG,
          cpnCodes: JSON.stringify(CPN_CODES)
        }, "").then(function (home) {
          var lh = inner(home.data);
          var star = Number((((lh.property || {}).data || {}).STAR || {}).amount || 0);
          log("lucky home ret=" + home.ret.slice(0, 60) + " star=" + star);
          return call(LUCKY.signQuery, "1.0", { bizScene: LUCKY.bizScene, latitude: LAT, longitude: LNG }, ASAC_PAGEVIEW)
            .then(function (sq) {
              var sqData = inner(sq.data);
              var sd = sqData.data || sqData;
              log("lucky signQuery ret=" + sq.ret.slice(0, 60) + " keys=" + Object.keys(sd || {}).slice(0, 6).join(","));
              var todayPrize = (sd.signInQueryPrizeDTOS || []).filter(function (x) { return x && x.today; })[0] || {};
              var liveCopyId = (sd.extInfo || {}).copyId || ((todayPrize.extInfo || {}).copyId) || "";
              if (liveCopyId) $prefs.setValueForKey(liveCopyId, COPY_KEY);
              var copyId = liveCopyId || $prefs.valueForKey(COPY_KEY) || "";
              if (todayPrize.signIn) {
                lines.push("幸运星今日已签（连签第 " + pickNumber(todayPrize.dayNo, 1) + " 天，余额 " + star + " 星）");
                return null;
              }
              if (!copyId) {
                lines.push("幸运星签到未成（无 copyId，查询 ret=" + sq.ret.slice(0, 40) + "）");
                return null;
              }
              var award = ((todayPrize.extInfo || {}).stageAward || [])[0] || {};
              var payload = { bizScene: LUCKY.bizScene, latitude: LAT, longitude: LNG, copyId: copyId };
              ["actCode", "sceneCode", "prizeMark", "signInDay"].forEach(function (k) {
                if (award[k] !== undefined && award[k] !== "") payload[k] = award[k];
              });
              var order = sd.signInRewardStrategy === "SIGNIN_AND_RECEIVE"
                ? [LUCKY.signInReceive, LUCKY.signInOnly] : [LUCKY.signInOnly, LUCKY.signInReceive];
              var lastMsg = "";
              function trySign(i) {
                if (i >= order.length || dead || validate) {
                  lines.push("幸运星签到未成 " + lastMsg.slice(0, 50));
                  return Promise.resolve();
                }
                return call(order[i], "1.0", payload, ASAC_SIGNIN).then(function (r) {
                  var d = inner(r.data);
                  log("lucky sign api=" + order[i].split(".").pop() + " ret=" + r.ret.slice(0, 60));
                  if (r.ok) {
                    var sum = (d.rewards || []).reduce(function (n, it) { return n + pickNumber(it.equityValue, it.prizeValue, it.value); }, 0);
                    lines.push("幸运星签到成功 +" + sum + " 星（余额 " + star + " 星）");
                    return null;
                  }
                  lastMsg = [d.errorMsg, d.errorCode, r.ret].filter(Boolean).join(" | ");
                  if (ALREADY_RE.test(lastMsg)) { lines.push("幸运星今日已签（余额 " + star + " 星）"); return null; }
                  return trySign(i + 1);
                });
              }
              return trySign(0);
            });
        });
      })
      .then(function () {
        persist();
        if (validate) lines.push("撞人机验证（滑块），进小程序手动过一次再跑");
        var summary = lines.join("；");
        log("done " + summary);
        __taskNotify("闪购轻量版", dead ? "会话失效 ❌" : "本轮完成", summary.slice(0, 180));
        $done();
      })
      .catch(function (e) {
        persist();
        log("fail " + String(e).slice(0, 160));
        __taskNotify("闪购轻量版", "运行失败 ❌", String(e).slice(0, 100));
        $done();
      });
  }
}
