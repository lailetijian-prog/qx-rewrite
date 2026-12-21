// 联通精简 v1 (QX) - 隐藏首页/我的页营销模块
console.log("[unicom-hide] v1");
var url = $request.url;
var body = $response.body;
try {
  var o = JSON.parse(body);
  var d = o.data;
  function has(s){ return url.indexOf(s) !== -1; }
  if (has("searchScrollWord")) {
    Object.keys(o).forEach(function(k){ if(k!=="code"&&k!=="message") o[k]=[]; });
  } else if (has("queryIndexCfig")) {
    if(d){ d.indexHeadTabOpenFlag=false; d.indexSelectedTabOpenFlag=false; d.kaiPingShowFlag=0;
      d.signUrl=""; d.signImg=""; d.signedImg=""; d.signDiffImg="";
      d.blackBarOpenFlag=false; d.esimIphoneTitle=""; d.esimIphoneJumpUrl="";
      d.esimPadTitle=""; d.esimPadJumpUrl=""; d.esimPadSwitchFlag="0"; }
  } else if (has("query517Active")) {
    if(d){ d.carouselFlag=false; d.central=[]; }
  } else if (has("queryIndexExclusiveOffers")) {
    if(d){ d.title=""; d.viceTitle=""; d.broadbandContent=""; }
  } else if (has("getServiceHomeMarketingBits")) {
    if(d){ d.hiddenTop=true; d.hiddenBottom=true; d.topList=[]; d.bottomList=[]; }
  } else if (has("serviceReminder") || has("queryBroadbandRenewalData") ||
             has("newFirstPage") || has("querySmartServicekhd") ||
             has("aggregateFloorData") || has("precisionKeyAndActivity")) {
    o.data = {};
  } else if (has("brandFloor") || has("methodType=topAdGet")) {
    o.data = [];
  } else if (has("queryIndexWaterfall")) {
    if(d) d.scoreSwitch=false;
  } else if (has("queryPushMessage")) {
    if(d && d.respBody) d.respBody.announcementData=[];
  } else if (has("queryNewHomePageidShowData")) {
    if(Array.isArray(d)) d.forEach(function(p){
      if(Array.isArray(p.pageContent))
        p.pageContent = p.pageContent.filter(function(m){ return m.name==="金刚区模块"; });
    });
  } else if (has("queryOMO")) {
    if(d){ d.omoOpenFlag=0; d.omoCarousel=0; d.queryOMOHotRecommendDataFlag=false; }
  } else if (has("homefusion/fuInter")) {
    if(o["HomeFusion.backGroundQuery"]) o["HomeFusion.backGroundQuery"].result=[];
    if(o["HomeFusion.fuchuangAdv_A8"]) o["HomeFusion.fuchuangAdv_A8"].advCntList=[];
  } else if (has("myWallet")) {
    if(d){ d.payShowFlag=false; d.firstPlace={}; d.secendPlace={}; d.thirdPlace={}; d.fourPlace={}; }
  } else if (has("myPoints")) {
    if(d){ d.myPointsShowFlag=false; d.goodsList=[]; d.availablescore=0; }
  } else if (has("myColorfulRingtone")) {
    if(d){ d.goodsList=[]; d.showFlag=false; }
  } else if (has("myRecommend")) {
    if(d) d.myRecommendShowFlag=false;
  } else if (has("copywritingAdvertisement")) {
    if(d) d.pageList=[];
  } else if (has("aggregateFloorConfig")) {
    if(d){ d.moduleFlag=false; d.moduleConfigFlag=false; }
  } else if (has("newUserInfo")) {
    if(d){ d.myPackageConfiguration={}; d.userInfoData={}; d.contractBuriedPointVO={}; }
  } else if (has("getDeviceInfo")) {
    if(d){ d.showRedDotFlag="0"; d.rightData=[];
      if(d.leftData) d.leftData.deviceMarketShow=false; }
  } else if (has("getClientNoticeProIds")) {
    if(d){ d.ids=[]; d.count=0; }
  }
  body = JSON.stringify(o);
} catch(e) { console.log("[unicom-hide] parse fail"); }
$done({body: body});
