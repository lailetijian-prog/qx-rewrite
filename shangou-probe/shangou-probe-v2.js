// 淘宝闪购/饿了么探针 v2（圈X）
// 只验证三件事：① MitM 能否在 waimai-guide.ele.me 抓到 Cookie + 设备头（x-umt/x-utdid/x-ele-ua）
// ② $task.fetch 能否读回 Set-Cookie 里的用户级 _m_h5_tk（ele.check 握手）
// ③ 拿到令牌后签名只读查询（免单签到状态）是否 SUCCESS / 是否撞滑块
// 凭据只存本机 $prefs，日志/通知只显示字段名与长度，绝不显示全值。不做任何签到/领奖写操作。
// v2 修复 FAIL_SYS_TOKEN_EMPTY：v1 剥掉 _m_h5_tk/_m_h5_tk_enc 后只回填 token、且丢弃查询响应新下发的令牌。
// v2 先用抓到的 Cookie 原样查询；遇 TOKEN_EMPTY/EXPIRED 按上游 call() 逻辑吸收响应 Set-Cookie 的 tk+enc、
// 再 ele.check 握手（该响应本身回 TOKEN_EMPTY 属正常）后重试，最多 3 次，并把新 Cookie 写回 $prefs。
console.log("[shangou-probe] v2-qx start");

var CRED_KEY = "shangou_probe_cred";
var APP_KEY = "12574478", JSV = "2.7.5";
var MP_APPID = "wxece3a9a4c82f58c9";

