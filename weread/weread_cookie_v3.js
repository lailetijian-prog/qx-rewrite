console.log('[weread] v3-qx capture');
/**
 * 微信读书 Cookie 与阅读模板自动抓取（Loon http-request 脚本）
 *
 * 用途：
 *  拦截 weread.qq.com 网页版的请求，自动完成两件事：
 *   1. 把当前登录账号的 Cookie 存入 Loon 的 $persistentStore（key: weread_cookie）
 *   2. 抓取一次真实的 /web/book/read 阅读请求体，作为「阅读模板」存入 store
 *      （key: weread_read_template），供 weread_checkin.js 刷时长用
 *
 * 配置（Loon 插件已内置，或手动在配置里加）：
 *  [Script]
 *  http-request ^https://weread\.qq\.com/web/ script-path=weread_cookie.js, requires-body=true, tag=微信读书抓Cookie, enable=true
 *  [MITM]
 *  hostname = weread.qq.com
 *
 * 使用：
 *  1. 确保 Loon 开启 MITM / HTTP 抓包，hostname 包含 weread.qq.com
 *  2. 用浏览器打开 https://weread.qq.com/ 登录，然后打开任意一本书开始阅读
 *  3. 阅读过程中会向 /web/book/read 发请求，脚本自动抓到 Cookie 和阅读模板，
 *     并通知你「已抓取」
 *  4. 之后 cron 脚本会自动签到 + 刷阅读时长
 *
 * 提示：
 *  - 必须是「网页版」的 Cookie（wr_vid / wr_skey），与 iOS App 不通用
 *  - 多账号：切换账号后重新打开网页版阅读一次即可覆盖
 */

const COOKIE_STORE_KEY = 'weread_cookie';
const TEMPLATE_STORE_KEY = 'weread_read_template';
const TEMPLATE_FIELDS = ['appId', 'b', 'c', 'ci', 'co', 'sm', 'pr', 'ps', 'pc'];

function main() {
  const headers = $request.headers || {};
  const cookie = headers['Cookie'] || headers['cookie'] || '';
  const url = $request.url || '';
  const body = $request.body || '';

  let changed = false;
  const msgs = [];

  // v3: 保存抓取时的真实 UA，任务时原样带上
  const ua = headers['User-Agent'] || headers['user-agent'] || '';
  if (ua) $prefs.setValueForKey(ua, 'weread_ua');

  // 1) 抓 Cookie：任意 weread.qq.com/web/ 请求都带上登录 Cookie
  if (cookie) {
    const old = $prefs.valueForKey(COOKIE_STORE_KEY) || '';
    if (old !== cookie) {
      $prefs.setValueForKey(cookie, COOKIE_STORE_KEY);
      changed = true;
      msgs.push('Cookie 已抓取');
    }
  }

  // 2) 抓阅读模板：/web/book/read 的请求体
  if (/\/web\/book\/read/.test(url) && body) {
    const template = extractTemplate(body);
    if (template) {
      const oldTpl = $prefs.valueForKey(TEMPLATE_STORE_KEY) || '';
      const newTpl = JSON.stringify(template);
      if (oldTpl !== newTpl) {
        $prefs.setValueForKey(newTpl, TEMPLATE_STORE_KEY);
        changed = true;
        msgs.push('阅读模板已抓取');
      }
    }
  }

  if (changed) {
    $notify(
      '微信读书',
      msgs.join(' + '),
      '可在圈X里手动运行「微信读书」任务验证'
    );
  }

  // 放行请求，不改写
  $done({});
}

// 从 /web/book/read 请求体提取阅读模板（去掉每跳会变的字段）
function extractTemplate(body) {
  let parsed = null;
  try { parsed = JSON.parse(body); } catch (e) { return null; }
  if (!parsed || typeof parsed !== 'object') return null;
  if (!parsed.b || !parsed.c) return null;
  const tpl = {};
  TEMPLATE_FIELDS.forEach((k) => {
    if (parsed[k] !== undefined) tpl[k] = parsed[k];
  });
  return tpl;
}

main();
