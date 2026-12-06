# 弹幕本地优先 · Quantumult X 适配版

## 导入

远程重写配置：
`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf`

播放器弹幕服务地址保持：
`https://api.dandanplay.net`

开启 Quantumult X 的重写与 MitM，并信任 MitM 证书。配置默认启用爱奇艺、优酷、腾讯视频、芒果TV、哔哩哔哩五个源，全部使用手机直连。未命中或本地请求失败时，放行原弹幕服务。

## 移植说明

- 以 `buyikun/myown/Plugin/Loon/Danmu/danmu.js` 为业务逻辑基准，不再运行时下载、拼接、eval 多个脚本。
- GET 搜索/弹幕/番剧详情使用 `script-request-header`；POST 文件匹配使用 `script-request-body`，确保读取到匹配请求正文。
- 将 Loon 的 `$httpClient`、`$persistentStore`、`$done({response:...})` 转换为 Quantumult X 的 `$task.fetch`、`$prefs` 和直接响应格式。
- B站 protobuf 需要二进制数据；适配层读取 QX `$task.fetch` 的 `bodyBytes` 并转换为 Uint8Array，不再像旧版那样直接拒绝 arraybuffer。
- 五源模式和服务地址通过脚本 URL 的 `#` 参数传递；当前默认五源直连、合并服务器搜索结果、弹幕上限 8000 条。

## 诊断

日志关键字：`[本地弹幕]`、`[iqiyi]`、`[bilibili]`、`[youku]`、`[tencent]`、`[mango]`。
