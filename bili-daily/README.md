# B站签到（圈X版 v2）

两个候选对比后选 BOBOLAOSHIV587/Rules 的 Bilibili.sgmodule（2026-12-23，zhiaon 衍生）：
- zhangxuanyu2019 版：脚本已兼容 QX、Safari 抓 Cookie、投币默认1保留10，功能只有观看/分享/投币。
- BOBO 版：更新，扫码登录（不经 Safari）、投币默认0（不花硬币更安全）、手动/状态任务、失败通知、参数齐全。缺点是 Surge 专用 API，本版加 QX 兼容层（$persistentStore/$notification/$httpClient 转 $prefs/$notify/$task.fetch）；Surge 的 AND/SCRIPT 规则 QX 无法表达，改成重写拦截 nav 触发，默认不自动弹二维码。

## 导入（一个重写 + 一个分流，资源解析器开）
重写：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v2.conf?v=2
分流：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily.snippet?v=2

面板：自动分享（默认开）、每日投币数（默认0）、失败通知（默认开）、打开B站自动弹二维码（默认关）。改后打开一次 B站 App 触发写入。

## 任务（改时间改 cron，QX 任务时间不能进面板）
每天08:00：`0 8 * * * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v2.js?v=2#mode=auto, tag=B站签到, enabled=true`
扫码登录（手动）：`0 0 1 1 * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v2.js?v=2#mode=scan, tag=B站扫码登录, enabled=false`
立即签到/状态同理 mode=manual/status。

## 决定性检查
日志首行 `[bili-daily] v2 start`；扫码后通知登录成功；签到通知含今日经验。登录态存本机 bili_ck_v1（与旧 bili-checkin 共用）。
说明：网页 Cookie 触发不了 App 每日登录 +1 硬币，此脚本做观看/分享/投币经验，不承诺 +1 硬币。热门接口部分出口 -352，分流已直连 bilibili.com。
