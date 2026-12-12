# Quantumult X 重写规则

## 美团会员成长值接口日志（调试）

### 一键导入

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/meituan/Meituan-Member-Log.conf`

用于抓取美团 App 会员成长中心签到时触发的请求，当前仅记录请求方法、域名和路径；不记录查询参数、请求头、Cookie、Token 或响应内容。该配置是**接口排查日志工具，不是自动签到脚本**。开启 QX 重写和 MitM，并信任 QX 证书；进入美团会员成长中心，手动点击一次「每日签到」，再查看 QX 脚本日志。日志用于识别实际签到接口，确认后再开发自动签到。

## TikTok 信息流广告拦截（实验）

参考 [zackzeng00/Helloworld](https://github.com/zackzeng00/Helloworld) 的 TikTok.sgmodule 与 NOAD.sgmodule，转换为 Quantumult X 独立配置。

### 一键导入

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/tiktok/TikTok-FeedAds.conf`

仅拦截明确标记为广告的 API 路径，不包含地区解锁、去水印、开屏广告，也不新增 MITM 主机名。上游 Aweme.js 的 feed/post 规则针对 amemv.com / musical.ly，不匹配美区 TikTok 常见的 tiktokv.com 接口，因此没有直接套用，以免误改普通视频响应。

**验证状态：** 已提交配置，尚未在当前 TikTok 版本的真实请求记录中验证。由于不同地区和版本的广告接口可能变化，不能保证 Sponsored 信息流卡片全部消失；若广告仍出现，需要根据 QX 请求记录补充精准接口规则。

## 购物 App 去广告（shopping-clean）

从 [Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 转换的 Quantumult X 重写：

| App | 版本来源 | 一键导入 |
| --- | --- | --- |
| 淘宝闪购 / 饿了么（旧版） | TaobaoFlashPure v7 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/TaobaoFlashPure.conf` |
| 淘宝闪购 / 饿了么（v20 QX 远程重写片段） | TaobaoFlashPure v20 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/TaobaoFlashPure-v20-QX.conf` |
| 拼多多 | PDDPure v2 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/PDDPure.conf` |
| 京东 / 京东外卖 | JDPure v17/v18 | `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/shopping-clean/JDPure.conf` |

使用方式：Quantumult X → 重写 → 引用 → 粘贴对应配置链接 → 开启对应重写与 MitM，并信任证书。

说明：
- 拼多多默认：底栏「首页 · 聊天 · 个人中心」，隐藏金刚区 / 大促横幅 / 百亿补贴，精简个人中心与信息流广告。
- 京东默认：保留顶栏「特价」，去掉「新品」与「我的」钱包营销楼层；首次建议卸载重装京东以清消息栏抽屉。
- 淘宝闪购旧版：基于 TaobaoFlashPure v7。
- 淘宝闪购 v20 QX 适配版：这是**远程重写片段**，不是完整 `.conf` 配置；在「重写 → 引用 → 规则资源」中添加 Raw 链接即可。片段自带 `hostname`，不需要把 `[rewrite_local]` / `[mitm]` 区块复制进主配置。包含开屏 / 弹窗 / 二楼等本地应答，以及首页、个人中心、消息、订单详情等接口净化；核心脚本从上游仓库加载。设置入口在淘宝闪购「我的 → 更多功能/全部功能 → 去广告设置」。尚未完成真实 App 全流程验证，首次使用请测试设置页打开、开关保存、首页、搜索、下单和支付。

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

## YouTube 自动简中双语字幕（v47 QX 适配）

从 [Hey-sayiwanna/YouTube-Bilingual-Subtitles-Surge](https://github.com/Hey-sayiwanna/YouTube-Bilingual-Subtitles-Surge) 转换，使用上游 v47 英文 / CJK / 其他语言三套字幕响应脚本，并调用上游脚本内置的 Quantumult X 运行时适配层。

### 一键导入

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/youtube-bilingual/YouTube-Bilingual-Subtitles.conf`

默认自动开启原声字幕，显示原文在上、简体中文在下；翻译引擎为 auto（Google 优先，受限后切换 Microsoft）。配置已包含 Player / GetWatch 自动字幕轨道、timedtext 请求和三类字幕响应规则。

### 使用说明

- Quantumult X → 重写 → 引用 → 添加上方配置链接并启用。
- 在 MitM 中确保包含 `www.youtube.com`、`m.youtube.com`、`tv.youtube.com`、`youtubei.googleapis.com`、`youtubei-att.googleapis.com`，并信任 QX 证书。
- 屏蔽 YouTube QUIC；完全退出 YouTube 后重新打开。
- 删除或停用其他 DualSubs / YouTube timedtext 双语字幕重写，避免重复执行。

### 兼容性说明

- 上游 v47 字幕响应 bundle 内置 Quantumult X 适配（识别 `$task`，处理 `bodyBytes`），因此翻译与字幕写回脚本可在 QX 运行时工作。
- Surge 专属 Maasea 本机模块检测与联动在 QX 配置中关闭，字幕功能按独立模式运行。
- Player / GetWatch 的 Protobuf 二进制自动开字幕规则依赖 QX 对二进制脚本体的支持；若你的 QX 版本不能正确传递 `bodyBytes`，自动弹出字幕轨可能失效，但手动选择原语言字幕后，timedtext 双语翻译仍可单独测试。
