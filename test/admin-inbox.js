/* Messagerie des témoignages : boîte de réception dans l'admin (lecture seule pour le compte admin). */
(function(){"use strict";
var A=window.ADM;if(!A||!A.ready||!A.sb)return;
var sb=A.sb,esc=A.esc,$=A.$,BUCKET="testimony-media";
A.TT.inbox="Messagerie";
/* Une inscription bénévole n'est pas une information sur Luka : elle est rangée dans « Abonnés », jamais dans la Messagerie ni dans « Tri et pistes ».
   Le texte doit être exactement celui du formulaire : au moindre mot en plus, le message reste dans la Messagerie. */
var INS=/^Inscription bénévole pour les battues\.\s+Me tenir informé des suites : (oui|non)\s+Me recontacter en cas de besoin : (oui|non)\s*(\n— Infos d'envoi —[\s\S]*)?$/,M=[],I=[];
function estIns(x){return!!x.email&&!x.media_path&&INS.test(x.content||"")}
function range(){M=[];I=[];T.forEach(function(x){(estIns(x)?I:M).push(x)})}
A.tm=function(){return M};
/* Total affiché à l'accueil. 678 = nombre donné par Brice le 02/01/2027 à 4 h 31 pour les serveurs nxt1 et nxt2 réunis ; la base de ce site en contenait 125 à ce moment. Chaque témoignage reçu ensuite ici s'ajoute. */
var TM0=678,TM1=Date.parse("2027-01-02T03:31:00Z");A.tmTotal=function(){return TM0+M.filter(function(x){return Date.parse(x.created_at)>TM1}).length};A.ins=function(){return I};
A.insDel=function(ids){if(!ids.length)return Promise.resolve({});return sb.from("testimonies").update({is_deleted:true}).in("id",ids).then(function(r){if(!r.error){T=T.filter(function(x){return ids.indexOf(x.id)<0});badge()}return r})};
var T=[],OK=null,ST={f:"all",sort:"new",q:"",sel:null},sound=localStorage.getItem("adm_snd")!=="0",URLS={},mini=null,started=false;

/* ---------- données ---------- */
function load(){return sb.from("testimonies").select("*").eq("is_deleted",false).order("created_at",{ascending:false}).limit(2000).then(function(r){
 if(r.error){OK=false;T=[];badge();return}var N=r.data||[],fin=N.length?N[N.length-1].created_at:"",v={};N.forEach(function(x){v[x.id]=1});
 OK=true;T=N.concat(T.filter(function(x){return tout&&!v[x.id]&&x.created_at<=fin}));badge();if(cur())render();if(!tout)return anciens()})}
/* la base répond par paquets : on continue jusqu'au dernier message, pour que rien ne manque dans la Messagerie ni dans « Tri et pistes » */
var tout=false,enc=null;function anciens(){if(enc)return enc;return enc=(function suite(k){return sb.from("testimonies").select("*").eq("is_deleted",false).order("created_at",{ascending:false}).order("id",{ascending:false}).range(Math.max(0,T.length-20),T.length+979).then(function(r){if(r.error)throw r.error;var v={},N;T.forEach(function(x){v[x.id]=1});N=(r.data||[]).filter(function(x){return!v[x.id]});T=T.concat(N);if(N.length&&k<300)return suite(k+1);tout=true;badge();if(k&&cur()&&$("ibL"))list()})})(0).then(function(){enc=null},function(){enc=null})}
A.tmTout=function(){return tout?Promise.resolve():anciens().then(function(){if(!tout)throw new Error("incomplet")})};
function badge(){range();var n=M.filter(function(x){return x.status==="new"}).length,b=$("nI");if(b){b.textContent=n?n:"";b.classList.toggle("on",n>0)}var q=$("tmN");if(q)q.textContent=A.tmTotal().toLocaleString("fr-FR");document.title=(n?"("+n+") ":"")+"Admin · Recherche Luka";if(A.tmCh)A.tmCh()}
function upd(x,patch){Object.keys(patch).forEach(function(k){x[k]=patch[k]});badge();return sb.from("testimonies").update(patch).eq("id",x.id).then(function(r){if(r.error)toast("Échec de l'enregistrement : "+r.error.message,1)})}
function start(){if(started)return;started=true;load();
 sb.channel("inbox").on("postgres_changes",{event:"INSERT",schema:"public",table:"testimonies"},function(p){var x=p.new;if(x.is_deleted)return;if(T.some(function(y){return y.id===x.id}))return;T.unshift(x);badge();if(estIns(x)){if(A.insNew)A.insNew(x);return}
   toast("Nouveau témoignage"+(x.name?" de "+x.name:"")+" · "+(x.content||"").slice(0,60),0,function(){location.hash="#inbox/"+x.id});ding();if(cur())render()})
  .on("postgres_changes",{event:"UPDATE",schema:"public",table:"testimonies"},function(p){var x=p.new,i=T.findIndex(function(y){return y.id===x.id});if(i<0)return;if(x.is_deleted)T.splice(i,1);else T[i]=x;badge();if(cur())render()}).subscribe()}
sb.auth.getSession().then(function(r){if(r.data&&r.data.session)start()});
sb.auth.onAuthStateChange(function(ev,s){if(!s)return;if(started&&ev==="SIGNED_IN")load();else start()});
function cur(){return(location.hash||"").indexOf("#inbox")===0}

/* ---------- utilitaires ---------- */
function ini(n){n=(n||"").trim();if(!n)return"?";var p=n.split(/\s+/);return(p[0][0]+(p[1]?p[1][0]:"")).toUpperCase()}
function hue(s){var h=0;s=String(s||"");for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%360;return h}
function when(s){var d=new Date(s),n=new Date();if(d.toDateString()===n.toDateString())return d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});return d.toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})}
function full(s){return new Date(s).toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function hasPos(x){return x.where_lat!=null&&x.where_lon!=null}
/* motif, position de l'expéditeur et batterie : colonnes v6, ou bas du message si la v6 n'est pas encore lancée */
function ext(x){var c=x.content||"",e={reason:x.reason||null,lat:x.sender_lat,lon:x.sender_lon,acc:x.sender_acc,bat:x.battery,chg:x.charging,gs:x.geo_status||null,body:c},i=c.indexOf("\n— Infos d'envoi —");
 if(i>-1){var f=c.slice(i),m;e.body=c.slice(0,i).replace(/\s+$/,"");m=f.match(/Motif : (.+)/);if(m&&!e.reason)e.reason=m[1];m=f.match(/expéditeur : (-?[\d.]+), (-?[\d.]+) \(±(\d+) m\)/);if(m&&e.lat==null){e.lat=+m[1];e.lon=+m[2];e.acc=+m[3]}m=f.match(/non captée \(([^)]+)\)/);if(m&&!e.gs)e.gs=m[1];m=f.match(/Batterie : (\d+) %( \(en charge\))?/);if(m&&e.bat==null){e.bat=+m[1];e.chg=!!m[2]}}
 e.has=e.lat!=null&&e.lon!=null;return e}
