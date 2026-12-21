// 拼多多去广告合并版 QX v1（源 Xiang-0925 Loon 插件 2026-12-15 / 可莉 PinDuoDuo_remove_ads + 底栏直播搜索隐藏）
// Loon response.json.delete / jq 逻辑改写为圈X script-response-body；无捕获、无重放、无签名。
console.log("[pinduoduo] v1");
(function () {
  var url = ($request && $request.url) || "";
  var body = $response && $response.body;
  if (!body) { $done({}); return; }
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }

  function delPath(root, path) {
    var parts = path.split("."), cur = root;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!cur || typeof cur !== "object") return;
      cur = cur[parts[i]];
    }
    if (cur && typeof cur === "object") delete cur[parts[parts.length - 1]];
  }
  function delMany(root, paths) { paths.forEach(function (p) { delPath(root, p); }); }

  if (/\/api\/alexa\/homepage\/hub(?:\/[a-z0-9_]+)?(?:\?|$)/i.test(url)) {
    var r = (obj && typeof obj.result === "object" && obj.result) ? obj.result : obj;
    ["bottom_tabs", "buffer_bottom_tabs"].forEach(function (k) {
      if (Array.isArray(r[k])) {
        r[k] = r[k].filter(function (t) {
          return t && typeof t.link === "string" && /^(index|chat_list|personal)\.html/.test(t.link);
        });
      }
    });
    delMany(r, ["dy_module.irregular_banner_dy", "bottom_skin", "selected_bottom_skin",
      "top_skin", "icon_set_skin", "icon_set", "search_bar_hot_query"]);
    if (Array.isArray(r.all_top_opts)) {
      r.all_top_opts.forEach(function (o) {
        if (o && typeof o === "object") delMany(o, ["selected_image", "image", "height", "width"]);
      });
    }
  } else if (/\/api\/philo\/personal\/hub(?:\?|$)/i.test(url)) {
    delMany(obj, ["monthly_card_entrance", "personal_center_style_v2_vo",
      "icon_set.icons", "icon_set.top_personal_icons", "personal_banner"]);
    if (obj.result) delMany(obj.result, ["monthly_card_entrance", "personal_center_style_v2_vo",
      "icon_set.icons", "icon_set.top_personal_icons", "personal_banner"]);
  } else if (/\/api\/oak\/integration\/render(?:\?|$)/i.test(url)) {
    delMany(obj, ["bottom_section_list", "ui.bottom_section", "ui.live_section.float_info"]);
    if (obj.result) delMany(obj.result, ["bottom_section_list", "ui.bottom_section", "ui.live_section.float_info"]);
  } else if (/\/api\/caterham\/v3\/query\/order_detail_group(?:\?|$)/i.test(url)) {
    delPath(obj, "data.goods_list");
    if (obj.result) delPath(obj.result, "data.goods_list");
  } else if (/\/api\/aristotle\/order_list_v4(?:\?|$)/i.test(url)) {
    [obj, obj.result].forEach(function (root) {
      if (root && Array.isArray(root.orders)) {
        root.orders.forEach(function (o) {
          if (o && Array.isArray(o.order_buttons)) {
            o.order_buttons.forEach(function (b) { if (b) delete b.order_growth_tip; });
          }
        });
      }
    });
  } else if (/\/order\//i.test(url)) {
    delMany(obj, ["marketing_banner_vo", "shipping.banner_above_recommend"]);
    if (obj.result) delMany(obj.result, ["marketing_banner_vo", "shipping.banner_above_recommend"]);
  } else if (/\/search(?:\?|$)/i.test(url)) {
    delete obj.expansion;
    if (obj.result) delete obj.result.expansion;
  }
  $done({ body: JSON.stringify(obj) });
})();
