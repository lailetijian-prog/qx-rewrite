/*
B站每日签到硬币版 v2（改自 ClydeTime/MartinsKing BiliBiliDailyBonus V1.5）
只保留：cookie捕获（旧版 bilibiliCoins 方式：m/api/www 任意请求）+ 登录状态/硬币查询 + 银瓜子转硬币
去掉：观看/分享/投币/大会员积分/B币券/充电
QX：导入 bili-coin-only.conf，打开B站App任意页面或Safari登录m.bilibili.com刷新抓cookie，再开每日任务
*/

const format = (ts, fmt = 'yyyy-MM-dd HH:mm:ss') => {
	return $.time(fmt, ts)
}

const check = key =>
	!config.hasOwnProperty(key) ||
	!config[key].hasOwnProperty("time") ||
	!(config[key]["num"] > 0) ||
	format(new Date().toDateString()) > config[key].time

const string2object = cookie => {
	let obj = {}
	let arr = cookie.split("; ")
	arr.forEach(function (val) {
		let i = val.indexOf("=")
		if (i > 0) obj[val.slice(0, i).trim()] = val.slice(i + 1)
	})
	return obj
}

const isNotComplete = exec_times => 
	config.user.num === 0 ||
	config.watch.num === 0 ||
	config.share.num === 0 ||
	(config.coins.num < exec_times * 10 && Math.floor(config.user.money) > 5)

const generateSign = body => md5(
	$.queryStr(Object.fromEntries(new Map(Array.from(Object.entries(body)).sort()))) 
	+ 'c2ed53a74eeefe3cf99fbd01d8c9c375'
)

const persistentStore = config => {
	const PStoreConfig = $.getItem($.name + "_daily_bonus", {})
	const isCookieValid = PStoreConfig.cookie?.bili_jct === config.cookie.bili_jct && PStoreConfig.cookie?.SESSDATA === config.cookie.SESSDATA
	const isSameUser = PStoreConfig.cookie?.DedeUserID === config.cookie.DedeUserID
	if (PStoreConfig.cookie && !isCookieValid) {
		!isSameUser && (config = PStoreConfig?.Settings ? {...config, Settings: PStoreConfig.Settings} : config)
		config.FirstInsert = false
	} else if (PStoreConfig.cookie) {
		return $.log("- cookie未失效,无需更新")
	} else {
		config.FirstInsert = true
	}
	const isFirstInsert = config.FirstInsert
	delete config.FirstInsert
	const successMessage = $.setItem($.name + "_daily_bonus", $.toStr(config))
		? "🎉cookie存储成功"
		: "🤒cookie存储失败"
	$.msg($.name, isFirstInsert ? "首次获取cookie" : "检测到cookie已更新", successMessage)
	$.log($.name + ": " +`${isFirstInsert ? "首次获取cookie" : "检测到cookie已更新"}`)
	$.log(successMessage)
}

const $ = new Env("bilibili")
const startTime = format()
let cards = []
let config = $.getItem($.name + "_daily_bonus", {});
[['cookie'], ['user'], ['watch'], ['share'], ['coins']].forEach(key => !config[key] && (config[key] = {})) //init config

const baseHeaders = {
	'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4_1 like Mac OS X) AppleWebKit/621.1.15.10.7 (KHTML, like Gecko) Mobile/22E252 BiliApp/84400100 os/ios model/iPhone 16 Pro Max mobi_app/iphone build/84400100 osVer/18.3 network/2 channel/AppStore c_locale/zh-Hans_CN s_locale/zh-Hans_CN disable_rcmd/0',
	'cookie': config.cookieStr
}

!(async () => {
	if ("object" === typeof $response) {
		if(!config.matchTime || (Date.now() - config.matchTime) > 10000) {
			config.matchTime = Date.now()
			$.setItem($.name + "_daily_bonus", $.toStr(config))
		} else {
			if ((Date.now() - config.matchTime) < 10000) return $.log("- Blocked: interval <10s")
		}
		$.log("- 正在获取cookie, 请稍后")
		await getCookie()
	} else if ("object" === typeof $request) {
		// 旧版 bilibiliCoins 抓取：m/api/www 任意请求头 Cookie，须含 DedeUserID+SESSDATA
		let Cookie = $request.headers.cookie || $request.headers.Cookie || ""
		if (/DedeUserID=\d+/.test(Cookie) && /SESSDATA=/.test(Cookie)) {
			config.cookie = string2object(Cookie)
			config.cookieStr = Cookie
			$.setItem("cookie_bilibili", Cookie) // 与旧版共用存储键
			persistentStore(config)
		} else {
			$.log("- 未发现有效cookie信息，跳过")
		}
	} else {
		await signBiliBili()
	}
})()
	.catch((e) => $.logErr(e))
	.finally(() => $.done())

