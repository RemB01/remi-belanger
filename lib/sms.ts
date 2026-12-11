/** No provider, network call or delivery claim: the phone's Messages app owns sending. */
export function normalizePhone(value:string) {
 let p=value.replace(/[\s().-]/g,'');if(/^\d{10}$/.test(p))p='+1'+p;if(/^1\d{10}$/.test(p))p='+'+p;
 if(!/^\+[1-9]\d{7,14}$/.test(p))throw new Error('Numéro international invalide (ex. +15145550123).');return p;
}
export function nativeSMSLink(to:string,body:string,platform:'ios'|'android'='android'){
 if(!body.trim()||body.length>1600)throw new Error('SMS requis, 1600 caractères maximum.');
 return 'sms:'+normalizePhone(to)+(platform==='ios'?'&':'?')+'body='+encodeURIComponent(body);
}
export function phonePlatform(userAgent:string,platform='',maxTouchPoints=0):'ios'|'android'{
 return /iPad|iPhone|iPod/i.test(userAgent)||(platform==='MacIntel'&&maxTouchPoints>1)?'ios':'android';
}
export function openNativeSMS(to:string,body:string){
 window.location.href=nativeSMSLink(to,body,phonePlatform(navigator.userAgent,navigator.platform,navigator.maxTouchPoints));
}
export function enRouteSMS(name:string,locale:'fr'|'en'='fr'){
 const first=name.trim().split(/\s+/)[0]||'';
 return locale==='en'?`Hello ${first}, it's Rémi Bélanger. I've just finished my previous job and I'm on my way to your place (estimated arrival in ~20 min). See you soon!`:`Bonjour ${first}, c'est Rémi Bélanger. Je viens de terminer mon intervention précédente et je suis en route vers chez vous (arrivée estimée dans ~20 min). À tout de suite !`;
}
