// 美团会员成长值签到（Quantumult X 定时任务）
// 前置：先导入 mt-sign.conf 抓取重写，打开美团会员页抓任务模板，
//       再手动签到一次抓 reportUserEvent 上报模板。
// 之后本脚本每日重放上报，完成连续循环签到。
var TAG = "[美团签到 v1]";
var BASE = "https://cube.meituan.com/topcube/api/toc/taskCenter/";
var startAt = Date.now();
var lines = [];

function log(s) { lines.push(s); console.log(TAG + " " + s); }
function finish(title, subtitle, body) {
  console.log("🔔美团签到，开始！");
  console.log("==============📣系统通知📣==============");
  lines.forEach(function (l) { console.log(l); });
  console.log("🔔美团签到，结束！ 🕐 " + ((Date.now() - startAt) / 1000).toFixed(1) + " 秒");
  if (title) $notify(title, subtitle || "", body || "");
  $done();
}
function parseJSON(s, fallback) {
  try { return JSON.parse(s); } catch (e) { return fallback; }
}
function cleanHeaders(h) {
  var out = {};
  Object.keys(h || {}).forEach(function (k) {
    var lk = k.toLowerCase();
    if (lk === "host" || lk === "content-length" || lk === "connection" ||
        lk === "accept-encoding" || lk === "content-encoding") return;
    out[k] = h[k];
  });
  if (!out["Content-Type"] && !out["content-type"]) out["Content-Type"] = "application/json";
  return out;
}
function post(url, headers, body) {
  return $task.fetch({
    url: url, method: "POST", headers: cleanHeaders(headers),
    body: typeof body === "string" ? body : JSON.stringify(body), timeout: 15000
  }).then(function (r) {
    return { status: r.statusCode, data: parseJSON(r.body, null), raw: r.body || "" };
  });
}
// 递归刷新明显的时间戳字段（毫秒/秒），其余原样重放
function refreshTimestamps(node) {
  if (!node || typeof node !== "object") return node;
  Object.keys(node).forEach(function (k) {
    var v = node[k];
    if (typeof v === "number" && /(time|timestamp|ts)$/i.test(k)) {
      if (v > 1e12) node[k] = Date.now();
      else if (v > 1e9) node[k] = Math.floor(Date.now() / 1000);
    } else if (v && typeof v === "object") {
      refreshTimestamps(v);
    }
  });
  return node;
}
function findSignTask(resp) {
  var tasks = (resp && resp.data && resp.data.tasks) || [];
  var hit = null;
  tasks.forEach(function (t) {
    var title = t.title || "";
    if (title.indexOf("连续") >= 0 && title.indexOf("签到") >= 0) hit = t;
    else if (!hit && (title.indexOf("签到") >= 0 || t.description === "签到")) hit = t;
  });
  return hit;
}
function taskState(task) {
  var p = task.taskProgress || {};
  var canReport = 0;
  (task.eventProcessDetails || []).forEach(function (d) {
    if (d.eventType === 1 || (task.eventTypes || [])[0] === d.eventType) {
      canReport = d.canReport;
    }
  });
  if (!(task.eventProcessDetails || []).length && task.eventProcessDetails !== undefined) canReport = 0;
  return {
    reached: p.reachedCount || 0,
    all: p.allCount || 7,
    canReport: canReport,
    title: task.title || "签到"
  };
}
function prizeOf(task, reached) {
  var subs = task.subTasks || [];
  var sub = subs[reached - 1];
  var n = sub && sub.prizeDisplayDetail && sub.prizeDisplayDetail.number;
  return typeof n === "number" ? n : null;
}

(async function () {
  try {
    var taskBody = $prefs.valueForKey("mt_task_body");
    var taskHeaders = parseJSON($prefs.valueForKey("mt_task_headers") || "{}", {});
    var reportBody = $prefs.valueForKey("mt_report_body");
    var reportHeaders = parseJSON($prefs.valueForKey("mt_report_headers") || "{}", {});
    var taskUrl = $prefs.valueForKey("mt_task_url") || (BASE + "getUserTaskByScene");
    var reportUrl = $prefs.valueForKey("mt_report_url") || (BASE + "reportUserEvent");

    if (!taskBody) {
      log("❌ 未抓到任务模板：先导入抓取重写，打开美团会员页一次");
      finish("美团签到", "未抓到模板", "打开美团会员页抓取后再运行");
      return;
    }

    var r1 = await post(taskUrl, taskHeaders, taskBody);
    if (!r1.data || r1.data.code !== 0) {
      log("❌ 查询任务失败 status=" + r1.status + " " + r1.raw.slice(0, 200));
      finish("美团签到", "查询失败", "可能模板过期，打开会员页重新抓取");
      return;
    }
    var task = findSignTask(r1.data);
    if (!task) {
      log("❌ 任务列表里没找到签到任务");
      finish("美团签到", "没找到签到任务", "打开会员页确认签到活动还在");
      return;
    }
    var st = taskState(task);
    log("📋 " + st.title + " 进度 " + st.reached + "/" + st.all + " canReport=" + st.canReport);

    if (st.canReport !== 1) {
      log("✅ 今日已签到，连续 " + st.reached + "/" + st.all);
      finish("美团签到", "今日已签到", "连续签到 " + st.reached + "/" + st.all);
      return;
    }
    if (!reportBody) {
      log("⚠️ 今天可签但还没有上报模板：手动签到一次完成抓取");
      finish("美团签到", "需要手动签到一次", "手动签到抓模板后，明天起自动签");
      return;
    }

    var bodyObj = parseJSON(reportBody, null);
    var sendBody = bodyObj ? JSON.stringify(refreshTimestamps(bodyObj)) : reportBody;
    var r2 = await post(reportUrl, reportHeaders, sendBody);
    log("📤 上报结果 status=" + r2.status + " code=" + (r2.data && r2.data.code) +
        (r2.data && r2.data.msg ? " " + r2.data.msg : ""));
    if (!r2.data || r2.data.code !== 0) {
      log("❌ 上报未成功 " + r2.raw.slice(0, 200));
      finish("美团签到", "签到上报失败", "手动签到一次刷新模板后再试");
      return;
    }

    var r3 = await post(taskUrl, taskHeaders, taskBody);
    var task2 = r3.data && findSignTask(r3.data);
    if (task2) {
      var st2 = taskState(task2);
      var prize = prizeOf(task2, st2.reached);
      var extra = prize !== null ? "，+" + prize + "成长值" : "";
      if (st2.reached > st.reached) {
        log("✅ 签到成功，连续 " + st2.reached + "/" + st2.all + extra);
        finish("美团签到", "签到成功", "连续签到 " + st2.reached + "/" + st2.all + extra);
      } else {
        log("⚠️ 上报已返回成功，但进度未变 " + st2.reached + "/" + st2.all);
        finish("美团签到", "上报成功进度未变", "连续签到 " + st2.reached + "/" + st2.all + "，打开会员页确认");
      }
    } else {
      log("✅ 上报成功，复查未拿到进度");
      finish("美团签到", "签到上报成功", "打开会员页确认进度");
    }
  } catch (e) {
    log("❌ 异常: " + e);
    finish("美团签到", "运行异常", String(e).slice(0, 100));
  }
})();
