// Inject 「去广告设置」 into 京东 我的→设置 (myjdSetBusiness)
(function () {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string") return $done({});
  const body = $response.body;
  if (body.length < 20) return $done({});
  try {
    const obj = JSON.parse(body);
    if (!obj || !Array.isArray(obj.floors)) return $done({});
    let menu =
      obj.floors.find((f) => f && f.data && Array.isArray(f.data.nodes) && f.data.nodes.some((n) => n && n.functionId === "tongyong")) ||
      obj.floors.find((f) => f && f.tnConfig && /setting_menu/.test(String(f.tnConfig.templateId || "")) && f.data && Array.isArray(f.data.nodes)) ||
      obj.floors.find((f) => f && f.data && Array.isArray(f.data.nodes) && f.data.nodes.length);
    if (!menu || !menu.data || !Array.isArray(menu.data.nodes)) return $done({});
    if (menu.data.nodes.some((n) => n && (n.functionId === "jdpureSetting" || (n.title && n.title.value === "去广告设置")))) {
      return $done({});
    }
    const ref = menu.data.nodes.find((n) => n && n.functionId === "tongyong") || menu.data.nodes[0] || {};
    menu.data.nodes.unshift({
      functionId: "jdpureSetting",
      icon: ref.icon || "",
      iconDark: ref.iconDark || ref.icon || "",
      title: { color: (ref.title && ref.title.color) || "#2e2e2e", value: "去广告设置" },
      subtitle: { color: (ref.subtitle && ref.subtitle.color) || "#848484", value: "JDPure 模块开关" },
      showRedDot: 0,
      redDotType: 0,
      updateRedDotTime: 0,
      jumpStyle: 1,
      jumpInfo: { jumpType: 1, needLogin: 0, jumpUrl: "https://pro.m.jd.com/jdpure/settings" }
    });
    $done({ body: JSON.stringify(obj) });
  } catch (_) {
    $done({});
  }
})();
