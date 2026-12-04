// 拼多多 UI 精简 - 底栏/首页
// 兼容多种 link 格式

const url = $request.url;
let body = $response.body;
if (!body) $done({});

try {
  const obj = JSON.parse(body);

  // ---------- 首页 hub ----------
  if (/\/api\/alexa\/homepage\/hub/.test(url) && obj && obj.result) {
    const r = obj.result;

    // 只保留：首页 / 聊天 / 个人（按 link 关键字匹配）
    const keep = (link) => {
      const s = String(link || "").toLowerCase();
      return /index|home|chat_list|chat|personal|mine|user/.test(s)
        && !/video|live|duo|buy|cart|shopping|activity|game/.test(s);
    };
    // 更稳妥：明确白名单优先
    const keepStrict = (link) => {
      const s = String(link || "").toLowerCase();
      const page = s.split("?")[0].split("#")[0];
      if (/index\.html|chat_list\.html|personal\.html/.test(page)) return true;
      if (/(^|[\/_.-])(index|chat_list|personal)([\/_.-]|$)/.test(page)) return true;
      // 兜底：包含关键词且不是明显业务页
      if (/chat_list|personal/.test(s)) return true;
      if (/index\.html|\/index($|\?)/.test(s)) return true;
      return false;
    };

    if (Array.isArray(r.bottom_tabs)) {
      const filtered = r.bottom_tabs.filter((t) => t && keepStrict(t.link));
      if (filtered.length >= 2) r.bottom_tabs = filtered;
    }
    if (Array.isArray(r.buffer_bottom_tabs)) {
      const filtered = r.buffer_bottom_tabs.filter((t) => t && keepStrict(t.link));
      if (filtered.length >= 2) r.buffer_bottom_tabs = filtered;
    }

    // 清理首页广告/运营模块
    delete r.icon_set;
    delete r.search_bar_hot_query;
    delete r.top_skin;
    if (r.dy_module) {
      delete r.dy_module.irregular_banner_dy;
      delete r.dy_module.irregular_banner;
    }
    if (Array.isArray(r.module_order)) {
      r.module_order = r.module_order.filter((m) => {
        const n = (m && m.module_name) || "";
        return !["irregular_banner_dy", "irregular_banner", "ad_module", "icon_set", "timeline"].includes(n);
      });
    }
    // 顶部分类图标资源弱化（不影响点击）
    if (Array.isArray(r.all_top_opts)) {
      r.all_top_opts = r.all_top_opts.map((o) => {
        if (!o) return o;
        delete o.selected_image;
        delete o.image;
        delete o.height;
        delete o.width;
        return o;
      });
    }

    body = JSON.stringify(obj);
  }

  // ---------- 全局弹窗 / 运营窗口 ----------
  else if (/\/hungary\/(window\/)?global\//.test(url)) {
    if (obj && Array.isArray(obj.list)) obj.list = [];
    if (obj && obj.result && Array.isArray(obj.result.list)) obj.result.list = [];
    body = JSON.stringify(obj);
  }

  // ---------- 首页优惠横条 ----------
  else if (/\/api\/growth\/nagato\/app\/index\/gather/.test(url)) {
    if (obj) {
      if (obj.newer_index_banner) obj.newer_index_banner = { valid_data: false };
      if (obj.push_banner) obj.push_banner = { valid_data: false };
      if (obj.result) {
        if (obj.result.newer_index_banner) obj.result.newer_index_banner = { valid_data: false };
        if (obj.result.push_banner) obj.result.push_banner = { valid_data: false };
      }
    }
    body = JSON.stringify(obj);
  }

  // ---------- 个人中心 ----------
  else if (/\/api\/philo\/personal\/hub/.test(url)) {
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
  // 解析失败则原样返回
}

$done({ body });
