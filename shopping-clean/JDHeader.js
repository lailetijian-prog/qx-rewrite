// Quantumult X: strip JD API response negotiation/compression headers
const headers = ($response && $response.headers) || {};
for (const k of Object.keys(headers)) {
  if (["j-e-c", "j-e-h", "available-dictionary"].includes(k.toLowerCase())) delete headers[k];
}
$done({headers});
