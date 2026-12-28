# B站 Cookie 抓取（日志显示状态版）

- Safari 打开 bilibili.com（已登录）刷新，脚本抓 Cookie 后**直接写入 danmu-qx 设置**（`BILIBILI_COOKIE`），不用手动复制填写。
- 日志和通知只显示状态：有哪些键、长度、是否有效、抓取时间。**不显示 Cookie 值**——圈X 日志可被 MCP 读取，全值进日志等于外泄登录凭据。
- 手动任务「B站Cookie状态」随时检查是否有效（调 nav 接口看 isLogin）。

导入（解析器关）：
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-cookie/bili-cookie-v1.conf?v=1
