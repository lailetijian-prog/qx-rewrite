# Quantumult X 重写规则

## 弹幕本地优先（danmu）

按 Loon 原插件的业务逻辑移植到 Quantumult X：播放器继续填写 `https://api.dandanplay.net`，由手机本地直连爱奇艺、优酷、腾讯视频、芒果TV、B站五个源获取弹幕。

### 一键导入配置

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf`

开启 QX 重写和 MitM，并信任证书。配置已包含搜索/弹幕/匹配请求的分开拦截规则；不需要再额外导入五源直连分流。

详细说明见 [danmu/README.md](danmu/README.md)。

## 京东去广告 v2（JD）
适配京东 App 15.9.50+，兼容旧版明文 JSON 与新版 Base64 响应。移植自 [zbsdsb/loon-adblock-plugins](https://github.com/zbsdsb/loon-adblock-plugins) 的 Loon 插件，保留原作者广告清洗逻辑。

### 一键导入
`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/jd/JD_remove_ads_v2.conf`

配置会调用同目录下的 `JD_remove_ads_v2.js`。开启 Quantumult X 重写，并在 MitM 中信任证书；域名为 `api.m.jd.com`。如已有 [mitm] 区块，请合并 hostname，不要重复创建区块。
