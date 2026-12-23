/**
 * 商场云选合集签到 for Quantumult X (v1-qx)
 * 原作 cmkachun/xcuqd (Loon)，适配 $task.fetch/$prefs/$notify。
 * 猫酷：金桥国际/汇智国际；昌宜云选：长泰国际。每天 00:05 运行。
 */

console.log("[xcuqd] v1-qx sign");

const nameMap = {
    "10540": "金桥国际",
    "12206": "汇智国际",
    "1": "长泰国际"
};

let summary = "";

const mallData = $prefs.valueForKey("mallcoo_multi_data");
const chamToken = $prefs.valueForKey("chamshare_token");
const chamMarketId = $prefs.valueForKey("chamshare_marketid") || "1";
const chamVersion = $prefs.valueForKey("chamshare_version") || "2.1.1";

function main() {
    console.log("--- 数据状态检查 ---");
    console.log("昌宜Token: " + (chamToken ? "有" : "无"));
    console.log("猫酷Data: " + (mallData ? "有" : "无"));
    runChamshare(() => {
        runMallcoo(() => {
            finalize();
        });
    });
}

// --- 昌宜云选 (长泰国际) ---
function runChamshare(callback) {
    if (!chamToken) { callback(); return; }
    const name = nameMap[chamMarketId] || ("昌宜ID[" + chamMarketId + "]");
    $task.fetch({
        url: "https://api.crm.chamshare.cn/daySign",
        method: "POST",
        headers: {
            "X-App-Token": chamToken,
            "X-App-MarketId": String(chamMarketId),
            "X-App-Version": chamVersion,
            "X-App-Platform": "wxapp",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.54(0x1800362b) NetType/WIFI Language/zh_CN",
            "Referer": "https://servicewechat.com/wx2ab4eda1b91e0933/59/page-frame.html"
        },
        body: "{}"
    }).then(resp => {
        const data = resp.body || "";
        try {
            console.log("【长泰】原始响应: " + data);
            const res = JSON.parse(data);
            // code 1101 是已经签到的标志
            if (res.code === 0 || res.code === 200) {
                summary += "【" + name + "】✅ 签到成功\n";
            } else if (res.code === 1101 || data.includes("已签到")) {
                summary += "【" + name + "】ℹ️ 今日已完成\n";
            } else {
                summary += "【" + name + "】❌ " + (res.msg || "请求错误") + "\n";
            }
        } catch (e) {
            summary += "【" + name + "】❌ 格式异常\n";
        }
        callback();
    }, err => {
        summary += "【" + name + "】❌ 网络错误\n";
        callback();
    });
}

// --- 猫酷商场 (金桥、汇智) ---
function runMallcoo(callback) {
    if (!mallData) { callback(); return; }
    let accounts;
    try { accounts = JSON.parse(mallData); } catch (e) { callback(); return; }
    const ids = Object.keys(accounts);
    if (ids.length === 0) { callback(); return; }
    let processed = 0;
    ids.forEach(id => {
        const name = nameMap[id] || ("猫酷ID[" + id + "]");
        $task.fetch({
            url: "https://m.mallcoo.cn/api/user/User/CheckinV2",
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ "MallID": Number(id), "Header": { "Token": accounts[id] } })
        }).then(resp => {
            const data = resp.body || "";
            try {
                const res = JSON.parse(data);
                if (res.s === 1) summary += "【" + name + "】✅ 签到成功\n";
                else if (res.m === 2054 || data.includes("已签到")) summary += "【" + name + "】ℹ️ 今日已完成\n";
                else summary += "【" + name + "】❌ 失败(" + res.m + ")\n";
            } catch (e) {
                summary += "【" + name + "】❌ 格式异常\n";
            }
            if (++processed === ids.length) callback();
        }, err => {
            summary += "【" + name + "】❌ 网络错误\n";
            if (++processed === ids.length) callback();
        });
    });
}

function finalize() {
    console.log("--- 任务结束，汇总通知 ---");
    if (summary) {
        $notify("商场合集签到报告", "", summary.trim());
    } else {
        $notify("商场合集签到", "还没有抓到任何商场", "先打开对应商场小程序签到页抓取一次");
    }
    $done();
}

main();
