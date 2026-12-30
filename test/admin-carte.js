/* Onglet « Carte » de l'admin : ouvre la carte publique en mode coloriage et l'enregistre dans le fichier carte-maj.json du site.
   Ni la structure de Supabase ni Cloudflare ne sont modifiés. L'écriture passe par GitHub, avec une clé que l'admin colle une seule fois. */
(function(){"use strict";
var A=window.ADM;if(!A)return;var $=A.$,esc=A.esc,sb=A.sb;
/* le site de test écrit dans son propre dossier, jamais sur le vrai site */
var TEST=/\/S-curit--kehl\/test\//i.test(location.pathname),LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
var DEP=TEST||LOCAL?{r:"alphakorner/S-curit--kehl",f:"test/carte-maj.json",b:"main"}:{r:"alphakorner/lukagaugein-officiel-sitefr",f:"carte-maj.json",b:"main"};
var LIG="cfg:carte",LOC="adm_carte_cle",CLE="",lu=false,dem=null;
A.TT.carte="Carte";
/* ---------- clé ---------- */
function lireCle(){try{CLE=localStorage.getItem(LOC)||CLE}catch(e){}if(!sb)return Promise.resolve();return sb.from("client_notes").select("note").eq("client_id",LIG).maybeSingle().then(function(r){lu=true;if(!r.error&&r.data&&r.data.note)CLE=r.data.note},function(){})}
function gardeCle(k,tous){CLE=k;if(!tous||!sb){try{localStorage.setItem(LOC,k)}catch(e){}return Promise.resolve(false)}
 return sb.from("client_notes").upsert({client_id:LIG,note:k,updated_at:new Date().toISOString()}).then(function(r){if(r.error){try{localStorage.setItem(LOC,k)}catch(e){}return false}try{localStorage.removeItem(LOC)}catch(e){}return true})}
function oublie(){CLE="";try{localStorage.removeItem(LOC)}catch(e){}return sb?sb.from("client_notes").delete().eq("client_id",LIG).then(function(r){if(r&&r.error)throw new Error(r.error.message)}):Promise.resolve()}
if(sb){sb.auth.getSession().then(function(r){if(r.data&&r.data.session)lireCle()});sb.auth.onAuthStateChange(function(ev,s){if(s&&!lu)lireCle()})}
/* ---------- GitHub ---------- */
function err(m,cle){var e=new Error(m);e.cle=!!cle;return e}
function api(u,o){o=o||{};var ctl=new AbortController(),t=setTimeout(function(){ctl.abort()},25000);return fetch("https://api.github.com/repos/"+DEP.r+u,{method:o.method||"GET",cache:"no-store",signal:ctl.signal,headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+CLE,"X-GitHub-Api-Version":"2022-11-28"},body:o.body?JSON.stringify(o.body):undefined}).then(function(r){clearTimeout(t);return r},function(){clearTimeout(t);throw err("Pas de réponse de GitHub. Vérifiez la connexion.")})}
function refus(r){if(r.status===401)return err("La clé GitHub n’est plus valable. Collez-en une nouvelle.",1);if(r.status===403||r.status===404)return err("La clé GitHub n’a pas le droit d’écrire dans "+DEP.r+".",1);return err("GitHub a répondu "+r.status+".")}
function b64(s){var b=new TextEncoder().encode(s),o="";for(var i=0;i<b.length;i+=8192)o+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(o)}
function deb64(s){var b=atob(s.replace(/\s/g,"")),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new TextDecoder().decode(a)}
function propre(o){return o&&o.c&&typeof o.c==="object"&&!Array.isArray(o.c)?{n:+o.n||0,maj:o.maj||null,c:o.c}:null}
function lit(ref){return api("/contents/"+DEP.f+"?ref="+encodeURIComponent(ref||DEP.b)).then(function(r){if(r.status===404&&!ref)return{sha:null,o:{n:0,maj:null,c:{}}};if(!r.ok)throw refus(r);return r.json().then(function(j){var o=null;try{o=propre(JSON.parse(deb64(j.content||"")))}catch(e){}if(!o)throw err("Le fichier de la carte est illisible. Rien n’a été changé.");return{sha:j.sha,o:o}})})}
/* reporte les cases du brouillon sur la dernière version en ligne, case par case : deux appareils ne s'effacent pas */
function fusion(o,S){var c={};Object.keys(o.c).forEach(function(k){c[k]=String(o.c[k])});var M={};Object.keys(S).forEach(function(k){var i=k.lastIndexOf("-"),s=k.slice(0,i);(M[s]=M[s]||[]).push([+k.slice(i+1)-1,S[k]])});
 Object.keys(M).forEach(function(s){var v=c[s],a=!v?new Array(101).join(".").split(""):v.length===1?new Array(101).join(v).split(""):v.split("");M[s].forEach(function(x){a[x[0]]=x[1]});var t=a.join("");if(/^\.+$/.test(t))delete c[s];else c[s]=/^(.)\1{99}$/.test(t)?t[0]:t});
 var q={};Object.keys(c).sort().forEach(function(k){q[k]=c[k]});return{n:o.n+1,maj:new Date().toISOString(),c:q}}
function ecrit(fait,msg,essai){essai=essai||0;return lit().then(function(a){var o=fait(a.o);return api("/contents/"+DEP.f,{method:"PUT",body:{message:"Carte : "+msg,content:b64(JSON.stringify(o)+"\n"),branch:DEP.b,sha:a.sha||undefined}}).then(function(r){
 /* quelqu'un d'autre vient d'écrire : on relit et on reporte à nouveau */
 if((r.status===409||r.status===422)&&essai<5)return new Promise(function(z){setTimeout(z,500+700*essai)}).then(function(){return ecrit(fait,msg,essai+1)});if(!r.ok)throw refus(r);return o})})}
var RX=/https:\/\/luka\.gaugein\.fr\/carte\.html#trace=([\w.\-]+)/;
A.trace=function(x){var m=(x&&x.content||"").match(RX);return m?m[1]:""};
var C=A.carte={outil:null,
 pret:function(){return!!CLE},
 publier:function(S,m){return ecrit(function(o){return fusion(o,S)},m)},
 histo:function(){if(!CLE)return Promise.reject(err("Ajoutez d’abord la clé GitHub (bouton Publier)."));return api("/commits?path="+encodeURIComponent(DEP.f)+"&sha="+DEP.b+"&per_page=20").then(function(r){if(!r.ok)throw refus(r);return r.json()}).then(function(L){return L.filter(function(x){return/^Carte : /.test(x.commit.message)}).map(function(x){return{s:x.sha,t:x.commit.message.split("\n")[0].replace(/^Carte : /,""),d:new Date(x.commit.committer.date).toLocaleString("fr-FR",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}})})},
 revenir:function(s){return lit(s).then(function(v){return ecrit(function(o){return{n:o.n+1,maj:new Date().toISOString(),c:v.o.c}},"retour à une version précédente")})},
 /* attend que la nouvelle version soit servie par le site */
 attendre:function(n){var t0=Date.now();return new Promise(function(ok){(function f(){fetch("carte-maj.json?_="+Date.now(),{cache:"no-store"}).then(function(r){return r.json()}).then(function(o){if(o.n>=n)ok(true);else throw 0}).catch(function(){if(Date.now()-t0>240000)ok(false);else setTimeout(f,5000)})})()})},
 dessins:function(){return(A.tm?A.tm():[]).filter(function(x){return A.trace(x)}).slice(0,200).map(function(x){return{id:String(x.id),tr:A.trace(x),nom:x.name||"Anonyme",quand:A.dt(x.created_at).slice(0,-3)}})},
 demande:function(){var d=dem;dem=null;return d},
 plein:function(){var b=$("caB");if(b){b.classList.toggle("pl");taille()}},
 regler:regler};
/* ---------- réglage de la clé ---------- */
function regler(m){var w=document.createElement("div");w.className="ib-mw";
 w.innerHTML='<div class="ib-md ca-md" role="dialog" aria-modal="true" aria-labelledby="caT"><h3 id="caT">Autoriser l’admin à publier la carte</h3>'+(m?'<p class="ca-e">'+esc(m)+"</p>":"")+'<p>À faire une seule fois. La clé ne sert qu’à écrire dans le dépôt du site.</p><ol><li>Ouvrez <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new">la page des clés GitHub</a>.</li><li>« Repository access » : <b>Only select repositories</b>, puis <b>'+esc(DEP.r.split("/")[1])+'</b>.</li><li>« Permissions » : ajoutez <b>Contents</b> en <b>Read and write</b>. Rien d’autre.</li><li>Créez la clé, copiez-la et collez-la ici.</li></ol><input type="password" id="caK" autocomplete="off" spellcheck="false" placeholder="github_pat_…" aria-label="Clé GitHub"><label><input type="checkbox" id="caS" checked> Retenir pour tous mes appareils (rangée dans la base, lisible par le compte admin seulement)</label><p class="ca-e" id="caE" role="alert"></p><div><button type="button" class="ib-b" id="caN">Annuler</button><button type="button" class="ib-b pri" id="caO">Enregistrer</button></div></div>';
 document.body.appendChild(w);requestAnimationFrame(function(){w.classList.add("in")});function fin(){w.classList.remove("in");setTimeout(function(){w.remove()},200)}
 $("caN").onclick=fin;w.onclick=function(e){if(e.target===w)fin()};
 $("caO").onclick=function(){var k=$("caK").value.trim(),b=this,anc=CLE;if(!/^(github_pat_|ghp_)\w{20,}$/.test(k)){$("caE").textContent="Ce n’est pas une clé GitHub : elle commence par github_pat_.";return}b.disabled=true;b.textContent="Vérification…";CLE=k;
  lit().then(function(){return gardeCle(k,$("caS").checked)}).then(function(t){fin();A.toast&&A.toast(t?"Clé enregistrée pour tous vos appareils. Touchez Publier.":"Clé enregistrée sur cet appareil. Touchez Publier.")},function(e){CLE=anc;b.disabled=false;b.textContent="Enregistrer";$("caE").textContent=e.message})}}
/* ---------- page ---------- */
function taille(){var b=$("caB");if(!b)return;b.style.height=b.classList.contains("pl")?"":Math.max(420,innerHeight-b.getBoundingClientRect().top-window.scrollY-10)+"px"}
addEventListener("resize",taille);
A.R.carte=function(arg){var fb=$("fbar");if(fb)fb.style.display="none";
 if(arg){dem=arg;if($("caB")&&C.outil){C.outil.dessins();C.outil.voir(arg);dem=null}}
 if($("caB")){taille();return}
 C.outil=null;$("view").innerHTML='<div class="ca" id="caB"><iframe title="Carte des recherches, mode coloriage" src="carte.html?edit=1" allow="geolocation"></iframe></div><p class="ca-p"><span>Le brouillon reste sur cet appareil jusqu’à « Publier ». La carte publique se met ensuite à jour toute seule, en une minute environ.</span> <button type="button" class="bt2" id="caC">Clé GitHub</button></p>';
 $("caC").onclick=function(){if(!CLE)return regler();(A.ask?A.ask("Clé GitHub","Une clé est enregistrée. Voulez-vous l’effacer de tous vos appareils ? Il faudra en coller une nouvelle pour publier.","Effacer"):Promise.resolve(false)).then(function(ok){if(ok)oublie().then(function(){A.toast&&A.toast("Clé effacée")},function(e){A.toast&&A.toast("Échec : "+e.message,1)})})};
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
+'.ca-md{max-width:460px;max-height:90dvh;overflow:auto}.ca-md ol{margin:0 0 14px;padding-left:20px;color:#d5d8de;font-size:14px;line-height:1.55}.ca-md a{color:#93c5fd}.ca-md #caK{width:100%;box-sizing:border-box;height:46px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.35);color:#fff;font-size:16px}.ca-md label{display:flex;gap:9px;margin:12px 0;font-size:13px;line-height:1.4;color:#c9cdd4}.ca-md .ca-e{color:#ff8a92;margin:0 0 10px}.ca-md .ca-e:empty{display:none}'
+'.ca-s{display:grid;gap:8px;margin-bottom:16px}.ca-s h4{margin:0;font-size:14px;color:#e5e7eb}.ca-m{height:300px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:#050f26}.ca-r,.ca-w{margin:0;font-size:13.5px;color:#c9cdd4}.ca-r b{color:#fff}.ca-l{margin:8px 0;padding:11px 13px;max-height:150px;overflow:auto;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08);color:#fff;font:600 14px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}.ca-a{display:flex;flex-wrap:wrap;gap:7px}';
document.head.appendChild(css);
if((location.hash||"").indexOf("#carte")===0)A.route();
})();
