/*
 * 弹幕本地优先 · Quantumult X 兼容层
 * 适配原版 Loon 脚本所需的 $httpClient / $persistentStore / $argument / $config。
 *
 * 注意：Quantumult X 的 $task.fetch 仅支持文本响应。
 * B站 protobuf 弹幕需要 arraybuffer，因此 fetchBase64 会明确失败并由原脚本回退；
 * 其余文本/JSON 接口可正常使用。
 */
(function () {
  var CONFIG = {
    Enable: true,
    ApiBase: "https://api.dandanplay.net",
    Marker: true,
    MergeServer: true,
    IqiyiMode: "直连",
    YoukuMode: "直连",
    TencentMode: "关闭",
    MangoMode: "关闭",
    BiliMode: "关闭",
    ProxyPolicy: "",
    DanmuLimit: "8000",
    RedisRest: "",
    RedisToken: ""
  };

  try {
    if (typeof $prefs !== "undefined" && $prefs.valueForKey) {
      var raw = $prefs.valueForKey("danmu_qx_config");
      if (raw) {
        var saved = JSON.parse(raw);
        Object.keys(saved).forEach(function (key) { CONFIG[key] = saved[key]; });
      }
    }
  } catch (e) {
    console.log("[本地弹幕] 读取持久化配置失败: " + e);
  }

  function parseArguments(value) {
    if (!value) return {};
    if (typeof value === "object") return value;
    var result = {};
    String(value).split("&").forEach(function (pair) {
      if (!pair) return;
      var index = pair.indexOf("=");
      var key = index < 0 ? pair : pair.slice(0, index);
      var val = index < 0 ? "" : pair.slice(index + 1);
      try {
        result[decodeURIComponent(key.replace(/\+/g, " "))] =
          decodeURIComponent(val.replace(/\+/g, " "));
      } catch (_) {
        result[key] = val;
      }
    });
    return result;
  }

  var args = parseArguments(typeof $argument === "undefined" ? null : $argument);
  Object.keys(CONFIG).forEach(function (key) {
    if (args[key] === undefined || args[key] === null || args[key] === "") args[key] = CONFIG[key];
  });
  $argument = args;

  if (typeof $persistentStore === "undefined") {
    $persistentStore = {
      read: function (key) {
        try { return $prefs.valueForKey(key); } catch (_) { return null; }
      },
      write: function (value, key) {
        try { return $prefs.setValueForKey(value == null ? "" : String(value), key); }
        catch (_) { return false; }
      }
    };
  }

  if (typeof $config === "undefined") {
    $config = { getConfig: function () { return "{}"; } };
  }

  function normalizePolicy(policy) {
    var value = String(policy || "DIRECT").trim();
    return value.toUpperCase() === "DIRECT" ? "direct" : value;
  }

  function qxFetch(options) {
    return new Promise(function (resolve, reject) {
      if (options.dataType === "arraybuffer") {
        reject(new Error("Quantumult X $task.fetch 仅支持文本响应，不能读取 arraybuffer"));
        return;
      }
      if (typeof $task === "undefined" || !$task.fetch) {
        reject(new Error("当前环境没有 $task.fetch"));
        return;
      }

      var request = {
        url: options.url,
        method: options.method || "GET",
        headers: options.headers || {},
        opts: { policy: normalizePolicy(options.policy) }
      };
      if (options.body !== undefined && options.body !== null &&
          request.method.toUpperCase() !== "GET" && request.method.toUpperCase() !== "HEAD") {
        request.body = typeof options.body === "string" ? options.body : String(options.body);
      }

      $task.fetch(request).then(function (response) {
        resolve({
          status: response.statusCode,
          statusCode: response.statusCode,
          headers: response.headers || {},
          body: response.body == null ? "" : response.body
        });
      }, function (error) {
        reject(error);
      });
    });
  }

  $httpClient = {
    get: function (options, callback) {
      if (typeof options === "string") options = { url: options };
      options = options || {};
      qxFetch({
        url: options.url,
        method: "GET",
        headers: options.headers,
        timeout: options.timeout,
        policy: options.policy || options.node,
        dataType: options["data-type"]
      }).then(function (response) {
        callback(null, response, response.body);
      }, function (error) {
        callback(String(error && error.message ? error.message : error), null, null);
      });
    },
    post: function (options, callback) {
      options = options || {};
      qxFetch({
        url: options.url,
        method: "POST",
        headers: options.headers,
        body: options.body,
        timeout: options.timeout,
        policy: options.policy || options.node,
        dataType: options["data-type"]
      }).then(function (response) {
        callback(null, response, response.body);
      }, function (error) {
        callback(String(error && error.message ? error.message : error), null, null);
      });
    }
  };

  console.log("[本地弹幕] Quantumult X 适配层已加载");
})();
