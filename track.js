/* Mesure d'audience interne + inscriptions. Rien n'est envoyé tant que config.js est vide. */
(function(){"use strict";
var C=window.LK_CFG||{},ON=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY),NOAN=false;
try{NOAN=localStorage.getItem("lk_noan")==="1"}catch(e){}
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)})}
var SID;try{SID=sessionStorage.getItem("lk_sid");if(!SID){SID=uuid();sessionStorage.setItem("lk_sid",SID)}}catch(e){SID=uuid()}
var PAGE=location.pathname.replace(/.*\//,"")||"index.html";
function post(t,row,keep){if(!ON)return Promise.resolve(false);try{return fetch(C.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/"+t,{method:"POST",keepalive:!!keep,headers:{"apikey":C.SUPABASE_ANON_KEY,"Authorization":"Bearer "+C.SUPABASE_ANON_KEY,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(row)}).then(function(r){return r.ok}).catch(function(){return false})}catch(e){return Promise.resolve(false)}}
function dev(){var u=navigator.userAgent;return/iPad|Tablet/i.test(u)?"tablette":/Mobi|Android|iPhone/i.test(u)?"mobile":"ordinateur"}
function os(){var u=navigator.userAgent;return/iPhone|iPad|iPod/.test(u)?"iOS":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac OS/.test(u)?"macOS":/Linux/.test(u)?"Linux":"autre"}
function br(){var u=navigator.userAgent;return/Edg\//.test(u)?"Edge":/OPR\/|Opera/.test(u)?"Opera":/SamsungBrowser/.test(u)?"Samsung":/FBAN|FBAV|Instagram|Snapchat|TikTok/.test(u)?"Appli sociale":/CriOS|Chrome\//.test(u)?"Chrome":/FxiOS|Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"autre"}
function utm(k){try{return(new URLSearchParams(location.search).get("utm_"+k)||"").slice(0,120)||null}catch(e){return null}}
function refu(){try{var r=document.referrer;if(!r||new URL(r).host===location.host)return"";return r.slice(0,500)}catch(e){return""}}
function ref(){try{var r=document.referrer;if(!r)return"";var h=new URL(r).host;return h===location.host?"":h}catch(e){return""}}
var LK=window.LK={on:ON,sid:SID,
 ev:function(type,target,meta,keep){if(NOAN)return;post("events",{type:String(type).slice(0,60),target:target==null?null:String(target).slice(0,200),meta:meta||{},session_id:SID,page:PAGE},keep)},
 sub:function(email,rc,up,src){email=String(email||"").trim().slice(0,200);
  if(!ON){var b="Bonjour,\n\nJe souhaite "+[rc?"être recontacté(e) en cas de besoin":"",up?"être tenu(e) informé(e) des suites de la recherche":""].filter(Boolean).join(" et ")+".\n\nMon adresse : "+email+"\n";location.href="mailto:contact@strassgo.fr?subject="+encodeURIComponent("Suivi des recherches · Luka Gaugein")+"&body="+encodeURIComponent(b);return Promise.resolve("mail")}
  return post("subscribers",{email:email,consent_recontact:!!rc,consent_updates:!!up,locale:(navigator.language||"").slice(0,12),source:src||PAGE,session_id:SID}).then(function(ok){return ok?"ok":"err"})},
 geo:function(lat,lon,acc){post("geo_points",{lat:Math.round(lat*1000)/1000,lon:Math.round(lon*1000)/1000,accuracy:Math.max(Math.round(acc||0),100),session_id:SID,page:PAGE})},
 optout:function(v){try{v?localStorage.setItem("lk_noan","1"):localStorage.removeItem("lk_noan")}catch(e){}NOAN=!!v}};
if(!NOAN)post("visits",{session_id:SID,page:PAGE,referrer:ref(),lang:(navigator.language||"").slice(0,12),user_agent:navigator.userAgent.slice(0,300),device:dev(),os:os(),browser:br(),ref_url:refu(),utm_source:utm("source"),utm_medium:utm("medium"),utm_campaign:utm("campaign"),utm_content:utm("content"),utm_term:utm("term"),screen:screen.width+"x"+screen.height,tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40)});

/* engagement réel : compté une seule fois par visite */
function eng(kind,reason,target){var k="lk_e_"+kind+(target?"_"+target:"");try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,"1")}catch(e){}LK.ev(kind+"_engaged",target||reason,{reason:reason})}
LK.eng=eng;
/* clics utiles, repérés automatiquement */
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("a,button,label,.mk");if(!t)return;var h=t.getAttribute("href")||"",tx=(t.textContent||"").replace(/\s+/g," ").trim().slice(0,60);
 if(t.matches(".mk")){eng("map","poi");return LK.ev("map_poi_click",t.dataset.n||tx,{kind:t.dataset.k||""})}
 if(h.indexOf("tel:")===0)return LK.ev("call_click",h.slice(4));
 if(h==="#cameras"||t.matches(".lk-camb")){eng("camera","bouton");return LK.ev("camera_button_click",tx)}
 if(/carte\.html/.test(h)){eng("map","agrandir");return LK.ev("map_open_full",tx)}
 if(/presse\.html/.test(h))return LK.ev("press_open",tx);
 if(t.matches("a.art"))return LK.ev("press_article",t.dataset.m||h,{url:h});
 if(t.matches(".kp-ai")){var vn=t.closest(".kp-vpw")&&t.closest(".kp-vpw").dataset.n;eng("camera","ia");vn&&eng("camera","ia",vn)}
 if(t.matches(".kp-ai"))return LK.ev("camera_ai_toggle",t.closest(".kp-vpw")&&t.closest(".kp-vpw").dataset.n||"",{on:t.getAttribute("aria-pressed")});
 if(t.matches(".kp-ctl button")){var vw=t.closest(".kp-vpw")&&t.closest(".kp-vpw").dataset.n;eng("camera","controle");vw&&eng("camera","controle",vw)}
 if(t.matches(".kp-ctl button"))return LK.ev("camera_control",t.dataset.a,{view:t.closest(".kp-vpw")&&t.closest(".kp-vpw").dataset.n||""});
 if(t.id==="lkShare")return LK.ev("share_open");
 if(t.id==="lkBig"||t.id==="lkTap"){eng("map","agrandir")}
 if(t.id==="lkBig"||t.id==="lkTap")return LK.ev("map_open_full",t.id);
 if(t.matches("[data-info]"))return LK.ev("wizard_open",tx);
 if(/alpha-korner\.com/.test(h))return LK.ev("alpha_korner_click");
},true);
document.addEventListener("change",function(e){if(e.target&&e.target.id==="lkKml"&&e.target.files[0]){eng("map","kml");LK.ev("kml_import",e.target.files[0].name)}},true);
/* interaction directe avec la carte (zoom, déplacement) */
["pointerdown","wheel"].forEach(function(ev){document.addEventListener(ev,function(e){var m=e.target.closest&&e.target.closest("#lkMap,#map,.maplibregl-map");if(m)eng("map",ev==="wheel"?"zoom":"deplacement")},{passive:true,capture:true})});
/* plein écran sur une caméra */
document.addEventListener("fullscreenchange",function(){var f=document.fullscreenElement;if(f&&f.closest&&f.closest("#cameras,.kp-vpw,.kp-w")){var vp=f.closest(".kp-vpw");eng("camera","plein_ecran");vp&&vp.dataset.n&&eng("camera","plein_ecran",vp.dataset.n)}});
if(/carte\.html$/.test(PAGE))eng("map","page_carte");
/* sections vues (une fois par visite) et temps passé sur les caméras */
function watch(){if(!("IntersectionObserver"in window))return;var seen={};
 var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting&&!seen[x.target.id]){seen[x.target.id]=1;LK.ev("section_view",x.target.id)}})},{threshold:.35});
 ["fiche","abel","chrono","carte","terrain","urgences","faq","cameras"].forEach(function(id){var el=document.getElementById(id);el&&io.observe(el)});
 var T={},vis={};function flush(n,keep){if(vis[n]){var s=(Date.now()-vis[n])/1000;vis[n]=0;if(s>=2)LK.ev("camera_view_duration",n,{seconds:Math.round(s)},keep);if(s>=15&&n!=="cameras")eng("camera","15s_visible",n)}}
 var cio=new IntersectionObserver(function(es){es.forEach(function(x){var n=x.target.dataset.n||x.target.id;if(x.isIntersecting&&!document.hidden){if(!vis[n]){vis[n]=Date.now();if(!T[n]){T[n]=1;LK.ev("camera_view_start",n)}}}else flush(n)})},{threshold:.5});
 function obs(){document.querySelectorAll("#cameras,.kp-vpw").forEach(function(el){if(!el.dataset.lkw){el.dataset.lkw=1;cio.observe(el)}})}obs();setTimeout(obs,3000);setTimeout(obs,8000);
 var acc={},on={},need={cameras:"camera",carte:"map",lkMap:"map"};
 var tio=new IntersectionObserver(function(es){es.forEach(function(x){on[x.target.id]=x.isIntersecting})},{threshold:.4});
 Object.keys(need).forEach(function(id){var el=document.getElementById(id);el&&tio.observe(el)});
 setInterval(function(){if(document.hidden)return;Object.keys(on).forEach(function(id){if(!on[id])return;acc[id]=(acc[id]||0)+1;if(acc[id]===15)eng(need[id],"15s_visible")})},1000);
 function all(keep){Object.keys(vis).forEach(function(n){flush(n,keep)})}
 var T0=Date.now(),left=false;function leave(){if(left)return;left=true;LK.ev("page_leave",PAGE,{seconds:Math.round((Date.now()-T0)/1000)},true)}
 document.addEventListener("visibilitychange",function(){if(document.hidden)all(true)});addEventListener("pagehide",function(){all(true);leave()})}
if(document.readyState!=="loading")watch();else document.addEventListener("DOMContentLoaded",watch);
})();
