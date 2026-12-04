// 拼多多底栏 - 字符串级处理（参考 ZenmoFeiShi）
// 避免 JSON 序列化导致客户端校验/回退

const url = $request.url;
let body = $response.body;
if (!body) $done({});

const keepPages = ["index.html", "chat_list.html", "personal.html"];

function pageOf(link) {
  return String(link || "").split("?")[0].split("#")[0];
}

function scanFields(s, depthWant, keys) {
  const found = {};
  let depth = 0,
    i = 0,
    n = s.length,
    lastKey = null,
    keyDepth = -1;
  while (i < n) {
    const c = s[i];
    if (c === '"') {
      let j = i + 1;
      while (j < n && s[j] !== '"') j += s[j] === "\\" ? 2 : 1;
      const str = s.slice(i + 1, j);
      let k = j + 1;
      while (k < n && /\s/.test(s[k])) k++;
      if (s[k] === ":" && depth === depthWant && keys.includes(str)) {
        lastKey = str;
        keyDepth = depth;
        k++;
        while (k < n && /\s/.test(s[k])) k++;
        found[str] = { start: k };
        i = k;
        continue;
      }
      i = j + 1;
      continue;
    }
    if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (lastKey && depth === keyDepth && found[lastKey].end === undefined) {
        found[lastKey].end = i + 1;
        lastKey = null;
      }
    } else if (lastKey && depth === keyDepth && c === ",") {
      if (found[lastKey].end === undefined) found[lastKey].end = i;
      lastKey = null;
    }
    i++;
  }
  return found;
}

function splice(s, found, fn) {
  const items = Object.keys(found)
    .map((k) => ({ k, ...found[k] }))
    .filter((x) => x.end > x.start)
    .sort((a, b) => b.start - a.start);
  let changed = false;
  for (const it of items) {
    const raw = s.slice(it.start, it.end);
    const rep = fn(it.k, raw);
    if (rep !== null && rep !== raw) {
      s = s.slice(0, it.start) + rep + s.slice(it.end);
      changed = true;
    }
  }
  return changed ? s : null;
}

function filterTabArray(raw) {
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return null;
    const kept = arr.filter((t) => t && keepPages.includes(pageOf(t.link)));
    // 也干掉直播/活动（防止 link 字段名变了但 page 不是标准三个）
    const kept2 =
      kept.length >= 2
        ? kept
        : arr.filter((t) => {
            const p = pageOf(t && t.link);
            const s = String((t && t.link) || "").toLowerCase();
            if (/pdd_live|live_tab|attendance|promotiontab|dc_home_tab/.test(s)) return false;
            if (keepPages.includes(p)) return true;
            return false;
          });
    if (!kept2.length || kept2.length === arr.length) return null;
    return JSON.stringify(kept2);
  } catch (e) {
    return null;
  }
}

try {
  let out = null;

  if (/\/api\/alexa\/homepage\/hub/.test(url)) {
    // 深度 2：result 下的 bottom_tabs / buffer_bottom_tabs
    let f = scanFields(body, 2, [
      "bottom_tabs",
      "buffer_bottom_tabs",
      "bottom_tab_list",
      "tabs"
    ]);
    out = splice(body, f, (k, raw) => filterTabArray(raw));
    if (out) body = out;

    // 再扫深度 1 / 3，防止结构变化
    for (const d of [1, 3]) {
      f = scanFields(body, d, ["bottom_tabs", "buffer_bottom_tabs", "bottom_tab_list"]);
      out = splice(body, f, (k, raw) => filterTabArray(raw));
      if (out) body = out;
    }

    $notify("拼多多字符串方案", "hub已处理", "若仍5个则客户端未采用该字段");
  } else if (/\/hungary\/(window\/)?global\//.test(url)) {
    const f = scanFields(body, 1, ["list"]);
    out = splice(body, f, (k, raw) => {
      try {
        const arr = JSON.parse(raw);
        return Array.isArray(arr) && arr.length ? "[]" : null;
      } catch (e) {
        return null;
      }
    });
    if (out) body = out;
  } else if (/\/api\/growth\/nagato\/app\/index\/gather/.test(url)) {
    const f = scanFields(body, 1, ["newer_index_banner", "push_banner"]);
    out = splice(body, f, (k, raw) => {
      try {
        const o = JSON.parse(raw);
        return o && typeof o === "object" ? '{"valid_data":false}' : null;
      } catch (e) {
        return null;
      }
    });
    if (out) body = out;
  }
} catch (e) {
  $notify("拼多多脚本异常", String(e), "");
}

$done({ body });
