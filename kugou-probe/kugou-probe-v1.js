// 酷狗概念版探针 v1（圈X）
// 只验证两件事：① MitM 能否在 gateway.kugou.com/yutc/youth/* 请求 query 抓到 userid/token/mid/dfid
// ② 用抓到的凭据 + MD5 盐签名只读调 user/info 是否 errcode=0
// 凭据只存本机 $prefs，日志/通知只显示字段名与长度，绝不显示全值。不做任何签到/任务/提现写操作。
// 上游参考：yang7758258/ohhh_QL-Script kugou_concept_daily.js v1.7-align（签名/参数照抄）
console.log("[kugou-probe] v1-qx start");

var CRED_KEY = "kugou_probe_cred";
var HOST = "gateway.kugou.com";
var SALT = "NVPh5oo715z5DIWAeQlhMDsWXXQV4hwt";
var DEF = { appid: "3114", srcappid: "2919", clientver: "12530" };

function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(k) { try { return JSON.parse($prefs.valueForKey(k) || "null"); } catch (e) { return null; } }
function log(s) { console.log("[kugou-probe] v1-qx " + s); }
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

if (typeof $request !== "undefined" && $request && $request.url) {
  // ---- 抓取模式 ----
  var url = $request.url;
  var path = (url.match(/\/yutc\/youth\/[^?]+/) || [])[0] || "?";
  var q = parseQuery(url);
  log("capture path=" + path + " userid=" + yn(q.userid) + " token=" + yn(q.token) +
    " mid=" + yn(q.mid) + " dfid=" + yn(q.dfid) +
    " appid=" + (q.appid || "no") + " clientver=" + (q.clientver || "no"));
  if (q.userid && q.token && q.mid && q.dfid) {
    var old = load(CRED_KEY) || {};
    var cred = {
      userid: q.userid, token: q.token, mid: q.mid, dfid: q.dfid,
      appid: q.appid || old.appid || DEF.appid,
      srcappid: q.srcappid || old.srcappid || DEF.srcappid,
      clientver: q.clientver || old.clientver || DEF.clientver,
      updated: Date.now()
    };
    $prefs.setValueForKey(JSON.stringify(cred), CRED_KEY);
    var changed = !old.token || md5(old.userid + old.token + old.mid + old.dfid) !==
      md5(cred.userid + cred.token + cred.mid + cred.dfid);
    if (changed) {
      $notify("酷狗探针", "凭据齐了 ✅", "userid/token/mid/dfid 已存本机，手动跑「酷狗探针状态」验签名");
    }
  }
  $done({});
} else {
  // ---- 状态/验证模式（手动任务）----
  var cred = load(CRED_KEY);
  if (!cred || !cred.userid || !cred.token || !cred.mid || !cred.dfid) {
    log("status stored=no");
    $notify("酷狗探针", "还没抓到凭据 ❌", "打开酷狗概念版任务中心停留几秒再跑");
    $done();
  } else {
    log("status stored=yes userid=" + yn(cred.userid) + " token=" + yn(cred.token) +
      " mid=" + yn(cred.mid) + " dfid=" + yn(cred.dfid) +
      " appid=" + (cred.appid || DEF.appid) + " clientver=" + (cred.clientver || DEF.clientver) +
      " updated=" + new Date(cred.updated || 0).toISOString());
    var params = {
      srcappid: cred.srcappid || DEF.srcappid,
      clientver: cred.clientver || DEF.clientver,
      clienttime: String(Date.now()),
      mid: cred.mid, uuid: cred.mid, dfid: cred.dfid,
      appid: cred.appid || DEF.appid,
      userid: cred.userid, token: cred.token, from: "client",
      spec: "31", h5: "1"
    };
    var keys = Object.keys(params).sort();
    var s = keys.map(function (k) { return k + "=" + params[k]; }).join("");
    params.signature = md5(SALT + s + SALT);
    var qs = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var reqUrl = "https://" + HOST + "/yutc/youth/v1/user/info?" + qs;
    $task.fetch({
      url: reqUrl, method: "GET",
      headers: {
        "User-Agent": "IPhone-" + (cred.clientver || DEF.clientver) + "-WebACKGetData",
        "KG-THash": "000000010dc79eac", "KG-Rec": "1", "KG-RC": "1", "KG-RFB": "0",
        "KG-FAKE": cred.userid, "UNI-UserAgent": "iOS27.2-Phone12530-1008-0-WiFi",
        Accept: "*/*"
      }
    }).then(function (r) {
      var j = null;
      try { j = JSON.parse(r.body || "null"); } catch (e) {}
      var errcode = j ? j.errcode : "?";
      var bal = (j && j.data && j.data.account) ? j.data.account.balance_coins : "?";
      log("verify http=" + r.statusCode + " errcode=" + errcode + " balance_coins=" + bal);
      if (j && (j.errcode === 0 || j.status === 1)) {
        $notify("酷狗探针", "签名验证通过 ✅", "user/info errcode=0，金币余额 " + bal);
      } else {
        $notify("酷狗探针", "签名验证未过 ❌", "http=" + r.statusCode + " errcode=" + errcode +
          " " + String((j && (j.error || j.errmsg || j.msg)) || "").slice(0, 50));
      }
      $done();
    }, function (e) {
      log("verify fail " + String(e).slice(0, 120));
      $notify("酷狗探针", "验证请求失败 ❌", String(e).slice(0, 80));
      $done();
    });
  }
}
