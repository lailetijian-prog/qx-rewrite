// QX adapter (converted from Surge): binary body + API shims
console.log("[spotify] v1");
var $argument = "Lyrics=true&Translate=true&TargetLanguage=zh-CN";
var $persistentStore = { read: k => $prefs.valueForKey(k), write: (v,k) => $prefs.setValueForKey(v,k) };
var $httpClient = { get: (o,cb) => { $task.fetch({url:o.url, headers:o.headers, timeout:(o.timeout||5)*1000}).then(r=>cb(null,{status:r.statusCode,headers:r.headers},r.body),e=>cb(e,null,null)); } };
if (typeof $response !== "undefined" && $response.bodyBytes && $response.body === undefined) $response.body = new Uint8Array($response.bodyBytes);
var _done = $done;
$done = function(o){ o=o||{}; if(o.body && (ArrayBuffer.isView(o.body)||o.body instanceof ArrayBuffer)){ var b=ArrayBuffer.isView(o.body)?o.body:new Uint8Array(o.body); o.bodyBytes=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength); delete o.body; } if(o.status){o.statusCode=o.status; delete o.status;} _done(o); };
let body = $response.body;

function readVarint(buffer, offset) {
    let result = 0;
    let shift = 0;
    let pos = offset;

    while (true) {
        const byte = buffer[pos];
        const value = byte & 0x7F;
        result |= value << shift;

        pos++;

        if ((byte & 0x80) === 0) break;

        shift += 7;
    }

    return {
        value: result,
        length: pos - offset
    };
}

function parseField6(buffer) {
    for (let i = 0; i < MAX; i++) {
        if (buffer[i] === 0x32) {

            const { value, length } = readVarint(buffer, i + 1);

            console.log("找到 field 6:");
            console.log(`位置: ${i}`);
            console.log(`长度: ${value}`);
            console.log(`varint字节数: ${length}`);

            if (value > 12000) {

                buffer[i] = 0x7A;
                console.log("更改tag值去除广告");
                return {
                    offset: i,
                    dataLength: value,
                    varintLength: length,
                    totalLength: 1 + length + value
                };
            }
        }
    }
    return null;
}

let MAX = 666;
parseField6(body);
$done({ body });