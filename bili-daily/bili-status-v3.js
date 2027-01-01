/* B站签到 v3 入口：status（无参数任务行） */
console.log("[bili-daily] v3 entry status");
var __biliMode="status";
$task.fetch({url:"https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v3.js?v=3"}).then(function(r){eval(r.body)}).catch(function(e){console.log("[bili-daily] v3 load fail "+e);$done()});
