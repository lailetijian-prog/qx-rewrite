/*
 * Quantumult X compatibility layer for the Loon "弹幕本地优先" script.
 * Uses QX-native $task.fetch and supports binary bodyBytes for Bilibili protobuf.
 */
function qxParseArgs() {
  var out = {};
  try {
    var path = (typeof $environment !== "undefined" && $environment.sourcePath) ? String($environment.sourcePath) : "";
    var hash = path.indexOf("#") >= 0 ? path.slice(path.indexOf("#") + 1) : "";
    hash.split("&").forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf("=");
      var k = i < 0 ? pair : pair.slice(0, i);
      var v = i < 0 ? "" : pair.slice(i + 1);
      try {
        out[decodeURIComponent(k.replace(/\+/g, " "))] = decodeURIComponent(v.replace(/\+/g, " "));
      } catch (_) { out[k] = v; }
    });
  } catch (e) {}
  return out;
}
var $argument = qxParseArgs();
var $config = { getConfig: function () { return "{}"; } };
var $persistentStore = {
  read: function (key) {
    try { return $prefs.valueForKey(key); } catch (_) { return null; }
  },
  write: function (value, key) {
    try { return $prefs.setValueForKey(value == null ? "" : String(value), key); }
    catch (_) { return false; }
  }
};
function qxToUint8(value) {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView && ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  if (typeof value === "string") {
    var bytes = new Uint8Array(value.length);
    for (var i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i) & 255;
    return bytes;
  }
  if (value && typeof value.length === "number") return new Uint8Array(value);
  throw new Error("Quantumult X 未返回二进制 bodyBytes");
}
function qxFetch(options) {
  return new Promise(function (resolve, reject) {
    if (typeof $task === "undefined" || !$task.fetch) {
      reject(new Error("当前环境没有 $task.fetch"));
      return;
    }
    var policy = String(options.policy || "DIRECT").trim();
    if (!policy || policy.toUpperCase() === "DIRECT") policy = "direct";
    var request = {
      url: options.url,
      method: options.method || "GET",
      headers: options.headers || {},
      opts: { policy: policy }
    };
    if (options.body !== undefined && options.body !== null &&
        request.method.toUpperCase() !== "GET" && request.method.toUpperCase() !== "HEAD") {
      request.body = options.body;
    }
    $task.fetch(request).then(function (response) {
      var body = response && response.body != null ? response.body : "";
      if (options.dataType === "arraybuffer") {
        body = qxToUint8(response && (response.bodyBytes != null ? response.bodyBytes : response.body));
      }
      resolve({
        status: response && response.statusCode,
        statusCode: response && response.statusCode,
        headers: response && response.headers ? response.headers : {},
        body: body
      });
    }, function (error) {
      reject(error);
    });
  });
}
var $httpClient = {
  get: function (options, callback) {
    if (typeof options === "string") options = { url: options };
    options = options || {};
    qxFetch({
      url: options.url,
      method: "GET",
      headers: options.headers,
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
      policy: options.policy || options.node,
      dataType: options["data-type"]
    }).then(function (response) {
      callback(null, response, response.body);
    }, function (error) {
      callback(String(error && error.message ? error.message : error), null, null);
    });
  }
};
console.log("[本地弹幕] Quantumult X 兼容层已加载（含 B 站二进制支持）");
