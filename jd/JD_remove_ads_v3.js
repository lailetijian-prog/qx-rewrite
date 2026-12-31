/*
 * 京东去广告 v3 参数化版 —— Quantumult X 移植版，适配京东 App 15.9.50+ 新协议
 * ==================================================
 * 兼容：
 *   1. 老协议：URL 带 functionId=xxx，响应为明文 JSON
 *   2. 新协议：functionId 藏于 base64 POST body，响应体整体 base64 编码
 *
 * 处理逻辑：解码响应 → 按内容特征识别接口 → 清洗广告 → 按原格式(明文/base64)回写
 * Quantumult X 移植：保留原作者清洗逻辑与新旧协议兼容
 * 无广告可清时原样放行（不改写，避免误伤 basicConfig 等大响应）
 */

// [jd] v3-arg 参数：home=首页净化 mine=我的页净化 order=订单物流净化，默认 true（无参数/非法值行为与 v2 一致；开屏广告不分组，始终清洗）
const JD_OPTS = (() => {
  const o = { home: true, mine: true, order: true };
  try {
    String(typeof $argument === "string" ? $argument : "").split("&").forEach((p) => {
      const i = p.indexOf("=");
      if (i <= 0) return;
      const k = decodeURIComponent(p.slice(0, i).trim());
      const v = decodeURIComponent(p.slice(i + 1).trim()).toLowerCase();
      if (k in o && (v === "true" || v === "false")) o[k] = v === "true";
    });
  } catch (_) {}
  return o;
})();
console.log("[jd] v3-arg home=" + JD_OPTS.home + " mine=" + JD_OPTS.mine + " order=" + JD_OPTS.order);

const url = $request.url;
const body = $response.body;
if (!body || typeof body !== 'string') return $done({});

// 仅处理京东主 API（防误用）
if (!/^https?:\/\/api\.m\.jd\.com\/client\.action/.test(url)) return $done({});

// ---------- 纯 JS base64 / UTF-8 工具（不依赖 atob/btoa/TextDecoder） ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function b64DecodeBytes(str) {
  str = str.replace(/\s+/g, '').replace(/=+$/, '');
  const out = [];
  let buf = 0, bits = 0;
  for (let i = 0; i < str.length; i++) {
    const c = B64.indexOf(str[i]);
    if (c === -1) continue;
    buf = (buf << 6) | c;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 0xff);
    }
  }
  return out;
}

function bytesToUtf8(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode.apply(null, bytes.slice(i, i + 8192));
  }
  try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
}

function utf8ToBytes(s) {
  return unescape(encodeURIComponent(s));
}

function b64EncodeStr(str) {
  const bytes = utf8ToBytes(str);
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const c1 = bytes.charCodeAt(i++) & 0xff;
    const c2 = i < bytes.length ? bytes.charCodeAt(i++) & 0xff : NaN;
    const c3 = i < bytes.length ? bytes.charCodeAt(i++) & 0xff : NaN;
    out += B64[c1 >> 2];
    out += B64[((c1 & 3) << 4) | ((isNaN(c2) ? 0 : c2) >> 4)];
    out += isNaN(c2) ? '=' : B64[((c2 & 15) << 2) | ((isNaN(c3) ? 0 : c3) >> 6)];
    out += isNaN(c3) ? '=' : B64[c3 & 63];
  }
  return out;
}

// ---------- 广告清洗规则 ----------
// 楼层黑名单（合并自原插件各接口规则，按 mId 匹配）
// 订单/物流页楼层黑名单（order 组）
const ORDER_FLOOR_BLACKLIST = [
  'banner', 'jdDeliveryBanner', // 物流页
  'bannerFloor', 'bpDynamicFloor', 'plusFloor' // 订单页
];
// 我的页楼层黑名单（mine 组）
const MINE_FLOOR_BLACKLIST = [
  'bigSaleFloor', 'buyOften', 'newAttentionCard', 'newBigSaleFloor',
  'newStyleAttentionCard', 'newsFloor', 'noticeFloor', 'recommendfloor'
];

// 首页 welcomeHome 广告楼层（按 type 匹配）
const HOMEFLOOR_DEL = [
  'bottomXview', // 底部悬浮通栏推广
  'float',       // 悬浮推广小圆图
  'photoCeiling',// 顶部通栏动图推广
  'ruleFloat',   // 资质与规则
  'searchIcon',  // 右上角消费券
  'topRotate',   // 左上角 logo
  'tabBarAtmosphere' // 底部悬浮通栏推广
];

// 我的页 iconToolFloor 保留入口（排序用）
const ICON_SORT = [
  'applezhushou', 'lingjindouxin', 'dongdongnongchangxin', 'chongwangwang',
  'kehufuwu', 'xianzhiguanjia', 'wenyisheng', 'jijianfuwu',
  'zhuanzuanhongbao', 'huanletaojin'
];

