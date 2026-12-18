# Hey拼多多（Quantumult X 版）

源：Hey-sayiwanna「Hey拼多多！」v19（2026-12-17，支持拼多多 8.36.0），脚本 PDDPure v15 原生兼容 QX，本目录为 QX 转换版 v1。去除开屏/弹窗广告，精简首页、商品页、个人中心。

## 导入（两个都要，资源解析器关）
1. 重写：圈X > 重写 > 引用 > 添加
   `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/pddpure/pddpure.conf`
   镜像：`https://cdn.jsdelivr.net/gh/lailetijian-prog/qx-rewrite@main/pddpure/pddpure.conf`
2. 分流：圈X > 分流 > 引用 > 添加
   `https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/pddpure/pddpure.snippet`
   镜像：`https://cdn.jsdelivr.net/gh/lailetijian-prog/qx-rewrite@main/pddpure/pddpure.snippet`
3. MitM 开启且证书已信任（hostname 已在 conf 里）。
4. 杀掉拼多多重开。

开关都在 App 里：个人中心 → 服务区最后一个「去广告设置」（本地生成页面，设置存 QX 本地）。

## 与 Surge 版差异（QX 做不到的）
- QUIC 阻断（AND+PROTOCOL,QUIC 共 3 条）：QX 分流没有协议组合条件，丢弃。影响：个别页面可能走 QUIC 绕过 MitM，广告偶发复发，杀 App 重开通常恢复。
- 裸 IP Titan/HTTPDNS 通道组合规则（AND/OR/NOT/DEST-PORT/URL-REGEX/USER-AGENT 共 36 条）：QX 无组合语法，整段丢弃。只保留了 6 条纯 IP-CIDR HTTPDNS 段和全部 Titan/长连接/埋点域名 reject。影响：老用户本地缓存的裸 IP 长连接可能让首页/个人中心接口不走 HTTPS、净化失效；新装或清缓存后一般正常。不要用宽 IP 段硬拦，会误杀 api/meta 正常接口。
- Map Local：QX 没有，`{}` 的改 reject-dict；需要特定 JSON 的（首页横幅/红点/全局弹窗）由脚本请求阶段本地应答，内容与 Surge 版一致。
- 脚本响应体：Surge max-size 2MB，QX 上限约 1MB（解压后），超大首页响应可能跳过净化。
- REJECT-NO-DROP/extended-matching/pre-matching：QX 无对应，统一 reject。

## 真机测试
1. 冷启动拼多多：无开屏广告、无全屏弹窗。
2. 首页：无底部悬浮领券条、推荐流无广告卡（或明显减少）。
3. 个人中心：服务区最后一个是「去广告设置」，点开能改开关并保存。
4. 商品页/订单页：无弹窗横幅、底部推荐瀑布流消失。
5. 圈X 日志搜 `[pddpure] v1` 确认脚本在跑；若首页仍有广告，先杀 App 重开，再看日志里 api.pinduoduo.com 是否命中重写。
