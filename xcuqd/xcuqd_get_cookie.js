// 商场云选合集抓取 for Quantumult X (v1-qx)
// 原作 cmkachun/xcuqd (Loon)，适配 $prefs/$notify。
// 猫酷（金桥国际/汇智国际）：打开对应商场小程序签到页，抓 CheckinV2 请求体 MallID+Token。
// 昌宜云选（长泰国际）：打开小程序签到详情页，抓请求头 X-App-Token 等。

console.log("[xcuqd] v1-qx capture");

const url = $request.url;

if (url.includes("mallcoo.cn/api/user/User/CheckinV2")) {
    try {
        if (!$request.body) { $done({}); }
        const body = JSON.parse($request.body);
        if (body.MallID && body.Header && body.Header.Token) {
            let accounts = JSON.parse($prefs.valueForKey("mallcoo_multi_data") || "{}");
            const changed = accounts[body.MallID] !== body.Header.Token;
            accounts[body.MallID] = body.Header.Token;
            $prefs.setValueForKey(JSON.stringify(accounts), "mallcoo_multi_data");
            const nameMap = { "10540": "金桥国际", "12206": "汇智国际" };
            if (changed) $notify("猫酷抓包成功", "商场: " + (nameMap[body.MallID] || body.MallID), "Token 已更新");
        }
    } catch (e) {}
} else if (url.includes("api.crm.chamshare.cn/daySign/detail")) {
    const h = $request.headers || {};
    const get = (name) => {
        for (const k in h) if (k.toLowerCase() === name) return h[k];
        return null;
    };
    const token = get("x-app-token");
    const marketId = get("x-app-marketid");
    const version = get("x-app-version");
    if (token) {
        const changed = $prefs.valueForKey("chamshare_token") !== token;
        $prefs.setValueForKey(token, "chamshare_token");
        if (marketId) $prefs.setValueForKey(String(marketId), "chamshare_marketid");
        if (version) $prefs.setValueForKey(String(version), "chamshare_version");
        const nameMap = { "1": "长泰国际" };
        if (changed) $notify("昌宜云选抓包成功", "当前商场: " + (nameMap[marketId] || marketId), "配置信息已存储");
    }
}
$done({});
