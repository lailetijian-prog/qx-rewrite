# B站签到（圈X版 v5）

v5 去掉二维码登录，改网站抓 Cookie（同 zhangxuanyu2019 版方式）：
- 获取 Cookie：Safari 打开 bilibili.com 登录后刷新，命中 `api.bilibili.com/x/web-interface/nav` 抓全量 Cookie，变化时通知「Cookie 获取成功」。
- B站 App 的 `/x/push/report` 也可补全 Cookie 并写入面板参数。
- 每日观看/分享/投币（默认投币 1），手动立即签到/状态任务，失败通知。

## 导入（一个重写，资源解析器开）
重写：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v5.conf?v=5
分流备用：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily.snippet?v=2

面板：自动分享（默认开）、每日投币数（默认1）、失败通知（默认开）。改后刷新 bilibili.com 网页或打开一次 B站 App 触发写入。

## 任务（改时间改 cron，QX 任务时间不能进面板）
- 每天08:00 自动签到：bili-auto-v5.js，tag=B站签到
- 立即签到（手动）：bili-manual-v5.js，tag=B站立即签到
- 签到状态（手动）：bili-status-v5.js，tag=B站签到状态
无扫码任务。

## 决定性检查
Safari 登录刷新后通知「Cookie 获取成功」、日志 `[bili-daily] v5 cookie captured src=web`；签到日志首行 `[bili-daily] v5 start`，通知含登录/观看/投币/分享结果。登录态存本机 bili_ck_v1。
说明：网页 Cookie 触发不了 App 每日登录 +1 硬币，此脚本做观看/分享/投币经验，不承诺 +1 硬币。
