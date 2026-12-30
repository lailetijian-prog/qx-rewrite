// 高德新活动 ID 探针 v2:从请求侧(URL/Referer/明文参数)+响应侧广扫找 actID
// 请求体 in= 是随机 key 的 XXTEA、key 用 RSA 公钥加密(xck),无私钥解不开,只记参数名与密文长度
// 只提取 actID/playID 等活动标识与字段名,不记录 Cookie/token/uid/adiu/账号
console.log("[amap-probe] v2 start");
(function () {
  var OLD = { actID: "5DRBxfzndQq", playID: "5DRBxfFiaXN" };
  var isResp = typeof $response !== "undefined";
  var url = "";
  try { url = $request.url || ""; } catch (e) {}
  var path = url.split("?")[0].replace(/^https?:\/\/[^/]+/, "");
  var found = [];
  var seen = {};
  var IDRE = /^[0-9][A-Za-z0-9]{10}$/;
  var WANT = /^(actID|actId|activityId|act_id|playID|playId|playIDs|play_id|actName|activityName|startTime|endTime|signTerm)$/;
  var SKIP = /^(uid|adiu|sessionid|session|token|cookie|userId|user_id|phone|mobile|imei|idfa|diu|tid|xck|sign|key|secret|password)$/i;
  function add(k, v) {
    if (v === null || v === undefined || v === "") return;
    var s = String(v);
    if (s.length > 80) return;
    var key = k + "=" + s;
    if (seen[key]) return;
    seen[key] = 1;
    found.push(key);
  }
  function scanParams(qs, src) {
    // qs: a=b&c=d,只记参数名;值是活动 ID 形态或键名含 act/play 时才记值
    var names = [];
    String(qs || "").split("&").forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf("=");
      var k = i > 0 ? pair.slice(0, i) : pair;
      var v = i > 0 ? pair.slice(i + 1) : "";
      try { v = decodeURIComponent(v); } catch (e) {}
      names.push(k);
      if (SKIP.test(k)) return;
      if (WANT.test(k) || /act|play/i.test(k)) add(src + ":" + k, v);
      else if (IDRE.test(v)) add(src + ":" + k + "(candidate)", v);
    });
    return names;
  }
  function scanText(text, src) {
    // 明文里找 actID/playID 赋值(JSON 或 form 形态)
    var re = /(actID|actId|activityId|playID|playId)["']?\s*[:=]\s*["']?([0-9][A-Za-z0-9]{10})/g;
    var m;
    while ((m = re.exec(text)) !== null) add(src + ":" + m[1], m[2]);
  }
  function walk(o, depth) {
    if (!o || depth > 8 || found.length > 60) return;
    if (Array.isArray(o)) { o.forEach(function (x) { walk(x, depth + 1); }); return; }
    if (typeof o !== "object") return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (WANT.test(k) && !SKIP.test(k)) add(k, v);
      else if (typeof v === "string" && IDRE.test(v) && !SKIP.test(k)) add(k + "(candidate)", v);
      if (v && typeof v === "object") walk(v, depth + 1);
    });
  }
  var meta = [];
  try {
    var q = url.split("?")[1] || "";
    if (q) meta.push("queryKeys=" + scanParams(q, "url").join(","));
    var headers = {};
    try { headers = $request.headers || {}; } catch (e) {}
    var hnames = Object.keys(headers);
    if (!isResp && hnames.length) meta.push("headerKeys=" + hnames.join(","));
    hnames.forEach(function (k) {
      var v = String(headers[k] || "");
      if (/^referer$/i.test(k)) {
        var rq = v.split("?")[1] || "";
        meta.push("refererPath=" + v.split("?")[0].replace(/^https?:\/\/[^/]+/, ""));
        if (rq) meta.push("refererKeys=" + scanParams(rq, "referer").join(","));
        scanText(v, "referer");
      } else if (/act|play/i.test(k) && !SKIP.test(k)) {
        add("header:" + k, v);
      }
    });
    if (!isResp) {
      var body = "";
      try { body = $request.body || ""; } catch (e) {}
      if (body) {
        if (/^\s*\{/.test(body)) {
          try { walk(JSON.parse(body), 0); } catch (e) {}
          scanText(body, "body");
        } else {
          meta.push("bodyKeys=" + scanParams(body, "body").join(","));
          var inM = body.match(/(?:^|&)in=([^&]*)/);
          if (inM) meta.push("inLen=" + inM[1].length + "(xxtea-encrypted)");
          scanText(body, "body");
        }
      }
    } else {
      var rbody = "";
      try { rbody = $response.body || ""; } catch (e) {}
      if (rbody && rbody.length < 524288) {
        var parsed = null;
        try { parsed = JSON.parse(rbody); } catch (e) {}
        if (parsed) walk(parsed, 0);
        else scanText(rbody, "resp");
      }
    }
  } catch (e) {
    console.log("[amap-probe] v2 error " + String(e).slice(0, 120));
  }
  console.log("[amap-probe] v2 " + (isResp ? "resp" : "req") + " " + path +
    (meta.length ? " " + meta.join(" ") : "") +
    " found: " + (found.length ? found.join(" | ") : "none"));
  if (found.length) {
    try {
      var old = {};
      try { old = JSON.parse($prefs.valueForKey("amap_probe_ids") || "{}") || {}; } catch (e) {}
      var merged = Array.isArray(old.found) ? old.found.slice() : [];
      found.forEach(function (f) {
        var norm = f.replace(/^[^:]+:/, "").replace("(candidate)", "");
        if (merged.indexOf(norm) < 0 && /^(actID|actId|activityId|playID|playId|startTime|endTime|signTerm)=/.test(norm)) merged.push(norm);
      });
      var rec = { t: Date.now(), path: path, found: merged };
      merged.forEach(function (f) {
        var i = f.indexOf("=");
        var k = f.slice(0, i), v = f.slice(i + 1);
        if (/^act/.test(k) && IDRE.test(v)) rec.actID = v;
        if (/^play/.test(k) && IDRE.test(v)) rec.playID = v;
      });
      $prefs.setValueForKey(JSON.stringify(rec), "amap_probe_ids");
      if (rec.actID && rec.actID !== OLD.actID) $notify("高德探针 v2", "抓到新 actID", "actID=" + rec.actID + (rec.playID ? "\nplayID=" + rec.playID : ""));
    } catch (e) {}
  }
  $done({});
})();
