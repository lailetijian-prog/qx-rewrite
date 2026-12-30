# 高德新活动 ID 探针 v1

上游 MaYIHEI/paperclip 高德签到活动换期，ACT_ID/PLAY_ID 写死失效。本探针只拦截活动查询响应（activity/current/query、car-place/show、daily_sign/do_sign），提取 actID/playID/活动名/起止时间并通知，不记录 Cookie/token/账号。

导入（opt-parser=false，须排在 paperclip-cookie 重写之前）：
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/amap-probe/amap-probe-v1.conf?v=1

用法：保存后打开高德 → 打车 → 福利中心 → 每日签到页停留几秒。日志首行 `[amap-probe] v1 start`，抓到新 ID 会弹「高德探针」通知。抓到后删除/禁用本探针。
