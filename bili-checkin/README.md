# B站硬币（圈X版，硬币专用）

源自 zhiaon 的 Surge 模块 bili-checkin v1.2.2，转 Quantumult X 并精简：**只要硬币**。

保留：扫码保存登录态、直播签到尝试、银瓜子换硬币、硬币余额通知。
去掉：自动分享、自动投币（花硬币）、观看/每日任务状态。

## 先说清楚

- **每日登录 +1 硬币脚本领不了**：之前实测网页 Cookie 请求触发不了，只有打开 B站 App 才给。这个脚本不承诺自动领登录奖励。
- **直播签到活动 B站已下线**：脚本会尝试，识别到下线就跳过，不报错。
- 真正可能多拿的是**银瓜子换硬币**：银瓜子够 700 时每天换 1 硬币，不够就只报余额。

## 导入（重写）

圈X > 重写 > 引用 > 添加，**资源解析器关**：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-checkin/bili-checkin.conf
```

jsDelivr 镜像：

```
https://cdn.jsdelivr.net/gh/lailetijian-prog/qx-rewrite@main/bili-checkin/bili-checkin.conf
```

重写作用：打开 B站 App 且本机没有登录态时，弹二维码通知（已有登录态不打扰）。需要 MitM 开、证书信任，hostname 只有 `api.bilibili.com`。

## 任务（圈X > 任务 > 添加，逐条粘贴）

扫码登录（手动点运行，弹二维码通知，约 3 分钟内扫完确认）：

```
0 0 1 1 * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-checkin/bili-checkin.js?v=1#mode=scan, tag=B站扫码登录, enabled=false
```

每天自动（08:05 直播签到尝试 + 银瓜子换硬币 + 余额通知）：

```
5 8 * * * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-checkin/bili-checkin.js?v=1#mode=auto, tag=B站硬币, enabled=true
```

手动立即执行（可选）：

```
0 0 1 1 * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-checkin/bili-checkin.js?v=1#mode=manual, tag=B站硬币立即执行, enabled=false
```

状态查询（可选）：

```
0 0 1 1 * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-checkin/bili-checkin.js?v=1#mode=status, tag=B站硬币状态, enabled=false
```

改时间就改任务行开头的 cron（如 `5 0 * * *` 是每天 00:05）。

## 登录态

- 扫码保存的登录态只存本机圈X数据（`bili_ck_v1`），不上传。
- 兼容旧 bilibiliCoins 抓取的 `cookie_bilibili`：已有的话不用扫码，直接能跑。
- 二维码通知带图片（data URI）和打开链接；图片不显示就点通知，或用另一台设备扫。实在扫不了就用旧抓取 Cookie。

## 与 Surge 版差异

- Surge 的规则脚本触发（打开 B站弹码）改成圈X重写拦截 `api.bilibili.com/x/web-interface/nav`，需要 MitM（Surge 版不需要）。
- Surge 长按面板改成圈X任务手动运行（`#mode=scan/manual/status`）。
- 参数（分享/投币/时间/手动 Cookie）全部去掉，只剩任务行 cron 改时间。
- 打开 B站只在无登录态时弹码，不像 Surge 版每次都弹。
