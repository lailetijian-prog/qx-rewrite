// 网络诊断雷达 · 小火箭原生版 v1.3.0-shadowrocket
// 出口 IP / 纯净度 / 延迟 / QUIC / 流媒体 / AI 可用性，通知汇总。
// 定时版（每 15 分钟）只在出口或可用数变化时通知；手动版每次都通知。
// 参数（argument，& 连接）：NOTIFY=0 关通知；YS=1 通知里 IP 打码。
console.log("[net-radar-sr] v1.3.0-shadowrocket start");

const ARGS = {};
String(typeof $argument !== "undefined" ? $argument || "" : "")
  .split("&")
  .forEach((pair) => {
    const i = pair.indexOf("=");
    if (i > 0) ARGS[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  });
const MANUAL = ARGS.MANUAL === "1";
const NOTIFY = ARGS.NOTIFY !== "0";
const MASK = ARGS.YS === "1";
const STORE_KEY = "radar_sr_snapshot_v1";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const MEDIA = [
  ["GitHub", "https://github.com/"],
  ["Telegram", "https://telegram.org/"],
  ["Spotify", "https://open.spotify.com/"],
  ["TikTok", "https://www.tiktok.com/"],
  ["YouTube", "https://www.youtube.com/"],
  ["Twitter", "https://twitter.com/"],
];
const AI = [
  ["ChatGPT", "https://chatgpt.com/"],
  ["Claude", "https://claude.ai/"],
  ["Gemini", "https://gemini.google.com/"],
  ["苹果AI", "https://guzzoni.apple.com/"],
  ["Grok", "https://grok.com/"],
  ["Muse", "https://muse.ai/"],
];

function httpGet(url, timeoutSec) {
  return new Promise((resolve) => {
    const started = Date.now();
    let settled = false;
    const finish = (status, body) => {
      if (settled) return;
      settled = true;
      resolve({ status: status || 0, body: body || "", ms: Date.now() - started });
    };
    try {
      $httpClient.get(
        { url, timeout: timeoutSec || 6, headers: { "User-Agent": UA } },
        (error, response, data) => {
          if (error) return finish(0, "");
          finish(response && (response.status || response.statusCode), data);
        }
      );
    } catch (e) {
      finish(0, "");
    }
    setTimeout(() => finish(0, ""), ((timeoutSec || 6) + 2) * 1000);
  });
}

async function httpJson(url) {
  const r = await httpGet(url, 6);
  if (!r.status || r.status >= 400) return null;
  try {
    return JSON.parse(r.body);
  } catch (e) {
    return null;
  }
}

function clean(v) {
  return typeof v === "string" && v.trim() ? v.trim() : "";
}

function purity(flags, kind) {
  let score = kind === "住宅 IP" || kind === "移动网络" ? 92 : kind === "商业机房" ? 78 : 72;
  const pv = (flags.proxy ? 1 : 0) + (flags.vpn ? 1 : 0);
  if (flags.tor) score -= 55;
  if (flags.abuser) score -= 35;
  if (pv >= 2) score -= 30;
  else if (pv === 1) score -= 16;
  if (kind === "商业机房" || flags.datacenter || flags.hosting) score -= 8;
  if ((kind === "住宅 IP" || kind === "移动网络") && !flags.proxy && !flags.vpn && !flags.tor && !flags.abuser) score += 3;
  return Math.max(0, Math.min(100, Math.round(score)));
}

async function collectExit() {
  const stamp = Date.now();
  const [a, b, c] = await Promise.all([
    httpJson("http://ip-api.com/json/?lang=zh-CN&fields=status,query,country,countryCode,regionName,city,isp,org,as,proxy,hosting,mobile&_=" + stamp),
    httpJson("https://ipwho.is/?lang=zh-CN&_=" + stamp),
    httpJson("https://api.ipapi.is/?_=" + stamp),
  ]);
  const sec = (c && c.security) || {};
  const flags = {
    proxy: !!(a && a.proxy) || !!sec.is_proxy,
    vpn: !!sec.is_vpn,
    tor: !!sec.is_tor,
    abuser: !!sec.is_abuser,
    hosting: !!(a && a.hosting),
    datacenter: !!(c && c.is_datacenter),
    mobile: !!(a && a.mobile),
    residential: !!(c && c.company && c.company.type === "isp"),
  };
  const kind = flags.mobile
    ? "移动网络"
    : flags.residential
      ? "住宅 IP"
      : flags.datacenter || flags.hosting
        ? "商业机房"
        : flags.proxy || flags.vpn
          ? "住宅 IP"
          : "未知网络";
  const score = purity(flags, kind);
  return {
    ip: clean(a && a.query) || clean(b && b.ip) || clean(c && c.ip),
    cc: clean(a && a.countryCode) || clean(b && b.country_code),
    place:
      [clean(a && a.country) || clean(b && b.country), clean(a && a.city) || clean(b && b.city)]
        .filter(Boolean)
        .join(" · "),
    isp: clean(a && a.isp) || clean(b && b.connection && b.connection.isp),
    asn: clean(a && a.as),
    kind,
    purity: score,
    risk: score < 45 || flags.tor || flags.abuser ? "高风险" : score < 75 || flags.datacenter || flags.hosting || flags.proxy || flags.vpn ? "中风险" : "低风险",
  };
}

async function latency(urls) {
  for (const url of urls) {
    const r = await httpGet(url, 5);
    if (r.status) return r.ms;
  }
  return 0;
}

async function checkServices(list) {
  const out = [];
  await Promise.all(
    list.map(async ([name, url]) => {
      const r = await httpGet(url, 6);
      out.push({ name, ok: r.status > 0 && r.status < 500 });
    })
  );
  // 按原表顺序排
  return list.map(([name]) => out.find((i) => i.name === name) || { name, ok: false });
}

function maskIP(ip) {
  const parts = String(ip || "").split(".");
  return parts.length === 4 ? parts[0] + "." + parts[1] + ".*.*" : ip;
}

(async () => {
  const started = Date.now();
  try {
    const [exit, proxyMs, media, ai, quic] = await Promise.all([
      collectExit(),
      latency(["https://cp.cloudflare.com/generate_204", "https://www.gstatic.com/generate_204"]),
      checkServices(MEDIA),
      checkServices(AI),
      httpGet("https://cloudflare-quic.com/cdn-cgi/trace", 6),
    ]);
    const okMedia = media.filter((i) => i.ok).length;
    const okAI = ai.filter((i) => i.ok).length;
    const quicOk = /http=h3/.test(quic.body || "");
    const cost = ((Date.now() - started) / 1000).toFixed(1);

    const prevRaw = $persistentStore.read(STORE_KEY);
    let prev = null;
    try {
      prev = prevRaw ? JSON.parse(prevRaw) : null;
    } catch (e) {}
    const changed =
      !prev || prev.ip !== exit.ip || prev.cc !== exit.cc || prev.okMedia !== okMedia || prev.okAI !== okAI;
    $persistentStore.write(
      JSON.stringify({ ip: exit.ip, cc: exit.cc, okMedia, okAI, ts: Date.now() }),
      STORE_KEY
    );

    const bad = [...media, ...ai].filter((i) => !i.ok).map((i) => i.name);
    const title = "网络诊断雷达 · " + (exit.cc || "--") + " " + (exit.place || "未知");
    const subtitle =
      "纯净度 " + exit.purity + " · " + exit.risk + " · 延迟 " + (proxyMs ? proxyMs + "ms" : "超时") + " · QUIC " + (quicOk ? "✓" : "✗");
    const body =
      "IP " + (MASK ? maskIP(exit.ip) : exit.ip || "—") + " · " + (exit.isp || exit.asn || "—") + " · " + exit.kind + "\n" +
      "流媒体 " + okMedia + "/6 · AI " + okAI + "/6" +
      (bad.length ? " · 不可用：" + bad.join("、") : " · 全部可用") +
      "\n用时 " + cost + "s";

    console.log("[net-radar-sr] " + title + " | " + subtitle + " | " + body.replace(/\n/g, " | "));
    if (NOTIFY && (MANUAL || changed)) $notification.post(title, subtitle, body);
    else console.log("[net-radar-sr] 无变化，定时版不通知");
  } catch (e) {
    console.log("[net-radar-sr] 诊断失败：" + e);
    if (NOTIFY && MANUAL) $notification.post("网络诊断雷达", "诊断失败", String(e));
  }
  $done();
})();
