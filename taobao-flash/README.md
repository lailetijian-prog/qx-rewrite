# Hey淘宝闪购（圈X版 v1）

源：Hey-sayiwanna/Surge-Modules 模块 v29 / 脚本 v24，支持淘宝闪购（饿了么）12.11.68。脚本原生兼容 QX，日志戳 `[taobao-flash] v1`。

## 导入（资源解析器关，两个都要）
- 重写：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/taobao-flash/taobao-flash.conf
- 分流：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/taobao-flash/taobao-flash.snippet
- 镜像：把前缀换成 `https://cdn.jsdelivr.net/gh/lailetijian-prog/qx-rewrite@main/taobao-flash/`

## 设置页
- App 内：淘宝闪购「我的 → 更多功能 / 全部功能 → 去广告设置」；淘宝里「闪购 → 我的闪购 → 全部功能 → 去广告设置」。
- **Safari 直达（圈X开着）：https://shopping.ele.me/tbpure/settings**

## 与 Surge 版差异
QX 无 AND/PROTOCOL/DEST-PORT 组合，丢弃 QUIC 阻断 5 条 + 私有协议连接拦截 11 条；核心网关走 QUIC/私有协议时净化偶发失效，杀 App 重开一般恢复。Header Rewrite（删 if-none-match 等 6 条）QX 无等价，丢弃，配置接口可能吃 304 缓存。Map Local 的特定 JSON 改 reject-dict（只回 `{}`），开屏/弹窗接口回空对象。QX 响应体上限约 1MB。

## 测试
杀淘宝闪购重开 → 无开屏/弹窗、首页精简 → 我的 → 全部功能有「去广告设置」→ Safari 直达设置页能存 → 日志搜 `[taobao-flash] v1`。