async function getCookie() {
	const qrCode = await getQrcode()
	if (qrCode === "0") return $.msg($.name, "- 获取二维码失败！")
	await $.wait(10000)
	await waitConfirmLoop(0, await loginConfirm(qrCode), qrCode)
}


async function signBiliBili() {
	$.log("B站签到硬币版 v2")
	if (!config.cookieStr) { // 回退旧版存储键 cookie_bilibili
		const old = $.getItem("cookie_bilibili", "")
		if (old && /SESSDATA=/.test(old)) { config.cookieStr = old; config.cookie = string2object(old); baseHeaders.cookie = old; $.log("- 使用旧版cookie_bilibili") }
	}
	if (config.cookie && await me()) {
		const before = Math.floor(config.user.money)
		await queryStatus()
		// 每日登录经验：仅访问首页触发服务端登录结算，不调用观看心跳、不播放视频
		if (config.user.num === 0) {
			await triggerDailyLogin()
			await $.wait(2500)
			await queryStatus()
		}
		await silver2coin()
		await me()
		const after = Math.floor(config.user.money)
		$.msg(`${$.name} [${config.user.uname}]`, after>before?`✅硬币 +${after-before}`:"今日登录已记录", `硬币: ${before} → ${after}\n登录任务: ${config.user.num?"已完成":"未完成"}`)
	} else {
		$.msg(`${$.name} 任务失败`, `📅 ${startTime}`, "🤒请更新cookie（开B站App或登录m.bilibili.com抓取）")
	}
}

// 仅触发每日登录结算：访问B站首页；不模拟播放、不发送观看heartbeat
async function triggerDailyLogin() {
	$.log("#### 尝试触发每日登录结算（不观看视频）")
	const myRequest = {
		url: "https://www.bilibili.com/",
		headers: {
			...baseHeaders,
			"referer": "https://www.bilibili.com/",
			"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
		}
	}
	try {
		const response = await $.fetch(myRequest)
		if (response.ok) {
			$.log("- B站首页访问成功（HTTP " + response.status + "），等待登录经验结算")
		} else {
			$.log("- B站首页访问失败（HTTP " + response.status + "）")
		}
	} catch (e) {
		$.log("- B站首页请求异常")
		$.logErr(e)
	}
}

async function waitConfirmLoop(times, login_confirm, qrCode) {
	if (times >= 3) return $.msg("- 扫码确认失败！")
	if (login_confirm) return
	await $.wait(5000)
	await waitConfirmLoop(++times, await loginConfirm(qrCode), qrCode)
}

async function getQrcode() {
	const body = {
		appkey: "27eb53fc9058f8c3",
		local_id: 0,
		ts: $.getTimestamp(),
		mobi_app: 'iphone'
	}
	body.sign = generateSign(body)
	const myRequest = {
		url: "https://passport.bilibili.com/x/passport-tv-login/qrcode/auth_code",
		headers: {
			"Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
		},
		body: $.queryStr(body)
	}
	return await $.fetch(myRequest).then(response => {
		try {
			const body = $.toObj(response.body)
			if (body.code === 0 && body.message === "OK") {
				let media_url = `https://tool.lu/qrcode/basic.html?text=https://passport.bilibili.com/x/passport-tv-login/h5/qrcode/auth?auth_code=${body.data.auth_code}&mobi_app=iphone`
				$.msg($.name + "扫码", "使用客户端扫描二维码", "请20s内完成扫码,长按推送放大二维码或点击推送跳转网页获取二维码", { 'open-url': media_url, 'media-url': media_url })
				$.log("二维码已生成，如在通知中获取图片失败，请20s内使用浏览器打开以下地址\n" + `${media_url}`)
				return body.data.auth_code
			} else {
				$.log("- 生成Qrcode失败")
				return "0"
			}
		} catch (e) {
			$.logErr(e, response)
		}
	})
}

