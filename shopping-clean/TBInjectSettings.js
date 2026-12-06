// Inject 「去广告设置」 into 淘宝闪购 我的 → 更多功能
(function () {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string") return $done({});
  const body = $response.body;
  try {
    const obj = JSON.parse(body);
    const data = obj.data || obj;
    if (!data || typeof data !== "object") return $done({});
    const jump =
      "eleme://web?target_name=&navType=0&animation_type=1&title=%E5%8E%BB%E5%B9%BF%E5%91%8A%E8%AE%BE%E7%BD%AE&navColor=&url=https%3A%2F%2Fshopping.ele.me%2Ftbpure%2Fsettings";
    const entry = {
      bizId: "tbpure_settings",
      entry: false,
      needLogin: "0",
      title: "去广告设置",
      jumpUrl: jump,
      subtitle: "TaobaoFlashPure"
    };
    let changed = false;
    const injectList = (arr) => {
      if (!Array.isArray(arr)) return;
      if (arr.some((it) => it && (it.title === "去广告设置" || it.bizId === "tbpure_settings"))) return;
      arr.unshift(Object.assign({}, entry, { position: 0 }));
      changed = true;
    };
    if (data.moreFunction && Array.isArray(data.moreFunction.items)) injectList(data.moreFunction.items);
    if (Array.isArray(data.modules)) {
      for (const m of data.modules) {
        if (!m) continue;
        if (Array.isArray(m.items)) injectList(m.items);
        if (m.data && Array.isArray(m.data.items)) injectList(m.data.items);
        if (String(m.title || m.name || "").includes("更多") && Array.isArray(m.list)) injectList(m.list);
      }
    }
    if (Array.isArray(data.fields)) {
      for (const f of data.fields) {
        if (f && Array.isArray(f.items)) injectList(f.items);
      }
    }
    const walk = (o, depth) => {
      if (!o || depth > 6 || changed) return;
      if (Array.isArray(o)) {
        o.forEach((x) => walk(x, depth + 1));
        return;
      }
      if (typeof o === "object") {
        for (const k of Object.keys(o)) {
          if (/more|function|tool|entry|menu/i.test(k) && Array.isArray(o[k])) injectList(o[k]);
          else walk(o[k], depth + 1);
        }
      }
    };
    if (!changed) walk(data, 0);
    $done(changed ? { body: JSON.stringify(obj) } : {});
  } catch (_) {
    $done({});
  }
})();