var GS={refused:"refusée par l'expéditeur",declined:"envoyé sans position (choix de l'expéditeur)",failed:"localisation impossible au moment de l'envoi",unavailable:"appareil sans localisation",unknown:"non captée"};
function hasC(x){return!!(x.phone||x.email)}
function dev(u){u=u||"";return(/iPhone|iPad/.test(u)?"iPhone/iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac OS/.test(u)?"Mac":"Autre")+" · "+(/Edg\//.test(u)?"Edge":/SamsungBrowser/.test(u)?"Samsung":/FBAN|FBAV|Instagram/.test(u)?"Appli sociale":/CriOS|Chrome\//.test(u)?"Chrome":/Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"autre")}
var SL={new:"Non lu",read:"Lu",replied:"Répondu",archived:"Archivé",flagged:"Signalé"};
function txt(x){return["Témoignage · recherche Luka Gaugein","Reçu le : "+full(x.created_at),"Motif : "+(ext(x).reason||"—"),"Nom : "+(x.name||"anonyme"),"Téléphone : "+(x.phone||"—"),"E-mail : "+(x.email||"—"),"Quand : "+(x.when_text||"—"),"Où : "+(x.where_text||"—")+(hasPos(x)?"\nPosition : "+x.where_lat+", "+x.where_lon+" · https://www.google.com/maps?q="+x.where_lat+","+x.where_lon:""),"","Message :",x.content||"",x.media_name?"\nPièce jointe : "+x.media_name:""].join("\n")}
function copy(t,label){(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(label+" copié")},function(){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");toast(label+" copié")}catch(e){toast("Copie impossible",1)}a.remove()})}
function gmail(to,su,body){return"https://mail.google.com/mail/?view=cm&fs=1"+(to?"&to="+encodeURIComponent(to):"")+"&su="+encodeURIComponent(su)+"&body="+encodeURIComponent(body)}
function ding(){if(!sound)return;try{var c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(880,c.currentTime);o.frequency.setValueAtTime(1320,c.currentTime+.12);g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(.12,c.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.4);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.42)}catch(e){}}
var tw=null;function toast(m,err,click){if(!tw){tw=document.createElement("div");tw.className="ib-toasts";tw.setAttribute("aria-live","polite");document.body.appendChild(tw)}
 var t=document.createElement(click?"button":"div");t.type="button";t.className="ib-toast"+(err?" err":"");t.innerHTML=(click?"<b>✉️</b> ":"")+esc(m);if(click)t.onclick=function(){click();t.remove()};tw.appendChild(t);requestAnimationFrame(function(){t.classList.add("in")});setTimeout(function(){t.classList.remove("in");setTimeout(function(){t.remove()},300)},click?9000:3200)}

function ask(title,text,ok){return new Promise(function(res){var w=document.createElement("div");w.className="ib-mw";w.innerHTML='<div class="ib-md" role="alertdialog" aria-modal="true" aria-labelledby="mdT"><h3 id="mdT">'+esc(title)+"</h3><p>"+esc(text)+'</p><div><button type="button" class="ib-b" data-r="0">Annuler</button><button type="button" class="ib-b dngf" data-r="1">'+esc(ok||"Supprimer")+"</button></div></div>";document.body.appendChild(w);requestAnimationFrame(function(){w.classList.add("in")});var b0=w.querySelector('[data-r="0"]');b0.focus();
 function done(v){w.classList.remove("in");setTimeout(function(){w.remove()},200);document.removeEventListener("keydown",k);res(v)}function k(e){if(e.key==="Escape")done(false)}document.addEventListener("keydown",k);w.onclick=function(e){if(e.target===w)return done(false);var b=e.target.closest("[data-r]");if(b)done(b.dataset.r==="1")}})}
A.ask=ask;A.ext=ext;A.dev=dev;A.toast=toast;A.copy=copy;A.gmail=gmail;A.hue=hue;A.ini=ini;
/* ---------- liste ---------- */
var FL=[["all","Tous"],["new","Non lus"],["contact","Avec contact"],["pos","Avec position"],["media","Avec média"],["dess","Secteurs dessinés"],["flagged","Signalés"],["archived","Archivés"]];
function pass(x){var f=ST.f;if(f!=="archived"&&x.status==="archived")return false;if(f==="archived")return x.status==="archived";if(f==="new"&&x.status!=="new"&&x.id!==ST.last)return false;if(f==="contact"&&!hasC(x))return false;if(f==="pos"&&!hasPos(x))return false;if(f==="media"&&!x.media_path)return false;if(f==="flagged"&&x.status!=="flagged")return false;if(f==="dess"&&!(A.trace&&A.trace(x)))return false;
 if(ST.q){var q=ST.q.toLowerCase();return[x.name,x.phone,x.email,x.content,x.where_text,x.when_text,x.note].join(" ").toLowerCase().indexOf(q)>-1}return true}
function rows(){var L=M.filter(pass);L.sort(function(a,b){var na=a.status==="new"||a.id===ST.last,nb=b.status==="new"||b.id===ST.last;if(ST.sort==="unread"&&na!==nb)return na?-1:1;var d=Date.parse(b.created_at)-Date.parse(a.created_at);return ST.sort==="old"?-d:d});return L}
function count(f){var o=ST.f,q=ST.q,l=ST.last;ST.f=f;ST.q="";ST.last=null;var n=M.filter(pass).length;ST.f=o;ST.q=q;ST.last=l;return n}
function item(x){var n=x.name||x.email||"Anonyme",h=hue(x.name||x.id);
 return'<button type="button" class="ib-it'+(x.status==="new"?" unread":"")+(ST.sel===x.id?" sel":!ST.sel&&ST.last===x.id?" lu":"")+'" data-id="'+esc(x.id)+'"><span class="ib-av" style="--h:'+h+'">'+esc(ini(x.name))+'</span><span class="ib-mid"><span class="ib-top"><b>'+esc(n)+"</b><time>"+esc(when(x.created_at))+'</time></span><span class="ib-ex">'+esc(ext(x).body.replace(/\s+/g," ").slice(0,140))+'</span><span class="ib-tags">'+(ext(x).reason?'<i class="t-rs">'+esc(ext(x).reason)+'</i>':"")+
  (x.status==="new"?'<i class="t-new">Nouveau</i>':"")+(x.status==="flagged"?'<i class="t-fl">Signalé</i>':"")+(x.status==="replied"?'<i class="t-ok">Répondu</i>':"")+(hasC(x)?'<i>'+(x.phone?"📞":"")+(x.email?"✉️":"")+" contact</i>":"")+(hasPos(x)?"<i>📍 lieu</i>":"")+(A.trace&&A.trace(x)?'<i class="t-ok">✏️ secteur dessiné</i>':"")+(ext(x).has?'<i class="t-gp">📍 position</i>':'<i class="t-np">position non captée</i>')+(A.puce?A.puce(x):"")+(x.media_path?"<i>"+(/^video/.test(x.media_type)?"🎬":/^audio/.test(x.media_type)?"🎙️":"📷")+" média</i>":"")+"</span></span></button>"}

/* ---------- page ---------- */
A.R.inbox=function(arg){ST.sel=arg||null;var fb=$("fbar");if(fb)fb.style.display="none";
 var L=$("ibL"),p=A.keep.snap(L,arg);if(p){if(arg)p.back=1;ST.pos=p}if(arg)ST.last=arg;
 /* page déjà affichée : on la met à jour sur place au lieu de la reconstruire (la liste, la recherche et la lecture restent où elles sont) */
 render(!L);A.keep.put($("ibL"),ST.pos)};
function render(full){var V=$("view");if(!V)return;
 if(OK===false){V.innerHTML='<div class="card gl"><h3>Messagerie pas encore activée</h3><p class="empty">La table des témoignages n\'existe pas encore dans la base. Lancez le fichier <code>supabase/v4-temoignages.sql</code> dans Supabase (SQL Editor), puis actualisez.</p></div>';return}
 if(OK===null){V.innerHTML=A.barre("Chargement des messages");return}
 var L=rows(),sel=ST.sel&&T.find(function(x){return x.id===ST.sel});
 if(!$("ibL")||full){
  V.innerHTML='<div class="ib'+(sel?" has-sel":"")+'"><section class="ib-l gl"><div class="ib-tb"><input type="search" id="ibQ" placeholder="Rechercher un nom, un lieu, un mot…" value="'+esc(ST.q)+'" aria-label="Rechercher"><select id="ibS" aria-label="Trier"><option value="new">Plus récents</option><option value="old">Plus anciens</option><option value="unread">Non lus d\'abord</option></select></div><div class="ib-fl" id="ibF"></div><div class="ib-list" id="ibL" role="list"></div><div class="ib-ft"><button class="bt2" id="ibCsv">CSV</button><button class="bt2" id="ibJson">JSON</button><button class="bt2" id="ibSnd" aria-pressed="'+sound+'">'+(sound?"🔔 Son activé":"🔕 Son coupé")+'</button></div></section><section class="ib-r gl" id="ibR"></section></div>';
  $("ibS").value=ST.sort;
  $("ibQ").oninput=function(){ST.q=this.value;list(1)};$("ibS").onchange=function(){ST.sort=this.value;list(1)};
  $("ibCsv").onclick=function(){var H=["created_at","status","name","phone","email","when_text","where_text","where_lat","where_lon","content","media_name","country","client_id","note"],q=function(v){v=v==null?"":String(v);return'"'+v.replace(/"/g,'""')+'"'};A.dl("temoignages.csv","\ufeff"+H.join(";")+"\n"+M.map(function(x){return H.map(function(k){return q(x[k])}).join(";")}).join("\n"),"text/csv")};
  $("ibJson").onclick=function(){A.dl("temoignages.json",JSON.stringify(M,null,2),"application/json")};
  $("ibSnd").onclick=function(){sound=!sound;localStorage.setItem("adm_snd",sound?"1":"0");this.textContent=sound?"🔔 Son activé":"🔕 Son coupé";this.setAttribute("aria-pressed",sound);if(sound)ding()};
  $("ibL").onclick=function(e){var b=e.target.closest(".ib-it");if(b)location.hash="#inbox/"+b.dataset.id};
  $("ibF").onclick=function(e){var b=e.target.closest("[data-f]");if(b){ST.f=b.dataset.f;ST.last=null;list(1)}};
  detail(sel)}
 else{document.querySelector(".ib").classList.toggle("has-sel",!!sel);if(sel&&$("ibR").dataset.id!==sel.id)detail(sel);else if(!sel)detail(null)}
 list()}
function list(top){var K=top?null:A.keep.snap($("ibL")),L=rows();$("ibF").innerHTML=FL.map(function(f){var n=count(f[0]);return'<button type="button" data-f="'+f[0]+'" class="'+(ST.f===f[0]?"on":"")+'">'+f[1]+(n?" <em>"+n+"</em>":"")+"</button>"}).join("");
 $("ibL").innerHTML=L.length?L.map(item).join(""):'<p class="empty" style="padding:28px 16px;text-align:center">'+(M.length?"Aucun message pour ce filtre.":"Aucun témoignage pour l'instant. Ils arriveront ici en direct.")+"</p>";if(top)$("ibL").scrollTop=0;else A.keep.put($("ibL"),K)}

/* ---------- lecture ---------- */
function detail(x){var R=$("ibR");if(!R)return;if(mini){mini.remove();mini=null}
 if(!x){R.dataset.id="";R.innerHTML='<div class="ib-none"><span>✉️</span><p>Choisissez un message à gauche.</p><small>'+M.length+" témoignage"+(M.length>1?"s":"")+" · "+M.filter(function(y){return y.status==="new"}).length+" non lu(s)</small></div>";return}
 var ke=R.dataset.id===String(x.id)?[R.scrollTop,window.scrollY]:null;R.dataset.id=x.id;if(x.status==="new")upd(x,{status:"read"}).then(function(){if($("ibL"))list()});
 var E=ext(x),S=A.sess(),cl=x.client_id&&S[x.client_id]?'<a href="#visits/'+esc(x.client_id)+'">Voir la fiche client</a>':x.client_id?"<code>"+esc(x.client_id.slice(0,8))+"</code>":"—";
 var su="Re: votre témoignage · recherche de Luka Gaugein",rb="Bonjour"+(x.name?" "+x.name.split(" ")[0]:"")+",\n\nMerci pour votre témoignage au sujet de Luka.\n\n\n\n— Votre message du "+full(x.created_at)+" —\n"+(x.content||"");
 R.innerHTML='<div class="ib-hd"><a class="ib-back" href="#inbox">‹ Messages</a><span class="ib-av lg" style="--h:'+hue(x.name||x.id)+'">'+esc(ini(x.name))+'</span><div><h2>'+esc(x.name||x.email||"Anonyme")+'</h2><small>'+esc(full(x.created_at))+' · <span class="ib-st s-'+esc(x.status)+'">'+esc(SL[x.status]||x.status)+'</span></small></div></div>'
 +'<div class="ib-acts">'+(x.email?'<a class="ib-b pri" target="_blank" rel="noopener" href="'+esc(gmail(x.email,su,rb))+'" data-rep="1">↩︎ Répondre par Gmail</a>':"")+(x.phone?'<a class="ib-b pri" href="tel:'+esc(x.phone.replace(/[^\d+]/g,""))+'">📞 Appeler</a>':"")
 +'<button class="ib-b" data-a="all">Copier tout</button><button class="ib-b" data-a="msg">Copier le message</button><a class="ib-b" target="_blank" rel="noopener" href="'+esc(gmail("","Témoignage · recherche de Luka Gaugein",txt(x)))+'">Transférer par Gmail</a>'
 +'<button class="ib-b" data-a="unread">Marquer non lu</button><button class="ib-b" data-a="replied">'+(x.status==="replied"?"✓ Répondu":"Marquer répondu")+'</button><button class="ib-b" data-a="flag">'+(x.status==="flagged"?"Retirer le signalement":"⚑ Signaler")+'</button><button class="ib-b" data-a="arch">'+(x.status==="archived"?"Désarchiver":"Archiver")+'</button><button class="ib-b dng" data-a="del">Supprimer</button></div>'
 +(E.reason?'<div class="ib-rs"><small>Motif</small><b>'+esc(E.reason)+"</b></div>":"")+'<div class="ib-msg">'+esc(E.body).replace(TRX,'<a class="ib-b" href="#carte/'+encodeURIComponent(x.id)+'">✏️ Ouvrir le secteur en grand</a>').replace(/\n/g,"<br>")+"</div>"
 +(x.media_path?'<div class="ib-media" id="ibM">'+A.barre("Chargement de la pièce jointe")+'</div>':"")
 +'<dl class="ib-kv"><dt>Téléphone</dt><dd>'+(x.phone?'<a href="tel:'+esc(x.phone.replace(/[^\d+]/g,""))+'">'+esc(x.phone)+"</a>":"—")+"</dd><dt>E-mail</dt><dd>"+(x.email?'<a href="mailto:'+esc(x.email)+'">'+esc(x.email)+"</a>":"—")+"</dd><dt>Quand</dt><dd>"+esc(x.when_text||"—")+"</dd><dt>Où</dt><dd>"+esc(x.where_text||"—")+"</dd><dt>Recontact</dt><dd>"+(x.consent_recontact?"accepté":"non")+(x.consent_updates?" · veut être tenu informé":"")+"</dd><dt>Batterie</dt><dd>"+(E.bat!=null?E.bat+" %"+(E.chg?" · en charge":""):"—")+"</dd><dt>Client</dt><dd>"+cl+"</dd><dt>Appareil</dt><dd>"+esc(dev(x.user_agent))+(x.country?" · "+esc(x.country):"")+"</dd></dl>"
 +'<div class="tk" id="ibTk"></div>'
 +'<div class="ib-pos"><h4>📍 Position</h4>'+(E.has||hasPos(x)?'<div id="ibMap"></div>':"")
 +(E.has?'<p class="ib-pl"><i class="dot s"></i><b>Expéditeur à l\'envoi</b> '+E.lat+", "+E.lon+" (±"+(E.acc||"?")+' m) <a target="_blank" rel="noopener" href="'+GMURL(E.lat,E.lon)+'">Ouvrir dans Maps</a></p>':'<p class="ib-pl ib-nopos"><i class="dot n"></i><b>Position non captée</b> · '+esc(GS[E.gs]||GS.unknown)+"</p>")
 +(hasPos(x)?'<p class="ib-pl"><i class="dot w"></i><b>Lieu indiqué</b> '+x.where_lat+", "+x.where_lon+' <a target="_blank" rel="noopener" href="'+GMURL(x.where_lat,x.where_lon)+'">Ouvrir dans Maps</a></p>':"")+"</div>"
 +(A.trace&&A.trace(x)?'<div class="ca-s" id="ibSec"></div>':"")
 +'<label class="ib-note">Note interne (visible seulement ici)<textarea id="ibNote" rows="3" placeholder="Ex. : transmis à la gendarmerie le…">'+esc(x.note||"")+"</textarea></label>";
 if(A.resume)A.resume(x,$("ibTk"));R.scrollTop=ke?ke[0]:0;if(ke)window.scrollTo(0,ke[1]);
 R.querySelector(".ib-acts").onclick=function(e){var b=e.target.closest("[data-a],[data-rep]");if(!b)return;var a=b.dataset.a;
  if(b.dataset.rep){if(x.status!=="replied")setTimeout(function(){upd(x,{status:"replied"}).then(function(){detail(x);list()})},800);return}
  if(a==="all")return copy(txt(x),"Témoignage");if(a==="msg")return copy(x.content||"","Message");
  var p=a==="unread"?{status:"new"}:a==="replied"?{status:x.status==="replied"?"read":"replied"}:a==="flag"?{status:x.status==="flagged"?"read":"flagged"}:a==="arch"?{status:x.status==="archived"?"read":"archived"}:null;
  if(a==="del"){ask("Supprimer ce témoignage ?","Il disparaît de la messagerie. Cette action est définitive.").then(function(ok){if(!ok)return;upd(x,{is_deleted:true}).then(function(){T=T.filter(function(y){return y.id!==x.id});badge();toast("Message supprimé");location.hash="#inbox"})});return}
  if(p)upd(x,p).then(function(){if(a==="unread"){location.hash="#inbox";return}detail(x);list()})};
 var nt=$("ibNote");nt.onchange=function(){upd(x,{note:nt.value.slice(0,2000)||null}).then(function(){toast("Note enregistrée")})};
 if(x.media_path)media(x);if(hasPos(x)||E.has)map(x,E);if(A.secteur)A.secteur(x)}
function media(x){var M=$("ibM"),go=function(u){if(!M||!$("ibM"))return;var t=x.media_type||"",n=esc(x.media_name||"pièce jointe");
  M.innerHTML=(/^image/.test(t)?'<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Photo jointe au témoignage"></a>':/^video/.test(t)?'<video src="'+esc(u)+'" controls playsinline preload="metadata"></video>':/^audio/.test(t)?'<audio src="'+esc(u)+'" controls></audio>':"")+'<a class="ib-b" href="'+esc(u)+'" target="_blank" rel="noopener" download>⬇︎ Télécharger '+n+"</a>"};
 if(URLS[x.media_path]&&URLS[x.media_path].t>Date.now()-50*60000)return go(URLS[x.media_path].u);
 sb.storage.from(BUCKET).createSignedUrl(x.media_path,3600).then(function(r){if(r.error||!r.data){M.innerHTML='<p class="empty">Pièce jointe introuvable.</p>';return}URLS[x.media_path]={u:r.data.signedUrl,t:Date.now()};go(r.data.signedUrl)})}
/* secteur dessiné au crayon dans « J'ai une info » : affiché en vraies cases par admin-carte.js, sous la carte de position */
var TRX=/https:\/\/luka\.gaugein\.fr\/carte\.html#trace=([\w.\-]+)/;
function map(x,E){if(!window.maplibregl)return;var W=hasPos(x)?[x.where_lon,x.where_lat]:null,P=E&&E.has?[E.lon,E.lat]:null,c=P||W;
 mini=new maplibregl.Map({container:"ibMap",style:{version:8,sources:{s:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"© Esri"},l:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19}},layers:[{id:"bg",type:"background",paint:{"background-color":"#0b0c10"}},{id:"s",type:"raster",source:"s"},{id:"l",type:"raster",source:"l"}]},center:c,zoom:P&&E.acc>300?13:16,attributionControl:{compact:true}});
 window.mapBtn&&mapBtn(mini,c[1],c[0]);if(W){var el=document.createElement("div");el.className="ib-pin";new maplibregl.Marker({element:el,anchor:"bottom"}).setLngLat(W).addTo(mini)}if(P){var d=document.createElement("div");d.className="ib-me";new maplibregl.Marker({element:d}).setLngLat(P).addTo(mini)}if(W&&P&&(W[0]!==P[0]||W[1]!==P[1]))mini.fitBounds([[Math.min(W[0],P[0]),Math.min(W[1],P[1])],[Math.max(W[0],P[0]),Math.max(W[1],P[1])]],{padding:50,maxZoom:17,duration:0})}

/* ---------- styles ---------- */
var css=document.createElement("style");css.textContent=
'.ib-badge.on{display:inline-grid;place-items:center;min-width:22px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;font-style:normal;font-weight:800;background:#e30b2c!important;color:#fff!important;box-shadow:0 0 12px transparent}'+
'.ib{display:grid;grid-template-columns:minmax(300px,400px) 1fr;gap:14px;height:calc(100vh - 150px);min-height:520px}'+
'.ib-l,.ib-r{display:flex;flex-direction:column;min-height:0;overflow:hidden}.ib-r{overflow-y:auto;padding:20px 22px}'+
'.ib-tb{display:flex;gap:8px;padding:12px 12px 8px}.ib-tb input{flex:1;min-width:0;height:38px;padding:0 12px;border-radius:11px;border:1px solid rgb(var(--w)/.12);background:var(--soft);color:var(--x);font:inherit;font-size:14px}.ib-tb select{height:38px;border-radius:11px;border:1px solid rgb(var(--w)/.12);background:var(--card);color:var(--t);font:inherit;font-size:13px;padding:0 8px}'+
'.ib-fl{display:flex;gap:6px;padding:0 12px 10px;overflow-x:auto;scrollbar-width:none}.ib-fl button{flex:none;height:30px;padding:0 11px;border-radius:999px;border:1px solid rgb(var(--w)/.1);background:rgb(var(--w)/.04);color:var(--t);font:600 12.5px inherit;font-family:inherit;cursor:pointer}.ib-fl button.on{background:#e30b2c;border-color:#e30b2c;color:#fff}.ib-fl em{font-style:normal;opacity:.75;margin-left:3px}'+
'.ib-list{flex:1;overflow-y:auto;border-top:1px solid rgb(var(--w)/.06)}'+
'.ib-it{display:flex;gap:12px;width:100%;text-align:left;padding:13px 14px;border:0;border-bottom:1px solid rgb(var(--w)/.05);background:none;color:inherit;font:inherit;cursor:pointer;position:relative}.ib-it:hover{background:rgb(var(--w)/.035)}.ib-it.sel{background:rgba(227,11,44,.1)}.ib-it.sel::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:3px;background:#e30b2c}'+
'.ib-it.unread .ib-top b{color:var(--x);font-weight:800}.ib-it.unread .ib-top time{color:var(--rose);font-weight:700}.ib-it.unread .ib-ex{color:var(--t)}'+
'.ib-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 14px inherit;font-family:inherit;color:#fff;background:linear-gradient(135deg,hsl(var(--h) 70% 45%),hsl(calc(var(--h) + 40) 70% 32%))}.ib-av.lg{width:52px;height:52px;font-size:18px}'+
'.ib-mid{flex:1;min-width:0;display:grid;gap:3px}.ib-top{display:flex;justify-content:space-between;gap:8px}.ib-top b{font-weight:600;color:var(--t);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ib-top time{flex:none;font-size:12px;color:var(--m)}'+
'.ib-ex{font-size:13px;color:var(--m);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
'.ib-tags{display:flex;flex-wrap:wrap;gap:4px}.ib-tags i{font-style:normal;font-size:11px;padding:2px 7px;border-radius:999px;background:rgb(var(--w)/.06);color:var(--m)}.ib-tags .t-new{background:rgba(227,11,44,.18);color:var(--rose)}.ib-tags .t-fl{background:rgba(251,191,36,.16);color:var(--jaune)}.ib-tags .t-ok{background:rgba(52,211,153,.14);color:var(--vert)}'+
'.ib-ft{display:flex;gap:6px;padding:10px 12px;border-top:1px solid rgb(var(--w)/.06)}'+
'.ib-none{height:100%;display:grid;place-content:center;text-align:center;color:var(--m);gap:6px}.ib-none span{font-size:40px;opacity:.6}.ib-none p{margin:0;color:var(--t)}'+
'.ib-hd{display:flex;align-items:center;gap:14px;margin-bottom:16px}.ib-hd h2{margin:0;font-size:20px;color:var(--x)}.ib-hd small{color:var(--m);font-size:13px}.ib-back{display:none}'+
'.ib-st{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:rgb(var(--w)/.08)}.ib-st.s-new{background:rgba(227,11,44,.2);color:var(--rose)}.ib-st.s-flagged{background:rgba(251,191,36,.18);color:var(--jaune)}.ib-st.s-replied{background:rgba(52,211,153,.16);color:var(--vert)}'+
'.ib-acts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}.ib-b{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid rgb(var(--w)/.12);background:rgb(var(--w)/.05);color:var(--t);font:600 13px inherit;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}.ib-b:hover{background:rgb(var(--w)/.09)}.ib-b.pri{background:linear-gradient(180deg,#e30b2c,#e30b2c);border-color:transparent;color:#fff;box-shadow:0 6px 18px transparent}.ib-b.dng{color:var(--rose);border-color:rgba(227,11,44,.35)}'+
'.ib-msg{font-size:16px;line-height:1.65;color:var(--t);padding:18px 20px;border-radius:16px;background:var(--soft);border:1px solid rgb(var(--w)/.08);white-space:normal;word-wrap:break-word;margin-bottom:16px}'+
'.ib-media{margin-bottom:16px;display:grid;gap:8px;justify-items:start}.ib-media img,.ib-media video{max-width:100%;max-height:420px;border-radius:14px;border:1px solid rgb(var(--w)/.1)}.ib-media audio{width:100%}'+
'.ib-kv{display:grid;grid-template-columns:120px 1fr;gap:8px 14px;margin:0 0 16px;font-size:14px}.ib-kv dt{color:var(--m)}.ib-kv dd{margin:0;color:var(--t);word-break:break-word}.ib-kv a{color:var(--rose)}'+
'.ib-rs{display:inline-grid;gap:2px;margin:0 0 10px;padding:8px 12px;border-radius:12px;background:rgba(227,11,44,.1);border:1px solid rgba(227,11,44,.3)}.ib-rs small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--rose)}.ib-rs b{color:var(--x);font-size:15px}.t-rs{background:rgba(227,11,44,.14)!important;color:var(--rose)!important}.t-gp{background:rgba(59,130,246,.16)!important;color:var(--bleu)!important}.t-np{opacity:.6}.ib-pos h4{margin:0;font-size:14px;color:var(--t)}.ib-pl{margin:0;font-size:13px;color:var(--t);display:flex;flex-wrap:wrap;align-items:center;gap:6px}.ib-pl a{color:var(--bleu)}.ib-nopos{color:var(--m)}.ib-pl .dot{width:10px;height:10px;border-radius:50%;display:inline-block}.dot.s{background:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.3)}.dot.w{background:#e30b2c}.dot.n{background:#555;outline:2px solid #777}.ib-me{width:18px;height:18px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 8px rgba(59,130,246,.25),0 0 18px rgba(59,130,246,.8)}'+'.ib-pos{display:grid;gap:8px;margin-bottom:16px;justify-items:start}.ib-pos #ibMap{width:100%;height:240px;border-radius:14px;overflow:hidden;border:1px solid rgb(var(--w)/.1)}.ib-pos .muted{font-size:12px;color:var(--m)}'+
'.ib-pin{width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#e30b2c;border:3px solid #fff;box-shadow:0 0 16px transparent}'+
'.ib-note{display:grid;gap:6px;font-size:12.5px;color:var(--m)}.ib-note textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgb(var(--w)/.12);background:var(--soft);color:var(--x);font:inherit;font-size:14px;padding:10px 12px;resize:vertical}'+
'.ib-mw{position:fixed;inset:0;z-index:3000;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.6);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .2s}.ib-mw.in{opacity:1}.ib-md{width:100%;max-width:400px;box-sizing:border-box;padding:22px;border-radius:20px;background:var(--card);border:1px solid rgb(var(--w)/.12);box-shadow:0 30px 80px rgb(0 0 0/.18);transform:scale(.96);transition:transform .2s}.ib-mw.in .ib-md{transform:none}.ib-md h3{margin:0 0 8px;color:var(--x);font-size:18px}.ib-md p{margin:0 0 18px;color:var(--m);font-size:14px;line-height:1.5}.ib-md div{display:flex;justify-content:flex-end;gap:8px}.ib-b.dngf{background:#e30b2c;border-color:#e30b2c;color:#fff}'+'.ib-toasts{position:fixed;top:14px;right:14px;z-index:2000;display:grid;gap:8px;max-width:min(380px,calc(100vw - 28px))}.ib-toast{padding:12px 14px;border-radius:14px;background:var(--card);border:1px solid rgb(var(--w)/.14);color:var(--x);font:600 13.5px/1.4 inherit;font-family:inherit;text-align:left;box-shadow:0 14px 40px rgb(0 0 0/.18);transform:translateX(20px);opacity:0;transition:.25s;cursor:default}button.ib-toast{cursor:pointer;border-color:rgba(227,11,44,.5)}.ib-toast.in{transform:none;opacity:1}.ib-toast.err{border-color:rgba(227,11,44,.6)}'+
'.ib-b:focus-visible,.ib-it:focus-visible,.ib-fl button:focus-visible{outline:2px solid var(--x);outline-offset:2px}'+
'.ib-it.lu{background:rgba(227,11,44,.09);box-shadow:inset 3px 0 0 #e30b2c}'+
'@media(max-width:900px){.ib{grid-template-columns:1fr;height:auto;min-height:0}.ib-l{height:calc(100vh - 140px)}.ib-r{display:none}.ib.has-sel .ib-l{display:none}.ib.has-sel .ib-r{display:flex}.ib-back{display:inline-block;color:var(--rose);text-decoration:none;font-weight:700;margin-right:4px}.ib-hd{flex-wrap:wrap}.ib-kv{grid-template-columns:96px 1fr}}';
document.head.appendChild(css);
if(cur())A.route();
})();
