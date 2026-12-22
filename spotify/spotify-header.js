console.log("[spotify] v1 header");
const h = { ...$request.headers };
for (const k of Object.keys(h)) if (k.toLowerCase() === "if-none-match") delete h[k];
$done({ headers: h });
