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
function renrenSearch(keyword) {
  return rrSearch(keyword).then(function(results){
    if(!results||!results.length)return null;
    var idmap=loadIdMap(), animeMap=loadAnimeIdMap();
    var animes=results.map(function(a){
      return {__local:1,source:"renren",animeId:mintAnimeId(animeMap,"renren:"+a.mediaId),cleanTitle:a.title,
        animeTitle:a.title+"("+ (a.year||"N/A") +")【"+a.type+"】from "+(markerOn?"本地·人人视频":"renren"),
        type:a.type,typeDescription:a.type,imageUrl:a.imageUrl||"",
        episodes:a.episodes.map(function(ep){return {episodeId:mintEpisodeId(idmap,"rr:"+ep.episodeId),episodeTitle:"【人人】"+ep.episodeTitle,url:ep.episodeId};})};
    });
    saveAnimeRegistry(animes);
    rrLog("搜索 "+keyword+" 命中 "+animes.length+" 部");
    return animes;
  }).catch(function(e){rrLog("搜索失败："+e.message);return null;});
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
