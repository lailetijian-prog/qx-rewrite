console.log('[weread] v3-qx sign 30x30s');
/**
 * 微信读书每日签到 + 自动阅读（Loon cron 脚本）
 *
 * 用途：
 *  每天定时执行：
 *   1. 每日签到（书币奖励）：GET https://weread.qq.com/web/checkin
 *   2. 自动阅读刷时长：按网页版阅读心跳协议向 /web/book/read 上报阅读进度，
 *      用于阅读挑战/排行榜计时（需先抓取一次真实阅读请求作为模板）
 *
 * 前提：
 *  - 先用 weread_cookie.js 抓取网页版（weread.qq.com）Cookie 与阅读模板
 *  - 必须在微信读书「网页版」上登录并打开任意一本书读一下（产生 /web/book/read 请求）
 *  - 网页版 Cookie（wr_vid / wr_skey）与 App 不通用
 *
 * 原理（网页版阅读心跳协议）：
 *  - 签名：sign = sha256(ts + rn + key)，key 为网页版阅读器内置密钥
 *  - s 校验和：calHash( 排序后 k=v 且 URL 编码 的整串 )
 *  - 阅读接口返回 { "succ": 1, "synckey": N } 即上报成功
 *  - Cookie 过期时可调用 /web/login/renewal 续期 wr_skey
 *
 * 注意：
 *  - 刷时长违反微信读书用户协议，有封号风险，请自行斟酌使用频率
 *  - 请勿把填了真实 Cookie 的脚本提交到公开仓库
 */

// ============================================================
// 配置区
// ============================================================
const CONFIG = {
  // 【必填】使用 weread_cookie.js 自动抓取并存到 $persistentStore 的 Cookie
  // 为 true 时优先用 store 里的 Cookie；未抓到才用下方 accounts
  useStoredCookie: true,
  // store 里 Cookie 的 key（与 weread_cookie.js 保持一致）
  storeCookieKey: 'weread_cookie',
  // store 里阅读模板的 key（与 weread_cookie.js 保持一致）
  storeTemplateKey: 'weread_read_template',

  // 【备选】手动填 Cookie（抓包网页版 weread.qq.com 的 Cookie 整段粘贴）
  accounts: [
    { name: '账号1', cookie: '' },
  ],

  // ---- 签到 ----
  checkinEnabled: false, // v3: /web/checkin 已 404，停用避免噪音，阅读时长不受影响
  checkinUrl: 'https://weread.qq.com/web/checkin',

  // ---- 自动阅读 ----
  readEnabled: true,
  readUrl: 'https://weread.qq.com/web/book/read',
  renewUrl: 'https://weread.qq.com/web/login/renewal',
  fixSynckeyUrl: 'https://weread.qq.com/web/book/chapterInfos',
  // 每次心跳间隔（秒），微信读书按此计时；建议 >= 20
  readIntervalSec: 30,
  // 心跳次数：readTimes * readIntervalSec ≈ 本次刷取的阅读秒数
  // v2：每次任务 30 次 ≈ 15 分钟，每天 3 次任务（08:15/12:15/20:15）
  //    合计 90 次 ≈ 45 分钟/天，一周约 315 分钟；分开跑避免单次过长
  readTimes: 30,
  // 阅读器签名密钥（逆向自网页版），接口更新后需重新抓包核对
  signKey: '3c5c8717f3daf09iop3423zafeqoi',

  // 通用请求头（v3: Safari UA，与抓取时一致；抓取到的真实 UA 会覆盖此默认值）
  headers: {
    'User-Agent':
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    'Referer': 'https://weread.qq.com/',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
  },

  // 是否发送通知
  notify: true,
  notifyTitle: '微信读书',
};

