// generated body rewrite for PushPlus微信推送广告@奶思 (2026-12-24)
var body = $response.body;
try { body = body.replace(new RegExp("(<head>)", 'g'), "$1<style type=\"text/css\">  div.container.py-3.text-center {display: none! important} </style />"); } catch(e) {}
$done({body: body});
