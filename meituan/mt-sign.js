// 美团会员成长值签到（Quantumult X 定时任务，多账号）
// 前置：先导入 mt-sign.conf 抓取重写，打开美团会员页抓任务模板，
//       再手动签到一次抓 reportUserEvent 上报模板。
// 之后本脚本每日重放上报，完成连续循环签到。
var TAG = "[美团签到 v2]";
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
  function mask(uid) { uid = String(uid); return "账号…" + uid.slice(-4); }
  function loadAccounts() {
    var acc = parseJSON($prefs.valueForKey("mt_accounts") || "{}", {});
    if (!acc || typeof acc !== "object" || Array.isArray(acc)) acc = {};
    var oldBody = $prefs.valueForKey("mt_task_body");
    if (oldBody) {
      var oldObj = parseJSON(oldBody, {});
      var uid = oldObj && oldObj.userId;
      if (uid && !acc[uid]) {
        acc[uid] = {
          task_body: oldBody,
          task_headers: $prefs.valueForKey("mt_task_headers") || "{}",
          task_url: $prefs.valueForKey("mt_task_url") || "",
          report_body: $prefs.valueForKey("mt_report_body") || "",
          report_headers: $prefs.valueForKey("mt_report_headers") || "{}",
          report_url: $prefs.valueForKey("mt_report_url") || "",
          updated: Date.now()
        };
        $prefs.setValueForKey(JSON.stringify(acc), "mt_accounts");
        log("已迁移旧模板到 " + mask(uid));
      }
    }
    return acc;
  }
  async function signOne(uid, a) {
    var name = mask(uid);
    var taskBody = a.task_body;
    var taskHeaders = parseJSON(a.task_headers || "{}", {});
    var reportBody = a.report_body;
    var reportHeaders = parseJSON(a.report_headers || "{}", {});
    var taskUrl = a.task_url || (BASE + "getUserTaskByScene");
    var reportUrl = a.report_url || (BASE + "reportUserEvent");
    if (!taskBody) return name + " ❌ 未抓到任务模板";
    var r1 = await post(taskUrl, taskHeaders, taskBody);
    if (!r1.data || r1.data.code !== 0) {
      log(name + " ❌ 查询任务失败 status=" + r1.status + " " + r1.raw.slice(0, 200));
      return name + " ❌ 查询失败（模板可能过期，打开会员页重新抓取）";
    }
    var task = findSignTask(r1.data);
    if (!task) return name + " ❌ 没找到签到任务";
    var st = taskState(task);
    log(name + " 📋 " + st.title + " 进度 " + st.reached + "/" + st.all + " canReport=" + st.canReport);
    if (st.canReport !== 1) {
      log(name + " ✅ 今日已签到，连续 " + st.reached + "/" + st.all);
      return name + " 今日已签到 " + st.reached + "/" + st.all;
    }
    if (!reportBody) return name + " ⚠️ 需要手动签到一次抓上报模板";
    var bodyObj = parseJSON(reportBody, null);
    var sendBody = bodyObj ? JSON.stringify(refreshTimestamps(bodyObj)) : reportBody;
    var r2 = await post(reportUrl, reportHeaders, sendBody);
    log(name + " 📤 上报结果 status=" + r2.status + " code=" + (r2.data && r2.data.code) +
        (r2.data && r2.data.msg ? " " + r2.data.msg : ""));
    if (!r2.data || r2.data.code !== 0) {
      log(name + " ❌ 上报未成功 " + r2.raw.slice(0, 200));
      return name + " ❌ 签到上报失败（手动签一次刷新模板）";
    }
    var r3 = await post(taskUrl, taskHeaders, taskBody);
    var task2 = r3.data && findSignTask(r3.data);
    if (task2) {
      var st2 = taskState(task2);
      var prize = prizeOf(task2, st2.reached);
      var extra = prize !== null ? "，+" + prize + "成长值" : "";
      if (st2.reached > st.reached) {
        log(name + " ✅ 签到成功，连续 " + st2.reached + "/" + st2.all + extra);
        return name + " 签到成功 " + st2.reached + "/" + st2.all + extra;
      }
      return name + " ⚠️ 上报成功但进度未变 " + st2.reached + "/" + st2.all;
    }
    return name + " ✅ 上报成功，打开会员页确认进度";
  }
  try {
    var acc = loadAccounts();
    var uids = Object.keys(acc);
    if (!uids.length) {
      log("❌ 未抓到任何账号模板：先导入抓取重写，打开美团会员页一次");
      finish("美团签到", "未抓到模板", "打开美团会员页抓取后再运行");
      return;
    }
    log("共 " + uids.length + " 个账号");
    var results = [];
    for (var i = 0; i < uids.length; i++) {
      try {
        results.push(await signOne(uids[i], acc[uids[i]] || {}));
      } catch (e) {
        log(mask(uids[i]) + " ❌ 异常: " + e);
        results.push(mask(uids[i]) + " ❌ 异常");
      }
    }
    finish("美团签到", uids.length + " 个账号处理完成", results.join("\n"));
  } catch (e) {
    log("❌ 异常: " + e);
    finish("美团签到", "运行异常", String(e).slice(0, 100));
  }
})();
