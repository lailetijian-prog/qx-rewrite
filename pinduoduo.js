// 拼多多 UI 精简
// 策略：不删数组元素（避免客户端忽略），把直播/活动 tab 隐藏或改成首页

const url = $request.url;
let body = $response.body;
if (!body) $done({});

function pageOf(link) {
  return String(link || "")
    .toLowerCase()
    .split("?")[0]
    .split("#")[0];
}

function isBadTab(item) {
  if (!item || typeof item !== "object") return true;
  const link = pageOf(item.link || item.url || item.path || item.page || "");
  const raw = String(item.link || item.url || "").toLowerCase();
  const name = String(item.name || item.title || item.text || "").toLowerCase();
  const all = link + " " + raw + " " + name;
  if (/pdd_live|live_tab|live_list|video|player|short_video/.test(all)) return true;
  if (/attendance|promotiontab|promotion_source|dc_home_tab|签到|活动|领券|大额券/.test(all)) return true;
  if (/cart|shopping_cart|duo_duo|duoduo_grocery|buy_list/.test(all)) return true;
  return false;
}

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

// 隐藏坏 tab：尽量打隐藏标记，并改成跳转首页
function neutralizeTab(item) {
  if (!item || typeof item !== "object") return item;
  const clone = item;
  // 常见显示控制字段
  const hideKeys = [
    "is_show",
    "isShow",
    "show",
    "display",
    "is_display",
    "visible",
    "is_visible",
    "enable",
    "enabled",
    "is_enable",
    "is_enabled",
    "selected",
    "can_show",
    "canShow"
  ];
  for (const k of hideKeys) {
    if (k in clone) {
      if (typeof clone[k] === "boolean") clone[k] = false;
      else if (typeof clone[k] === "number") clone[k] = 0;
      else if (typeof clone[k] === "string") clone[k] = "0";
    }
  }
  // 强制写一遍隐藏
  clone.is_show = false;
  clone.show = 0;
  clone.display = 0;
  clone.visible = false;
  clone.enable = false;
  clone.enabled = false;
  // 改成首页，避免点到直播/活动
  if (clone.link) clone.link = "index.html";
  if (clone.url) clone.url = "index.html";
  if (clone.page) clone.page = "index.html";
  // 清空文案/图标，降低存在感
  if (clone.name) clone.name = "";
  if (clone.title) clone.title = "";
  if (clone.text) clone.text = "";
  if (clone.icon) clone.icon = "";
  if (clone.image) clone.image = "";
  if (clone.selected_image) clone.selected_image = "";
  if (clone.badge) clone.badge = "";
  if (clone.red_dot != null) clone.red_dot = 0;
  return clone;
}

function processTabs(arr) {
  if (!Array.isArray(arr)) return arr;
  // 方案A：直接只留好的（有的客户端吃这套）
  const good = arr.filter((t) => !isBadTab(t));
  // 方案B：坏的隐藏但保留坑位
  const masked = arr.map((t) => (isBadTab(t) ? neutralizeTab(t) : t));

  // 优先返回精简后的 3 个；若客户端不认，至少 masked 降低影响
  // 这里同时写回：先用 good（3个）
  return good.length >= 1 ? good : masked;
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
      node[key] = processTabs(val);
    } else {
      walk(val, depth + 1);
    }
  }
}

try {
  const obj = JSON.parse(body);

  if (/\/api\/alexa\/homepage\/hub/.test(url)) {
    const r = obj.result || obj.data || obj;
    let sample = "";
    if (r && typeof r === "object") {
      for (const k of ["bottom_tabs", "buffer_bottom_tabs", "bottom_tab_list", "tabs"]) {
        if (Array.isArray(r[k]) && r[k].length) {
          // 采样一个坏 tab 的字段名
          const bad = r[k].find(isBadTab) || r[k][1] || r[k][0];
          if (bad && typeof bad === "object") {
            sample = Object.keys(bad).slice(0, 20).join(",");
          }
          r[k] = processTabs(r[k]);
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
    $notify(
      "拼多多底栏已处理",
      "已过滤直播/活动",
      sample ? "字段:" + sample : "ok"
    );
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