async function loginConfirm(auth_code) {
	const body = {
		appkey: "27eb53fc9058f8c3",
		auth_code,
		local_id: 0,
		ts: $.getTimestamp()
	}
	body.sign = generateSign(body)
	const myRequest = {
		url: "https://passport.bilibili.com/x/passport-tv-login/qrcode/poll",
		headers: {
			"Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
		},
		body: $.queryStr(body)
	}
	return await $.fetch(myRequest).then(response => {
		try {
			const body = $.toObj(response.body)
			if (body.code === 0 && body.message === "OK") {
				$.log("- 确认登录成功")
				const cookieStr = body.data.cookie_info.cookies.map(c => `${c.name}=${c.value}`).join('; ');
				[config.cookieStr, config.cookie, config.key] = [cookieStr, string2object(cookieStr), body.data.access_token];
				persistentStore(config)
			}
			switch (body.code) {
				case 0:
					$.msg("- 扫码确认成功！")
					return true
				case 86038:
					$.msg("- 二维码已失效")
					return false
				case 86039:
					$.msg("- 二维码尚未确认")
					return false
				case 86090:
					$.msg("- 二维码已扫码未确认")
					return false
				default:
					return false
			}
		} catch (e) {
			$.logErr(e, response)
		}
	})
}


async function silver2coin() {
	$.log("#### 银瓜子兑换硬币任务")
	const body = {
		csrf: config.cookie.bili_jct,
		csrf_token: config.cookie.bili_jct
	}
	const myRequest = {
		url: "https://api.live.bilibili.com/xlive/revenue/v1/wallet/silver2coin",
		headers: {
			'cookie': config.cookieStr
		},
		body: $.queryStr(body)
	}
	await $.fetch(myRequest).then(response => {
		try {
			const body = $.toObj(response.body)
			// 兑换成功
			if (body && body.code === 0) {
				$.log(`- 成功兑换: ${body.data.coin}个硬币`)
				$.log(`当前银瓜子: ${body.data.silver} , 当前金瓜子: ${body.data.gold}`)
			}
			// 兑换中止（重复兑换&银瓜子不足）
			else if (body && body.code === 403) {
				$.log("- 未成功兑换")
				$.log(`- 原因: ${body.message}`)
			}
			// 兑换失败
			else {
				let subTitle = "- 兑换失败"
				let detail = `- 原因: ${body.message}`
				$.log(subTitle)
				$.log(detail)
			}
		} catch (e) {
			$.logErr(e, response)
		}
	})
}

async function me() {
	$.log("#### 用户信息")
	const myRequest = {
		url: 'https://api.bilibili.com/x/web-interface/nav',
		headers: {
			...baseHeaders
		}
	}
	return await $.fetch(myRequest).then(response => {
		try {
			const body = $.toObj(response.body)
			if (body?.code) {
				$.log("- ❌❌获取用户信息失败(请更新cookie)")
				$.setItem($.name + "_daily_bonus", (config = config?.Settings && Object.keys(config.Settings).length ? { Settings: config.Settings } : null) && $.toStr(config))//清空cookie但保留boxjs设置
				$.setItem("cookie_bilibili", "")
				return false
			} else {
				$.log("- 🎉cookie有效任务即将开始🎉")
				config.user = body?.data
				config.user.num = check("user") ? 1 : (config.user.num || 0) + 1
				$.setItem($.name + "_daily_bonus", $.toStr(config))

				config.user.mext_exp = config.user.level_info.next_exp - config.user.level_info.current_exp
				config.user.next_day = Math.ceil(config.user.mext_exp / 15)
				config.user.v6_exp = 28800 - config.user.level_info.current_exp
				config.user.v6_day = Math.ceil(config.user.v6_exp / 15)

				if (config.user.vipStatus === 1) {
					$.log("- 💖尊贵的" + config.user.vip_label.text + "用户💖")
					$.log("- 您的大会员过期时间为：" + format(config.user.vipDueDate, 'yyyy-MM-dd') + "日")
				}
				$.log("- 用户名称: " + config.user.uname)
				$.log("- 用户ID: " + config.user.mid)
				$.log("- 用户硬币: " + Math.floor(config.user.money))
				$.log("- 用户B币: " + config.user.wallet.bcoin_balance)
				$.log("- 用户等级: " + config.user.level_info.current_level)
				$.log(
					`- 当前经验: ${config.user.level_info.current_exp}/${config.user.level_info.next_exp}`
				)
				$.log(`- 升级还需经验: ${config.user.mext_exp}`)
				$.log(
					`- 距离下级还需: ${config.user.next_day}天(登录 观看 分享)`
				)
				$.log(
					`- 距离满级还需: ${Math.max(0, config.user.v6_day)}天(登录 观看 分享)`
				)
				$.log(`- 剩余硬币最多可投: ${Math.floor((config.user.money)/5)}天`)
				$.log(
					"- 距离满级最快还需: " +
					Math.max(0, Math.ceil(config.user.v6_exp / 65)) +
						"天(日常 + 投币*5)"
				)
				return true
			}
		} catch (e) {
			$.logErr(e, response)
		}
	}, reason => {
		$.msg($.name, "- 获取用户信息失败", $.toStr(reason))
		return false
})

}

