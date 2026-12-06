# 人人视频弹幕源（Quantumult X）

此目录是现有 Dandanplay 兼容弹幕插件的人人视频适配模块。

- 搜索：人人视频 Mac 端 `/search/v5/season`
- 分集：人人视频 TV 端 `/qwtv/drama/details`（MD5 参数签名）
- 弹幕：人人视频静态弹幕接口 `/v1/produce/danmu/EPISODE/{episodeId}`
- 返回结构：沿用现有插件的 Dandanplay 搜索、bangumi、comment 数据结构。
- 不需要单独部署服务器；与现有 `danmu/danmu-quanx.conf` 共用入口和 MITM 配置。

注意：这是基于公开源码接口协议的适配实现。接口可用性、签名策略及服务端访问限制可能变化；必须在 Quantumult X 真机日志中验证搜索、分集、弹幕三个阶段后才能视为稳定可用。