// ============================================================
// 纯 JS SHA-256（Loon 无内置 crypto；兼容 ASCII 输入即可，签名串全为 ASCII）
// ============================================================
function sha256(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  var mathPow = Math.pow;
  var maxWord = mathPow(2, 32);
  var result = '';
  var words = [];
  var asciiBitLength = ascii.length * 8;
  var hash = sha256.h = sha256.h || [];
  var k = sha256.k = sha256.k || [];
  var primeCounter = k.length;
  var isComposite = {};
  for (var candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (var i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (var i = 0; i < ascii.length; i++) {
    var j = ascii.charCodeAt(i);
    if (j >> 8) return ''; // 仅接受 ASCII
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words.length] = ((asciiBitLength / maxWord) | 0);
  words[words.length] = asciiBitLength;
  for (var j = 0; j < words.length;) {
    var w = words.slice(j, j += 16);
    var oldHash = hash.slice(0);
    hash = hash.slice(0, 8);
    for (var i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2];
      var a = hash[0], e = hash[4];
      var temp1 = hash[7]
        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ ((~e) & hash[6]))
        + k[i]
        + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
      var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (var i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }
  for (var i = 0; i < 8; i++) {
    for (var j = 3; j + 1; j--) {
      var b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return result;
}

// ============================================================
// 阅读心跳协议的签名工具（与 wxread / weread-bot 一致）
// ============================================================

// URL 编码，对齐 Python urllib.parse.quote(s, safe='')
// （encodeURIComponent 不编码 !'()*，Python 会编码，这里补上）
function pyQuote(s) {
  return encodeURIComponent(String(s))
    .replace(/!/g, '%21')
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/\*/g, '%2A');
}

// 把字段按 key 排序拼成 k=v&k=v，值 URL 编码
function encodeData(data) {
  return Object.keys(data)
    .sort()
    .map((k) => k + '=' + pyQuote(data[k]))
    .join('&');
}

// s 校验和（逆向自网页版阅读器，wxread / weread-bot 同款）
function calHash(inputString) {
  let h1 = 0x15051505;
  let h2 = h1;
  const length = inputString.length;
  let i = length - 1;
  while (i > 0) {
    h1 = 0x7fffffff & (h1 ^ (inputString.charCodeAt(i) << ((length - i) % 30)));
    h2 = 0x7fffffff & (h2 ^ (inputString.charCodeAt(i - 1) << (i % 30)));
    i -= 2;
  }
  return (h1 + h2).toString(16).toLowerCase();
}

// 构造一次阅读心跳请求体
// template: 抓包得到的 {appId, b, c, ci, co, sm, pr, ps, pc}
function buildReadPayload(template, intervalSec, signKey) {
  const nowS = Math.floor(Date.now() / 1000);
  const data = {};
  Object.keys(template).forEach((k) => { data[k] = template[k]; });
  data.rt = intervalSec;
  data.ct = nowS;
  data.ts = nowS * 1000 + Math.floor(Math.random() * 1000);
  data.rn = Math.floor(Math.random() * 1000);
  data.sg = sha256(String(data.ts) + String(data.rn) + signKey);
  data.s = calHash(encodeData(data));
  return data;
}

// ============================================================
// 工具函数
// ============================================================

function safeJsonParse(str) {
  try { return JSON.parse(str); } catch (e) { return null; }
}

// 从 Set-Cookie 头提取 wr_skey
function extractWrSkey(setCookie) {
  const list = Array.isArray(setCookie) ? setCookie : (setCookie ? [setCookie] : []);
  for (const chunk of list) {
    const m = /(?:^|;\s*)wr_skey=([^;]*)/i.exec(chunk);
    if (m) return m[1].trim();
  }
  return '';
}

// 替换 Cookie 串里的某个字段值，不存在则追加
function replaceCookie(cookie, name, value) {
  const re = new RegExp('(;\\s*)' + name + '=[^;]*|^' + name + '=[^;]*');
  const part = name + '=' + value;
  if (re.test(cookie)) {
    return cookie.replace(re, function (m, prefix) {
      return (prefix || '') + part;
    });
  }
  return cookie ? cookie + '; ' + part : part;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(msg) {
  if (typeof console !== 'undefined' && console.log) console.log(msg);
  else if (typeof $log !== 'undefined') $log(msg);
}

function notify(title, body) {
  if (CONFIG.notify && typeof $notify !== 'undefined') {
    $notify(title, '', body);
  }
}

// ============================================================
// HTTP 层（Loon $httpClient）
// ============================================================

function httpRequest(method, url, params) {
  const req = { url: url, method: method.toUpperCase(), headers: (params && params.headers) || {} };
  if (params && params.body !== undefined) req.body = params.body;
  return $task.fetch(req).then((resp) => ({
    response: { status: resp.statusCode, headers: resp.headers || {} },
    body: resp.body || '',
  }));
}

function buildHeaders(cookie, cfg) {
  const headers = { 'Cookie': cookie };
  Object.keys(cfg.headers).forEach((k) => { headers[k] = cfg.headers[k]; });
  return headers;
}

// ============================================================
// 业务逻辑：签到
// ============================================================

// 返回 { ok, text }
async function runCheckin(cookie, cfg) {
  try {
    const { body } = await httpRequest('get', cfg.checkinUrl, {
      headers: buildHeaders(cookie, cfg),
      timeout: 15000,
    });
    let parsed = safeJsonParse(body);
    // 兜底：GET 失败再试 POST
    if (!parsed) {
      const post = await httpRequest('post', cfg.checkinUrl, {
        headers: Object.assign(buildHeaders(cookie, cfg), { 'Content-Type': 'application/json' }),
        body: '{}',
        timeout: 15000,
      });
      parsed = safeJsonParse(post.body);
    }
    const d = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
    if (!d) {
      return { ok: false, text: '签到：响应解析失败（' + String(body).slice(0, 80) + '）' };
    }
    const ret = d.ret;
    if (ret !== undefined && ret !== 0 && ret !== '0' && ret !== 'SUCCESS') {
      return { ok: false, text: '签到：失败（ret=' + ret + '）' };
    }
    const already = d.today_chekin === true || d.today_chekin === 'true';
    const total = (d.chekin_total_count !== undefined) ? d.chekin_total_count : d.total_count;
    let rewardText = '';
    if (d.reward && typeof d.reward === 'object') {
      if (d.reward.text) rewardText = String(d.reward.text);
      else if (d.reward.amout !== undefined) rewardText = '奖励 ' + d.reward.amout + ' 书币';
      else if (d.reward.num !== undefined) rewardText = '奖励 ' + d.reward.num;
    }
    const parts = [already ? '今日已签到' : '签到成功'];
    if (rewardText) parts.push(rewardText);
    if (total !== undefined) parts.push('连续 ' + total + ' 天');
    return { ok: true, text: parts.join('，') };
  } catch (e) {
    return { ok: false, text: '签到：请求异常（' + (e && e.message ? e.message : String(e)) + '）' };
  }
}

// ============================================================
// 业务逻辑：自动阅读（心跳上报）
// ============================================================

// 发送一次阅读心跳，返回 { ok, reason?, renewed?, cookie? }
async function doRead(cookie, payload, cfg) {
  try {
    const { body } = await httpRequest('post', cfg.readUrl, {
      headers: Object.assign(buildHeaders(cookie, cfg), { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
      timeout: 15000,
    });
    const parsed = safeJsonParse(body);
    if (parsed && parsed.succ) {
      if (parsed.synckey !== undefined) return { ok: true };
      // 缺 synckey：修复后再试，本次不计
      try {
        await httpRequest('post', cfg.fixSynckeyUrl, {
          headers: Object.assign(buildHeaders(cookie, cfg), { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ bookIds: [payload.b] }),
          timeout: 15000,
        });
      } catch (e) { /* ignore */ }
      return { ok: false, reason: 'no-synckey' };
    }
    // 未成功：尝试续期 Cookie
    const newCookie = await renewCookie(cookie, cfg);
    if (newCookie) return { ok: false, reason: 'renewed', renewed: true, cookie: newCookie };
    return { ok: false, reason: 'cookie-dead', detail: String(body).slice(0, 100) };
  } catch (e) {
    return { ok: false, reason: 'error', detail: (e && e.message ? e.message : String(e)) };
  }
}

// 续期 wr_skey，返回新的完整 Cookie 串；失败返回 null
async function renewCookie(cookie, cfg) {
  try {
    const { response } = await httpRequest('post', cfg.renewUrl, {
      headers: Object.assign(buildHeaders(cookie, cfg), { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ rq: '%2Fweb%2Fbook%2Fread', ql: true }),
      timeout: 15000,
    });
    const hdrs = (response && response.headers) ? response.headers : {};
    if (response && response.status >= 400) return null;
    const setCookie = hdrs['set-cookie'] || hdrs['Set-Cookie'] || '';
    let out = cookie;
    let changed = false;
    const raw = Array.isArray(setCookie) ? setCookie.join('; ') : String(setCookie);
    const re = /(wr_[a-zA-Z0-9_]+)=([^;,\s]+)/g;
    let m;
    while ((m = re.exec(raw)) !== null) {
      if (m[2] && m[2] !== 'deleted') { out = replaceCookie(out, m[1], m[2]); changed = true; }
    }
    if (changed) return out;
    if (response && response.status === 200) return cookie; // 未换新但续期接口正常
  } catch (e) { /* ignore */ }
  return null;
}

// 循环刷阅读时长，返回 { success, fails, minutes, cookie }
async function runReading(cookie, template, cfg) {
  let ck = cookie;
  let success = 0;
  let fails = 0;
  for (let i = 0; i < cfg.readTimes; i++) {
    const payload = buildReadPayload(template, cfg.readIntervalSec, cfg.signKey);
    let result = await doRead(ck, payload, cfg);
    if (result.ok) {
      success++;
    } else if (result.renewed) {
      ck = result.cookie;
      const retry = await doRead(ck, payload, cfg);
      if (retry.ok) success++;
      else { fails++; log('阅读第 ' + (i + 1) + ' 次失败：' + (retry.reason || '')); }
    } else {
      fails++;
      log('阅读第 ' + (i + 1) + ' 次失败：' + (result.reason || '') + (result.detail ? ' ' + result.detail : ''));
      if (result.reason === 'cookie-dead') break;
    }
    if (i < cfg.readTimes - 1) await sleep(cfg.readIntervalSec * 1000);
  }
  const minutes = Math.round((success * cfg.readIntervalSec) / 60 * 10) / 10;
  return { success, fails, minutes, cookie: ck };
}

// ============================================================
// 主入口
// ============================================================

function resolveCookie(cfg) {
  if (cfg.useStoredCookie && typeof $prefs !== 'undefined') {
    const stored = $prefs.valueForKey(cfg.storeCookieKey);
    if (stored && stored.trim()) return { name: '抓包账号', cookie: stored, fromStore: true };
  }
  const manual = (cfg.accounts || []).filter((a) => a.cookie && a.cookie.trim());
  if (manual.length) return { name: manual[0].name || '账号', cookie: manual[0].cookie };
  return null;
}

function resolveTemplate(cfg) {
  if (typeof $prefs !== 'undefined') {
    const raw = $prefs.valueForKey(cfg.storeTemplateKey);
    if (raw) {
      const parsed = safeJsonParse(raw);
      if (parsed && parsed.b && parsed.c) return parsed;
    }
  }
  return null;
}

async function main() {
  const lines = [];

  const account = resolveCookie(CONFIG);
  if (!account) {
    notify(CONFIG.notifyTitle, '未找到 Cookie：先用 weread_cookie.js 抓一次，或在 CONFIG.accounts 手动填写');
    if (typeof $done !== 'undefined') $done();
    return;
  }

  let cookie = account.cookie;

  // v3: 用抓取时的真实 UA，保持与 Safari 一致
  if (typeof $prefs !== 'undefined') {
    const ua = $prefs.valueForKey('weread_ua');
    if (ua && ua.trim()) CONFIG.headers['User-Agent'] = ua.trim();
  }

  // v3: 阅读前先续期，别等过期了才续
  const renewed = await renewCookie(cookie, CONFIG);
  if (renewed) {
    if (renewed !== cookie) {
      cookie = renewed;
      if (account.fromStore && typeof $prefs !== 'undefined') $prefs.setValueForKey(cookie, CONFIG.storeCookieKey);
      log('续期成功，已写回新 Cookie');
    } else {
      log('续期接口正常，Cookie 未换新');
    }
  } else {
    log('续期失败，继续用现有 Cookie 尝试');
  }

  // 1) 每日签到
  if (CONFIG.checkinEnabled) {
    const r = await runCheckin(cookie, CONFIG);
    lines.push(account.name + '：' + r.text);
    log(account.name + '：' + r.text);
  }

  // 2) 自动阅读
  if (CONFIG.readEnabled) {
    const template = resolveTemplate(CONFIG);
    if (!template) {
      lines.push('阅读：未找到阅读模板（请先在网页版打开一本书阅读，让 weread_cookie.js 抓到 /web/book/read 请求）');
    } else {
      const r = await runReading(cookie, template, CONFIG);
      cookie = r.cookie;
      lines.push('阅读：成功 ' + r.success + ' 次 / 失败 ' + r.fails + ' 次，约 ' + r.minutes + ' 分钟');
    }
  }

  // 若续期过 Cookie，写回 store，下次直接可用
  if (account.fromStore && cookie !== account.cookie && typeof $prefs !== 'undefined') {
    $prefs.setValueForKey(cookie, CONFIG.storeCookieKey);
    lines.push('Cookie 已自动续期并写回 store');
  }

  notify(CONFIG.notifyTitle, lines.join('\n'));
  if (typeof $done !== 'undefined') $done();
  return lines;
}

// ============================================================
// 运行
// ============================================================
if (typeof $task !== 'undefined') {
  main().catch((e) => {
    notify(CONFIG.notifyTitle, '脚本异常：' + (e && e.message ? e.message : String(e)));
    if (typeof $done !== 'undefined') $done();
  });
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    sha256,
    pyQuote,
    encodeData,
    calHash,
    buildReadPayload,
    extractWrSkey,
    replaceCookie,
    safeJsonParse,
    runCheckin,
    doRead,
    renewCookie,
    runReading,
    resolveCookie,
    resolveTemplate,
    CONFIG,
  };
}
