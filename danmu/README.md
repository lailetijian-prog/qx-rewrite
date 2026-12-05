# 弹幕本地优先 · Quantumult X 适配版

基于 buyikun Loon 插件「弹幕本地优先」，增加 QuanX 适配层。

## 1. 重写（拦截弹幕 API）

远程重写：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf
```

脚本入口：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.js
```

开启 **重写 + MitM**，主机名 `api.dandanplay.net`，播放器弹幕服务填 `https://api.dandanplay.net`。

## 2. 五源直连分流（重要）

脚本会向爱奇艺 / 优酷 / 腾讯视频 / 芒果TV / B站发请求。若这些域名走了代理，就不是「本地纯血 IP」。

在配置的 **`[filter_remote]`** 增加（建议放在较前、能压过「走代理」的规则）：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/sources-direct.list, tag=弹幕五源直连, force-policy=direct, update-interval=172800, enabled=true
```

规则文件：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/sources-direct.list
```

覆盖域名概要：

| 源 | 主要后缀 |
|----|----------|
| 爱奇艺 | iqiyi.com, iq.com, qiyi.com, qy.net |
| 优酷 | youku.com, ykimg.com, soku.com, tudou.com |
| 腾讯视频 | video.qq.com, v.qq.com（**不含**整站 qq.com） |
| 芒果TV | mgtv.com, hitv.com, hunantv.com, imgo.tv |
| B站 | bilibili.com, bilivideo.com, hdslb.com, biliapi.net 等 |

腾讯刻意收窄，避免微信等全部被强制直连。若弹幕仍异常，可在日志里看实际域名再补 `host-suffix`。

## 3. 参数

改 `danmu/adapter.js` 顶部 `CONFIG`，或 `$prefs` 键 `danmu_qx_config`（JSON）。

源模式：`直连` | `代理` | `关闭`。QuanX 下真实出口以**分流规则**为准。

## 4. 故障排查

- 日志关键字：`[本地弹幕]`
- MitM / 重写是否开启
- 五源是否已进直连规则且优先级够高
- 失败会放行回原弹幕服务
