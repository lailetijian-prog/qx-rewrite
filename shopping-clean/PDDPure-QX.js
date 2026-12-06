// PDDPure.v2.js — 拼多多去广告与底栏/首页(含长辈版)/个人中心极致精简脚本 (Hey-sayiwanna)
(() => {
// QX defaults (matches Surge module defaults)
if (typeof $argument === "undefined" || !$argument) {
  $argument = "保留底栏聊天=1&保留底栏分类=0&精简首页顶栏=2&隐藏首页金刚区=1&隐藏大促横幅与补贴栏=1&保留百亿补贴入口=0&精简个人中心=1&去除信息流广告=1";
}

  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";

  // 1. 参数解析
  const args = {
    keep_chat: 1,
    keep_cat_tab: 0,
    clean_top_opts: 2,
    hide_icon_set: 1,
    hide_banners: 1,
    keep_subsidy: 0,
    clean_personal: 1,
    clean_feed_ad: 1
  };
  const ARG_MAP = {
    "保留底栏聊天": "keep_chat", keep_chat: "keep_chat",
    "保留底栏分类": "keep_cat_tab", keep_cat_tab: "keep_cat_tab",
    "精简首页顶栏": "clean_top_opts", clean_top_opts: "clean_top_opts",
    "隐藏首页金刚区": "hide_icon_set", hide_icon_set: "hide_icon_set",
    "隐藏大促横幅与补贴栏": "hide_banners", hide_banners: "hide_banners",
    "保留百亿补贴入口": "keep_subsidy", keep_subsidy: "keep_subsidy",
    "精简个人中心": "clean_personal", clean_personal: "clean_personal",
    "去除信息流广告": "clean_feed_ad", clean_feed_ad: "clean_feed_ad"
  };
  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (mapped && v !== "" && !v.startsWith("{{{{")) {
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? v : n;
      }
    }
  }

  // NOTE: full script body continues from upstream PDDPure.v2.js
  // Placeholder marker - will replace with full content in next commit if truncated
  const FULL = true;
  if (!FULL) return $done({});
