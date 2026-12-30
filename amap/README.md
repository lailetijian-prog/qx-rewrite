# 高德地图签到（动态活动 ID 版）

基于 MaYIHEI/paperclip `app/amap/amap.js` 2026-12-25.r4，上游活动 ID 写死、换期失效后本地改。

## 改动

- 活动 ID 优先读探针存下的 `$prefs` `amap_probe_ids`（`amap-probe/` 探针进一次打车福利中心刷新），缺失时回退写死值。
- `playID` 回退值 `5NfmiD5CdLq`：2026-12-30 探针抓到的新一期（2026-06-16 ~ 2027-06-15）。
- `actID` 探针没抓到（`car-place/show` 响应里没有该字段），暂用上游旧值；`show` 查不到时自动再试空 `actID` 和 `actID=playID`（只读查询），查到的那组签到时沿用。日志看 `[amap] v1-qx show retry ... ok=true/false`。
- 每日签到查不到时不再直接返回，成长值签到和里程余额照常跑，最后统一报「部分没完成」。
- 成长值/里程/Cookie 抓取逻辑与上游一致，存储键不变（`amap_cookie` / `amap_replay`）。

## QX 任务

```
10 9 * * * https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/amap/amap-v1.js?v=1, tag=高德地图签到, img-url=https://raw.githubusercontent.com/MaYIHEI/paperclip/main/qx/icons/amap.png, enabled=true
```

首行日志 `[amap] v1-qx start`，第二行版本 `v1-qx (based on 2026-12-25.r4)`，第三行打印实际用的 playID/actID 及来源（probe/fallback）。

## 换期时

重新导入 `amap-probe/amap-probe-v1.conf`，打开高德 → 打车 → 福利中心停留几秒，探针把新 ID 存进 `amap_probe_ids` 后禁用探针即可，脚本自动读新 ID。若探针仍抓不到 actID 且签到失败，把日志发回来再处理。
