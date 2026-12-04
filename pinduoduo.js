// 拼多多 UI 精简
// 底栏：去掉直播、活动/签到等，保留首页/聊天/个人

const url = $request.url;
let body = $response.body;
if (!body) $done({});

function pageOf(link) {
  return String(link || "")
    .toLowerCase()
    .split("?")[0]
    .split("#")[0];
}

// 明确要删除的 tab（黑名单）
function isBadTab(item) {
  if (!item || typeof item !== "object") return true;
  const link = pageOf(item.link || item.url || item.path || item.page || "");
  const raw = String(item.link || item.url || "").toLowerCase();
  const name = String(item.name || item.title || item.text || "").toLowerCase();
  const all = link + " " + raw + " " + name;

  // 直播 / 视频
  if (/pdd_live|live_tab|live_list|video|player|short_video/.test(all)) return true;
  // 活动 / 签到 / 推广 tab
  if (/attendance|promotiontab|promotion_source|dc_home_tab|签到|活动|领券/.test(all)) return true;
  // 购物车 / 多多买菜类（若出现在底栏）
  if (/cart|shopping_cart|duo_duo|duoduo_grocery|buy_list/.test(all)) return true;
  return false;
}

// 明确要保留的
function isGoodTab(item) {
  if (!item || typeof item !== "object") return false;
  const link = pageOf(item.link || item.url || item.path || item.page || "");
  const name = String(item.name || item.title || item.text || "").toLowerCase();
  if (/index\.html$|(^|[\/_-])index([\/_-]|\.html|$)/.test(link)) return true;
  if (/chat_list|chat\.html|message/.test(link)) return true;
  if (/personal\.html|(^|[\/_-])personal([\/_-]|\.html|$)|\/mine|\/user/.test(link)) return true;
  if (/首页|聊天|消息|个人|我的/.test(name)) return true;
  return false;
}

function filterTabs(arr) {
  if (!Array.isArray(arr)) return arr;
  // 1) 先按黑名单删
  let kept = arr.filter((t) => !isBadTab(t));
  // 2) 若仍多于 3 个，再按白名单收紧
  if (kept.length > 3) {
    const strict = kept.filter(isGoodTab);
    if (strict.length >= 2) kept = strict;
  }
  // 3) 只要还剩 >=1 个就用过滤结果（不再回退成 5 个）
  return kept.length >= 1 ? kept : arr;
}

function looksLikeTabs(arr) {
  if (!Array.isArray(arr) || arr.length < 3 || arr.length > 10) return false;
  let hit = 0;
  for (const it of arr) {
    if (it && typeof it === "object" && (it.link || it.url || it.path || it.page)) hit++;
  }
  return hit >= 3;
}

function walk(node, depth) {
  if (!node || depth > 8) return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  for (const key of Object.keys(node)) {
    const val = node[key];
    if (Array.isArray(val) && looksLikeTabs(val)) {
      node[key] = filterTabs(val);
    } else {
      walk(val, depth + 1);
    }
  }
}

try {
  const obj = JSON.parse(body);

  if (/\/api\/alexa\/homepage\/hub/.test(url)) {
    const r = obj.result || obj.data || obj;
    let msg = [];
    if (r && typeof r === "object") {
      for (const k of ["bottom_tabs", "buffer_bottom_tabs", "bottom_tab_list", "tabs"]) {
        if (Array.isArray(r[k])) {
          const before = r[k].map((t) => pageOf(t && (t.link || t.url)) || "?");
          r[k] = filterTabs(r[k]);
          const after = r[k].map((t) => pageOf(t && (t.link || t.url)) || "?");
          msg.push(k + ":" + before.length + "->" + after.length + "[" + after.join(",") + "]");
        }
      }
      delete r.icon_set;
      delete r.search_bar_hot_query;
      delete r.top_skin;
      if (r.dy_module && typeof r.dy_module === "object") {
        delete r.dy_module.irregular_banner_dy;
        delete r.dy_module.irregular_banner;
      }
      if (Array.isArray(r.module_order)) {
        r.module_order = r.module_order.filter((m) => {
          const n = (m && m.module_name) || "";
          return !["irregular_banner_dy", "irregular_banner", "ad_module", "icon_set", "timeline"].includes(n);
        });
      }
    }
    walk(obj, 0);
    if (msg.length) $notify("拼多多底栏已处理", msg.join(" | ").slice(0, 180), "");
    body = JSON.stringify(obj);
  } else if (/\/hungary\/(window\/)?global\//.test(url)) {
    if (Array.isArray(obj.list)) obj.list = [];
    if (obj.result && Array.isArray(obj.result.list)) obj.result.list = [];
    if (obj.data && Array.isArray(obj.data.list)) obj.data.list = [];
    body = JSON.stringify(obj);
  } else if (/\/api\/growth\/nagato\/app\/index\/gather/.test(url)) {
    const disable = (o) => {
      if (!o || typeof o !== "object") return;
      if (o.newer_index_banner) o.newer_index_banner = { valid_data: false };
      if (o.push_banner) o.push_banner = { valid_data: false };
    };
    disable(obj);
    disable(obj.result);
    disable(obj.data);
    body = JSON.stringify(obj);
  } else if (/\/api\/philo\/personal\/hub/.test(url)) {
    delete obj.monthly_card_entrance;
    delete obj.personal_center_style_v2_vo;
    delete obj.title_bar_items;
    delete obj.personal_banner;
    if (obj.icon_set) {
      delete obj.icon_set.icons;
      delete obj.icon_set.top_personal_icons;
    }
    body = JSON.stringify(obj);
  }
} catch (e) {
  $notify("拼多多脚本异常", String(e), "");
}

$done({ body });
