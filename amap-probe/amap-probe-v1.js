// 高德新活动 ID 探针 v1:只提取 actID/playID 等活动标识,不记录 Cookie/token/账号
console.log("[amap-probe] v1 start");
(function () {
  var OLD = { actID: "5DRBxfzndQq", playID: "5DRBxfFiaXN" };
  var path = "";
  try { path = ($request.url || "").split("?")[0].replace(/^https?:\/\/[^/]+/, ""); } catch (e) {}
  var found = [];
  var seen = {};
  function add(k, v) {
    if (v === null || v === undefined || v === "") return;
    var s = String(v);
    if (s.length > 80) return;
    var key = k + "=" + s;
    if (seen[key]) return;
    seen[key] = 1;
    found.push(key);
  }
  var WANT = /^(actID|actId|activityId|playID|playId|playIDs|actName|activityName|startTime|endTime|signTerm)$/;
  var SKIP = /(uid|adiu|session|token|cookie|user|phone|mobile|imei|idfa|diu|tid)/i;
  function walk(o, depth) {
    if (!o || depth > 8 || found.length > 40) return;
    if (Array.isArray(o)) { o.forEach(function (x) { walk(x, depth + 1); }); return; }
    if (typeof o !== "object") return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (WANT.test(k) && !SKIP.test(k)) add(k, v);
      else if (typeof v === "string" && /^[0-9][A-Za-z0-9]{10}$/.test(v) && !SKIP.test(k)) add(k + "(candidate)", v);
      if (v && typeof v === "object") walk(v, depth + 1);
    });
  }
  var body = null;
  try { body = JSON.parse($response.body || "null"); } catch (e) {}
  if (body) walk(body, 0);
  var isNew = found.some(function (f) { return f.indexOf(OLD.actID) < 0 && f.indexOf(OLD.playID) < 0 && /(actID|playID|candidate)/.test(f); });
  console.log("[amap-probe] v1 " + path + " found: " + (found.length ? found.join(" | ") : "none"));
  if (found.length) {
    try { $prefs.setValueForKey(JSON.stringify({ t: Date.now(), path: path, found: found }), "amap_probe_ids"); } catch (e) {}
    if (isNew) $notify("高德探针", "抓到活动 ID", found.join("\n"));
  }
  $done({});
})();
