// JD Header strip for Quantumult X — remove response encryption negotiation headers
const headers = $request.headers || {};
const keys = Object.keys(headers);
for (const k of keys) {
  const lk = k.toLowerCase();
  if (lk === "j-e-c" || lk === "j-e-h" || lk === "available-dictionary") {
    delete headers[k];
  }
}
$done({ headers });
