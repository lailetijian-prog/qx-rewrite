# Quantumult X 重写规则

## 弹幕本地优先（danmu）

拦截 `api.dandanplay.net`，优先用手机网络从爱奇艺、优酷、腾讯、芒果、B站取弹幕。

### 重写

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/danmu-quanx.conf
```

### 五源直连分流（推荐一起加）

```
https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/sources-direct.list, tag=弹幕五源直连, force-policy=direct, update-interval=172800, enabled=true
```

把上面整行加到配置的 `[filter_remote]`，并保证排在会把这些域名指向代理的规则之前。

说明见 [danmu/README.md](danmu/README.md)
