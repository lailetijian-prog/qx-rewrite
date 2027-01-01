/* B站签到 v4 入口：manual（无参数任务行） */
console.log("[bili-daily] v4 entry manual");
var __biliMode="manual";
$task.fetch({url:"https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v4.js?v=5"}).then(function(r){eval(r.body)}).catch(function(e){console.log("[bili-daily] v4 load fail "+e);$done()});
