/*
 * 弹幕本地优先 · QuanX 适配层（配合 buyikun 原版 danmu.js）
 * 将 $httpClient / $persistentStore / $argument / $config 适配到 Quantumult X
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
        var o = JSON.parse(raw);
        for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) CONFIG[k] = o[k];
      }
    }
  } catch (e) {}

  if (typeof $argument === "undefined" || !$argument) {
    $argument = CONFIG;
  } else if (typeof $argument === "string") {
    var parsed = {};
    $argument.split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i < 0) return;
      parsed[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
    });
    for (var ck in CONFIG) if (!Object.prototype.hasOwnProperty.call(parsed, ck)) parsed[ck] = CONFIG[ck];
    $argument = parsed;
  } else {
    for (var ck2 in CONFIG) if ($argument[ck2] === undefined) $argument[ck2] = CONFIG[ck2];
  }

  if (typeof $persistentStore === "undefined") {
    $persistentStore = {
      read: function (key) {
        try {
          if (typeof $prefs !== "undefined" && $prefs.valueForKey) return $prefs.valueForKey(key);
        } catch (e) {}
        return null;
      },
      write: function (val, key) {
        try {
          if (typeof $prefs !== "undefined" && $prefs.setValueForKey) {
            return $prefs.setValueForKey(val == null ? "" : String(val), key);
          }
        } catch (e) {}
        return false;
      }
    };
  }

  if (typeof $config === "undefined") {
    $config = { getConfig: function () { return "{}"; } };
  }

  function qxFetch(opts) {
    return new Promise(function (resolve, reject) {
      var method = (opts.method || "GET").toUpperCase();
      var req = {
        url: opts.url,
        method: method,
        headers: opts.headers || {}
      };
      if (opts.body != null && method !== "GET" && method !== "HEAD") {
        req.body = typeof opts.body === "string" ? opts.body : String(opts.body);
      }
      if (opts.timeout) {
        req.timeout = Math.ceil(opts.timeout / (opts.timeout > 1000 ? 1000 : 1));
        if (req.timeout > 60) req.timeout = 60;
      }
      if (typeof $task !== "undefined" && $task.fetch) {
        $task.fetch(req).then(function (resp) {
          resolve({
            error: null,
            response: {
              status: resp.statusCode,
              statusCode: resp.statusCode,
              headers: resp.headers || {}
            },
            body: resp.body
          });
        }, function (err) {
          reject(err);
        });
      } else if (typeof $httpClient !== "undefined") {
        var cb = function (err, resp, data) {
          if (err) reject(err);
          else resolve({ error: null, response: resp, body: data });
        };
        if (method === "POST") $httpClient.post(req, cb);
        else $httpClient.get(req, cb);
      } else {
        reject(new Error("no HTTP client"));
      }
    });
  }

  $httpClient = {
    get: function (opts, cb) {
      if (typeof opts === "string") opts = { url: opts };
      qxFetch({
        url: opts.url,
        method: "GET",
        headers: opts.headers,
        timeout: opts.timeout
      }).then(function (r) {
        cb(null, r.response, r.body);
      }, function (e) {
        cb(e, null, null);
      });
    },
    post: function (opts, cb) {
      qxFetch({
        url: opts.url,
        method: "POST",
        headers: opts.headers,
        body: opts.body,
        timeout: opts.timeout
      }).then(function (r) {
        cb(null, r.response, r.body);
      }, function (e) {
        cb(e, null, null);
      });
    }
  };
})();
