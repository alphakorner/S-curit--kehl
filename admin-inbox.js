/* Messagerie des témoignages : boîte de réception dans l'admin (lecture seule pour le compte admin). */
(function(){"use strict";
var A=window.ADM;if(!A||!A.ready||!A.sb)return;
var sb=A.sb,esc=A.esc,$=A.$,BUCKET="testimony-media";
A.TT.inbox="Messagerie";A.tm=function(){return T};
var T=[],OK=null,ST={f:"all",sort:"new",q:"",sel:null},sound=localStorage.getItem("adm_snd")!=="0",URLS={},mini=null,started=false;

/* ---------- données ---------- */
function load(){return sb.from("testimonies").select("*").eq("is_deleted",false).order("created_at",{ascending:false}).limit(2000).then(function(r){
 if(r.error){OK=false;T=[];badge();return}OK=true;T=r.data||[];badge();if(cur())render()})}
function badge(){var n=T.filter(function(x){return x.status==="new"}).length,b=$("nI");if(b){b.textContent=n?n:"";b.classList.toggle("on",n>0)}document.title=(n?"("+n+") ":"")+"Admin · Recherche Luka"}
function upd(x,patch){Object.keys(patch).forEach(function(k){x[k]=patch[k]});badge();return sb.from("testimonies").update(patch).eq("id",x.id).then(function(r){if(r.error)toast("Échec de l'enregistrement : "+r.error.message,1)})}
function start(){if(started)return;started=true;load();
 sb.channel("inbox").on("postgres_changes",{event:"INSERT",schema:"public",table:"testimonies"},function(p){var x=p.new;if(x.is_deleted)return;if(T.some(function(y){return y.id===x.id}))return;T.unshift(x);badge();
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
function hasC(x){return!!(x.phone||x.email)}
function dev(u){u=u||"";return(/iPhone|iPad/.test(u)?"iPhone/iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac OS/.test(u)?"Mac":"Autre")+" · "+(/Edg\//.test(u)?"Edge":/SamsungBrowser/.test(u)?"Samsung":/FBAN|FBAV|Instagram/.test(u)?"Appli sociale":/CriOS|Chrome\//.test(u)?"Chrome":/Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"autre")}
var SL={new:"Non lu",read:"Lu",replied:"Répondu",archived:"Archivé",flagged:"Signalé"};
function txt(x){return["Témoignage · recherche Luka Gaugein","Reçu le : "+full(x.created_at),"Nom : "+(x.name||"anonyme"),"Téléphone : "+(x.phone||"—"),"E-mail : "+(x.email||"—"),"Quand : "+(x.when_text||"—"),"Où : "+(x.where_text||"—")+(hasPos(x)?"\nPosition : "+x.where_lat+", "+x.where_lon+" · https://www.google.com/maps?q="+x.where_lat+","+x.where_lon:""),"","Message :",x.content||"",x.media_name?"\nPièce jointe : "+x.media_name:""].join("\n")}
function copy(t,label){(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(label+" copié")},function(){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");toast(label+" copié")}catch(e){toast("Copie impossible",1)}a.remove()})}
function gmail(to,su,body){return"https://mail.google.com/mail/?view=cm&fs=1"+(to?"&to="+encodeURIComponent(to):"")+"&su="+encodeURIComponent(su)+"&body="+encodeURIComponent(body)}
function ding(){if(!sound)return;try{var c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(880,c.currentTime);o.frequency.setValueAtTime(1320,c.currentTime+.12);g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(.12,c.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.4);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.42)}catch(e){}}
var tw=null;function toast(m,err,click){if(!tw){tw=document.createElement("div");tw.className="ib-toasts";tw.setAttribute("aria-live","polite");document.body.appendChild(tw)}
 var t=document.createElement(click?"button":"div");t.type="button";t.className="ib-toast"+(err?" err":"");t.innerHTML=(click?"<b>✉️</b> ":"")+esc(m);if(click)t.onclick=function(){click();t.remove()};tw.appendChild(t);requestAnimationFrame(function(){t.classList.add("in")});setTimeout(function(){t.classList.remove("in");setTimeout(function(){t.remove()},300)},click?9000:3200)}

A.toast=toast;A.copy=copy;A.gmail=gmail;A.hue=hue;A.ini=ini;
/* ---------- liste ---------- */
var FL=[["all","Tous"],["new","Non lus"],["contact","Avec contact"],["pos","Avec position"],["media","Avec média"],["flagged","Signalés"],["archived","Archivés"]];
function pass(x){var f=ST.f;if(f!=="archived"&&x.status==="archived")return false;if(f==="archived")return x.status==="archived";if(f==="new"&&x.status!=="new")return false;if(f==="contact"&&!hasC(x))return false;if(f==="pos"&&!hasPos(x))return false;if(f==="media"&&!x.media_path)return false;if(f==="flagged"&&x.status!=="flagged")return false;
 if(ST.q){var q=ST.q.toLowerCase();return[x.name,x.phone,x.email,x.content,x.where_text,x.when_text,x.note].join(" ").toLowerCase().indexOf(q)>-1}return true}
function rows(){var L=T.filter(pass);L.sort(function(a,b){if(ST.sort==="unread"&&(a.status==="new")!==(b.status==="new"))return a.status==="new"?-1:1;var d=Date.parse(b.created_at)-Date.parse(a.created_at);return ST.sort==="old"?-d:d});return L}
function count(f){var o=ST.f,q=ST.q;ST.f=f;ST.q="";var n=T.filter(pass).length;ST.f=o;ST.q=q;return n}
function item(x){var n=x.name||"Anonyme",h=hue(x.name||x.id);
 return'<button type="button" class="ib-it'+(x.status==="new"?" unread":"")+(ST.sel===x.id?" sel":"")+'" data-id="'+esc(x.id)+'"><span class="ib-av" style="--h:'+h+'">'+esc(ini(x.name))+'</span><span class="ib-mid"><span class="ib-top"><b>'+esc(n)+"</b><time>"+esc(when(x.created_at))+'</time></span><span class="ib-ex">'+esc((x.content||"").replace(/\s+/g," ").slice(0,140))+'</span><span class="ib-tags">'+
  (x.status==="new"?'<i class="t-new">Nouveau</i>':"")+(x.status==="flagged"?'<i class="t-fl">Signalé</i>':"")+(x.status==="replied"?'<i class="t-ok">Répondu</i>':"")+(hasC(x)?'<i>'+(x.phone?"📞":"")+(x.email?"✉️":"")+" contact</i>":"")+(hasPos(x)?"<i>📍 position</i>":"")+(x.media_path?"<i>"+(/^video/.test(x.media_type)?"🎬":/^audio/.test(x.media_type)?"🎙️":"📷")+" média</i>":"")+"</span></span></button>"}

/* ---------- page ---------- */
A.R.inbox=function(arg){ST.sel=arg||null;var fb=$("fbar");if(fb)fb.style.display="none";render(true)};
function render(full){var V=$("view");if(!V)return;
 if(OK===false){V.innerHTML='<div class="card gl"><h3>Messagerie pas encore activée</h3><p class="empty">La table des témoignages n\'existe pas encore dans la base. Lancez le fichier <code>supabase/v4-temoignages.sql</code> dans Supabase (SQL Editor), puis actualisez.</p></div>';return}
 if(OK===null){V.innerHTML='<p class="empty">Chargement des messages…</p>';return}
 var L=rows(),sel=ST.sel&&T.find(function(x){return x.id===ST.sel});
 if(!$("ibL")||full){
  V.innerHTML='<div class="ib'+(sel?" has-sel":"")+'"><section class="ib-l gl"><div class="ib-tb"><input type="search" id="ibQ" placeholder="Rechercher un nom, un lieu, un mot…" value="'+esc(ST.q)+'" aria-label="Rechercher"><select id="ibS" aria-label="Trier"><option value="new">Plus récents</option><option value="old">Plus anciens</option><option value="unread">Non lus d\'abord</option></select></div><div class="ib-fl" id="ibF"></div><div class="ib-list" id="ibL" role="list"></div><div class="ib-ft"><button class="bt2" id="ibCsv">CSV</button><button class="bt2" id="ibJson">JSON</button><button class="bt2" id="ibSnd" aria-pressed="'+sound+'">'+(sound?"🔔 Son activé":"🔕 Son coupé")+'</button></div></section><section class="ib-r gl" id="ibR"></section></div>';
  $("ibS").value=ST.sort;
  $("ibQ").oninput=function(){ST.q=this.value;list()};$("ibS").onchange=function(){ST.sort=this.value;list()};
  $("ibCsv").onclick=function(){var H=["created_at","status","name","phone","email","when_text","where_text","where_lat","where_lon","content","media_name","country","client_id","note"],q=function(v){v=v==null?"":String(v);return'"'+v.replace(/"/g,'""')+'"'};A.dl("temoignages.csv","\ufeff"+H.join(";")+"\n"+T.map(function(x){return H.map(function(k){return q(x[k])}).join(";")}).join("\n"),"text/csv")};
  $("ibJson").onclick=function(){A.dl("temoignages.json",JSON.stringify(T,null,2),"application/json")};
  $("ibSnd").onclick=function(){sound=!sound;localStorage.setItem("adm_snd",sound?"1":"0");this.textContent=sound?"🔔 Son activé":"🔕 Son coupé";this.setAttribute("aria-pressed",sound);if(sound)ding()};
  $("ibL").onclick=function(e){var b=e.target.closest(".ib-it");if(b)location.hash="#inbox/"+b.dataset.id};
  $("ibF").onclick=function(e){var b=e.target.closest("[data-f]");if(b){ST.f=b.dataset.f;list()}};
  detail(sel)}
 else{document.querySelector(".ib").classList.toggle("has-sel",!!sel);if(sel&&$("ibR").dataset.id!==sel.id)detail(sel);else if(!sel)detail(null)}
 list()}
function list(){var L=rows();$("ibF").innerHTML=FL.map(function(f){var n=count(f[0]);return'<button type="button" data-f="'+f[0]+'" class="'+(ST.f===f[0]?"on":"")+'">'+f[1]+(n?" <em>"+n+"</em>":"")+"</button>"}).join("");
 $("ibL").innerHTML=L.length?L.map(item).join(""):'<p class="empty" style="padding:28px 16px;text-align:center">'+(T.length?"Aucun message pour ce filtre.":"Aucun témoignage pour l'instant. Ils arriveront ici en direct.")+"</p>"}

/* ---------- lecture ---------- */
function detail(x){var R=$("ibR");if(!R)return;if(mini){mini.remove();mini=null}
 if(!x){R.dataset.id="";R.innerHTML='<div class="ib-none"><span>✉️</span><p>Choisissez un message à gauche.</p><small>'+T.length+" témoignage"+(T.length>1?"s":"")+" · "+T.filter(function(y){return y.status==="new"}).length+" non lu(s)</small></div>";return}
 R.dataset.id=x.id;if(x.status==="new")upd(x,{status:"read"}).then(list);
 var S=A.sess(),cl=x.client_id&&S[x.client_id]?'<a href="#visits/'+esc(x.client_id)+'">Voir la fiche client</a>':x.client_id?"<code>"+esc(x.client_id.slice(0,8))+"</code>":"—";
 var su="Re: votre témoignage · recherche de Luka Gaugein",rb="Bonjour"+(x.name?" "+x.name.split(" ")[0]:"")+",\n\nMerci pour votre témoignage au sujet de Luka.\n\n\n\n— Votre message du "+full(x.created_at)+" —\n"+(x.content||"");
 R.innerHTML='<div class="ib-hd"><a class="ib-back" href="#inbox">‹ Messages</a><span class="ib-av lg" style="--h:'+hue(x.name||x.id)+'">'+esc(ini(x.name))+'</span><div><h2>'+esc(x.name||"Anonyme")+'</h2><small>'+esc(full(x.created_at))+' · <span class="ib-st s-'+esc(x.status)+'">'+esc(SL[x.status]||x.status)+'</span></small></div></div>'
 +'<div class="ib-acts">'+(x.email?'<a class="ib-b pri" target="_blank" rel="noopener" href="'+esc(gmail(x.email,su,rb))+'" data-rep="1">↩︎ Répondre par Gmail</a>':"")+(x.phone?'<a class="ib-b pri" href="tel:'+esc(x.phone.replace(/[^\d+]/g,""))+'">📞 Appeler</a>':"")
 +'<button class="ib-b" data-a="all">Copier tout</button><button class="ib-b" data-a="msg">Copier le message</button><a class="ib-b" target="_blank" rel="noopener" href="'+esc(gmail("","Témoignage · recherche de Luka Gaugein",txt(x)))+'">Transférer par Gmail</a>'
 +'<button class="ib-b" data-a="unread">Marquer non lu</button><button class="ib-b" data-a="replied">'+(x.status==="replied"?"✓ Répondu":"Marquer répondu")+'</button><button class="ib-b" data-a="flag">'+(x.status==="flagged"?"Retirer le signalement":"⚑ Signaler")+'</button><button class="ib-b" data-a="arch">'+(x.status==="archived"?"Désarchiver":"Archiver")+'</button><button class="ib-b dng" data-a="del">Supprimer</button></div>'
 +'<div class="ib-msg">'+esc(x.content||"").replace(/\n/g,"<br>")+"</div>"
 +(x.media_path?'<div class="ib-media" id="ibM"><p class="empty">Chargement de la pièce jointe…</p></div>':"")
 +'<dl class="ib-kv"><dt>Téléphone</dt><dd>'+(x.phone?'<a href="tel:'+esc(x.phone.replace(/[^\d+]/g,""))+'">'+esc(x.phone)+"</a>":"—")+"</dd><dt>E-mail</dt><dd>"+(x.email?'<a href="mailto:'+esc(x.email)+'">'+esc(x.email)+"</a>":"—")+"</dd><dt>Quand</dt><dd>"+esc(x.when_text||"—")+"</dd><dt>Où</dt><dd>"+esc(x.where_text||"—")+"</dd><dt>Recontact</dt><dd>"+(x.consent_recontact?"accepté":"non")+(x.consent_updates?" · veut être tenu informé":"")+"</dd><dt>Client</dt><dd>"+cl+"</dd><dt>Appareil</dt><dd>"+esc(dev(x.user_agent))+(x.country?" · "+esc(x.country):"")+"</dd></dl>"
 +(hasPos(x)?'<div class="ib-pos"><div id="ibMap"></div><a class="ib-b" target="_blank" rel="noopener" href="https://www.google.com/maps?q='+x.where_lat+","+x.where_lon+'">Ouvrir dans Google Maps</a><span class="muted">'+x.where_lat+", "+x.where_lon+"</span></div>":"")
 +'<label class="ib-note">Note interne (visible seulement ici)<textarea id="ibNote" rows="3" placeholder="Ex. : transmis à la gendarmerie le…">'+esc(x.note||"")+"</textarea></label>";
 R.scrollTop=0;
 R.querySelector(".ib-acts").onclick=function(e){var b=e.target.closest("[data-a],[data-rep]");if(!b)return;var a=b.dataset.a;
  if(b.dataset.rep){if(x.status!=="replied")setTimeout(function(){upd(x,{status:"replied"}).then(function(){detail(x);list()})},800);return}
  if(a==="all")return copy(txt(x),"Témoignage");if(a==="msg")return copy(x.content||"","Message");
  var p=a==="unread"?{status:"new"}:a==="replied"?{status:x.status==="replied"?"read":"replied"}:a==="flag"?{status:x.status==="flagged"?"read":"flagged"}:a==="arch"?{status:x.status==="archived"?"read":"archived"}:null;
  if(a==="del"){if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Confirmer la suppression";return}upd(x,{is_deleted:true}).then(function(){T=T.filter(function(y){return y.id!==x.id});badge();toast("Message supprimé");location.hash="#inbox"});return}
  if(p)upd(x,p).then(function(){if(a==="unread"){location.hash="#inbox";return}detail(x);list()})};
 var nt=$("ibNote");nt.onchange=function(){upd(x,{note:nt.value.slice(0,2000)||null}).then(function(){toast("Note enregistrée")})};
 if(x.media_path)media(x);if(hasPos(x))map(x)}
function media(x){var M=$("ibM"),go=function(u){if(!M||!$("ibM"))return;var t=x.media_type||"",n=esc(x.media_name||"pièce jointe");
  M.innerHTML=(/^image/.test(t)?'<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Photo jointe au témoignage"></a>':/^video/.test(t)?'<video src="'+esc(u)+'" controls playsinline preload="metadata"></video>':/^audio/.test(t)?'<audio src="'+esc(u)+'" controls></audio>':"")+'<a class="ib-b" href="'+esc(u)+'" target="_blank" rel="noopener" download>⬇︎ Télécharger '+n+"</a>"};
 if(URLS[x.media_path]&&URLS[x.media_path].t>Date.now()-50*60000)return go(URLS[x.media_path].u);
 sb.storage.from(BUCKET).createSignedUrl(x.media_path,3600).then(function(r){if(r.error||!r.data){M.innerHTML='<p class="empty">Pièce jointe introuvable.</p>';return}URLS[x.media_path]={u:r.data.signedUrl,t:Date.now()};go(r.data.signedUrl)})}
function map(x){if(!window.maplibregl)return;var c=[x.where_lon,x.where_lat];
 mini=new maplibregl.Map({container:"ibMap",style:{version:8,sources:{s:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"© Esri"},l:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19}},layers:[{id:"bg",type:"background",paint:{"background-color":"#0b0c10"}},{id:"s",type:"raster",source:"s"},{id:"l",type:"raster",source:"l"}]},center:c,zoom:15.5,attributionControl:{compact:true}});
 var el=document.createElement("div");el.className="ib-pin";new maplibregl.Marker({element:el,anchor:"bottom"}).setLngLat(c).addTo(mini)}

/* ---------- styles ---------- */
var css=document.createElement("style");css.textContent=
'.ib-badge.on{display:inline-grid;place-items:center;min-width:22px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;font-style:normal;font-weight:800;background:#ff1f3d!important;color:#fff!important;box-shadow:0 0 12px rgba(255,31,61,.6)}'+
'.ib{display:grid;grid-template-columns:minmax(300px,400px) 1fr;gap:14px;height:calc(100vh - 150px);min-height:520px}'+
'.ib-l,.ib-r{display:flex;flex-direction:column;min-height:0;overflow:hidden}.ib-r{overflow-y:auto;padding:20px 22px}'+
'.ib-tb{display:flex;gap:8px;padding:12px 12px 8px}.ib-tb input{flex:1;min-width:0;height:38px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:#fff;font:inherit;font-size:14px}.ib-tb select{height:38px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:#15161c;color:#e5e7eb;font:inherit;font-size:13px;padding:0 8px}'+
'.ib-fl{display:flex;gap:6px;padding:0 12px 10px;overflow-x:auto;scrollbar-width:none}.ib-fl button{flex:none;height:30px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#c9cdd4;font:600 12.5px inherit;font-family:inherit;cursor:pointer}.ib-fl button.on{background:#ff1f3d;border-color:#ff1f3d;color:#fff}.ib-fl em{font-style:normal;opacity:.75;margin-left:3px}'+
'.ib-list{flex:1;overflow-y:auto;border-top:1px solid rgba(255,255,255,.06)}'+
'.ib-it{display:flex;gap:12px;width:100%;text-align:left;padding:13px 14px;border:0;border-bottom:1px solid rgba(255,255,255,.05);background:none;color:inherit;font:inherit;cursor:pointer;position:relative}.ib-it:hover{background:rgba(255,255,255,.035)}.ib-it.sel{background:rgba(255,31,61,.1)}.ib-it.sel::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:3px;background:#ff1f3d}'+
'.ib-it.unread .ib-top b{color:#fff;font-weight:800}.ib-it.unread .ib-top time{color:#ff3d5e;font-weight:700}.ib-it.unread .ib-ex{color:#e5e7eb}'+
'.ib-av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 14px inherit;font-family:inherit;color:#fff;background:linear-gradient(135deg,hsl(var(--h) 70% 45%),hsl(calc(var(--h) + 40) 70% 32%))}.ib-av.lg{width:52px;height:52px;font-size:18px}'+
'.ib-mid{flex:1;min-width:0;display:grid;gap:3px}.ib-top{display:flex;justify-content:space-between;gap:8px}.ib-top b{font-weight:600;color:#e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ib-top time{flex:none;font-size:12px;color:#8b8d9a}'+
'.ib-ex{font-size:13px;color:#8b8d9a;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
'.ib-tags{display:flex;flex-wrap:wrap;gap:4px}.ib-tags i{font-style:normal;font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.06);color:#aab0b9}.ib-tags .t-new{background:rgba(255,31,61,.18);color:#ff8a9c}.ib-tags .t-fl{background:rgba(251,191,36,.16);color:#fcd34d}.ib-tags .t-ok{background:rgba(52,211,153,.14);color:#6ee7b7}'+
'.ib-ft{display:flex;gap:6px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.06)}'+
'.ib-none{height:100%;display:grid;place-content:center;text-align:center;color:#8b8d9a;gap:6px}.ib-none span{font-size:40px;opacity:.6}.ib-none p{margin:0;color:#c9cdd4}'+
'.ib-hd{display:flex;align-items:center;gap:14px;margin-bottom:16px}.ib-hd h2{margin:0;font-size:20px;color:#fff}.ib-hd small{color:#8b8d9a;font-size:13px}.ib-back{display:none}'+
'.ib-st{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:rgba(255,255,255,.08)}.ib-st.s-new{background:rgba(255,31,61,.2);color:#ff8a9c}.ib-st.s-flagged{background:rgba(251,191,36,.18);color:#fcd34d}.ib-st.s-replied{background:rgba(52,211,153,.16);color:#6ee7b7}'+
'.ib-acts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}.ib-b{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#e5e7eb;font:600 13px inherit;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}.ib-b:hover{background:rgba(255,255,255,.09)}.ib-b.pri{background:linear-gradient(180deg,#ff3d5e,#e8082c);border-color:transparent;color:#fff;box-shadow:0 6px 18px rgba(255,31,61,.35)}.ib-b.dng{color:#ff8a9c;border-color:rgba(255,31,61,.35)}'+
'.ib-msg{font-size:16px;line-height:1.65;color:#f2f3f5;padding:18px 20px;border-radius:16px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08);white-space:normal;word-wrap:break-word;margin-bottom:16px}'+
'.ib-media{margin-bottom:16px;display:grid;gap:8px;justify-items:start}.ib-media img,.ib-media video{max-width:100%;max-height:420px;border-radius:14px;border:1px solid rgba(255,255,255,.1)}.ib-media audio{width:100%}'+
'.ib-kv{display:grid;grid-template-columns:120px 1fr;gap:8px 14px;margin:0 0 16px;font-size:14px}.ib-kv dt{color:#8b8d9a}.ib-kv dd{margin:0;color:#e5e7eb;word-break:break-word}.ib-kv a{color:#ff8a9c}'+
'.ib-pos{display:grid;gap:8px;margin-bottom:16px;justify-items:start}.ib-pos #ibMap{width:100%;height:240px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.1)}.ib-pos .muted{font-size:12px;color:#8b8d9a}'+
'.ib-pin{width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#ff1f3d;border:3px solid #fff;box-shadow:0 0 16px rgba(255,31,61,.8)}'+
'.ib-note{display:grid;gap:6px;font-size:12.5px;color:#8b8d9a}.ib-note textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:#fff;font:inherit;font-size:14px;padding:10px 12px;resize:vertical}'+
'.ib-toasts{position:fixed;top:14px;right:14px;z-index:2000;display:grid;gap:8px;max-width:min(380px,calc(100vw - 28px))}.ib-toast{padding:12px 14px;border-radius:14px;background:rgba(18,19,24,.96);border:1px solid rgba(255,255,255,.14);color:#fff;font:600 13.5px/1.4 inherit;font-family:inherit;text-align:left;box-shadow:0 14px 40px rgba(0,0,0,.5);transform:translateX(20px);opacity:0;transition:.25s;cursor:default}button.ib-toast{cursor:pointer;border-color:rgba(255,31,61,.5)}.ib-toast.in{transform:none;opacity:1}.ib-toast.err{border-color:rgba(255,31,61,.6)}'+
'.ib-b:focus-visible,.ib-it:focus-visible,.ib-fl button:focus-visible{outline:2px solid #fff;outline-offset:2px}'+
'@media(max-width:900px){.ib{grid-template-columns:1fr;height:auto;min-height:0}.ib-l{height:calc(100vh - 140px)}.ib-r{display:none}.ib.has-sel .ib-l{display:none}.ib.has-sel .ib-r{display:flex}.ib-back{display:inline-block;color:#ff8a9c;text-decoration:none;font-weight:700;margin-right:4px}.ib-hd{flex-wrap:wrap}.ib-kv{grid-template-columns:96px 1fr}}';
document.head.appendChild(css);
if(cur())A.route();
})();
