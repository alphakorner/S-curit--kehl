/* Onglet « Carte » de l'admin : ouvre la carte publique en mode coloriage et publie les cases, sans aucune clé à saisir.
   Les cases sont chiffrées avec la clé publique du robot du site (carte-robot.json) et lui sont envoyées par le canal en direct.
   Le robot (.github/robot-carte.mjs) vérifie auprès de Supabase que la session est celle d'un administrateur, puis écrit carte-maj.json.
   Le site de test a son propre robot et sa propre carte : rien n'y touche luka.gaugein.fr. */
(function(){"use strict";
var A=window.ADM;if(!A)return;var $=A.$,esc=A.esc,sb=A.sb;
var TEST=/\/S-curit--kehl\/test\//i.test(location.pathname),SITE="",NOMC=TEST?"carte-robot-test":"carte-robot";
var DEP=TEST?"alphakorner/S-curit--kehl":"alphakorner/lukagaugein-officiel-sitefr",FIC=(TEST?"test/":"")+"carte-maj.json",dem=null;
A.TT.carte="Carte";
function err(m){return new Error(m)}
function lire(f){return fetch(SITE+f+"?_="+Date.now(),{cache:"no-store"}).then(function(r){if(!r.ok)throw err("Le site ne répond pas ("+r.status+").");return r.json()})}
/* ---------- envoi au robot ---------- */
var CH=null,OK=false,ETAT={};
function canal(){if(CH&&OK)return Promise.resolve();if(CH){try{sb.removeChannel(CH)}catch(e){}CH=null}
 return new Promise(function(ok,ko){var t=setTimeout(function(){ko(err("Pas de connexion."))},9000);CH=sb.channel(NOMC,{config:{broadcast:{self:false}}});CH.on("broadcast",{event:"etat"},function(m){var p=m&&m.payload;if(p&&ETAT[p.id])ETAT[p.id](p)}).subscribe(function(s){OK=s==="SUBSCRIBED";if(OK){clearTimeout(t);ok()}})})}
function b64(b){b=new Uint8Array(b);var o="";for(var i=0;i<b.length;i+=8192)o+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(o)}
function serre(o){var b=new TextEncoder().encode(JSON.stringify(o));if(!window.CompressionStream)return Promise.resolve([b,0]);return new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer().then(function(z){return[z,1]})}
/* la clé du robot est relue à chaque envoi : elle change quand un nouveau robot prend le relais */
function chiffre(o){var S=crypto.subtle,iv=crypto.getRandomValues(new Uint8Array(12)),k,z;return Promise.all([lire("carte-robot.json"),S.generateKey({name:"AES-GCM",length:256},true,["encrypt"]),serre(o)]).then(function(r){k=r[1];z=r[2];return Promise.all([S.importKey("jwk",Object.assign({},r[0].k,{alg:"RSA-OAEP-256",ext:true}),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]),S.exportKey("raw",k)])}).then(function(r){return Promise.all([S.encrypt({name:"RSA-OAEP"},r[0],r[1]),S.encrypt({name:"AES-GCM",iv:iv},k,z[0])])}).then(function(r){return{c:b64(r[0]),i:b64(iv),d:b64(r[1]),z:z[1]}})}
function demande(j){j.id=crypto.randomUUID?crypto.randomUUID():b64(crypto.getRandomValues(new Uint8Array(18))).replace(/[+\/=]/g,"-");
 return new Promise(function(ok,ko){var t0=Date.now(),recu=0,fini=false,bug="";function fin(f,v){if(fini)return;fini=true;delete ETAT[j.id];clearTimeout(tv);clearTimeout(te);f(v)}
  ETAT[j.id]=function(p){if(p.s==="refus")fin(ko,err("Publication refusée : "+String(p.m||"").slice(0,120)+"."));else if(!recu)recu=Date.now()};
  var tv,te;
  /* seule la carte servie par le site fait foi */
  (function voit(){lire("carte-maj.json").then(function(o){if((o.ids||[]).indexOf(j.id)>=0)fin(ok,o)}).catch(function(){}).then(function(){if(fini)return;if(Date.now()-t0>480000)return fin(ko,err(recu?"Enregistré, mais la mise en ligne tarde. Rechargez dans quelques minutes.":"Le robot de publication ne répond pas."+(bug?" ("+bug+")":"")));tv=setTimeout(voit,4000)})})();
  (function envoie(){if(fini)return;if(recu&&Date.now()-recu<120000){te=setTimeout(envoie,5000);return}
   canal().then(function(){return sb.auth.getSession()}).then(function(r){var s=r.data&&r.data.session;if(!s)throw err("session expirée, reconnectez-vous");j.jwt=s.access_token;return chiffre(j)}).then(function(m){if(!fini)return CH.send({type:"broadcast",event:"demande",payload:m})}).catch(function(e){bug=e.message||String(e)}).then(function(){if(!fini)te=setTimeout(envoie,6000)})})()})}
/* { « L-09-45 » : « 3 » } → { « L-09 » : 100 caractères }, espace = case pas touchée */
function range(D){var M={};Object.keys(D).forEach(function(k){var i=k.lastIndexOf("-"),s=k.slice(0,i);(M[s]=M[s]||new Array(101).join(" ").split(""))[+k.slice(i+1)-1]=D[k]});Object.keys(M).forEach(function(s){var t=M[s].join("");M[s]=/^(\S)\1{99}$/.test(t)?t[0]:t});return M}
function derange(M){var D={};Object.keys(M||{}).forEach(function(s){var v=String(M[s]);for(var i=0;i<100;i++){var x=v.length===1?v:v[i];if(x&&x!==" ")D[s+"-"+(i+1)]=x}});return D}
/* brouillon retrouvé sur tous les appareils : une ligne privée de la table des notes, lisible par le compte admin seulement */
var LIG="cfg:carte-brouillon",tb=0;
var RX=/https:\/\/luka\.gaugein\.fr\/carte\.html#trace=([\w.\-]+)/;
A.trace=function(x){var m=(x&&x.content||"").match(RX);return m?m[1]:""};
var C=A.carte={outil:null,
 publier:function(S){return demande({op:"pub",S:range(S)})},
 revenir:function(x){return demande({op:"ret",sha:x})},
 histo:function(){return fetch("https://api.github.com/repos/"+DEP+"/commits?path="+encodeURIComponent(FIC)+"&per_page=20",{headers:{Accept:"application/vnd.github+json"}}).then(function(r){if(!r.ok)throw err("L’historique n’est pas disponible pour l’instant.");return r.json()}).then(function(L){return L.filter(function(x){return/^Carte : /.test(x.commit.message)}).map(function(x){return{s:x.sha,t:x.commit.message.split("\n")[0].replace(/^Carte : /,""),d:new Date(x.commit.committer.date).toLocaleString("fr-FR",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}})})},
 garde:function(D,t){clearTimeout(tb);tb=setTimeout(function(){sb.from("client_notes").upsert({client_id:LIG,note:JSON.stringify({t:t,s:range(D)}),updated_at:new Date().toISOString()}).then(function(){},function(){})},1500)},
 reprend:function(){return Promise.resolve(sb.from("client_notes").select("note").eq("client_id",LIG).maybeSingle()).then(function(r){var o=r.data&&JSON.parse(r.data.note);return o?{t:+o.t||0,D:derange(o.s)}:null}).catch(function(){return null})},
 dessins:function(){return(A.tm?A.tm():[]).filter(function(x){return A.trace(x)}).slice(0,200).map(function(x){return{id:String(x.id),tr:A.trace(x),nom:x.name||"Anonyme",quand:A.dt(x.created_at).slice(0,-3)}})},
 demande:function(){var d=dem;dem=null;return d},
 plein:function(){var b=$("caB");if(b){b.classList.toggle("pl");taille()}}};
/* ---------- page ---------- */
function taille(){var b=$("caB");if(!b)return;b.style.height=b.classList.contains("pl")?"":Math.max(420,innerHeight-b.getBoundingClientRect().top-window.scrollY-10)+"px"}
addEventListener("resize",taille);
A.R.carte=function(arg){var fb=$("fbar");if(fb)fb.style.display="none";
 if(arg){dem=arg;if($("caB")&&C.outil){C.outil.dessins();C.outil.voir(arg);dem=null}}
 if($("caB")){taille();return}
 C.outil=null;$("view").innerHTML='<div class="ca" id="caB"><iframe title="Carte des recherches, mode coloriage" src="carte.html?edit=1" allow="geolocation"></iframe></div><p class="ca-p"><span>Vos cases sont gardées toutes seules, sur tous vos appareils. « Publier » les met en ligne pour tout le monde, en une minute environ.</span></p>';
 taille()};
/* nouveau dessin reçu : il apparaît tout de suite sur l'outil ouvert */
var nb=-1;setInterval(function(){if(!A.tm)return;var n=C.dessins().length;if(n!==nb){nb=n;if(C.outil&&$("caB"))C.outil.dessins()}},4000);
/* ---------- messagerie : deuxième carte, avec les vraies cases du secteur dessiné ---------- */
var CB={};A.dessin=function(tr,r){if(CB[tr])CB[tr](r)};
A.secteur=function(x){var tr=A.trace(x),b=$("ibSec");if(!tr||!b)return;
 b.innerHTML='<h4>✏️ Secteur dessiné, sur la grille de la carte</h4><div class="ca-m"><iframe title="Secteur dessiné par l’expéditeur" loading="eager" src="carte.html?vue=1#trace='+esc(tr)+'"></iframe></div><div id="ibNum"><p class="ca-w">Lecture des cases…</p></div>';
 CB[tr]=function(r){var n=$("ibNum");if(!n||!r)return;var t=r.l.map(function(y){return y.t}).join("\n");
  n.innerHTML='<p class="ca-r"><b>'+r.n+" case"+(r.n>1?"s":"")+"</b> · "+(r.f?"fait et fini":"fait en partie")+" · "+(r.ok>=r.n?"déjà couvert sur la carte":r.ok?r.ok+" déjà couverte"+(r.ok>1?"s":"")+", "+(r.n-r.ok)+" à colorier":"rien de colorié pour l’instant")+'</p><pre class="ca-l">'+esc(t)+'</pre><div class="ca-a"><a class="ib-b pri" href="#carte/'+esc(encodeURIComponent(x.id))+'">Colorier ce secteur</a><button type="button" class="ib-b" id="ibNc">Copier les numéros</button></div>';
  $("ibNc").onclick=function(){A.copy(t,"Numéros")}}};
var css=document.createElement("style");css.textContent='.ca{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#050f26;min-height:420px}.ca iframe,.ca-m iframe{display:block;width:100%;height:100%;border:0}.ca.pl{position:fixed;inset:0;z-index:1500;border-radius:0;border:0;height:100dvh}.ca-p{display:flex;align-items:center;gap:12px;margin:10px 2px 0;font-size:13px;color:#a9abb6}.ca-p span{flex:1}@media(max-width:900px){.ca{margin:0 -12px;border-radius:0;border-left:0;border-right:0}}'
+'.ca-s{display:grid;gap:8px;margin-bottom:16px}.ca-s h4{margin:0;font-size:14px;color:#e5e7eb}.ca-m{height:300px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#050f26}.ca-r,.ca-w{margin:0;font-size:13.5px;color:#c9cdd4}.ca-r b{color:#fff}.ca-l{margin:8px 0;padding:11px 13px;max-height:150px;overflow:auto;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08);color:#fff;font:600 14px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}.ca-a{display:flex;flex-wrap:wrap;gap:7px}';
document.head.appendChild(css);
if((location.hash||"").indexOf("#carte")===0)A.route();
})();
