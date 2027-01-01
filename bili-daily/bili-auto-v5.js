/* B站签到 v5 入口：auto（无参数任务行） */
console.log("[bili-daily] v5 entry auto");
var __biliMode="auto";
$task.fetch({url:"https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/bili-daily/bili-daily-v5.js?v=5"}).then(function(r){eval(r.body)}).catch(function(e){console.log("[bili-daily] v5 load fail "+e);$done()});