async function queryStatus() {
	$.log("#### 检查任务进行状况")
	const myRequest = {
			url: "https://api.bilibili.com/x/member/web/exp/reward",
			headers: {
				...baseHeaders
			}
	}
	await $.fetch(myRequest).then(response => {
		try {
			const body = $.toObj(response.body)
			if (body?.code === 0) {
				if (body.data.login) {
					$.log("- 今日已登录")
					config.user.num = config.user?.num || 1
					if (!config['user'].hasOwnProperty("time")) config.user.time = startTime
				} else {
					$.log("! 今日尚未登录")
					config.user.num = 0
				}
				if (body.data.watch){
					$.log("- 今日已观看")
					config.watch.num = config.watch?.num || 1
					if (!config['watch'].hasOwnProperty("time")) config.watch.time = startTime
				} else {
					$.log("! 今日尚未观看")
					config.watch.num = 0
				}
				if (body.data.share){
					$.log("- 今日已分享")
					config.share.num = config.share?.num || 1
					if (!config['share'].hasOwnProperty("time")) config.share.time = startTime
				} else {
					$.log("! 今日尚未分享")
					config.share.num = 0
				}
				if (body.data.coins === 50){
					$.log("- 今日已投币")
					if (!config['coins'].hasOwnProperty("time")) config.coins.time = startTime
				} else if ((body.data.coins / 10) >= Number(config.Settings?.exec ?? 5)) {
					if (!config['coins'].hasOwnProperty("time")) config.coins.time = startTime
					$.log("- 今日已投币（达到用户设定数量）")
				} else if (config.user.money <= 5) {
					$.log("! 硬币数不足")
				} else {
					$.log("! 今日投币未完成")
				}
				config.coins.num = body.data.coins
				$.setItem($.name + "_daily_bonus", $.toStr(config))
			} else {
				$.log("- 查询失败")
				$.log("- 原因 " + body?.message)
			}
		} catch (e) {
			$.logErr(e, response)
		}
	})
}

