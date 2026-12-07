# 弹幕本地优先 · Quantumult X

SenPlayer 等支持弹弹play API v2 的播放器，弹幕源填写虚拟地址：

`https://danmu.127.0.0.1.sslip.io`

## 两个地址参数

- **虚拟地址（VirtBase）**：播放器连接的本地拦截入口。默认 `https://danmu.127.0.0.1.sslip.io`，由 Quantumult X MitM 拦截并在设备本地处理，不需要真实服务器。
- **回源地址（ApiBase，可选）**：填写你自己的 `danmu_api` 根地址，例如自己的 Cloudflare Worker 域名。留空时只使用本地五源；填写后，本地未命中、远程搜索/弹幕 ID 等请求会转发到该地址。

## 安装与配置

1. 导入本仓库的 QX 配置规则。
2. 开启 Quantumult X MitM，并信任证书。
3. 确认 MitM 主机名包含 `danmu.127.0.0.1.sslip.io`。
4. 在 SenPlayer 新建弹幕源，地址填写 `https://danmu.127.0.0.1.sslip.io`。
5. 如需回源，在规则脚本参数的 `ApiBase` 中填写自己的 API 根地址；不需要回源则留空。

## 说明

虚拟地址只作为拦截入口，域名解析到 127.0.0.1，不存在实际弹幕服务器。回源地址必须是可访问的 danmu_api 根地址，脚本会在其后拼接 API 路径。不要把带有具体 `/api/v2` 路径的完整接口 URL 填入。

本次改动只增加虚拟地址与可选回源地址，保留现有五源取弹幕、B 站二进制处理及其余脚本逻辑。
