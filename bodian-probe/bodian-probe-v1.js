// 波点音乐探针 v1（圈X）
// 只验证凭据能否抓到：bd-api H5 接口的 uid/token/payload/kwflag + 摇钱树会话头。
// 凭据只存本机 $prefs，日志/通知只显示字段名与长度，绝不显示全值。
// 手动任务「波点探针状态」：读已存凭据并只读调一次 home 接口验活。
console.log("[bodian-probe] v1-qx start");

var CRED_KEY = "bodian_probe_cred";
var TREE_KEY = "bodian_probe_tree";

function hget(headers, name) {
  if (!headers) return "";
  var n = name.toLowerCase();
  for (var k in headers) if (k.toLowerCase() === n) return String(headers[k] || "");
  return "";
}
function parseQuery(url) {
  var q = {}, i = url.indexOf("?");
  if (i < 0) return q;
  url.slice(i + 1).split("&").forEach(function (p) {
    var j = p.indexOf("=");
    if (j > 0) { try { q[decodeURIComponent(p.slice(0, j))] = decodeURIComponent(p.slice(j + 1)); } catch (e) { q[p.slice(0, j)] = p.slice(j + 1); } }
  });
  return q;
}
function parseCookie(s) {
  var c = {};
  String(s || "").split(";").forEach(function (p) {
    var j = p.indexOf("=");
    if (j > 0) c[p.slice(0, j).trim()] = p.slice(j + 1).trim();
  });
  return c;
}
function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(key) { try { return JSON.parse($prefs.valueForKey(key) || "null"); } catch (e) { return null; } }

if (typeof $request !== "undefined" && $request && $request.url) {
  // ---- 抓取模式 ----
  var url = $request.url, headers = $request.headers || {};
  var host = (url.match(/^https?:\/\/([^\/]+)/) || [])[1] || "";
  var path = url.replace(/^https?:\/\/[^\/]+/, "").split("?")[0];
  var q = parseQuery(url);
  var ck = parseCookie(hget(headers, "Cookie"));
  var body = {};
  try { body = JSON.parse($request.body || "{}") || {}; } catch (e) { body = {}; }

  if (host === "apibodiangame.kuwo.cn") {
    var openid = hget(headers, "X-GOpen-Id"), skey = hget(headers, "X-GOpen-Session-Key");
    console.log("[bodian-probe] v1-qx tree path=" + path + " openid=" + yn(openid) + " sessionKey=" + yn(skey) + " cookieKeys=" + Object.keys(ck).join(","));
    if (openid && skey) {
      var oldT = load(TREE_KEY);
      var tree = { openid: openid, session_key: skey, cookie: hget(headers, "Cookie"), updated: Date.now() };
      $prefs.setValueForKey(JSON.stringify(tree), TREE_KEY);
      if (!oldT || oldT.session_key !== skey) $notify("波点探针", "摇钱树会话已抓到 ✅", "openid/sessionKey 均有（只存本机）");
    }
    $done({});
  } else {
    var uid = q.uid || ck.uid || (body.uid != null ? String(body.uid) : "");
    var token = q.token || ck.token || ck.h5_token || "";
    var payload = hget(headers, "payload");
    var kwflag = body.kwflag || "";
    console.log("[bodian-probe] v1-qx capture path=" + path + " uid=" + yn(uid) + " token=" + yn(token) +
      " payload=" + yn(payload) + " kwflag=" + yn(kwflag) + " cookieKeys=" + Object.keys(ck).join(","));
    if (uid && token) {
      var old = load(CRED_KEY) || {};
      var cred = {
        uid: uid, token: token,
        payload: payload || old.payload || "",
        kwflag: kwflag || old.kwflag || "",
        cookie: hget(headers, "Cookie") || old.cookie || "",
        updated: Date.now()
      };
      $prefs.setValueForKey(JSON.stringify(cred), CRED_KEY);
      var complete = !!(cred.payload && cred.kwflag);
      if (old.token !== token || (!old.kwflag && cred.kwflag) || (!old.payload && cred.payload)) {
        $notify("波点探针", complete ? "凭据齐了 ✅" : "凭据已抓到（还缺 " + (!cred.payload ? "payload " : "") + (!cred.kwflag ? "kwflag" : "") + "）",
          "uid/token" + (cred.payload ? "/payload" : "") + (cred.kwflag ? "/kwflag" : "") + " 已存本机，手动跑「波点探针状态」验活");
      }
    }
    $done({});
  }
} else {
  // ---- 手动任务：状态 + 只读验活 ----
  var cred2 = load(CRED_KEY), tree2 = load(TREE_KEY);
  if (!cred2) {
    console.log("[bodian-probe] v1-qx status stored=no tree=" + (tree2 ? "yes" : "no"));
    $notify("波点探针", "还没抓到凭据 ❌", "打开波点音乐赚钱页停留几秒，再跑本任务");
    $done();
  } else {
    console.log("[bodian-probe] v1-qx status stored=yes uid=" + yn(cred2.uid) + " token=" + yn(cred2.token) +
      " payload=" + yn(cred2.payload) + " kwflag=" + yn(cred2.kwflag) + " tree=" + (tree2 ? "yes" : "no") +
      " updated=" + new Date(cred2.updated || 0).toISOString());
    var now = Date.now();
    var u = "https://bd-api.kuwo.cn/api/advert/earning/h5/home?uid=" + encodeURIComponent(cred2.uid) +
      "&token=" + encodeURIComponent(cred2.token) + "&platform=ip&_t=" + now + "&timestamp=" + now;
    $task.fetch({ url: u, method: "GET", headers: cred2.payload ? { payload: cred2.payload } : {} }).then(function (r) {
      var code = "?", msg = "";
      try { var d = JSON.parse(r.body || "{}"); code = d.code; msg = String(d.msg || d.message || "").slice(0, 60); } catch (e) { msg = "non-json"; }
      console.log("[bodian-probe] v1-qx verify http=" + r.statusCode + " code=" + code + " msg=" + msg);
      $notify("波点探针", code === 200 ? "凭据有效 ✅" : "验活未过 ❌ code=" + code,
        "home 接口 http=" + r.statusCode + (msg ? "，" + msg : "") + "；摇钱树会话" + (tree2 ? "已抓到" : "未抓到"));
      $done();
    }, function (e) {
      console.log("[bodian-probe] v1-qx verify fail " + String(e).slice(0, 120));
      $notify("波点探针", "验活请求失败 ❌", String(e).slice(0, 80));
      $done();
    });
  }
}
