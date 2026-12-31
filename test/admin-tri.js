/* Onglet « Tri et pistes » : à côté de la Messagerie, jamais à sa place.
   Lecture seule : rien n'est écrit dans la base. Les deux onglets lisent la même liste (admin-inbox.js), tenue à jour en direct.
   Le classement est gardé dans ce navigateur ; l'écran est dans admin-tri.html. */
(function(){"use strict";
var A=window.ADM;if(!A||!A.ready||!A.sb||!A.tm)return;
var $=A.$,PRE="cfg:tri:v1:",connecte=false,t0=0;
A.TT.tri="Tri et pistes";
function tous(){var v={},L=[];A.tm().forEach(function(x){if(!v[x.id]&&!x.is_deleted){v[x.id]=1;L.push(x)}});return L}
function lu(x){try{var r=JSON.parse(localStorage.getItem(PRE+"msg:"+x.id)||"null");if(r&&r.v&&r.v.lu!=null)return!!r.v.lu}catch(e){}return x.status!=="new"}
function badge(){var b=$("nT"),n=tous().filter(function(x){return!lu(x)}).length;if(b){b.textContent=n||"";b.classList.toggle("on",n>0)}}
var T=A.tri={tous:tous,lu:lu,badge:badge,anciens:A.tmTout,vue:null,
 change:function(){clearTimeout(t0);t0=setTimeout(function(){badge();if(T.vue)try{T.vue()}catch(e){T.vue=null}},60)}};
A.tmCh=T.change;badge();
function taille(){var f=$("trF");if(f)f.style.height=Math.max(300,window.innerHeight-f.getBoundingClientRect().top-window.scrollY)+"px"}
addEventListener("resize",taille);
A.R.tri=function(){var fb=$("fbar");if(fb)fb.style.display="none";
 if($("trF")){taille();return}
 if(!connecte){$("view").innerHTML='<p class="empty">Connexion…</p>';return}
 $("view").innerHTML='<iframe id="trF" class="tr-f" title="Tri et pistes" src="admin-tri.html"></iframe>';taille()};
function ici(){return(location.hash||"").indexOf("#tri")===0}
A.sb.auth.getSession().then(function(r){if(r.data&&r.data.session){connecte=true;if(ici())A.R.tri()}});
A.sb.auth.onAuthStateChange(function(ev,s){connecte=!!s;if(!s){T.vue=null;if($("trF"))$("trF").remove()}else if(ici())A.R.tri()});
var c=document.createElement("style");c.textContent=".tr-f{display:block;border:0;width:calc(100% + 36px);margin:-14px -18px -60px;background:#071230}@media(max-width:600px){.tr-f{width:calc(100% + 24px);margin:-12px -12px -60px}}";document.head.appendChild(c);
if(ici())A.route()})();
