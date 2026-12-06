# Quantumult X 重写规则

## 弹幕本地优先（danmu）

按 Loon 原插件的业务逻辑移植到 Quantumult X：播放器继续填写 `https://api.dandanplay.net`，由手机本地直连爱奇艺、优酷、腾讯视频、芒果TV、B站五个源获取弹幕。

### 一键导入配置

`https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf`

开启 QX 重写和 MitM，并信任证书。配置已包含搜索/弹幕/匹配请求的分开拦截规则；不需要再额外导入五源直连分流。

详细说明见 [danmu/README.md](danmu/README.md)。
