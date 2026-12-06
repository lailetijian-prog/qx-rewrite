/* 人人视频弹幕源 · Quantumult X 适配模块
 * 搜索：Mac season API；详情：TV drama API；弹幕：Mac static-dm API。
 * 只使用文本 JSON 接口，避免 QX $task.fetch 二进制限制。
 */
function rrLog(s) { console.log("[人人视频] " + s); }
function rrRequest(url, headers, timeout) {
  return new Promise(function(resolve, reject) {
    $httpClient.get({url:url, headers:headers || {}, timeout:timeout || 8000, node:"DIRECT", policy:"DIRECT"}, function(err, resp, body) {
      if (err) { reject(new Error(String(err))); return; }
      var data = null;
      try { data = JSON.parse(body || "null"); } catch(e) {}
      resolve({status:resp && resp.status ? resp.status : 0, data:data, body:body || ""});
    });
  });
}
function rrMd5(str) {
  function add(x,y){var l=(x&65535)+(y&65535),m=(x>>>16)+(y>>>16)+(l>>>16);return(m<<16)|(l&65535);}
  function rol(x,c){return(x<<c)|(x>>>(32-c));}
  function cmn(q,a,b,x,s,t){return add(rol(add(add(a,q),add(x,t)),s),b);}
  function ff(a,b,c,d,x,s,t){return cmn((b&c)|((~b)&d),a,b,x,s,t);}
  function gg(a,b,c,d,x,s,t){return cmn((b&d)|(c&(~d)),a,b,x,s,t);}
  function hh(a,b,c,d,x,s,t){return cmn(b^c^d,a,b,x,s,t);}
  function ii(a,b,c,d,x,s,t){return cmn(c^(b|(~d)),a,b,x,s,t);}
  var msg=unescape(encodeURIComponent(String(str))), words=[], n=msg.length;
  for(var i=0;i<n;i++) words[i>>2]=(words[i>>2]||0)|(msg.charCodeAt(i)<<((i%4)*8));
  words[n>>2]=(words[n>>2]||0)|(0x80<<((n%4)*8));
  words[(((n+8)>>>6)<<4)+14]=n*8;
  var a=1732584193,b=-271733879,c=-1732584194,d=271733878;
  for(var j=0;j<words.length;j+=16){
    var A=a,B=b,C=c,D=d,x=words;
    a=ff(a,b,c,d,x[j+0]||0,7,-680876936);d=ff(d,a,b,c,x[j+1]||0,12,-389564586);c=ff(c,d,a,b,x[j+2]||0,17,606105819);b=ff(b,c,d,a,x[j+3]||0,22,-1044525330);
    a=ff(a,b,c,d,x[j+4]||0,7,-176418897);d=ff(d,a,b,c,x[j+5]||0,12,1200080426);c=ff(c,d,a,b,x[j+6]||0,17,-1473231341);b=ff(b,c,d,a,x[j+7]||0,22,-45705983);
    a=ff(a,b,c,d,x[j+8]||0,7,1770035416);d=ff(d,a,b,c,x[j+9]||0,12,-1958414417);c=ff(c,d,a,b,x[j+10]||0,17,-42063);b=ff(b,c,d,a,x[j+11]||0,22,-1990404162);
    a=ff(a,b,c,d,x[j+12]||0,7,1804603682);d=ff(d,a,b,c,x[j+13]||0,12,-40341101);c=ff(c,d,a,b,x[j+14]||0,17,-1502002290);b=ff(b,c,d,a,x[j+15]||0,22,1236535329);
    a=gg(a,b,c,d,x[j+1]||0,5,-165796510);d=gg(d,a,b,c,x[j+6]||0,9,-1069501632);c=gg(c,d,a,b,x[j+11]||0,14,643717713);b=gg(b,c,d,a,x[j+0]||0,20,-373897302);
    a=gg(a,b,c,d,x[j+5]||0,5,-701558691);d=gg(d,a,b,c,x[j+10]||0,9,38016083);c=gg(c,d,a,b,x[j+15]||0,14,-660478335);b=gg(b,c,d,a,x[j+4]||0,20,-405537848);
    a=gg(a,b,c,d,x[j+9]||0,5,568446438);d=gg(d,a,b,c,x[j+14]||0,9,-1019803690);c=gg(c,d,a,b,x[j+3]||0,14,-187363961);b=gg(b,c,d,a,x[j+8]||0,20,1163531501);
    a=gg(a,b,c,d,x[j+13]||0,5,-1444681467);d=gg(d,a,b,c,x[j+2]||0,9,-51403784);c=gg(c,d,a,b,x[j+7]||0,14,1735328473);b=gg(b,c,d,a,x[j+12]||0,20,-1926607734);
    a=hh(a,b,c,d,x[j+5]||0,4,-378558);d=hh(d,a,b,c,x[j+8]||0,11,-2022574463);c=hh(c,d,a,b,x[j+11]||0,16,1839030562);b=hh(b,c,d,a,x[j+14]||0,23,-35309556);
    a=hh(a,b,c,d,x[j+1]||0,4,-1530992060);d=hh(d,a,b,c,x[j+4]||0,11,1272893353);c=hh(c,d,a,b,x[j+7]||0,16,-155497632);b=hh(b,c,d,a,x[j+10]||0,23,-1094730640);
    a=hh(a,b,c,d,x[j+13]||0,4,681279174);d=hh(d,a,b,c,x[j+0]||0,11,-358537222);c=hh(c,d,a,b,x[j+3]||0,16,-722521979);b=hh(b,c,d,a,x[j+6]||0,23,76029189);
    a=hh(a,b,c,d,x[j+9]||0,4,-640364487);d=hh(d,a,b,c,x[j+12]||0,11,-421815835);c=hh(c,d,a,b,x[j+15]||0,16,530742520);b=hh(b,c,d,a,x[j+2]||0,23,-995338651);
    a=ii(a,b,c,d,x[j+0]||0,6,-198630844);d=ii(d,a,b,c,x[j+7]||0,10,1126891415);c=ii(c,d,a,b,x[j+14]||0,15,-1416354905);b=ii(b,c,d,a,x[j+5]||0,21,-57434055);
    a=ii(a,b,c,d,x[j+12]||0,6,1700485571);d=ii(d,a,b,c,x[j+3]||0,10,-1894986606);c=ii(c,d,a,b,x[j+10]||0,15,-1051523);b=ii(b,c,d,a,x[j+1]||0,21,-2054922799);
    a=ii(a,b,c,d,x[j+8]||0,6,1873313359);d=ii(d,a,b,c,x[j+15]||0,10,-30611744);c=ii(c,d,a,b,x[j+6]||0,15,-1560198380);b=ii(b,c,d,a,x[j+13]||0,21,1309151649);
    a=ii(a,b,c,d,x[j+4]||0,6,-145523070);d=ii(d,a,b,c,x[j+11]||0,10,-1120210379);c=ii(c,d,a,b,x[j+2]||0,15,718787259);b=ii(b,c,d,a,x[j+9]||0,21,-343485551);
    a=add(a,A);b=add(b,B);c=add(c,C);d=add(d,D);
  }
  function hex(v){var s="";for(var i=0;i<4;i++)s+=("0"+((v>>>(i*8))&255).toString(16)).slice(-2);return s;}
  return hex(a)+hex(b)+hex(c)+hex(d);
}
function rrSign(path, ts, params) {
  var text=path+"t"+ts;
  Object.keys(params).sort().forEach(function(k){text+=k+params[k];});
  return rrMd5(text+"cf65GPholnICgyw1xbrpA79XVkizOdMq");
}
function rrTvHeaders(ts, sign, aliid) {
  return {"clientVersion":"1.2.2","p":"Android","deviceid":"tWEtIN7JG2DTDkBBigvj6A%3D%3D","token":"","aliid":aliid,"umid":"","clienttype":"android_qwtv_RRSP","pkt":"rrmj","t":String(ts),"sign":sign,"isAgree":"1","et":"2","Accept-Encoding":"gzip","User-Agent":"okhttp/3.12.13"};
}
function rrUuid(){return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0,v=c==="x"?r:(r&3|8);return v.toString(16).toUpperCase();});}
function rrClean(s){return String(s||"").replace(/<[^>]+>/g,"").replace(/:/g,"：").trim();}
function rrGetDetail(seriesId) {
  var path="/qwtv/drama/details", ts=Date.now();
  var params={isAgeLimit:"false",seriesId:String(seriesId),episodeId:"",clarity:"HD",caption:"0",hevcOpen:"1"};
  var query=Object.keys(params).map(function(k){return k+"="+encodeURIComponent(params[k]);}).join("&");
  var url="https://api.gorafie.com"+path+"?"+query;
  return rrRequest(url,rrTvHeaders(ts,rrSign(path,ts,params), "aY"+Math.random().toString(36).slice(2).toUpperCase().padEnd(22,"A").slice(0,22)),6000).then(function(r){
    if(!r.data||r.data.code!=="0000"||!r.data.data||!Array.isArray(r.data.data.episodeList))return null;
    return r.data.data;
  });
}
function rrSearch(keyword) {
  var params={keywords:keyword,order:"match",search_after:"",size:12};
  var query=Object.keys(params).map(function(k){return k+"="+encodeURIComponent(params[k]);}).join("&");
  var url="https://api.cluuid.cn/search/v5/season?"+query;
  var headers={"aliId":rrUuid(),"ct":"mac_rrsp","cv":"1.2.3","token":"","Accept":"*/*","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":"人人视频 for Mac/1.0 CFNetwork/3860.600.21 Darwin/25.5.0"};
  return rrRequest(url,headers,6000).then(function(r){
    var list=r.data&&r.data.code==="0000"&&Array.isArray(r.data.data)?r.data.data:[];
    return Promise.all(list.slice(0,8).map(function(item){
      return rrGetDetail(item.id).then(function(detail){
        if(!detail||!detail.episodeList||!detail.episodeList.length)return null;
        var info=detail.dramaInfo||{}, episodes=[];
        detail.episodeList.forEach(function(ep,i){
          var sid=String(ep.sid||"").trim();if(!sid)return;
          episodes.push({episodeId:String(item.id)+"-"+sid,episodeTitle:String(ep.title||("第"+(ep.episodeNo||i+1)+"集")),episodeIndex:ep.episodeNo||i+1});
        });
        if(!episodes.length)return null;
        return {mediaId:String(item.id),title:rrClean(item.title||item.name),year:info.year||item.year||"",type:info.dramaType==="MOVIE"?"电影":(info.dramaType==="COMIC"?"动画":(info.dramaType==="VARIETY"?"综艺":"电视剧")),imageUrl:item.cover||item.cover3||"",episodes:episodes};
      }).catch(function(){return null;});
    }));
  }).then(function(rows){return rows.filter(Boolean);});
}
function renrenGetComments(episodeId) {
  var real=String(episodeId).split("-").pop();
  var url="https://static-dm.lequkeji.com/v1/produce/danmu/EPISODE/"+encodeURIComponent(real);
  return rrRequest(url,{"User-Agent":"人人视频 for Mac/1.0 CFNetwork/3860.600.21 Darwin/25.5.0","Accept":"*/*"},8000).then(function(r){
    var list=Array.isArray(r.data)?r.data:(r.data&&Array.isArray(r.data.data)?r.data.data:[]);
    return list.map(function(item){
      var parts=String(item.p||"").split(","), t=parseFloat(parts[0])||0;
      var mode=parseInt(parts[1],10)||1, color=parseInt(parts[3],10)||16777215;
      var text=String(item.d||item.content||"");
      if(!text)return null;
      return {p:t.toFixed(2)+","+mode+","+color+",[renren]",m:text,t:t};
    }).filter(Boolean);
  });
}

