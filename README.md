# Quantumult X 重写规则

## 购物 App 去广告（shopping-clean）

从 [Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 转换的 Quantumult X 重写：

| App | 版本来源 | 一键导入 |
| --- | --- | --- |
| 淘宝闪购 / 饿了么（旧版） | TaobaoFlashPure v7 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/TaobaoFlashPure.conf` |
| 淘宝闪购 / 饿了么（v20 QX 适配版） | TaobaoFlashPure v20 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/TaobaoFlashPure-v20-QX.conf` |
| 拼多多 | PDDPure v2 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/PDDPure.conf` |
| 京东 / 京东外卖 | JDPure v17/v18 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/JDPure.conf` |

使用方式：Quantumult X → 重写 → 引用 → 粘贴对应配置链接 → 开启对应重写与 MitM，并信任证书。

说明：
- 拼多多默认：底栏「首页 · 聊天 · 个人中心」，隐藏金刚区 / 大促横幅 / 百亿补贴，精简个人中心与信息流广告。
- 京东默认：保留顶栏「特价」，去掉「新品」与「我的」钱包营销楼层；首次建议卸载重装京东以清消息栏抽屉。
- 淘宝闪购旧版：基于 TaobaoFlashPure v7。
- 淘宝闪购 v20 QX 适配版：开屏 / 弹窗 / 二楼等本地应答 + 首页、个人中心、消息、订单详情等接口净化；核心脚本从上游仓库加载。该配置尚未完成真实 App 全流程验证，首次使用请检查首页、搜索、下单和支付。

## 弹幕本地优先（danmu）

按 Loon 原插件的业务逻辑移植到 Quantumult X：播放器继续填写 `https://api.dandanplay.net`，由手机本地直连爱奇艺、优酷、腾讯视频、芒果TV、B站五个源获取弹幕。

### 一键导入配置

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf`

开启 QX 重写和 MitM，并信任证书。配置已包含搜索/弹幕/匹配请求的分开拦截规则；不需要再额外导入五源直连分流。

详细说明见 [danmu/README.md](danmu/README.md)。

## 京东去广告 v2（JD）

适配京东 App 15.9.50+，兼容旧版明文 JSON 与新版 Base64 响应。移植自 [zbsdsb/loon-adblock-plugins](https://github.com/zbsdsb/loon-adblock-plugins) 的 Loon 插件，保留原作者广告清洗逻辑。

### 一键导入

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/jd/JD_remove_ads_v2.conf`

配置会调用同目录下的 `JD_remove_ads_v2.js`。开启 Quantumult X 重写，并在 MitM 中信任证书；域名为 `api.m.jd.com`。如已有 [mitm] 区块，请合并 hostname，不要重复创建区块。
