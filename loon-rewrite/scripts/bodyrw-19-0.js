// generated body rewrite for Premium (2026-12-24)
var body = $response.body;
try { body = body.replace(new RegExp("\"is_pro_user\":.*?,", 'g'), "\"is_pro_user\": true,"); } catch(e) {}
$done({body: body});
