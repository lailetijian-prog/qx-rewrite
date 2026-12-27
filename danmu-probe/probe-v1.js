// [danmu-probe] v1-qx
const T0 = Date.now();
const lines = [];
function log(s){ lines.push(s); console.log("[danmu-probe] " + s); }
log("v1-qx start");
function has(name){ try { return typeof eval(name) !== "undefined"; } catch(e){ return false; } }
const globals = ["URL","URLSearchParams","TextEncoder","TextDecoder","crypto","Buffer","FormData","Blob","Headers","Request","Response","fetch","atob","btoa","setTimeout","setInterval","queueMicrotask","Promise","Map","Set","WeakMap","WeakRef","structuredClone","Intl","performance","console","$environment","$prefs","$task","$notify","$done","$request","$response","$httpClient","$persistentStore"];
log("globals: " + globals.map(g => g + "=" + (has(g) ? "Y" : "-")).join(" "));
try { const u = new URL("https://danmu.qx/token/api/v2/search/episodes?anime=x"); log("URL ok pathname=" + u.pathname); } catch(e){ log("URL fail " + e); }
try { const enc = new TextEncoder().encode("弹幕abc"); const dec = new TextDecoder().decode(enc); log("TextCodec ok bytes=" + enc.length + " roundtrip=" + (dec === "弹幕abc")); } catch(e){ log("TextCodec fail " + e); }
try { const a = new Uint8Array(16); crypto.getRandomValues(a); log("crypto.getRandomValues ok subtle=" + (crypto.subtle ? "Y" : "-")); } catch(e){ log("crypto fail " + e); }
try { log("atob/btoa " + (atob(btoa("danmu")) === "danmu" ? "ok" : "bad")); } catch(e){ log("atob fail " + e); }
try { log("environment " + JSON.stringify($environment || {})); } catch(e){ log("environment fail " + e); }

// $prefs large value test
[100000, 700000, 1500000].forEach(n => {
  const key = "danmu_probe_" + n;
  try {
    const val = "x".repeat(n - 10) + "0123456789";
    const t = Date.now();
    const okSet = $prefs.setValueForKey(val, key);
    const back = $prefs.valueForKey(key);
    log("$prefs " + n + " set=" + okSet + " readLen=" + (back ? back.length : 0) + " tailOk=" + (back ? back.slice(-10) === "0123456789" : false) + " ms=" + (Date.now() - t));
    $prefs.removeValueForKey(key);
  } catch(e){ log("$prefs " + n + " fail " + e); }
});

function describeResp(tag, resp){
  const keys = Object.keys(resp || {}).join(",");
  let bodyInfo = "body=" + typeof resp.body + "/" + (resp.body ? resp.body.length : 0);
  let bb = resp.bodyBytes;
  let bbInfo = "bodyBytes=" + typeof bb;
  if (bb) {
    try {
      const u8 = bb instanceof Uint8Array ? bb : new Uint8Array(bb);
      bbInfo += "/" + u8.length + " first=" + Array.from(u8.slice(0, 8)).map(b => b.toString(16).padStart(2, "0")).join(" ");
    } catch(e){ bbInfo += " err=" + e; }
  }
  if (typeof resp.body === "string" && resp.body.length) {
    const codes = [];
    for (let i = 0; i < Math.min(8, resp.body.length); i++) codes.push(resp.body.charCodeAt(i).toString(16));
    bodyInfo += " codes=" + codes.join(" ");
  }
  log(tag + " status=" + resp.statusCode + " keys=[" + keys + "] " + bodyInfo + " " + bbInfo);
}

async function main(){
  // binary fetch: favicon.ico magic 00 00 01 00
  try {
    const t = Date.now();
    const r = await $task.fetch({ url: "https://github.com/favicon.ico", method: "GET" });
    describeResp("fetch ico ms=" + (Date.now() - t), r);
  } catch(e){ log("fetch ico fail " + JSON.stringify(e)); }
  // binary fetch: PNG magic 89 50 4e 47
  try {
    const r = await $task.fetch({ url: "https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png", method: "GET" });
    describeResp("fetch png", r);
  } catch(e){ log("fetch png fail " + JSON.stringify(e)); }
  // redirect not followed
  try {
    const r = await $task.fetch({ url: "https://httpbin.org/redirect/1", method: "GET", opts: { redirection: false } });
    log("fetch redirect status=" + r.statusCode + " location=" + ((r.headers || {}).Location || (r.headers || {}).location || "-"));
  } catch(e){ log("fetch redirect fail " + JSON.stringify(e)); }
  // POST JSON echo
  try {
    const r = await $task.fetch({ url: "https://httpbin.org/post", method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ anime: "test", n: 1 }) });
    log("fetch post status=" + r.statusCode + " echoOk=" + (r.body && r.body.indexOf("test") >= 0));
  } catch(e){ log("fetch post fail " + JSON.stringify(e)); }
  // big script parse: fetch ~1.4MB code, time Function compile + run
  try {
    const t = Date.now();
    const r = await $task.fetch({ url: "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu-probe/big-v1.js", method: "GET" });
    const fetchMs = Date.now() - t;
    log("big fetch status=" + r.statusCode + " len=" + (r.body ? r.body.length : 0) + " fetchMs=" + fetchMs);
    const t2 = Date.now();
    const fn = new Function(r.body + "\nreturn __probeCount;");
    const compileMs = Date.now() - t2;
    const t3 = Date.now();
    const count = fn();
    log("big compileMs=" + compileMs + " runMs=" + (Date.now() - t3) + " count=" + count);
  } catch(e){ log("big fail " + e); }
  // long run >10s
  try {
    const t = Date.now();
    await new Promise(res => setTimeout(res, 12000));
    log("sleep12s ok actualMs=" + (Date.now() - t));
  } catch(e){ log("sleep fail " + e); }
  log("done totalMs=" + (Date.now() - T0));
  $notify("弹幕探针 v1 完成", "看日志 [danmu-probe]", lines.slice(-6).join("\n"));
  $done();
}
main().catch(e => { log("main fail " + e); $notify("弹幕探针 v1 失败", "", String(e)); $done(); });
