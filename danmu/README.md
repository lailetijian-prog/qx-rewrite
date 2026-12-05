# 弹幕本地优先 · Quantumult X 适配版

基于 buyikun Loon 插件「弹幕本地优先」构建 1204-24，增加 QuanX 适配层。

## 作用

拦截发往弹幕服务地址（默认 `https://api.dandanplay.net`）的 search / match / comment / bangumi 请求，优先用手机网络从爱奇艺、优酷、腾讯、芒果、B站拉弹幕。

## 安装

1. 开启 Quantumult X **重写** 与 **MitM**，安装并信任证书。
2. 添加远程重写：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf
```

或本地并入配置，脚本地址：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.js
```

3. 播放器弹幕服务填写：`https://api.dandanplay.net`（与脚本 `CONFIG.ApiBase` 一致）。

## 参数

改脚本开头 `CONFIG`，或用 `$prefs` 键 `danmu_qx_config`（JSON）。

源模式：`直连` | `代理` | `关闭`。QuanX 下出口由**分流规则**决定，请把爱优腾芒 B 相关域名设为 DIRECT。

## 注意

- 原版为 Loon；本仓库为兼容适配，复杂场景可能与 Loon 有差异。
- 失败会放行回原弹幕服务。
- 日志关键词：`[本地弹幕]`
