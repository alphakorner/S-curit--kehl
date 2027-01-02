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
/* f : fichier du site où la réponse doit apparaître ; suivi(s) : « recu » puis « ecrit » */
function demande(j,f,suivi){f=f||"carte-maj.json";j.id=crypto.randomUUID?crypto.randomUUID():b64(crypto.getRandomValues(new Uint8Array(18))).replace(/[+\/=]/g,"-");
 return new Promise(function(ok,ko){var t0=Date.now(),recu=0,fini=false,bug="";function fin(f,v){if(fini)return;fini=true;delete ETAT[j.id];clearTimeout(tv);clearTimeout(te);f(v)}
  ETAT[j.id]=function(p){if(p.s==="refus")fin(ko,err("Publication refusée : "+String(p.m||"").slice(0,120)+"."));else{if(!recu)recu=Date.now();if(suivi)suivi(p.s)}};
  var tv,te;
  /* seule la carte servie par le site fait foi */
  (function voit(){lire(f).then(function(o){if((o.ids||[]).indexOf(j.id)>=0)fin(ok,o)}).catch(function(){}).then(function(){if(fini)return;if(Date.now()-t0>480000)return fin(ko,err(recu?"Enregistré, mais la mise en ligne tarde. Rechargez dans quelques minutes.":"Le robot de publication ne répond pas."+(bug?" ("+bug+")":"")));tv=setTimeout(voit,4000)})})();
  (function envoie(){if(fini)return;if(recu&&Date.now()-recu<120000){te=setTimeout(envoie,5000);return}
   canal().then(function(){return sb.auth.getSession()}).then(function(r){var s=r.data&&r.data.session;if(!s)throw err("session expirée, reconnectez-vous");j.jwt=s.access_token;return chiffre(j)}).then(function(m){if(!fini)return CH.send({type:"broadcast",event:"demande",payload:m})}).catch(function(e){bug=e.message||String(e)}).then(function(){if(!fini)te=setTimeout(envoie,6000)})})()})}
/* réglages du site : gardés dans reglages.json, donc les mêmes pour tous les visiteurs */
A.reglages={lire:function(){return lire("reglages.json")},ecrire:function(o,suivi){return demande({op:"opt",o:o},"reglages.json",suivi)}};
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
/* ---------- mot de passe de la carte ----------
   Aucun mot de passe dans le code : l'admin le choisit au premier accès. Seule une empreinte salée (PBKDF2) est rangée,
   dans la table privée des notes, lisible par le compte admin seulement. Il est redemandé à chaque ouverture et après « ← Admin ». */
var LV="cfg:carte-verrou",OUV=false,RATE=0,ATT=0,TOURS=310000;
function un64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function empreinte(m,sel,n){return crypto.subtle.importKey("raw",new TextEncoder().encode(m.normalize("NFC")),"PBKDF2",false,["deriveBits"]).then(function(k){return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:sel,iterations:n},k,256)}).then(b64)}
function verrou(){return Promise.resolve(sb.from("client_notes").select("note").eq("client_id",LV).maybeSingle()).then(function(r){if(r.error)throw err("Base injoignable. Réessayez.");return r.data&&r.data.note?JSON.parse(r.data.note):null})}
function poseVerrou(m){var sel=crypto.getRandomValues(new Uint8Array(16));return empreinte(m,sel,TOURS).then(function(h){return sb.from("client_notes").upsert({client_id:LV,note:JSON.stringify({s:b64(sel),n:TOURS,h:h}),updated_at:new Date().toISOString()})}).then(function(r){if(r.error)throw err("Enregistrement impossible. Réessayez.")})}
/* vérifie le mot de passe de l'admin auprès de Supabase, sans toucher à la session ouverte */
function estAdmin(m){var F=window.LK_CFG,c=window.supabase.createClient(F.SUPABASE_URL,F.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"lk-carte-verif"}});return c.auth.signInWithPassword({email:F.ADMIN_EMAIL,password:m}).then(function(r){if(r.error)throw err(/fetch|network/i.test(r.error.message||"")?"Pas de connexion. Réessayez.":"Mot de passe admin incorrect.");return c.auth.signOut({scope:"local"}).catch(function(){})})}
function porte(etape){var v=$("view");
 if(!etape){v.innerHTML='<div class="ca-k" id="caP"><p class="ca-w">Ouverture…</p></div>';verrou().then(function(o){if($("caP"))porte(o?"entre":"choix")},function(e){if($("caP")){$("caP").innerHTML='<p class="ca-e">'+esc(e.message)+'</p><button type="button" class="ib-b pri" id="caR">Réessayer</button>';$("caR").onclick=function(){porte()}}});return}
 var T={entre:["Carte protégée","Entrez le mot de passe de la carte.","Ouvrir la carte"],choix:["Choisissez le mot de passe de la carte","Il sera demandé à chaque ouverture, sur tous vos appareils. Huit caractères au moins.","Enregistrer et ouvrir"],oubli:["Mot de passe oublié","Entrez le mot de passe de l’admin pour en choisir un nouveau.","Continuer"]}[etape];
 function ch(id,l,a){return'<label for="'+id+'">'+l+'</label><span class="ca-i"><input type="password" id="'+id+'" autocomplete="'+a+'" autocapitalize="off" spellcheck="false" required><button type="button" data-oe="'+id+'">Voir</button></span>'}
 v.innerHTML='<form class="ca-k" id="caP"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><h3>'+T[0]+"</h3><p>"+T[1]+"</p>"+ch("caM",etape==="oubli"?"Mot de passe de l’admin":"Mot de passe de la carte",etape==="choix"?"new-password":"off")+(etape==="choix"?ch("caM2","Encore une fois","new-password"):"")+'<p class="ca-e" id="caE" role="alert"></p><button type="submit" class="ib-b pri" id="caO">'+T[2]+"</button>"+(etape==="entre"?'<button type="button" class="ca-o" id="caF">Mot de passe oublié</button>':etape==="oubli"?'<button type="button" class="ca-o" id="caF">Retour</button>':"")+"</form>";
 var f=$("caP"),b=$("caO");if(!matchMedia("(pointer:coarse)").matches)$("caM").focus();if($("caF"))$("caF").onclick=function(){porte(etape==="oubli"?"entre":"oubli")};
 f.querySelectorAll("[data-oe]").forEach(function(x){x.onclick=function(){var i=$(x.dataset.oe),o=i.type==="password";i.type=o?"text":"password";x.textContent=o?"Cacher":"Voir"}});
 f.onsubmit=function(e){e.preventDefault();if(b.disabled)return;var m=$("caM").value,E=$("caE");E.textContent="";
  if(etape==="entre"&&Date.now()<ATT){E.textContent="Trop d’essais. Attendez "+Math.ceil((ATT-Date.now())/1000)+" secondes.";return}
  if(etape==="choix"){if(m.length<8){E.textContent="Huit caractères au moins.";return}if(m!==$("caM2").value){E.textContent="Les deux mots de passe sont différents.";return}}
  b.disabled=true;b.textContent="Vérification…";
  (etape==="choix"?poseVerrou(m).then(function(){return"ouvre"}):etape==="oubli"?estAdmin(m).then(function(){return"choix"}):verrou().then(function(o){if(!o)return"choix";return empreinte(m,un64(o.s),o.n).then(function(h){if(h!==o.h)throw err("Mot de passe incorrect.");return"ouvre"})}))
  .then(function(s){RATE=0;if($("caP")!==f)return;if(s==="choix")return porte("choix");OUV=true;A.R.carte()},function(x){if(etape==="entre"&&/incorrect/.test(x.message)&&++RATE%5===0)ATT=Date.now()+30000;if($("caP")!==f)return;b.disabled=false;b.textContent=T[2];E.textContent=x.message})}}