/* Quantumult X standalone entry */
var $httpClient = {
  get: function(options, callback) {
    var policy = String((options && (options.policy || options.node)) || "DIRECT").toLowerCase();
    if (policy === "direct") policy = "direct";
    $task.fetch({
      url: options.url,
      method: "GET",
      headers: options.headers || {},
      timeout: (options.timeout || 8000) * 1000,
      opts: { policy: policy }
    }).then(function(resp) {
      callback(null, {status: resp.statusCode, headers: resp.headers || {}}, resp.body || "");
    }).catch(function(err) { callback(String(err && err.message || err), null, null); });
  }
};
function rrPrefRead(k) { try { return $prefs.valueForKey(k); } catch(e) { return null; } }
function rrPrefWrite(v,k) { try { return $prefs.setValueForKey(String(v),k); } catch(e) { return false; } }
function rrLoad(k) { try { return JSON.parse(rrPrefRead(k) || "{}"); } catch(e) { return {}; } }
function rrSave(k,v) { rrPrefWrite(JSON.stringify(v),k); }
function rrHash(s) {
  var h=2166136261, t=String(s);
  for(var i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); }
  return (Math.abs(h) % 1800000000) + 100000000;
}
function rrIdFor(map,key) {
  for(var k in map) if(map[k]===key) return Number(k);
  var id=rrHash(key);
  while(map[String(id)] && map[String(id)]!==key) id = id>=1899999999 ? 100000000 : id+1;
  map[String(id)]=key;
  return id;
}
function rrDone(obj) {
  $done({status:"HTTP/1.1 200 OK",headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"},body:JSON.stringify(obj)});
}
function rrPass() { $done({}); }
function rrGetMap() { return rrLoad("qx_renren_danmu_idmap_v1"); }
function rrPutMap(m) { rrSave("qx_renren_danmu_idmap_v1",m); }
function rrGetRegistry() { return rrLoad("qx_renren_danmu_registry_v1"); }
function rrPutRegistry(m) { rrSave("qx_renren_danmu_registry_v1",m); }
function rrSearchMapped(keyword) {
  return rrSearch(keyword).then(function(rows) {
    var idmap=rrGetMap(), registry=rrGetRegistry();
    var animes=(rows||[]).map(function(a) {
      var animeId=rrIdFor(idmap,"anime:"+a.mediaId);
      var eps=(a.episodes||[]).map(function(ep) {
        var eid=rrIdFor(idmap,"episode:"+ep.episodeId);
        return {episodeId:eid,episodeTitle:ep.episodeTitle,url:""};
      });
      var out={animeId:animeId,bangumiId:String(animeId),animeTitle:a.title+" ("+(a.year||"N/A")+")【"+a.type+"】from 人人视频",aliases:[],type:a.type,typeDescription:a.type,imageUrl:a.imageUrl||"",episodes:eps};
      registry[String(animeId)]=out;
      return out;
    });
    rrPutMap(idmap); rrPutRegistry(registry);
    rrLog("映射后搜索结果 "+animes.length+" 部");
    return animes;
  });
}
function rrParseKeyword() {
  var u=String(($request&&$request.url)||"");
  var m=u.match(/[?&](?:anime|keyword)=([^&]*)/);
  if(!m)return "";
  try{return decodeURIComponent(m[1].replace(/\+/g,"%20"));}catch(e){return m[1];}
}
function rrFindAnimeTitle(s) {
  return String(s||"").replace(/\.[A-Za-z0-9]{2,5}$/,"")
    .replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）/g," ")
    .replace(/[Ss](\d{1,2})[Ee](\d{1,3})/g," ")
    .replace(/第\s*\d+\s*[集话話]/g," ")
    .replace(/\b(19|20)\d{2}\b/g," ")
    .replace(/1080p?|720p?|2160p?|WEB[- ]?DL|BluRay|x26[45]|H\.?26[45]/ig," ")
    .replace(/[._-]+/g," ").replace(/\s+/g," ").trim();
}
function rrMatchBody() {
  var body={}; try{body=JSON.parse(($request&&$request.body)||"{}");}catch(e){}
  var raw=body.fileName||body.animeTitle||body.filePath||"";
  var name=String(raw), season=1, episode=0, m=name.match(/[Ss](\d{1,2})[Ee](\d{1,3})/);
  if(m){season=parseInt(m[1],10)||1;episode=parseInt(m[2],10)||0;}
  else {m=name.match(/第\s*(\d{1,3})\s*[集话話]/);if(m)episode=parseInt(m[1],10)||0;}
  var title=rrFindAnimeTitle(name);
  if(!title){rrPass();return;}
  rrSearchMapped(title).then(function(rows){
    if(!rows.length){rrPass();return;}
    var chosen=rows[0], best=0;
    rows.forEach(function(a){var x=String(a.animeTitle).toLowerCase(),q=title.toLowerCase();var score=(x.indexOf(q)>=0?3:0)+(q.indexOf(x)>=0?1:0);if(score>best){best=score;chosen=a;}});
    var ep=(chosen.episodes||[])[Math.max(0,episode-1)] || (chosen.episodes||[])[0];
    if(!ep){rrPass();return;}
    rrDone({errorCode:0,success:true,errorMessage:"",isMatched:true,matches:[{episodeId:ep.episodeId,animeId:chosen.animeId,animeTitle:chosen.animeTitle,episodeTitle:ep.episodeTitle,type:chosen.type,typeDescription:chosen.typeDescription,shift:0,imageUrl:chosen.imageUrl||"",url:""}]});
  }).catch(function(e){rrLog("自动匹配失败 "+e.message);rrPass();});
}
(function main(){
  var url=String(($request&&$request.url)||"");
  var base="https://api.dandanplay.net";
  if(url.indexOf(base+"/api/v2/")!==0){rrPass();return;}
  var rest=url.slice(base.length);
  if(/^\/api\/v2\/search\/(episodes|anime)/.test(rest)){
    var kw=rrParseKeyword();
    if(!kw){rrPass();return;}
    rrSearchMapped(kw).then(function(rows){
      if(!rows.length){rrPass();return;}
      var light=/\/search\/anime/.test(rest);
      var animes=light?rows.map(function(a){return {animeId:a.animeId,bangumiId:String(a.animeId),animeTitle:a.animeTitle,aliases:[],type:a.type,typeDescription:a.typeDescription,imageUrl:a.imageUrl,episodeCount:a.episodes.length,rating:0,isFavorited:false};}):rows;
      rrDone({errorCode:0,success:true,errorMessage:"",animes:animes});
    }).catch(function(e){rrLog("搜索异常 "+e.message);rrPass();});
    return;
  }
  var bm=rest.match(/^\/api\/v2\/bangumi\/(\d+)/);
  if(bm){
    var reg=rrGetRegistry()[bm[1]];
    if(!reg){rrPass();return;}
    var sid="rr-season-"+bm[1];
    rrDone({errorCode:0,success:true,errorMessage:"",bangumi:{animeId:Number(bm[1]),bangumiId:bm[1],animeTitle:reg.animeTitle,imageUrl:reg.imageUrl||"",isOnAir:true,airDay:1,isFavorited:false,rating:0,type:reg.type,typeDescription:reg.typeDescription,seasons:[{id:sid,airDate:"",name:"Season 1",episodeCount:reg.episodes.length}],episodes:reg.episodes.map(function(ep,i){return {seasonId:sid,episodeId:ep.episodeId,episodeTitle:ep.episodeTitle,episodeNumber:String(i+1),airDate:"",url:""};})}});
    return;
  }
  var cm=rest.match(/^\/api\/v2\/comment\/(\d+)/);
  if(cm){
    var map=rrGetMap(), key=map[cm[1]];
    if(!key||key.indexOf("episode:")!==0){rrPass();return;}
    var real=key.slice(8);
    renrenGetComments(real).then(function(list){
      var comments=(list||[]).map(function(c,i){var p=String(c.p||"").split(",");return {cid:i+1,p:(parseFloat(p[0])||0).toFixed(2)+","+(p[1]||"1")+","+(p[2]||"16777215")+","+(p[3]||"[renren]"),m:c.m,t:parseFloat(p[0])||0};});
      rrLog("弹幕返回 "+comments.length+" 条");
      rrDone({errorCode:0,success:true,errorMessage:"",count:comments.length,comments:comments});
    }).catch(function(e){rrLog("弹幕请求失败 "+e.message);rrPass();});
    return;
  }
  if(/^\/api\/v2\/match(?:\?|$)/.test(rest)){rrMatchBody();return;}
  rrPass();
})();
