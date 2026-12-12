// 网络诊断雷达 QX 版：出口 IP/纯净度/延迟/QUIC/流媒体与AI可用性
// 任务脚本手动运行；可选参数 via $environment.sourcePath #POLICY=组名&YS=1
const args = {};
(($environment && $environment.sourcePath || "").split("#")[1] || "").split("&").forEach(kv => {
  const [k, v] = kv.split("="); if (k) args[k] = decodeURIComponent(v || "");
});
const POLICY = args.POLICY || "";
const MASK = args.YS === "1";

function fetchOpt(url, policy, timeout) {
  const o = { url, method: "GET", timeout: timeout || 8000,
    headers: { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15" } };
  if (policy) o.opts = { policy };
  const t0 = Date.now();
  return $task.fetch(o).then(r => ({ ok: true, status: r.statusCode, body: r.body || "", ms: Date.now() - t0 }))
    .catch(e => ({ ok: false, status: 0, body: "", ms: Date.now() - t0, err: String(e) }));
}
const j = s => { try { return JSON.parse(s); } catch (e) { return null; } };
const maskIP = ip => MASK && ip ? ip.replace(/(\d+\.\d+)\.\d+\.\d+/, "$1.*.*") : ip;

async function exitInfo(policy) {
  const [a, b] = await Promise.all([
    fetchOpt("http://ip-api.com/json/?fields=status,country,countryCode,regionName,city,isp,org,as,proxy,hosting,mobile,query", policy),
    fetchOpt("https://ipapi.is/", policy),
  ]);
  const d1 = j(a.body) || {}, d2 = j(b.body) || {};
  const risk = d2.is_abuser || d2.is_tor ? "高" : (d2.is_proxy || d2.is_vpn || d1.proxy) ? "中" : "低";
  const type = d1.hosting || d2.is_datacenter ? "机房" : d1.mobile ? "移动" : "住宅";
  return { ip: d1.query || d2.ip || "", country: d1.country || "", cc: d1.countryCode || "",
    city: d1.city || d1.regionName || "", isp: d1.isp || d1.org || "", risk, type, ms: a.ms };
}

const SERVICES = [
  ["Netflix", "https://www.netflix.com/title/81280792", r => r.status === 200 ? "✓" : r.status === 404 ? "仅自制" : "✗"],
  ["Disney+", "https://www.disneyplus.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["YouTube", "https://www.youtube.com/premium", r => r.ok ? "✓" : "✗"],
  ["Spotify", "https://open.spotify.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["TikTok", "https://www.tiktok.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["Prime", "https://www.primevideo.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["ChatGPT", "https://chatgpt.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["Claude", "https://claude.ai/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["Gemini", "https://gemini.google.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["Grok", "https://grok.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["Perplexity", "https://www.perplexity.ai/", r => r.ok && r.status < 400 ? "✓" : "✗"],
  ["DeepSeek", "https://chat.deepseek.com/", r => r.ok && r.status < 400 ? "✓" : "✗"],
];

(async () => {
  console.log("🔔网络诊断雷达，开始！");
  const [proxy, direct, quic, local] = await Promise.all([
    exitInfo(POLICY || undefined),
    exitInfo("direct"),
    fetchOpt("https://cloudflare-quic.com/cdn-cgi/trace", POLICY || undefined),
    fetchOpt("https://myip.ipip.net/", "direct"),
  ]);
  const h3 = /http=h3/.test(quic.body);
  const results = await Promise.all(SERVICES.map(async ([name, url, judge]) => {
    const r = await fetchOpt(url, POLICY || undefined, 10000);
    return name + " " + judge(r) + " " + r.ms + "ms";
  }));
  const lines = [
    "==============📣系统通知📣==============",
    "🌐 代理出口: " + maskIP(proxy.ip) + " " + proxy.country + " " + proxy.city,
    "   运营商: " + proxy.isp + " | 类型: " + proxy.type + " | 风险: " + proxy.risk + " | 延迟: " + proxy.ms + "ms",
    "🏠 直连出口: " + maskIP(direct.ip) + " " + direct.country + " " + direct.city + " | 延迟: " + direct.ms + "ms",
    "   本地: " + (local.body || "").trim().slice(0, 60),
    "⚡ QUIC: " + (h3 ? "✓ h3" : "✗ 未走 h3"),
    "🎬 流媒体/AI:",
    ...results.map(s => "   " + s),
  ];
  lines.forEach(l => console.log(l));
  $notify("网络诊断雷达", maskIP(proxy.ip) + " " + proxy.country + " " + proxy.city + " 风险" + proxy.risk,
    "延迟 " + proxy.ms + "ms | QUIC " + (h3 ? "✓" : "✗") + " | " + results.filter(s => s.includes("✓")).length + "/" + SERVICES.length + " 可用");
  console.log("🔔网络诊断雷达，结束！");
  $done();
})();