C.sortir=function(){OUV=false;var b=$("caB");if(b)b.classList.remove("pl");C.outil=null;location.hash="#home"};
/* ---------- page ---------- */
function taille(){var b=$("caB");if(!b)return;b.style.height=b.classList.contains("pl")?"":Math.max(420,innerHeight-b.getBoundingClientRect().top-window.scrollY-10)+"px"}
addEventListener("resize",taille);
A.R.carte=function(arg){var fb=$("fbar");if(fb)fb.style.display="none";
 if(arg){dem=arg;if($("caB")&&C.outil){C.outil.dessins();C.outil.voir(arg);dem=null}}
 if($("caB")){taille();return}
 if(!OUV){if(!$("caP"))porte();return}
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
var css=document.createElement("style");css.textContent='.ca{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgb(var(--w)/.12);background:#050f26;min-height:420px}.ca iframe,.ca-m iframe{display:block;width:100%;height:100%;border:0}.ca.pl{position:fixed;inset:0;z-index:1500;border-radius:0;border:0;height:auto!important;margin:0!important}.ca.pl iframe{height:100vh;height:100dvh;height:min(100dvh,100svh)}.ca-p{display:flex;align-items:center;gap:12px;margin:10px 2px 0;font-size:13px;color:var(--m)}.ca-p span{flex:1}@media(max-width:900px){.ca{margin:0 -12px;border-radius:0;border-left:0;border-right:0}}'
+'.ca-k{display:grid;gap:10px;max-width:400px;margin:clamp(12px,7vh,70px) auto;padding:26px 22px 20px;border-radius:20px;border:1px solid rgb(var(--w)/.12);background:var(--card)}.ca-k>svg{color:var(--rose)}.ca-k h3{margin:0;font-size:20px;line-height:1.25;color:var(--x)}.ca-k p{margin:0 0 4px;font-size:14px;line-height:1.5;color:var(--t)}.ca-k label{font-size:13px;color:var(--t)}.ca-i{display:flex;align-items:center;border-radius:12px;border:1px solid rgb(var(--w)/.2);background:var(--soft)}.ca-i:focus-within{border-color:var(--x)}.ca-i input{flex:1;min-width:0;height:48px;padding:0 14px;border:0;outline:0;background:none;color:var(--x);font-size:16px}.ca-i button{height:44px;padding:0 14px;border:0;background:none;color:var(--t);font:inherit;font-size:13px;cursor:pointer}.ca-k .ca-e{color:var(--rose)}.ca-k .ca-e:empty{display:none}.ca-k .pri{min-height:48px;justify-content:center;font-size:15px}.ca-o{height:40px;border:0;background:none;color:var(--m);font-size:13.5px;text-decoration:underline;cursor:pointer}'
+'.ca-s{display:grid;gap:8px;margin-bottom:16px}.ca-s h4{margin:0;font-size:14px;color:var(--t)}.ca-m{height:300px;border-radius:14px;overflow:hidden;border:1px solid rgb(var(--w)/.12);background:#050f26}.ca-r,.ca-w{margin:0;font-size:13.5px;color:var(--t)}.ca-r b{color:var(--x)}.ca-l{margin:8px 0;padding:11px 13px;max-height:150px;overflow:auto;border-radius:12px;background:var(--soft);border:1px solid rgb(var(--w)/.08);color:var(--x);font:600 14px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}.ca-a{display:flex;flex-wrap:wrap;gap:7px}';
document.head.appendChild(css);
if((location.hash||"").indexOf("#carte")===0)A.route();
})();
