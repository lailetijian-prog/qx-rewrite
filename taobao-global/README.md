# Hey淘宝Global（圈X版 v1）

源：Hey-sayiwanna/Surge-Modules 模块 v12 / 脚本 v9，支持淘宝 10.69.16。脚本加了 QX 兼容层（$prefs 存储、本地应答 status 格式），日志戳 `[taobao-global] v1`。

**前提：淘宝「我的淘宝 → 设置 → 国家与地区/语言/货币」地区改成「全球」，否则不生效。**

## 导入（资源解析器关，两个都要）
- 重写：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/taobao-global/taobao-global.conf
- 分流：https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/taobao-global/taobao-global.snippet
- 镜像：把前缀换成 `https://cdn.jsdelivr.net/gh/lailetijian-prog/qx-rewrite@main/taobao-global/`

## 设置页
- App 内：「我的淘宝」订单下面那排图标第一个「去广告设置」，或「设置」最上面。
- **Safari 直达（圈X开着）：https://guide-acs.m.taobao.com/heyglobal/settings**

## 与 Surge 版差异
QX 无 AND/PROTOCOL/DEST-PORT/URL-REGEX 组合，丢弃：QUIC 阻断 1 条、私有协议连接拦截 3 条、写死 IP/海外网关 IP 段（47.246/47.251 等）拦截 6 条、AMDC 裸 IP URL-REGEX 1 条。只保留 3 条调度/HTTPDNS 域名 reject。影响：淘宝走 QUIC/私有协议直连 IP 时脚本碰不到、去广告偶发失效，杀 App 重开一般恢复。QX 响应体上限约 1MB，超大首页可能跳过。

## 测试
地区改全球 → 杀淘宝重开 → 首页无活动横幅/秒杀栏、顶栏有「闪购」→ 我的淘宝有「去广告设置」→ Safari 直达设置页能存 → 日志搜 `[taobao-global] v1`。
