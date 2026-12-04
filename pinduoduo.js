// 拼多多 UI 精简 + 调试通知
const url = $request.url;
let body = $response.body;
if (!body) $done({});

function pageOf(link) {
  return String(link || "").toLowerCase().split("?")[0].split("#")[0];
}

function keepTab(item) {
  if (!item || typeof item !== "object") return false;
  const link = pageOf(item.link || item.url || item.path || item.page || "");
  const name = String(item.name || item.title || item.text || "").toLowerCase();
  if (/video|live|duo_duo|duoduo|cart|shopping|buy|game|activity|short_video|player/.test(link + " " + name)) return false;
  if (/index\.html$|\/index$|chat_list\.html|personal\.html|\/personal|\/mine/.test(link)) return true;
  if (/首页|聊天|消息|个人|我的/.test(name) && !/视频|直播|多多|购物车/.test(name)) return true;
  if (/(^|[\/_-])(index|chat_list|personal)([\/_-]|$|\.html)/.test(link)) return true;
  return false;
}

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
  return kept.length >= 2 ? kept : arr;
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
    let info = [];
    if (r && typeof r === "object") {
      const keys = ["bottom_tabs", "buffer_bottom_tabs", "bottom_tab_list", "tabs"];
      for (const k of keys) {
        if (Array.isArray(r[k])) {
          const links = r[k].map((t) => (t && (t.link || t.url || t.name)) || "?");
          info.push(k + "(" + r[k].length + "): " + links.join(","));
          r[k] = filterTabs(r[k]);
          info.push("->" + r[k].length);
        }
      }
      delete r.icon_set;
      delete r.search_bar_hot_query;
      delete r.top_skin;
      if (r.dy_module && typeof r.dy_module === "object") {
        delete r.dy_module.irregular_banner_dy;
        delete r.dy_module.irregular_banner;
      }
    }
    walk(obj, 0);
    // 调试通知：确认脚本跑到了首页接口
    if (info.length) {
      $notify("拼多多脚本已执行", "homepage/hub", info.join(" | ").slice(0, 180));
    } else {
      $notify("拼多多脚本已执行", "homepage/hub", "未找到 bottom_tabs 等字段，可能结构变了");
    }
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
  $notify("拼多多脚本异常", String(e), url.slice(0, 120));
}

$done({ body });
