// JDPure settings page for Quantumult X — script-echo-response
// URL: https://pro.m.jd.com/jdpure/*
(function () {
  const url = ($request && $request.url) || "";
  const method = String(($request && $request.method) || "GET").toUpperCase();
  const prefs = typeof $prefs !== "undefined" ? $prefs : null;
  const store = typeof $persistentStore !== "undefined" ? $persistentStore : null;
  const read = (k) => {
    try {
      if (store) return store.read(k);
      if (prefs) return prefs.valueForKey(k);
    } catch (_) {}
    return null;
  };
  const write = (v, k) => {
    try {
      if (store) { store.write(v == null ? "" : String(v), k); return true; }
      if (prefs) return prefs.setValueForKey(v == null ? "" : String(v), k);
    } catch (_) {}
    return false;
  };
  const KEY = "JDPure_settings";
  const ITEMS = [
    { k: "top_keep_tejia", n: "首页顶栏保留「特价」", d: "关掉就没有特价页" },
    { k: "top_keep_new", n: "首页顶栏保留「新品」" },
    { k: "keep_wallet", n: "「我的」页保留钱包", d: "白条、金条、银行卡、钱包那一栏，京东和京东外卖都算" }
  ];
  const defaults = { top_keep_tejia: 1, top_keep_new: 0, keep_wallet: 0 };
  let saved = null;
  try { const raw = read(KEY); if (raw) saved = JSON.parse(raw); } catch (_) {}
  const cur = Object.assign({}, defaults);
  if (saved && typeof saved === "object") for (const k of Object.keys(defaults)) if (k in saved) cur[k] = Number(saved[k]) ? 1 : 0;

  const reply = (status, type, body) =>
    $done({ response: { status, headers: { "Content-Type": type, "Cache-Control": "no-store" }, body } });

  if (/\/jdpure\/save/.test(url) && method === "POST") {
    let inc;
    try { inc = JSON.parse(($request && $request.body) || "{}"); } catch (_) { return reply(400, "application/json", '{"ok":false}'); }
    const clean = {};
    for (const it of ITEMS) if (it.k in inc) clean[it.k] = Number(inc[it.k]) ? 1 : 0;
    write(JSON.stringify(clean), KEY);
    return reply(200, "application/json", '{"ok":true}');
  }
  if (/\/jdpure\/reset/.test(url)) {
    write("", KEY);
    return reply(200, "application/json", '{"ok":true}');
  }

  const data = JSON.stringify({ items: ITEMS, cur, saved: !!saved }).replace(/</g, "\\u003c");
  const html =
    '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    "<title>去广告设置</title><style>" +
    ":root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#007aff}" +
    "@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--line:#38383a}}" +
    '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
    ".card{background:var(--card);border-radius:12px;overflow:hidden;margin-top:8px}.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-top:1px solid var(--line)}.row:first-child{border-top:0}" +
    ".d{font-size:12px;color:var(--sub);margin-top:3px}.sw{position:relative;width:51px;height:31px;flex:none}.sw input{display:none}" +
    '.sw i{position:absolute;inset:0;border-radius:31px;background:var(--line)}.sw i:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .15s}' +
    ".sw input:checked+i{background:#34c759}.sw input:checked+i:after{transform:translateX(20px)}" +
    ".bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg)}" +
    ".bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}" +
    '.note{font-size:12px;color:var(--sub);margin:8px 4px}#toast{position:fixed;left:50%;top:40%;transform:translateX(-50%);background:rgba(0,0,0,.8);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none}' +
    "</style></head><body><div class=\"note\" id=\"src\"></div><div class=\"card\" id=\"app\"></div>" +
    '<div class="note">其余去广告功能一直开着。保存后把京东划掉重新打开生效。</div>' +
    '<div class="bar"><button class="reset" id="reset">恢复默认</button><button class="save" id="save">保存</button></div><div id="toast"></div>' +
    "<script>var D=" + data + ";var V={};D.items.forEach(function(it){V[it.k]=D.cur[it.k]?1:0});" +
    'var src=document.getElementById("src");src.textContent=D.saved?"当前用的是这里保存过的设置":"当前用的是默认参数";' +
    'var app=document.getElementById("app");D.items.forEach(function(it){var r=document.createElement("div");r.className="row";' +
    'var t=document.createElement("div");t.textContent=it.n;if(it.d){var s=document.createElement("div");s.className="d";s.textContent=it.d;t.appendChild(s)}r.appendChild(t);' +
    'var lab=document.createElement("label");lab.className="sw";var inp=document.createElement("input");inp.type="checkbox";inp.checked=!!V[it.k];' +
    'inp.onchange=function(){V[it.k]=this.checked?1:0};lab.appendChild(inp);lab.appendChild(document.createElement("i"));r.appendChild(lab);app.appendChild(r)});' +
    'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1600)}' +
    'document.getElementById("save").onclick=function(){fetch("/jdpure/save",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(V)}).then(function(r){return r.json()}).then(function(j){toast(j.ok?"已保存，重开京东生效":"保存失败");if(j.ok)src.textContent="当前用的是这里保存过的设置"}).catch(function(){toast("保存失败：重写未接管请求")})};' +
    'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}fetch("/jdpure/reset",{method:"POST"}).then(function(){toast("已恢复默认");setTimeout(function(){location.reload()},900)})};' +
    "</script></body></html>";
  return reply(200, "text/html; charset=utf-8", html);
})();