function cleanFloors(p, opts) {
  const blacklist = [].concat(opts.order ? ORDER_FLOOR_BLACKLIST : [], opts.mine ? MINE_FLOOR_BLACKLIST : []);
  let changed = false;
  if (!Array.isArray(p.floors) || p.floors.length === 0) return false;
  const before = p.floors.length;
  p.floors = p.floors.filter(f => {
    if (!f || typeof f !== 'object') return true;
    if (blacklist.indexOf(f.mId) !== -1) return false;
    return true;
  });
  if (p.floors.length !== before) changed = true;

  if (!opts.mine) return changed;
  for (const f of p.floors) {
    if (!f || typeof f !== 'object') continue;
    const d = f.data;
    if (f.mId === 'basefloorinfo' && d && typeof d === 'object') {
      // 我的页：弹窗 / 底部会员续费横幅 / 右下角动图
      if (d.commonPopup !== undefined) { delete d.commonPopup; changed = true; }
      if (d.commonPopup_dynamic !== undefined) { delete d.commonPopup_dynamic; changed = true; }
      if (Array.isArray(d.commonTips) && d.commonTips.length) { d.commonTips = []; changed = true; }
      if (Array.isArray(d.commonWindows) && d.commonWindows.length) { d.commonWindows = []; changed = true; }
      if (d.floatLayer !== undefined) { delete d.floatLayer; changed = true; }
    } else if (f.mId === 'iconToolFloor' && d && typeof d === 'object' && Array.isArray(d.nodes)) {
      // 我的页：底部工具栏只留常用入口
      for (let gi = 0; gi < d.nodes.length; gi++) {
        if (Array.isArray(d.nodes[gi]) && d.nodes[gi].length) {
          const beforeLen = d.nodes[gi].length;
          d.nodes[gi] = d.nodes[gi]
            .filter(i => i && ICON_SORT.indexOf(i.functionId) !== -1)
            .sort((a, b) => ICON_SORT.indexOf(a.functionId) - ICON_SORT.indexOf(b.functionId));
          if (d.nodes[gi].length !== beforeLen) changed = true;
        }
      }
    } else if (f.mId === 'orderIdFloor' && d && typeof d === 'object') {
      // 我的页：发布评价提醒
      if (d.commentRemindInfo && Array.isArray(d.commentRemindInfo.infos) && d.commentRemindInfo.infos.length) {
        d.commentRemindInfo.infos = [];
        changed = true;
      }
    } else if (f.mId === 'userinfo' && d && typeof d === 'object') {
      // 我的页：开通 plus 会员卡片
      if (d.newPlusBlackCard !== undefined) { delete d.newPlusBlackCard; changed = true; }
    }
  }
  return changed;
}

function cleanPayload(p, opts) {
  let changed = false;

  // 开屏广告（start / startup 完整配置）
  if (Array.isArray(p.images)) {
    if (p.images.length) { p.images = []; changed = true; }
    if (p.showTimesDaily !== undefined) { p.showTimesDaily = 0; changed = true; }
  }

  // 首页配置 welcomeHome
  if (opts.home && Array.isArray(p.floorList) && p.floorList.length) {
    const before = p.floorList.length;
    p.floorList = p.floorList.filter(i => !(i && HOMEFLOOR_DEL.indexOf(i.type) !== -1));
    if (p.floorList.length !== before) changed = true;
  }
  if (opts.home && Array.isArray(p.webViewFloorList) && p.webViewFloorList.length) {
    p.webViewFloorList = [];
    changed = true;
  }

  // 物流页 deliverLayer / orderTrackBusiness
  if (opts.order && p.bannerInfo !== undefined) { delete p.bannerInfo; changed = true; }

  // 新品页 getTabHomeInfo
  if (opts.home && p.result && typeof p.result === 'object') {
    if (p.result.iconInfo !== undefined) { delete p.result.iconInfo; changed = true; }
    if (p.result.roofTop !== undefined) { delete p.result.roofTop; changed = true; }
  }

  // 订单页 / 我的页 / 物流页 楼层清洗
  if (cleanFloors(p, opts)) changed = true;

  return changed;
}

// ---------- 主流程 ----------
// 大响应直接放行（如 basicConfig 800KB，无广告清洗点）
if (body.length > 2000000) return $done({});

let obj = null;
let isB64 = false;

// 1) 明文 JSON（老协议 / 非 base64 响应）
try {
  obj = JSON.parse(body);
} catch (e) {
  // 2) base64 JSON（京东 15.9.50+ 新协议）
  if (/^[A-Za-z0-9+/=]+$/.test(body) && body.length % 4 === 0) {
    try {
      obj = JSON.parse(bytesToUtf8(b64DecodeBytes(body)));
      isB64 = true;
    } catch (e2) { obj = null; }
  }
}

if (!obj || typeof obj !== 'object') return $done({});

// 解包装：{"code":..,"data":{..}} → 清洗 data 层；其它结构 → 直接清洗
let target = obj;
if (!Array.isArray(obj) && obj.data && typeof obj.data === 'object') {
  target = obj.data;
}

const changed = cleanPayload(target, JD_OPTS);
if (!changed) return $done({});
return $done({ body: isB64 ? b64EncodeStr(JSON.stringify(obj)) : JSON.stringify(obj) });
