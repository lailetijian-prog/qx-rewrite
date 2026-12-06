// TaobaoFlash settings page for Quantumult X — script-echo-response
(function () {
  const url = ($request && $request.url) || "";
  const prefs = typeof $prefs !== "undefined" ? $prefs : null;
  const store = typeof $persistentStore !== "undefined" ? $persistentStore : null;
  const read = (k) => { try { if (store) return store.read(k); if (prefs) return prefs.valueForKey(k); } catch (_) {} return null; };
  const write = (v, k) => { try { if (store) { store.write(v == null ? "" : String(v), k); return true; } if (prefs) return prefs.setValueForKey(v == null ? "" : String(v), k); } catch (_) {} return false; };
  const KEY = "TaobaoFlashPure_settings";
  const reply = (status, type, body) => $done({ response: { status, headers: { "Content-Type": type, "Cache-Control": "no-store" }, body } });

  if (/\/tbpure\/reset/.test(url)) {
    write("", KEY);
    return reply(200, "application/json", '{"ok":true}');
  }
  if (/\/tbpure\/save/.test(url)) {
    let data = null;
    try {
      const q = (url.split("?")[1] || "");
      const m = q.match(/(?:^|&)d=([^&]*)/);
      if (m) data = JSON.parse(decodeURIComponent(m[1]));
      else if ($request && $request.body) data = JSON.parse($request.body);
    } catch (_) {}
    if (!data || typeof data !== "object") return reply(400, "application/json", '{"ok":false}');
    write(JSON.stringify(data), KEY);
    return reply(200, "application/json", '{"ok":true}');
  }

  let cur = { kk_mode: 1 };
  try { const raw = read(KEY); if (raw) Object.assign(cur, JSON.parse(raw)); } catch (_) {}
  const data = JSON.stringify(cur).replace(/</g, "\\u003c");
  const html =
    '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    "<title>去广告设置</title><style>" +
    "body{font:16px -apple-system,sans-serif;margin:16px;background:#f2f2f7;color:#1c1c1e}" +
    ".card{background:#fff;border-radius:12px;padding:16px;margin:12px 0}.bar{position:fixed;left:0;right:0;bottom:0;padding:12px 16px;display:flex;gap:10px;background:#f2f2f7}" +
    "button{flex:1;height:44px;border:0;border-radius:10px;font-size:16px;font-weight:600}.save{background:#007aff;color:#fff}.reset{background:#fff}" +
    "</style></head><body><h3>淘宝闪购 · 去广告设置</h3>" +
    '<div class="card"><p>首页金刚区模式</p>' +
    '<label><input type="radio" name="kk" value="1"> 默认精简</label><br>' +
    '<label><input type="radio" name="kk" value="2"> 全部去除</label><br>' +
    '<label><input type="radio" name="kk" value="0"> 保持原样</label></div>' +
    '<div class="bar"><button class="reset" id="reset">恢复默认</button><button class="save" id="save">保存</button></div>' +
    "<script>var S=" + data + ";document.querySelectorAll('input[name=kk]').forEach(function(i){i.checked=String(S.kk_mode||1)===i.value});" +
    'document.getElementById("save").onclick=function(){var v=document.querySelector("input[name=kk]:checked");var p={kk_mode:Number(v&&v.value||1)};' +
    'fetch("/tbpure/save?d="+encodeURIComponent(JSON.stringify(p))).then(function(r){return r.json()}).then(function(j){alert(j.ok?"已保存，重开 App 生效":"失败")}).catch(function(){alert("保存失败")})};' +
    'document.getElementById("reset").onclick=function(){fetch("/tbpure/reset").then(function(){alert("已恢复");location.reload()})};' +
    "</script></body></html>";
  return reply(200, "text/html; charset=utf-8", html);
})();
