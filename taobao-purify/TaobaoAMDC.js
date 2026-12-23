console.log('[taobao-purify] v1-qx TaobaoAMDC');
// TaobaoAMDC.js — 精准清洗淘宝 AMDC v6.7 调度响应
// 1. 清空业务/广告网关的直连 IP、HTTP3/0RTT 与 proxies 边缘隧道，强制走系统 DNS + 标准 HTTPS 进 MITM 去广告
// 2. 将 amdc.m.taobao.com 限制在明文 HTTP:80，确保后续切网（5G <-> Wi-Fi）刷新持续被本脚本清洗
// 3. 完整保留图片/视频 CDN（alicdn / tbcdn 等）的当前运营商最优节点，保证出图速度

(function () {
  var raw = ($response && $response.body) || "";
  if (!raw) { $done({}); return; }

  var GATEWAY_EXACT = {
    "guide-acs.m.taobao.com": 1,
    "acs.m.taobao.com": 1,
    "trade-acs.m.taobao.com": 1,
    "waimai-guide.ele.me": 1,
    "poplayer.template.alibaba.com": 1
  };
  var AMDC_HOSTS = {
    "amdc.m.taobao.com": 1,
    "amdc.wapa.taobao.com": 1
  };

  function isGateway(host) {
    if (!host) return false;
    var h = String(host).toLowerCase();
    if (GATEWAY_EXACT[h]) return true;
    if (h.slice(-15) === ".alibabadns.com" || h === "alibabadns.com") return true;
    return false;
  }

  function b64dec(s) {
    var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out = [], buf = 0, bits = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "=") break;
      var v = c.indexOf(ch);
      if (v < 0) continue;
      buf = (buf << 6) | v;
      bits += 6;
      if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
    }
    return out;
  }

  function b64enc(bytes) {
    var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var out = "";
    for (var i = 0; i < bytes.length; i += 3) {
      var b0 = bytes[i];
      var b1 = (i + 1 < bytes.length) ? bytes[i + 1] : 0;
      var b2 = (i + 2 < bytes.length) ? bytes[i + 2] : 0;
      out += c.charAt(b0 >> 2);
      out += c.charAt(((b0 & 3) << 4) | (b1 >> 4));
      out += (i + 1 < bytes.length) ? c.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=";
      out += (i + 2 < bytes.length) ? c.charAt(b2 & 63) : "=";
    }
    return out;
  }

  function utf8ToStr(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }

  function strToUtf8(s) {
    var a = [];
    try {
      var e = unescape(encodeURIComponent(s));
      for (var i = 0; i < e.length; i++) a.push(e.charCodeAt(i) & 0xff);
      return a;
    } catch (err) {
      for (var j = 0; j < s.length; j++) a.push(s.charCodeAt(j) & 0xff);
      return a;
    }
  }

  var trimmed = String(raw).replace(/^\s+|\s+$/g, "");
  var isBase64 = false;
  var text = trimmed;
  if (trimmed.charAt(0) !== "{") {
    text = utf8ToStr(b64dec(trimmed));
    isBase64 = true;
  }

  var j = null;
  try { j = JSON.parse(text); } catch (e) { j = null; }
  if (!j || !Array.isArray(j.dns)) {
    $done({});
    return;
  }

  var cleaned = 0;
  var amdcFixed = 0;
  var kept = 0;

  for (var i = 0; i < j.dns.length; i++) {
    var item = j.dns[i];
    if (!item || typeof item !== "object") continue;
    var host = String(item.host || "").toLowerCase();

    if (isGateway(host)) {
      // 清空所有直连 IP、HTTP3/0RTT 与 proxies 边缘隧道，强制回退系统 DNS + 标准 HTTPS
      item.servers = [];
      item.safeAisles = "https";
      item.um = 3;
      if (item.ips) item.ips = [];
      if (item.aisles) item.aisles = [];
      if (item.proxies) delete item.proxies;
      if (item.cname) delete item.cname;
      cleaned++;
    } else if (AMDC_HOSTS[host]) {
      // 保留 AMDC 自身仅走 HTTP:80，避免切到 HTTPS 后无法清洗
      if (Array.isArray(item.servers)) {
        for (var si = 0; si < item.servers.length; si++) {
          var srv = item.servers[si];
          if (srv && srv.proxies) delete srv.proxies;
          if (srv && Array.isArray(srv.channels)) {
            for (var ci = 0; ci < srv.channels.length; ci++) {
              var ch = srv.channels[ci];
              if (ch && Array.isArray(ch.attributes)) {
                ch.attributes = ch.attributes.filter(function (a) {
                  return a && String(a.protocol || "").toLowerCase() === "http" && Number(a.port) === 80;
                });
              }
            }
          }
        }
      }
      amdcFixed++;
    } else {
      kept++;
    }
  }

  if (cleaned === 0 && amdcFixed === 0) {
    $done({});
    return;
  }

  console.log("TAOBAO_AMDC ip=" + (j.ip || "") + " cleaned=" + cleaned + " amdc=" + amdcFixed + " kept=" + kept);
  var outStr = JSON.stringify(j);
  if (isBase64) {
    outStr = b64enc(strToUtf8(outStr));
  }
  $done({ body: outStr });
})();
