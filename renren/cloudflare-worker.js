/**
 * Renren Video -> DandanPlay v2 compatible API
 * Deploy as a Cloudflare Worker. No KV/D1 binding required.
 * Routes: /api/v2/search/anime, /search/episodes, /match,
 *         /bangumi/:animeId, /comment/:episodeId
 */
const SECRET = "cf65GPholnICgyw1xbrpA79XVkizOdMq";
const SEARCH_API = "https://api.cluuid.cn/search/v5/season";
const DETAIL_API = "https://api.gorafie.com/qwtv/drama/details";
const COMMENT_API = "https://static-dm.lequkeji.com/v1/produce/danmu/EPISODE/";
const MAC_UA = "人人视频 for Mac/1.0 CFNetwork/3860.600.21 Darwin/25.5.0";
const TV_UA = "okhttp/3.12.13";

function json(data, status=200) {
  return new Response(JSON.stringify(data), {status, headers:{
    "content-type":"application/json; charset=utf-8",
    "access-control-allow-origin":"*",
    "access-control-allow-methods":"GET,POST,OPTIONS",
    "access-control-allow-headers":"content-type"
  }});
}
function b64urlEncode(value) {
  const bytes = new TextEncoder().encode(String(value));
  let binary = "";
  for (let i=0;i<bytes.length;i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
}
function b64urlDecode(value) {
  const s=String(value).replace(/-/g,"+").replace(/_/g,"/");
  const padded=s+"=".repeat((4-s.length%4)%4);
  const binary=atob(padded), bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function animeId(id) { return "rra_"+b64urlEncode(id); }
function episodeId(mediaId,sid) { return "rre_"+b64urlEncode(String(mediaId)+":"+String(sid)); }
function decodeEpisode(id) {
  if(!String(id).startsWith("rre_")) throw new Error("Invalid Renren episode id");
  const pair=b64urlDecode(String(id).slice(4));
  const at=pair.indexOf(":");
  if(at<0) throw new Error("Malformed episode id");
  return {mediaId:pair.slice(0,at), sid:pair.slice(at+1)};
}
function decodeAnime(id) {
  if(!String(id).startsWith("rra_")) throw new Error("Invalid Renren anime id");
  return b64urlDecode(String(id).slice(4));
}
function clean(s) { return String(s||"").replace(/<[^>]+>/g,"").replace(/:/g,"：").trim(); }
function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{
    const r=Math.random()*16|0; return (c==="x"?r:(r&3|8)).toString(16).toUpperCase();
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

function sign(path,ts,params) {
  let text=path+"t"+ts;
  Object.keys(params).sort().forEach(k=>{text+=k+params[k];});
  return rrMd5(text+SECRET);
}
function tvHeaders(ts,params) {
  const aliid="aY"+Math.random().toString(36).slice(2).toUpperCase().padEnd(22,"A").slice(0,22);
  return {
    "clientVersion":"1.2.2","p":"Android","deviceid":"tWEtIN7JG2DTDkBBigvj6A%3D%3D",
    "token":"","aliid":aliid,"umid":"","clienttype":"android_qwtv_RRSP","pkt":"rrmj",
    "t":String(ts),"sign":sign("/qwtv/drama/details",ts,params),"isAgree":"1","et":"2",
    "Accept-Encoding":"gzip","User-Agent":TV_UA
  };
}
async function searchRaw(keyword) {
  const params={keywords:keyword,order:"match",search_after:"",size:12};
  const url=SEARCH_API+"?"+new URLSearchParams(params).toString();
  const res=await fetch(url,{headers:{
    "aliId":uuid(),"ct":"mac_rrsp","cv":"1.2.3","token":"",
    "Accept":"*/*","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":MAC_UA
  }});
  if(!res.ok) throw new Error("Renren search HTTP "+res.status);
  const data=await res.json();
  const list=data&&data.code==="0000"&&Array.isArray(data.data)?data.data:[];
  return list.slice(0,8);
}
async function detailRaw(id) {
  const params={isAgeLimit:"false",seriesId:String(id),episodeId:"",clarity:"HD",caption:"0",hevcOpen:"1"};
  const url=DETAIL_API+"?"+new URLSearchParams(params).toString();
  const ts=Date.now();
  const res=await fetch(url,{headers:tvHeaders(ts,params)});
  if(!res.ok) throw new Error("Renren detail HTTP "+res.status);
  const data=await res.json();
  if(!data||data.code!=="0000"||!data.data||!Array.isArray(data.data.episodeList)) return null;
  return data.data;
}
async function searchShows(keyword) {
  const list=await searchRaw(keyword);
  const rows=await Promise.all(list.map(async item=>{
    try {
      const detail=await detailRaw(item.id);
      if(!detail||!detail.episodeList) return null;
      const info=detail.dramaInfo||{};
      const episodes=detail.episodeList.map((ep,i)=>({
        episodeId:episodeId(item.id,ep.sid),
        episodeTitle:String(ep.title||("第"+(ep.episodeNo||i+1)+"集")),
        episodeNumber:ep.episodeNo||i+1
      })).filter(x=>x.episodeId);
      if(!episodes.length) return null;
      return {
        animeId:animeId(item.id),
        bangumiId:animeId(item.id),
        animeTitle:clean(item.title||item.name),
        aliases:[],
        type:info.dramaType==="MOVIE"?"电影":(info.dramaType==="COMIC"?"动画":(info.dramaType==="VARIETY"?"综艺":"电视剧")),
        typeDescription:info.dramaType||"电视剧",
        imageUrl:item.cover||item.cover3||"",
        episodeCount:episodes.length,
        episodes,
        _year:info.year||item.year||""
      };
    } catch(e) { return null; }
  }));
  return rows.filter(Boolean);
}
async function commentsFor(id) {
  const decoded=decodeEpisode(id);
  const res=await fetch(COMMENT_API+encodeURIComponent(decoded.sid),{
    headers:{"User-Agent":MAC_UA,"Accept":"*/*"}
  });
  if(!res.ok) throw new Error("Renren comments HTTP "+res.status);
  const data=await res.json();
  const list=Array.isArray(data)?data:(data&&Array.isArray(data.data)?data.data:[]);
  return list.map((item,i)=>{
    const parts=String(item.p||"").split(",");
    const t=parseFloat(parts[0])||0, mode=parseInt(parts[1],10)||1;
    const color=parseInt(parts[3],10)||16777215, text=String(item.d||item.content||"");
    if(!text) return null;
    return {cid:i+1,p:t.toFixed(2)+","+mode+","+color+",[renren]",m:text,t};
  }).filter(Boolean);
}
function parseFileName(name) {
  const s=String(name||"");
  const se=s.match(/[Ss](\d{1,2})[Ee](\d{1,3})/);
  const ep=s.match(/第\s*(\d{1,3})\s*[集话話]/);
  const title=s.replace(/\.[A-Za-z0-9]{2,5}$/,"")
    .replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）/g," ")
    .replace(/[Ss]\d{1,2}[Ee]\d{1,3}/g," ")
    .replace(/第\s*\d+\s*[集话話]/g," ")
    .replace(/\b(19|20)\d{2}\b/g," ")
    .replace(/1080p?|720p?|2160p?|WEB[- ]?DL|BluRay|x26[45]|H\.?26[45]/ig," ")
    .replace(/[._-]+/g," ").replace(/\s+/g," ").trim();
  return {title, episode:se?parseInt(se[2],10):(ep?parseInt(ep[1],10):1)};
}
function err(message) { return {errorCode:1,success:false,errorMessage:String(message||"Renren API error")}; }
async function handle(request) {
  if(request.method==="OPTIONS") return json({});
  const url=new URL(request.url), path=url.pathname==="/" ? "/" : url.pathname.replace(/\/+$/,"");
  if(path==="/") return json({name:"Renren Danmaku API",version:"1.0.0",api:"DandanPlay v2 compatible"});
  if(path==="/api/v2/search/anime"||path==="/api/v2/search/episodes") {
    const keyword=url.searchParams.get("anime")||url.searchParams.get("keyword")||url.searchParams.get("q")||"";
    if(!keyword) return json({errorCode:0,success:true,errorMessage:"",animes:[]});
    try {
      const rows=await searchShows(keyword);
      return json({errorCode:0,success:true,errorMessage:"",animes:path.endsWith("/anime")?rows.map(a=>({
        animeId:a.animeId,bangumiId:a.bangumiId,animeTitle:a.animeTitle,aliases:[],
        type:a.type,typeDescription:a.typeDescription,imageUrl:a.imageUrl,
        episodeCount:a.episodeCount,rating:0,isFavorited:false
      })):rows});
    } catch(e) { return json(err(e.message),502); }
  }
  if(path==="/api/v2/match"&&request.method==="POST") {
    try {
      const body=await request.json(), parsed=parseFileName(body.fileName||body.animeTitle||"");
      const keyword=parsed.title;
      if(!keyword) return json({errorCode:0,success:true,errorMessage:"",isMatched:false,matches:[]});
      const rows=await searchShows(keyword);
      if(!rows.length) return json({errorCode:0,success:true,errorMessage:"",isMatched:false,matches:[]});
      const chosen=rows[0], ep=chosen.episodes[Math.max(0,parsed.episode-1)]||chosen.episodes[0];
      if(!ep) return json({errorCode:0,success:true,errorMessage:"",isMatched:false,matches:[]});
      return json({errorCode:0,success:true,errorMessage:"",isMatched:true,matches:[{
        episodeId:ep.episodeId,animeId:chosen.animeId,animeTitle:chosen.animeTitle,
        episodeTitle:ep.episodeTitle,type:chosen.type,typeDescription:chosen.typeDescription,
        shift:0,imageUrl:chosen.imageUrl,url:""
      }]});
    } catch(e) { return json(err(e.message),502); }
  }
  const bangumi=path.match(/^\/api\/v2\/bangumi\/(.+)$/);
  if(bangumi) {
    try {
      const mediaId=decodeAnime(decodeURIComponent(bangumi[1]));
      const detail=await detailRaw(mediaId);
      if(!detail) return json({errorCode:0,success:true,errorMessage:"",bangumi:null});
      const info=detail.dramaInfo||{}, sid="rr-season-"+animeId(mediaId);
      const episodes=(detail.episodeList||[]).map((ep,i)=>({
        seasonId:sid,episodeId:episodeId(mediaId,ep.sid),
        episodeTitle:String(ep.title||("第"+(ep.episodeNo||i+1)+"集")),
        episodeNumber:String(ep.episodeNo||i+1),airDate:"",url:""
      }));
      return json({errorCode:0,success:true,errorMessage:"",bangumi:{
        animeId:animeId(mediaId),bangumiId:animeId(mediaId),
        animeTitle:clean(info.title||detail.title||""),imageUrl:info.cover||"",
        isOnAir:true,airDay:1,isFavorited:false,rating:0,
        type:info.dramaType==="MOVIE"?"电影":"电视剧",
        typeDescription:info.dramaType||"电视剧",
        seasons:[{id:sid,airDate:"",name:"Season 1",episodeCount:episodes.length}],
        episodes
      }});
    } catch(e) { return json(err(e.message),502); }
  }
  const comment=path.match(/^\/api\/v2\/comment\/(.+)$/);
  if(comment) {
    try {
      const comments=await commentsFor(decodeURIComponent(comment[1]));
      return json({errorCode:0,success:true,errorMessage:"",count:comments.length,comments});
    } catch(e) { return json(err(e.message),502); }
  }
  return json(err("Not found"),404);
}
export default { async fetch(request) { try { return await handle(request); } catch(e) { return json(err(e.message),500); } } };
