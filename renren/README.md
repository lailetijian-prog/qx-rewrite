# 人人视频独立弹幕 API（Cloudflare Worker）

本目录包含独立的人人视频弹幕 API。目标是让播放器直接请求自己的 Worker 域名，不再经过 `api.dandanplay.net`，也不依赖 Quantumult X 常驻拦截。

## 当前实现

- `cloudflare-worker.js`：Cloudflare Worker，提供 DandanPlay v2 兼容接口。
- `wrangler.toml`：Cloudflare 部署配置。
- `renren-quanx.js` / `renren-quanx.conf`：旧的 QX 拦截适配版，和 Worker 独立 API 是两种方案，不需要同时启用。

Worker 路由：
- `GET /api/v2/search/anime?anime=片名`
- `GET /api/v2/search/episodes?anime=片名`
- `POST /api/v2/match`
- `GET /api/v2/bangumi/{animeId}`
- `GET /api/v2/comment/{episodeId}`

## 部署到 Cloudflare（GitHub 方式）

1. 登录 Cloudflare Dashboard，打开 **Workers & Pages**。
2. 选择 **Create application**，再选择 **Connect to Git**。
3. 授权并选择仓库 `lailetijian-prog/qx-rewrite`。
4. 设置 Worker 项目根目录为 `renren`（Root directory）。
5. 确认使用仓库中的 `wrangler.toml`；入口文件为 `cloudflare-worker.js`。
6. 部署完成后，Cloudflare 会分配一个 `https://renren-danmaku-api.<你的子域>.workers.dev` 地址。

若 Cloudflare 的 Git 部署界面不接受子目录作为 Worker 根目录，可在 Dashboard 创建 Worker 后，把 `cloudflare-worker.js` 的完整内容粘贴到在线编辑器并部署。

## 播放器设置

在 Danmaku-Studio 的「许舟弹幕」模块中，将「弹幕服务器」填写为 Worker 根地址，**不要添加末尾斜杠，也不要手动添加 `/api/v2`**。

示例（请替换为 Cloudflare 实际分配的域名）：

`https://renren-danmaku-api.<你的子域>.workers.dev`

模块会自动拼接 `/api/v2/match`、`/api/v2/bangumi/... ` 和 `/api/v2/comment/...`。

## 重要说明

- Worker 代码已完成 JavaScript 语法检查，内置 MD5 签名函数通过 `abc` 标准向量测试。
- 尚未部署到你的 Cloudflare 账户，也尚未从 Cloudflare 网络实测人人视频上游接口。因此现在还没有可供播放器填写的真实 Worker 域名。
- 人人视频上游 API 可能变更、限制 Cloudflare 数据中心 IP，或要求调整签名/请求头。部署后需要用实际响应继续验证。
- 当前代码不需要 KV/D1 绑定；动漫/剧集 ID 使用可逆编码，以便无状态 Worker 识别。
