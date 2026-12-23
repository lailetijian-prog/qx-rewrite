console.log('[taobao-purify] v1-qx header');
const headers = $request.headers || {};
for (const k of Object.keys(headers)) {
  const lk = k.toLowerCase();
  if (lk === 'accept-encoding') headers[k] = 'gzip';
  else if (lk === 'available-dictionary' || lk === 'sec-available-dictionary' || lk === 'x-zstd') delete headers[k];
}
$done({ headers });
