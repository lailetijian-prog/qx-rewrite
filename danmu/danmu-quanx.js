// danmu-quanx bootstrap: loads parts then runs full adapted script
(async function () {
  var base = "https://raw.githubusercontent.com/lailetijian-prog/qx-rewrite/main/danmu/parts/";
  var codes = [];
  try {
    for (var i = 0; i < 3; i++) {
      var resp = await $task.fetch({ url: base + "p" + i + ".js.txt" });
      if (!resp || resp.statusCode !== 200) {
        console.log("[本地弹幕] 加载分片失败 " + i + " status=" + (resp && resp.statusCode));
        $done({});
        return;
      }
      codes.push(resp.body || "");
    }
    eval(codes.join(""));
  } catch (e) {
    console.log("[本地弹幕] 执行失败: " + (e && e.message ? e.message : e));
    $done({});
  }
})();