function hget(h, n) { if (!h) return ""; n = n.toLowerCase(); for (var k in h) if (k.toLowerCase() === n) return h[k]; return ""; }
function parseCookie(s) { var c = {}; String(s || "").split(";").forEach(function (p) { var j = p.indexOf("="); if (j > 0) c[p.slice(0, j).trim()] = p.slice(j + 1).trim(); }); return c; }
function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(k) { try { return JSON.parse($prefs.valueForKey(k) || "null"); } catch (e) { return null; } }
function log(s) { console.log("[shangou-probe] v2-qx " + s); }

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
  // ---- 抓取模式 ----
  var url = $request.url, headers = $request.headers || {};
  var api = (url.match(/\/h5\/([^\/]+)\//) || [])[1] || "?";
  var cookie = String(hget(headers, "Cookie") || "");
  var ck = parseCookie(cookie);
  var umt = String(hget(headers, "x-umt") || ""), utdid = String(hget(headers, "x-utdid") || "");
  var eleUa = String(hget(headers, "x-ele-ua") || ""), ua = String(hget(headers, "User-Agent") || "");
  var xtap = String(hget(headers, "x-tap") || "");
  log("capture api=" + api + " cookieKeys=" + Object.keys(ck).join(",") +
    " SID=" + yn(ck.SID) + " UTUSER=" + yn(ck.UTUSER) + " unb=" + yn(ck.unb) +
    " _m_h5_tk=" + yn(ck._m_h5_tk) + " x5sec=" + yn(ck.x5sec) +
    " x-umt=" + yn(umt) + " x-utdid=" + yn(utdid) + " x-ele-ua=" + yn(eleUa) +
    " x-tap=" + (xtap || "no") + " uaMP=" + (/MicroMessenger/.test(ua) ? "yes" : "no"));
  if (cookie && (ck.SID || ck.UTUSER || ck.unb)) {
    var old = load(CRED_KEY) || {};
    var cred = {
      cookie: cookie,
      umt: umt || old.umt || "", utdid: utdid || old.utdid || "",
      eleUa: eleUa || old.eleUa || "", ua: ua || old.ua || "", xtap: xtap || old.xtap || "",
      updated: Date.now()
    };
    $prefs.setValueForKey(JSON.stringify(cred), CRED_KEY);
    var changed = !old.cookie || md5(old.cookie) !== md5(cookie);
    var devComplete = !!(cred.umt && cred.utdid && cred.eleUa);
    if (changed || (!old.umt && cred.umt)) {
      $notify("闪购探针", devComplete ? "凭据齐了 ✅" : "Cookie 已抓到（设备头缺 " +
        [!cred.umt && "x-umt", !cred.utdid && "x-utdid", !cred.eleUa && "x-ele-ua"].filter(Boolean).join("/") + "）",
        "只存本机，手动跑「闪购探针状态」验握手");
    }
  }
  $done({});
} else {
  // ---- 手动任务：状态 + 握手 + 签名只读查询 ----
  var cred2 = load(CRED_KEY);
  if (!cred2 || !cred2.cookie) {
    log("status stored=no");
    $notify("闪购探针", "还没抓到凭据 ❌", "打开饿了么小程序/淘宝闪购赚钱页停留几秒，再跑本任务");
    $done();
  } else {
    var ck2 = parseCookie(cred2.cookie);
    log("status stored=yes cookieKeys=" + Object.keys(ck2).join(",") +
      " SID=" + yn(ck2.SID) + " _m_h5_tk=" + yn(ck2._m_h5_tk) + " _m_h5_tk_enc=" + yn(ck2._m_h5_tk_enc) + " x5sec=" + yn(ck2.x5sec) +
      " x-umt=" + yn(cred2.umt) + " x-utdid=" + yn(cred2.utdid) + " x-ele-ua=" + yn(cred2.eleUa) +
      " updated=" + new Date(cred2.updated || 0).toISOString());
    // ---- Cookie jar：tk 与 enc 必须成对吸收/回填（v1 只回填 tk 是 TOKEN_EMPTY 主因） ----
    var jar = {};
    cred2.cookie.split(";").forEach(function (part) {
      var j = part.indexOf("="); if (j > 0) jar[part.slice(0, j).trim()] = part.slice(j + 1).trim();
    });
    function cookieStr() {
      return Object.keys(jar).filter(function (k) { return jar[k]; })
        .map(function (k) { return k + "=" + jar[k]; }).join("; ");
    }
    function tokenOf() { return jar._m_h5_tk ? jar._m_h5_tk.split("_")[0] : ""; }
    function persist() {
      cred2.cookie = cookieStr(); cred2.updated = Date.now();
      $prefs.setValueForKey(JSON.stringify(cred2), CRED_KEY);
    }
    function mpHeaders(extra) {
      var h = {
        "Cookie": cookieStr(), "accept": "application/json,text/plain,*/*",
        "accept-language": "zh-CN,zh;q=0.9", "content-type": "application/x-www-form-urlencoded",
        "referer": "https://servicewechat.com/" + MP_APPID + "/831/page-frame.html",
        "origin": "https://servicewechat.com", "x-tap": "wx",
        "user-agent": cred2.ua || "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 MicroMessenger/8.0.58 MiniProgramEnv/iOS",
        "x-eleme-requestid": md5(String(Date.now()) + Math.random()).toUpperCase() + "|" + Date.now()
      };
      if (cred2.umt) h["x-umt"] = cred2.umt;
      if (cred2.utdid) h["x-utdid"] = cred2.utdid;
      if (cred2.eleUa) h["x-ele-ua"] = cred2.eleUa;
      if (ck2.UTUSER) h["x-uid"] = ck2.UTUSER;
      for (var k in (extra || {})) h[k] = extra[k];
      return h;
    }
    function absorb(respHeaders, label) {
      var sc = hget(respHeaders, "set-cookie");
      var scStr = Array.isArray(sc) ? sc.join("\n") : String(sc || "");
      var got = [];
      ["_m_h5_tk", "_m_h5_tk_enc"].forEach(function (name) {
        var m = new RegExp("(?:^|[\\n;,]\\s*)" + name + "=([^;,\\s]+)").exec(scStr);
        if (m) { jar[name] = m[1]; got.push(name + "=" + yn(m[1])); }
      });
      log(label + " setCookie=" + (sc ? (Array.isArray(sc) ? "array(" + sc.length + ")" : "string(len=" + scStr.length + ")") : "no") +
        " absorbed=" + (got.join(" ") || "none"));
      return got.length > 0;
    }
    function retOf(body) {
      try { var d = JSON.parse(body || "{}"); return { ret: Array.isArray(d.ret) ? (d.ret[0] || "") : String(d.ret || ""), data: (d.data && d.data.data) || d.data || {} }; }
      catch (e) { return { ret: "non-json", data: {} }; }
    }
    // 握手：剥掉 tk/enc 调 ele.check 申领用户级令牌；该响应回 FAIL_SYS_TOKEN_EMPTY 属正常，看 absorbed
    function prime(cb) {
      var savedTk = jar._m_h5_tk, savedEnc = jar._m_h5_tk_enc;
      delete jar._m_h5_tk; delete jar._m_h5_tk_enc;
      var api = "mtop.alsc.user.session.ele.check";
      var url = "https://waimai-guide.ele.me/h5/" + api + "/1.0/5.0/?jsv=" + JSV +
        "&appKey=" + APP_KEY + "&t=" + Date.now() + "&sign=0&api=" + api +
        "&v=1.0&type=originaljson&dataType=json&data=%7B%7D";
      $task.fetch({ url: url, method: "POST", body: "", headers: mpHeaders() }).then(function (r) {
        var got = absorb(r.headers, "prime");
        if (!got && savedTk) { jar._m_h5_tk = savedTk; if (savedEnc) jar._m_h5_tk_enc = savedEnc; }
        var pr = retOf(r.body);
        log("prime http=" + r.statusCode + " ret=" + pr.ret.slice(0, 60) +
          " tk=" + yn(jar._m_h5_tk) + " enc=" + yn(jar._m_h5_tk_enc));
        cb();
      }, function (e) {
        if (savedTk) { jar._m_h5_tk = savedTk; if (savedEnc) jar._m_h5_tk_enc = savedEnc; }
        log("prime fail " + String(e).slice(0, 120));
        cb();
      });
    }
    function signQuery(attempt) {
      var api = "mtop.koubei.interactioncenter.sign.component.querysigninfo";
      var payload = JSON.stringify({ bizScene: "ETMD", latitude: 39.90923, longitude: 116.397428 });
      var t = String(Date.now());
      var sign = md5(tokenOf() + "&" + t + "&" + APP_KEY + "&" + payload);
      var url = "https://waimai-guide.ele.me/h5/" + api + "/1.0/5.0/?jsv=" + JSV + "&appKey=" + APP_KEY +
        "&t=" + t + "&sign=" + sign + "&api=" + api + "&v=1.0&type=originaljson&dataType=json&data=" + encodeURIComponent(payload);
      log("signQuery attempt=" + attempt + " tk=" + yn(jar._m_h5_tk) + " enc=" + yn(jar._m_h5_tk_enc));
      $task.fetch({ url: url, method: "POST", body: "", headers: mpHeaders({ asac: "alscTE55RJS59KBpKaL4kk" }) }).then(function (r) {
        var gotTk = absorb(r.headers, "signQuery");
        var qr = retOf(r.body);
        var sd = (qr.data && qr.data.data) || qr.data || {};
        log("signQuery http=" + r.statusCode + " ret=" + qr.ret.slice(0, 80) +
          " signIn=" + (sd.signIn === undefined ? "?" : sd.signIn));
        if (qr.ret.indexOf("SUCCESS") === 0) {
          persist();
          $notify("闪购探针", "握手+签名查询通过 ✅", "attempt=" + attempt + "，新令牌已写回本机");
          $done(); return;
        }
        if (/TOKEN_EMPTY|TOKEN_EXPIRED|TOKEN_EXOIRED/i.test(qr.ret) && attempt < 3) {
          // 先用本响应刚下发的 tk+enc 直接重试（上游 call 逻辑）；仍空再 ele.check 握手刷新
          if (gotTk && attempt === 1) { log("retry with absorbed tk+enc"); signQuery(attempt + 1); }
          else prime(function () { signQuery(attempt + 1); });
          return;
        }
        persist();
        $notify("闪购探针", "签名查询未过 ❌", "attempt=" + attempt + " ret=" + qr.ret.slice(0, 50));
        $done();
      }, function (e) {
        log("signQuery fail " + String(e).slice(0, 120));
        $notify("闪购探针", "签名查询请求失败 ❌", String(e).slice(0, 80));
        $done();
      });
    }
    // 先原样用抓到的 Cookie 查询（抓取时 tk/enc 本就齐全），失效才握手刷新
    signQuery(1);
  }
}
