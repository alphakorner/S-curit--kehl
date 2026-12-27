/* Mesure d'audience interne + inscriptions. Rien n'est envoyé tant que config.js est vide. */
(function(){"use strict";
var C=window.LK_CFG||{},ON=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY),NOAN=false;
try{NOAN=localStorage.getItem("lk_noan")==="1"||localStorage.getItem("lk_admin")==="1"}catch(e){} /* le navigateur de l'admin n'est jamais compté */
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();return"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==="x"?r:r&3|8).toString(16)})}
/* identifiant client : un par navigateur, gardé 13 mois max (règle CNIL), partagé par toutes les pages et tous les onglets */
var NOW=Date.now(),CID,SID,STO=13*30*864e5,IDLE=30*6e4;
try{var c=JSON.parse(localStorage.getItem("lk_cid")||"null");if(!c||!c.id||NOW-c.t>STO){c={id:uuid(),t:NOW};localStorage.setItem("lk_cid",JSON.stringify(c))}CID=c.id}catch(e){CID=null}
/* visite (session) : même identifiant tant qu'il n'y a pas 30 min sans activité, y compris dans un nouvel onglet */
try{var se=JSON.parse(localStorage.getItem("lk_sess")||"null");if(!se||!se.id||NOW-se.last>IDLE)se={id:uuid(),last:NOW};se.last=NOW;localStorage.setItem("lk_sess",JSON.stringify(se));SID=se.id}catch(e){try{SID=sessionStorage.getItem("lk_sid")||uuid();sessionStorage.setItem("lk_sid",SID)}catch(_){SID=uuid()}}
function alive(){try{localStorage.setItem("lk_sess",JSON.stringify({id:SID,last:Date.now()}))}catch(e){}}
setInterval(function(){if(!document.hidden)alive()},6e4);
var PAGE=location.pathname.replace(/.*\//,"")||"index.html";
function send(t,row,keep){return fetch(C.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/"+t,{method:"POST",keepalive:!!keep,headers:{"apikey":C.SUPABASE_ANON_KEY,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(row)})}
function post(t,row,keep,base){if(!ON)return Promise.resolve(false);alive();if(CID&&row.client_id===undefined)row.client_id=CID;
 try{return send(t,row,keep).then(function(r){if(r.ok)return true;if(t==="subscribers"&&r.status===409)return"dup";/* adresse déjà inscrite : ce n'est pas une panne */if(r.status===400){var b=base||{};if(!base){for(var k in row)if(k!=="client_id")b[k]=row[k]}else if(row.session_id)b.session_id=row.session_id;return send(t,b,keep).then(function(r2){return r2.ok||(t==="subscribers"&&r2.status===409?"dup":false)})}return false}).catch(function(){return false})}catch(e){return Promise.resolve(false)}}
function dev(){var u=navigator.userAgent;return/iPad|Tablet/i.test(u)?"tablette":/Mobi|Android|iPhone/i.test(u)?"mobile":"ordinateur"}
function os(){var u=navigator.userAgent;return/iPhone|iPad|iPod/.test(u)?"iOS":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac OS/.test(u)?"macOS":/Linux/.test(u)?"Linux":"autre"}
function br(){var u=navigator.userAgent;return/Edg\//.test(u)?"Edge":/OPR\/|Opera/.test(u)?"Opera":/SamsungBrowser/.test(u)?"Samsung":/FBAN|FBAV|Instagram|Snapchat|TikTok/.test(u)?"Appli sociale":/CriOS|Chrome\//.test(u)?"Chrome":/FxiOS|Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"autre"}
function utm(k){try{return(new URLSearchParams(location.search).get("utm_"+k)||"").slice(0,120)||null}catch(e){return null}}
function refu(){try{var r=document.referrer;if(!r||new URL(r).host===location.host)return"";return r.slice(0,500)}catch(e){return""}}
function ref(){try{var r=document.referrer;if(!r)return"";var h=new URL(r).host;return h===location.host?"":h}catch(e){return""}}
/* inscription non passée (base saturée) : gardée sur l'appareil du visiteur, renvoyée toute seule, y compris à sa prochaine visite (7 jours max) */
var subT=null;function subRetry(d){clearTimeout(subT);subT=setTimeout(function(){var q=null;try{q=JSON.parse(localStorage.getItem("lk_subq")||"null")}catch(e){}if(!q||!q.row)return;
 if(Date.now()-q.t>7*864e5){try{localStorage.removeItem("lk_subq")}catch(e){}return}
 post("subscribers",q.row).then(function(ok){if(ok){try{localStorage.removeItem("lk_subq")}catch(e){}if(ok===true)LK.ev("subscribe",q.row.source,{updates:q.row.consent_updates,recontact:q.row.consent_recontact});try{dispatchEvent(new Event("lk-sub-ok"))}catch(e){}}else subRetry(Math.min(d*2,6e5))})},d)}
/* même principe pour un témoignage (texte seulement, sans la pièce jointe) */
var tesT=null;function tesRetry(d){clearTimeout(tesT);tesT=setTimeout(function(){var q=null;try{q=JSON.parse(localStorage.getItem("lk_tesq")||"null")}catch(e){}if(!q||!q.row)return;
 if(Date.now()-q.t>7*864e5){try{localStorage.removeItem("lk_tesq")}catch(e){}return}
 LK.testify(q.row,null,null,q.extra,true).then(function(r){if(r==="ok")try{dispatchEvent(new Event("lk-tes-ok"))}catch(e){}if(r==="err")tesRetry(Math.min(d*2,6e5))})},d)}
if(ON){subRetry(5e3);tesRetry(7e3)}
var LK=window.LK={on:ON,sid:SID,cid:CID,
 ev:function(type,target,meta,keep){if(NOAN)return;meta=meta||{};if(LK.pos&&!meta.pos&&Date.now()-LK.pos[3]<6e5)meta.pos=LK.pos.slice(0,3);post("events",{type:String(type).slice(0,60),target:target==null?null:String(target).slice(0,200),meta:meta||{},session_id:SID,page:PAGE},keep)},
 sub:function(email,rc,up,src){email=String(email||"").trim().slice(0,200);
  if(!ON){var b="Bonjour,\n\nJe souhaite "+[rc?"être recontacté(e) en cas de besoin":"",up?"être tenu(e) informé(e) des suites de la recherche":""].filter(Boolean).join(" et ")+".\n\nMon adresse : "+email+"\n";location.href="mailto:contact@strassgo.fr?subject="+encodeURIComponent("Suivi des recherches · Luka Gaugein")+"&body="+encodeURIComponent(b);return Promise.resolve("mail")}
  var row={email:email,consent_recontact:!!rc,consent_updates:!!up,locale:(navigator.language||"").slice(0,12),source:src||PAGE,session_id:SID};
  return post("subscribers",row).then(function(ok){if(ok){try{localStorage.removeItem("lk_subq")}catch(e){}if(ok===true)LK.ev("subscribe",src||PAGE,{updates:!!up,recontact:!!rc});return ok===true?"ok":"dup"}
   try{localStorage.setItem("lk_subq",JSON.stringify({t:Date.now(),row:row}));subRetry(3e4);return"queued"}catch(e){return"err"}})},
 geo:function(lat,lon,acc){if(NOAN)return;LK.pos=[Math.round(lat*1e4)/1e4,Math.round(lon*1e4)/1e4,Math.max(Math.round(acc||0),10),Date.now()];post("geo_trail",{lat:Math.round(lat*1e4)/1e4,lon:Math.round(lon*1e4)/1e4,accuracy:Math.max(Math.round(acc||0),10),session_id:SID,page:PAGE})},
 /* témoignage : fichier joint dans le stockage privé, puis le message dans la table testimonies */
 testify:function(row,file,onp,extra,again){if(!ON)return Promise.resolve("off");var U=C.SUPABASE_URL.replace(/\/$/,""),up=Promise.resolve(null);
  if(file){var ext=(file.name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,5)||"bin",path=(CID||"anon")+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+"."+ext;
   onp&&onp("file");up=fetch(U+"/storage/v1/object/testimony-media/"+path,{method:"POST",headers:{"apikey":C.SUPABASE_ANON_KEY,"Content-Type":file.type||"application/octet-stream","x-upsert":"false"},body:file}).then(function(r){return r.ok?{p:path,t:file.type||"",n:file.name.slice(0,120)}:null}).catch(function(){return null})}
  return up.then(function(m){onp&&onp("text");var R={};for(var k in row)R[k]=row[k];R.session_id=SID;R.client_id=CID;R.page=PAGE;R.user_agent=navigator.userAgent.slice(0,300);if(m){R.media_path=m.p;R.media_type=m.t;R.media_name=m.n}
   var X={};for(var k2 in R)X[k2]=R[k2];if(extra)for(var k3 in extra)X[k3]=extra[k3];
   var fin=function(r){return r.ok?(file&&!m?"ok-nofile":"ok"):"err"};
   /* si la base n'a pas encore les colonnes v6, on renvoie sans elles et on garde les infos en bas du message */
   return send("testimonies",X).then(function(r){if(r.ok||r.status!==400||!extra)return fin(r);var e=extra,ft=["","— Infos d'envoi —"];if(e.reason)ft.push("Motif : "+e.reason);if(e.sender_lat!=null)ft.push("Position de l'expéditeur : "+e.sender_lat+", "+e.sender_lon+" (±"+e.sender_acc+" m)");else ft.push("Position de l'expéditeur : non captée ("+(e.geo_status||"?")+")");if(e.battery!=null)ft.push("Batterie : "+e.battery+" %"+(e.charging?" (en charge)":""));R.content=(R.content||"")+"\n"+ft.join("\n");return send("testimonies",R).then(fin)})}).catch(function(){return"err"}).then(function(r){
   if(r==="ok"||r==="ok-nofile"){try{localStorage.removeItem("lk_tesq")}catch(e){}return r}
   if(r==="err"&&!again){try{localStorage.setItem("lk_tesq",JSON.stringify({t:Date.now(),row:row,extra:extra||null}));tesRetry(3e4);return"queued"}catch(e){}}return r})},
 optout:function(v){try{v?localStorage.setItem("lk_noan","1"):localStorage.removeItem("lk_noan")}catch(e){}NOAN=!!v}};
/* infos techniques non identifiantes (réseau, matériel, préférences d'affichage) */
function hw(){var n=navigator.connection||{},m=function(q){try{return matchMedia(q).matches}catch(e){return null}};
 return{connection_type:n.effectiveType||null,downlink:n.downlink!=null?n.downlink:null,rtt:n.rtt!=null?n.rtt:null,save_data:n.saveData!=null?!!n.saveData:null,cpu_cores:navigator.hardwareConcurrency||null,ram_gb:navigator.deviceMemory||null,dpr:Math.round((window.devicePixelRatio||1)*100)/100,touch:("ontouchstart"in window)||navigator.maxTouchPoints>0,dark_mode:m("(prefers-color-scheme: dark)"),reduced_motion:m("(prefers-reduced-motion: reduce)"),langs:(navigator.languages||[]).slice(0,5).join(",").slice(0,60)||null}}
if(!NOAN){var VB={session_id:SID,page:PAGE,referrer:ref(),lang:(navigator.language||"").slice(0,12),user_agent:navigator.userAgent.slice(0,300),device:dev(),os:os(),browser:br(),ref_url:refu(),utm_source:utm("source"),utm_medium:utm("medium"),utm_campaign:utm("campaign"),utm_content:utm("content"),utm_term:utm("term"),screen:screen.width+"x"+screen.height,tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40)},VR={};for(var k in VB)VR[k]=VB[k];var H=hw();for(var k2 in H)VR[k2]=H[k2];post("visits",VR,false,VB)}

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
