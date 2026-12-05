# 弹幕本地优先 · Quantumult X 适配版

## 安装

远程重写：
`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf`

开启 Quantumult X 重写和 MitM，MitM 主机名为 `api.dandanplay.net`。播放器弹幕服务地址填写 `https://api.dandanplay.net`。

## 五源直连

在配置的 `[filter_remote]` 中添加：

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/sources-direct.list, tag=弹幕五源直连, force-policy=direct, update-interval=172800, enabled=true
```

将该规则放在可能把这些域名导向代理的规则之前。

## 当前适配范围

- 爱奇艺、优酷、腾讯视频、芒果TV：文本/JSON 网络接口由 QX 适配层处理。
- B站：默认关闭。其弹幕 protobuf 接口需要二进制 `arraybuffer` 响应，而 Quantumult X 官方 `$task.fetch()` 只支持文本响应；当前版本会明确报错并让上游逻辑回退，不会把损坏的文本当作二进制解析。
- 代理策略：原版 Loon 的 `node/policy` 参数已转换为 QX 的 `opts.policy`；`DIRECT` 映射为 `direct`。

## 参数

可在 `danmu/adapter.js` 顶部修改默认值。也可通过 QX 持久化键 `danmu_qx_config` 保存 JSON 配置。

日志关键字：`[本地弹幕]`。
