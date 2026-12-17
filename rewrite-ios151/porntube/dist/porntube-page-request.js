/* porntube-page-request.js - in-page player setting, writes QX prefs */
(function(){
  try{
    var url=($request&&$request.url)||"";
    var q={};var m=url.split("?")[1]||"";
    m.split("&").forEach(function(p){var i=p.indexOf("=");if(i>0)q[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});
    function set(k,v){try{if(typeof $prefs!=="undefined")$prefs.setValueForKey(v,k)}catch(e){}try{if(typeof $persistentStore!=="undefined")$persistentStore.write(v,k)}catch(e){}}
    if(q.player!==undefined)set("porntube_player_select",q.player);
    if(q.scheme!==undefined)set("porntube_custom_scheme",q.scheme);
    if(q.jump!==undefined)set("porntube_player_jump",q.jump);
    console.log("[porntube] player setting saved: "+JSON.stringify(q));
    $done({status:"HTTP/1.1 200 OK",headers:{"Content-Type":"application/json"},body:JSON.stringify({ok:true,player:q.player||"",jump:q.jump||""})});
  }catch(e){$done({status:"HTTP/1.1 200 OK",headers:{"Content-Type":"application/json"},body:"{\"ok\":false}"})}
})();
