// generated header rewrite for 京东去广告 (2026-12-24)
var headers = $request.headers || {};
Object.keys(headers).forEach(function(k){ if (/^(J-E-C|Available-Dictionary)$/i.test(k)) delete headers[k]; });
headers['X-JDPure'] = '1';
$done({headers: headers});
