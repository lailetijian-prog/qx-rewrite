// Strip JD encryption negotiation headers (script-request-header)
const headers = Object.assign({}, $request.headers || {});
for (const k of Object.keys(headers)) {
  const lk = k.toLowerCase();
  if (lk === "j-e-c" || lk === "j-e-h" || lk === "available-dictionary") delete headers[k];
}
$done({ headers });