function Env(e,t){return new class{constructor(e,t){this.name=e,this.version="1.7.5",this.data=null,this.logs=[],this.isMute=!1,this.isNeedRewrite=!1,this.logSeparator="\n",this.encoding="utf-8",this.startTime=(new Date).getTime(),Object.assign(this,t),this.log("",`🔔${this.name}, 开始!`)}platform(){return"undefined"!=typeof $environment&&$environment["surge-version"]?"Surge":"undefined"!=typeof $environment&&$environment["stash-version"]?"Stash":"undefined"!=typeof module&&module.exports?"Node.js":"undefined"!=typeof $task?"Quantumult X":"undefined"!=typeof $loon?"Loon":"undefined"!=typeof $rocket?"Shadowrocket":"undefined"!=typeof Egern?"Egern":void 0}isQuanX(){return"Quantumult X"===this.platform()}isSurge(){return"Surge"===this.platform()}isLoon(){return"Loon"===this.platform()}isShadowrocket(){return"Shadowrocket"===this.platform()}isStash(){return"Stash"===this.platform()}isEgern(){return"Egern"===this.platform()}toObj(e,t=null){try{return JSON.parse(e)}catch{return t}}toStr(e,t=null){try{return JSON.stringify(e)}catch{return t}}lodash_get(e={},t="",s){Array.isArray(t)||(t=this.toPath(t));const a=t.reduce(((e,t)=>Object(e)[t]),e);return void 0===a?s:a}lodash_set(e={},t="",s){return Array.isArray(t)||(t=this.toPath(t)),t.slice(0,-1).reduce(((e,s,a)=>Object(e[s])===e[s]?e[s]:e[s]=/^\d+$/.test(t[a+1])?[]:{}),e)[t[t.length-1]]=s,e}toPath(e){return e.replace(/\[(\d+)\]/g,".$1").split(".").filter(Boolean)}getItem(e=new String,t=null){let s=t;switch(e.startsWith("@")){case!0:const{key:t,path:a}=e.match(/^@(?<key>[^.]+)(?:\.(?<path>.*))?$/)?.groups;e=t;let o=this.getItem(e,{});"object"!=typeof o&&(o={}),s=this.lodash_get(o,a);try{s=JSON.parse(s)}catch(e){}break;default:switch(this.platform()){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":s=$persistentStore.read(e);break;case"Quantumult X":s=$prefs.valueForKey(e);break;default:s=this.data?.[e]||null;break}try{s=JSON.parse(s)}catch(e){}break}return s??t}setItem(e=new String,t=new String){let s=!1;switch(typeof t){case"object":t=JSON.stringify(t);break;default:t=String(t);break}switch(e.startsWith("@")){case!0:const{key:a,path:o}=e.match(/^@(?<key>[^.]+)(?:\.(?<path>.*))?$/)?.groups;e=a;let r=this.getItem(e,{});"object"!=typeof r&&(r={}),this.lodash_set(r,o,t),s=this.setItem(e,r);break;default:switch(this.platform()){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":s=$persistentStore.write(t,e);break;case"Quantumult X":s=$prefs.setValueForKey(t,e);break;default:s=this.data?.[e]||null;break}break}return s}async fetch(e={}||"",t={}){switch(e.constructor){case Object:e={...e,...t};break;case String:e={url:e,...t};break}e.method||(e.method=e.body??e.bodyBytes?"POST":"GET"),e.headers?.Host,e.headers?.[":authority"],e.headers?.["Content-Length"],e.headers?.["content-length"];const s=e.method.toLocaleLowerCase();switch(this.platform()){case"Loon":case"Surge":case"Stash":case"Egern":case"Shadowrocket":default:return e.policy&&(this.isLoon()&&(e.node=e.policy),this.isStash()&&this.lodash_set(e,"headers.X-Stash-Selected-Proxy",encodeURI(e.policy))),e.followRedirect&&((this.isSurge()||this.isLoon())&&(e["auto-redirect"]=!1),this.isQuanX()&&(e.opts?e.opts.redirection=!1:e.opts={redirection:!1})),e.bodyBytes&&!e.body&&(e.body=e.bodyBytes,delete e.bodyBytes),await new Promise(((t,a)=>{$httpClient[s](e,((s,o,r)=>{s?a(s):(o.ok=/^2\d\d$/.test(o.status),o.statusCode=o.status,r&&(o.body=r,1==e["binary-mode"]&&(o.bodyBytes=r)),t(o))}))}));case"Quantumult X":return e.policy&&this.lodash_set(e,"opts.policy",e.policy),"boolean"==typeof e["auto-redirect"]&&this.lodash_set(e,"opts.redirection",e["auto-redirect"]),e.body instanceof ArrayBuffer?(e.bodyBytes=e.body,delete e.body):ArrayBuffer.isView(e.body)?(e.bodyBytes=e.body.buffer.slice(e.body.byteOffset,e.body.byteLength+e.body.byteOffset),delete object.body):e.body&&delete e.bodyBytes,await $task.fetch(e).then((e=>(e.ok=/^2\d\d$/.test(e.statusCode),e.status=e.statusCode,e)),(e=>Promise.reject(e.error)))}}time(e,t=null){const s=t?new Date(t):new Date;let a={"M+":s.getMonth()+1,"d+":s.getDate(),"H+":s.getHours(),"m+":s.getMinutes(),"s+":s.getSeconds(),"q+":Math.floor((s.getMonth()+3)/3),S:s.getMilliseconds()};/(y+)/.test(e)&&(e=e.replace(RegExp.$1,(s.getFullYear()+"").slice(4-RegExp.$1.length)));for(let t in a)new RegExp("("+t+")").test(e)&&(e=e.replace(RegExp.$1,1==RegExp.$1.length?a[t]:("00"+a[t]).slice((""+a[t]).length)));return e}getBaseURL(e){return e.replace(/[?#].*$/,"")}isAbsoluteURL(e){return/^[a-z][a-z0-9+.-]*:/.test(e)}getURLParameters(e){return(e.match(/([^?=&]+)(=([^&]*))/g)||[]).reduce(((e,t)=>(e[t.slice(0,t.indexOf("="))]=t.slice(t.indexOf("=")+1),e)),{})}getTimestamp(e=new Date){return Math.floor(e.getTime()/1e3)}queryStr(e){let t=[];for(let s in e)e.hasOwnProperty(s)&&t.push(`${s}=${e[s]}`);return t.join("&")}queryObj(e){let t={},s=e.split("&");for(let e of s){let s=e.split("="),a=s[0],o=s[1]||"";a&&(t[a]=o)}return t}msg(e=this.name,t="",s="",a={}){const o=e=>{const{$open:t,$copy:s,$media:a,$mediaMime:o}=e;switch(typeof e){case void 0:return e;case"string":switch(this.platform()){case"Surge":case"Stash":case"Egern":default:return{url:e};case"Loon":case"Shadowrocket":return e;case"Quantumult X":return{"open-url":e}}case"object":switch(this.platform()){case"Surge":case"Stash":case"Egern":case"Shadowrocket":default:{const r={};let i=e.openUrl||e.url||e["open-url"]||t;i&&Object.assign(r,{action:"open-url",url:i});let n=e["update-pasteboard"]||e.updatePasteboard||s;n&&Object.assign(r,{action:"clipboard",text:n});let l=e.mediaUrl||e["media-url"]||a;if(l){let e,t;if(l.startsWith("http"));else if(l.startsWith("data:")){const[s]=l.split(";"),[,a]=l.split(",");e=a,t=s.replace("data:","")}else{e=l,t=(e=>{const t={JVBERi0:"application/pdf",R0lGODdh:"image/gif",R0lGODlh:"image/gif",iVBORw0KGgo:"image/png","/9j/":"image/jpg"};for(var s in t)if(0===e.indexOf(s))return t[s];return null})(l)}Object.assign(r,{"media-url":l,"media-base64":e,"media-base64-mime":o??t})}return Object.assign(r,{"auto-dismiss":e["auto-dismiss"],sound:e.sound}),r}case"Loon":{const o={};let r=e.openUrl||e.url||e["open-url"]||t;r&&Object.assign(o,{openUrl:r});let i=e.mediaUrl||e["media-url"]||a;i&&Object.assign(o,{mediaUrl:i});let n=e["update-pasteboard"]||e.updatePasteboard||s;return n&&Object.assign(o,{clipboard:n}),o}case"Quantumult X":{const o={};let r=e["open-url"]||e.url||e.openUrl||t;r&&Object.assign(o,{"open-url":r});let i=e.mediaUrl||e["media-url"]||a;i&&Object.assign(o,{"media-url":i});let n=e["update-pasteboard"]||e.updatePasteboard||s;return n&&Object.assign(o,{"update-pasteboard":n}),o}}default:return}};if(!this.isMute)switch(this.platform()){case"Surge":case"Loon":case"Stash":case"Shadowrocket":default:$notification.post(e,t,s,o(a));break;case"Quantumult X":$notify(e,t,s,o(a));break}}log(...e){e.length>0&&(this.logs=[...this.logs,...e]),console.log(e.join(this.logSeparator))}logErr(e,t){switch(this.platform()){case"Surge":case"Loon":case"Stash":case"Egern":case"Shadowrocket":case"Quantumult X":default:this.log("",`❗️${this.name}, 错误!`,e,t);break}}wait(e){return new Promise((t=>setTimeout(t,e)))}done(e={}){const t=((new Date).getTime()-this.startTime)/1e3;switch(this.log("",`🔔${this.name}, 结束! 🕛 ${t} 秒`),this.platform()){case"Surge":e.policy&&this.lodash_set(e,"headers.X-Surge-Policy",e.policy),$done(e);break;case"Loon":e.policy&&(e.node=e.policy),$done(e);break;case"Stash":e.policy&&this.lodash_set(e,"headers.X-Stash-Selected-Proxy",encodeURI(e.policy)),$done(e);break;case"Egern":$done(e);break;case"Shadowrocket":default:$done(e);break;case"Quantumult X":e.policy&&this.lodash_set(e,"opts.policy",e.policy),delete e["auto-redirect"],delete e["auto-cookie"],delete e["binary-mode"],delete e.charset,delete e.host,delete e.insecure,delete e.method,delete e.opt,delete e.path,delete e.policy,delete e["policy-descriptor"],delete e.scheme,delete e.sessionIndex,delete e.statusCode,delete e.timeout,e.body instanceof ArrayBuffer?(e.bodyBytes=e.body,delete e.body):ArrayBuffer.isView(e.body)?(e.bodyBytes=e.body.buffer.slice(e.body.byteOffset,e.body.byteLength+e.body.byteOffset),delete e.body):e.body&&delete e.bodyBytes,$done(e);break}}}(e,t)}
