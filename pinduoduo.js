// 拼多多 UI 精简 - 激进版
// 递归找出所有「像底栏」的数组并过滤

const url = $request.url;
let body = $response.body;
if (!body) $done({});

function pageOf(link) {
  return String(link || "")
    .toLowerCase()
    .split("?")[0]
    .split("#")[0];
}

// 是否保留该 tab
function keepTab(item) {
  if (!item || typeof item !== "object") return false;
  const link = pageOf(item.link || item.url || item.path || item.page || "");
  const name = String(item.name || item.title || item.text || "").toLowerCase();

  // 明确不要的
  if (/video|live|duo_duo|duoduo|cart|shopping|buy|game|activity|short_video|player/.test(link + " " + name)) {
    return false;
  }
  // 明确要的
  if (/index\.html$|\/index$|chat_list\.html|personal\.html|\/personal|\/mine|\/user/.test(link)) {
    return true;
  }
  if (/首页|聊天|消息|个人|我的/.test(name) && !/视频|直播|多多|购物车/.test(name)) {
    return true;
  }
  // 兜底：常见三个页面关键字
  if (/(^|[\/_-])(index|chat_list|personal)([\/_-]|$|\.html)/.test(link)) return true;
  return false;
}

// 判断数组是否像底栏（4~8 个带 link 的对象）
function looksLikeTabs(arr) {
  if (!Array.isArray(arr) || arr.length < 3 || arr.length > 10) return false;
  let hit = 0;
  for (const it of arr) {
    if (it && typeof it === "object" && (it.link || it.url || it.path || it.page)) hit++;
  }
  return hit >= 3;
}

function filterTabs(arr) {
  const kept = arr.filter(keepTab);
  // 至少留下 2 个，避免误杀导致白屏
  return kept.length >= 2 ? kept : arr;
}

// 递归处理对象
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
      // 字段名像底栏，或内容像底栏
      if (/tab|bottom|nav|bar/i.test(key) || looksLikeTabs(val)) {
        node[key] = filterTabs(val);
      }
    } else {
      walk(val, depth + 1);
    }
  }
}

try {
  const obj = JSON.parse(body);

  if (/\/api\/alexa\/homepage\/hub/.test(url)) {
    // 1) 常规字段优先处理
    const r = obj.result || obj.data || obj;
    if (r && typeof r === "object") {
      if (Array.isArray(r.bottom_tabs)) r.bottom_tabs = filterTabs(r.bottom_tabs);
      if (Array.isArray(r.buffer_bottom_tabs)) r.buffer_bottom_tabs = filterTabs(r.buffer_bottom_tabs);
      if (Array.isArray(r.bottom_tab_list)) r.bottom_tab_list = filterTabs(r.bottom_tab_list);
      if (Array.isArray(r.tabs)) r.tabs = filterTabs(r.tabs);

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
    // 2) 再全局扫一遍，防止字段改名
    walk(obj, 0);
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
    if (obj.result) {
      delete obj.result.monthly_card_entrance;
      delete obj.result.personal_banner;
    }
    body = JSON.stringify(obj);
  }
} catch (e) {}

$done({ body });
