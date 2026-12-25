/* Carnet des abonnés e-mail : liste, fiche (appareil, visites, position, témoignages), envoi groupé par Gmail. Aucune modification de la base requise. */
(function(){"use strict";
var A=window.ADM;if(!A||!A.ready||!A.sb)return;
var sb=A.sb,esc=A.esc,$=A.$;A.TT.subs="Abonnés e-mails";
var S=[],OK=null,ST={f:"all",sort:"new",q:"",sel:null,pick:{}},mini=null,started=false,seen={};

function load(){return sb.from("subscribers").select("*").order("created_at",{ascending:false}).limit(5000).then(function(r){
 if(r.error){OK=false;return}var first=OK===null;OK=true;var fresh=[];(r.data||[]).forEach(function(x){if(!first&&!seen[x.id])fresh.push(x.id);seen[x.id]=1});S=r.data||[];badge();
 if(fresh.length){A.toast&&A.toast("Nouvel abonné : "+(S.find(function(x){return x.id===fresh[0]})||{}).email,0,function(){location.hash="#subs/"+fresh[0]});ST.fresh=fresh}
 if(cur())render()})}
function badge(){var b=$("nS");if(b)b.textContent=S.length||""}
function start(){if(started)return;started=true;load();
 /* temps réel sans changer la base : chaque inscription écrit aussi un événement « subscribe », déjà diffusé en direct */
 sb.channel("subs-live").on("postgres_changes",{event:"INSERT",schema:"public",table:"events",filter:"type=eq.subscribe"},function(){setTimeout(load,400)}).subscribe();
 setInterval(load,60000)}
sb.auth.getSession().then(function(r){if(r.data&&r.data.session)start()});
sb.auth.onAuthStateChange(function(ev,s){if(!s)return;if(started&&ev==="SIGNED_IN")load();else start()});
function cur(){return(location.hash||"").indexOf("#subs")===0}

/* ---------- jointures ---------- */
function client(x){var SE=A.sess(),k=x.client_id;if(k&&SE[k])return SE[k];var R=A.raw(),v=x.session_id&&R.v.find(function(y){return y.session_id===x.session_id});if(v){var kk=A.KEY(v);if(SE[kk])return SE[kk]}
 if(x.session_id)for(var id in SE){if(SE[id].sids&&SE[id].sids[x.session_id])return SE[id]}return null}
function tms(x){var T=A.tm?A.tm():[];return T.filter(function(t){return(x.email&&t.email&&t.email.toLowerCase()===x.email.toLowerCase())||(x.client_id&&t.client_id===x.client_id)})}
function full(s){return new Date(s).toLocaleString("fr-FR",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function when(s){var d=new Date(s),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})}
var DEV={mobile:"📱 Mobile",tablette:"Tablette",ordinateur:"💻 Ordinateur"};
var LB={camera_engaged:"A regardé les caméras",map_engaged:"A utilisé la carte",wizard_open:"A ouvert « J'ai une info »",wizard_send:"A envoyé un témoignage",subscribe:"S'est inscrit",call_click:"A appuyé sur un numéro",press_open:"A ouvert la revue de presse",share_open:"A ouvert le partage",geo_consent:"Position",map_poi_click:"Clic sur un point de la carte",camera_button_click:"Bouton caméras",map_open_full:"Carte en grand",page_leave:"A quitté la page",section_view:"A vu la section"};

/* ---------- liste ---------- */
var FL=[["all","Tous"],["up","Tenus informés"],["rc","Recontact"],["tm","Avec témoignage"],["geo","Avec position"]];
function pass(x){var f=ST.f;if(f==="up"&&!x.consent_updates)return false;if(f==="rc"&&!x.consent_recontact)return false;if(f==="tm"&&!tms(x).length)return false;if(f==="geo"){var o=client(x);if(!o||!o.g.length)return false}
 if(ST.q){var q=ST.q.toLowerCase();return[x.email,x.source,x.country,x.locale].join(" ").toLowerCase().indexOf(q)>-1}return true}
function rows(){var L=S.filter(pass);L.sort(function(a,b){var d=Date.parse(b.created_at)-Date.parse(a.created_at);return ST.sort==="old"?-d:d});return L}
function cnt(f){var o=ST.f,q=ST.q;ST.f=f;ST.q="";var n=S.filter(pass).length;ST.f=o;ST.q=q;return n}
function item(x){var o=client(x),n=tms(x).length;
 return'<div class="ib-it sb-it'+(ST.sel===x.id?" sel":"")+((ST.fresh||[]).indexOf(x.id)>-1?" sb-new":"")+'" data-id="'+esc(x.id)+'" role="button" tabindex="0"><label class="sb-ck" title="Sélectionner"><input type="checkbox" data-pk="'+esc(x.id)+'"'+(ST.pick[x.id]?" checked":"")+'></label><span class="ib-av" style="--h:'+A.hue(x.email)+'">'+esc((x.email||"?")[0].toUpperCase())+'</span><span class="ib-mid"><span class="ib-top"><b>'+esc(x.email)+"</b><time>"+esc(when(x.created_at))+'</time></span><span class="ib-tags">'+
  '<i class="'+(x.consent_updates?"t-ok":"")+'">'+(x.consent_updates?"✓":"✕")+" tenu informé</i>"+'<i class="'+(x.consent_recontact?"t-ok":"")+'">'+(x.consent_recontact?"✓":"✕")+" recontact</i>"+(n?'<i class="t-new">✉️ '+n+" témoignage"+(n>1?"s":"")+"</i>":"")+(o&&o.g.length?"<i>📍 position</i>":"")+(o?"<i>"+esc(DEV[o.device]||o.device||"")+"</i>":"")+(x.country?"<i>"+esc(x.country)+"</i>":"")+"</span></span></div>"}

A.R.subs=function(arg){ST.sel=arg||null;var fb=$("fbar");if(fb)fb.style.display="none";render(true)};
function render(full_){var V=$("view");if(!V)return;
 if(OK===false){V.innerHTML='<p class="empty">Lecture des abonnés impossible pour l\'instant (connexion ?). Actualisez.</p>';return}
 if(OK===null){V.innerHTML='<p class="empty">Chargement des abonnés…</p>';return}
 var sel=ST.sel&&S.find(function(x){return x.id===ST.sel});
 if(!$("sbL")||full_){
  V.innerHTML='<div class="ib'+(sel?" has-sel":"")+'"><section class="ib-l gl"><div class="ib-tb"><input type="search" id="sbQ" placeholder="Rechercher un e-mail…" value="'+esc(ST.q)+'" aria-label="Rechercher"><select id="sbS" aria-label="Trier"><option value="new">Plus récents</option><option value="old">Plus anciens</option></select></div><div class="ib-fl" id="sbF"></div><div class="sb-bulk" id="sbB"></div><div class="ib-list" id="sbL"></div><div class="ib-ft"><button class="bt2" id="sbCsv">Exporter CSV</button></div></section><section class="ib-r gl" id="sbR"></section></div>';
  $("sbS").value=ST.sort;$("sbQ").oninput=function(){ST.q=this.value;list()};$("sbS").onchange=function(){ST.sort=this.value;list()};
  $("sbF").onclick=function(e){var b=e.target.closest("[data-f]");if(b){ST.f=b.dataset.f;list()}};
  $("sbL").addEventListener("change",function(e){var c=e.target.closest("[data-pk]");if(c){if(c.checked)ST.pick[c.dataset.pk]=1;else delete ST.pick[c.dataset.pk];bulk()}});
  $("sbL").addEventListener("click",function(e){if(e.target.closest(".sb-ck"))return;var b=e.target.closest(".sb-it");if(b)location.hash="#subs/"+b.dataset.id});
  $("sbL").addEventListener("keydown",function(e){if(e.key==="Enter"){var b=e.target.closest(".sb-it");if(b)location.hash="#subs/"+b.dataset.id}});
  $("sbCsv").onclick=function(){var q=function(v){v=v==null?"":String(v);return'"'+v.replace(/"/g,'""')+'"'},H=["Inscrit le","E-mail","Tenu informé","Recontact","Source","Pays","Langue","Appareil","Visites","Dernière visite","Position","Témoignages"];
   A.dl("abonnes.csv","\ufeff"+H.join(";")+"\n"+rows().map(function(x){var o=client(x),g=o&&o.g[o.g.length-1];return[new Date(x.created_at).toLocaleString("fr-FR"),x.email,x.consent_updates?"oui":"non",x.consent_recontact?"oui":"non",x.source,x.country,x.locale,o?[o.device,o.os,o.browser].filter(Boolean).join(" "):"",o?o.nsess:"",o?new Date(o.end).toLocaleString("fr-FR"):"",g?g.lat+", "+g.lon:"",tms(x).length].map(q).join(";")}).join("\n"),"text/csv")};
  detail(sel)}
 else{document.querySelector(".ib").classList.toggle("has-sel",!!sel);if(sel&&$("sbR").dataset.id!==sel.id)detail(sel);else if(!sel)detail(null)}
 list()}
function list(){var L=rows();$("sbF").innerHTML=FL.map(function(f){var n=cnt(f[0]);return'<button type="button" data-f="'+f[0]+'" class="'+(ST.f===f[0]?"on":"")+'">'+f[1]+(n?" <em>"+n+"</em>":"")+"</button>"}).join("");
 $("sbL").innerHTML=L.length?L.map(item).join(""):'<p class="empty" style="padding:28px 16px;text-align:center">'+(S.length?"Aucun abonné pour ce filtre.":"Aucun abonné pour l'instant. Ils apparaîtront ici en direct.")+"</p>";bulk()}
function bulk(){var B=$("sbB");if(!B)return;var ids=Object.keys(ST.pick).filter(function(id){return S.some(function(x){return x.id===id})}),L=rows();
 B.innerHTML='<label class="sb-all"><input type="checkbox" id="sbAll"'+(L.length&&L.every(function(x){return ST.pick[x.id]})?" checked":"")+'> Tout sélectionner</label>'+(ids.length?'<span>'+ids.length+' sélectionné'+(ids.length>1?"s":"")+'</span><button class="ib-b dng" id="sbDel">🗑 Supprimer</button><a class="ib-b pri" id="sbGm" target="_blank" rel="noopener" href="#">✉️ Écrire dans Gmail (en Cci)</a><button class="ib-b" id="sbCp">Copier les adresses</button>':'<button class="ib-b" id="sbUp">Sélectionner les « tenus informés »</button>');
 $("sbAll").onchange=function(){var on=this.checked;L.forEach(function(x){if(on)ST.pick[x.id]=1;else delete ST.pick[x.id]});list()};
 var em=ids.map(function(id){return S.find(function(x){return x.id===id}).email});
 if($("sbGm"))$("sbGm").href="https://mail.google.com/mail/?view=cm&fs=1&bcc="+encodeURIComponent(em.join(","))+"&su="+encodeURIComponent("Recherche de Luka Gaugein · des nouvelles");
 if($("sbDel"))$("sbDel").onclick=function(){var n=ids.length;A.ask("Supprimer "+n+" abonné"+(n>1?"s":"")+" ?","Les adresses sélectionnées sont supprimées définitivement de la base. Ces personnes ne recevront plus de nouvelles.").then(function(ok){if(!ok)return;sb.from("subscribers").delete().in("id",ids).then(function(r){if(r.error)return A.toast("Échec : "+r.error.message,1);S=S.filter(function(x){return ids.indexOf(x.id)<0});ids.forEach(function(id){delete ST.pick[id]});badge();A.toast(n+" abonné"+(n>1?"s":"")+" supprimé"+(n>1?"s":""));if(ST.sel&&ids.indexOf(ST.sel)>-1)location.hash="#subs";else list()})})};
 if($("sbCp"))$("sbCp").onclick=function(){A.copy(em.join(", "),em.length+" adresse"+(em.length>1?"s":""))};
 if($("sbUp"))$("sbUp").onclick=function(){ST.pick={};S.forEach(function(x){if(x.consent_updates)ST.pick[x.id]=1});list()}}

/* ---------- fiche ---------- */
function detail(x){var R=$("sbR");if(!R)return;if(mini){mini.remove();mini=null}
 if(!x){R.dataset.id="";var up=S.filter(function(y){return y.consent_updates}).length;R.innerHTML='<div class="ib-none"><span>📧</span><p>Choisissez un abonné à gauche.</p><small>'+S.length+" abonné"+(S.length>1?"s":"")+" · "+up+" veulent être tenus informés</small></div>";return}
 R.dataset.id=x.id;var o=client(x),T=tms(x),f=o&&(o.last||o.first)||{},EX=function(t){return A.ext?A.ext(t):{body:t.content||"",has:false}};
 var GP=(o?o.g.slice():[]);T.forEach(function(t){var e=EX(t);if(e.has)GP.push({lat:e.lat,lon:e.lon,accuracy:e.acc||0,created_at:t.created_at,tm:1})});GP.sort(function(a,b){return Date.parse(a.created_at)-Date.parse(b.created_at)});
 var WP=T.filter(function(t){return t.where_lat!=null&&t.where_lon!=null}),g=GP.length?GP[GP.length-1]:null;
 var ev=o?o.e.filter(function(e){return LB[e.type]&&e.type!=="section_view"&&e.type!=="page_leave"}).slice(-25).reverse():[];
 var pages={};if(o)o.v.forEach(function(v){pages[v.page]=(pages[v.page]||0)+1});
 R.innerHTML='<div class="ib-hd"><a class="ib-back" href="#subs">‹ Abonnés</a><span class="ib-av lg" style="--h:'+A.hue(x.email)+'">'+esc((x.email||"?")[0].toUpperCase())+'</span><div><h2 style="word-break:break-all">'+esc(x.email)+'</h2><small>Inscrit le '+esc(full(x.created_at))+(x.source?" · via "+esc(x.source):"")+"</small></div></div>"
 +'<div class="ib-acts"><a class="ib-b pri" target="_blank" rel="noopener" href="'+esc(A.gmail(x.email,"Recherche de Luka Gaugein",""))+'">✉️ Écrire dans Gmail</a><button class="ib-b" data-a="cp">Copier l\'e-mail</button>'+(o?'<a class="ib-b" href="#visits/'+esc(o.sid)+'">Fiche visiteur complète</a>':"")+'<button class="ib-b dng" data-a="del">Supprimer</button></div>'
 +'<div class="sb-cons"><div class="'+(x.consent_updates?"on":"")+'"><b>'+(x.consent_updates?"✓":"✕")+'</b>Être tenu informé des suites</div><div class="'+(x.consent_recontact?"on":"")+'"><b>'+(x.consent_recontact?"✓":"✕")+'</b>Être recontacté en cas de besoin</div></div>'
 +'<h3 class="sb-h">Appareil et visites</h3>'+(o?'<dl class="ib-kv"><dt>Appareil</dt><dd>'+esc([DEV[o.device]||o.device,o.os,o.browser,f.screen].filter(Boolean).join(" · ")||"—")+"</dd><dt>Réseau</dt><dd>"+esc([f.connection_type,f.downlink!=null?f.downlink+" Mb/s":""].filter(Boolean).join(" · ")||"—")+"</dd><dt>Pays · langue</dt><dd>"+esc([o.country||x.country,f.langs||o.lang||x.locale].filter(Boolean).join(" · ")||"—")+"</dd><dt>Visites</dt><dd>"+o.nsess+" visite"+(o.nsess>1?"s":"")+" · "+o.pages+" page"+(o.pages>1?"s":"")+" vue"+(o.pages>1?"s":"")+"</dd><dt>Première visite</dt><dd>"+esc(full(o.start))+"</dd><dt>Dernière activité</dt><dd>"+esc(full(o.end))+"</dd><dt>Pages</dt><dd>"+esc(Object.keys(pages).map(function(k){return k.replace(".html","")+" ×"+pages[k]}).join(", ")||"—")+"</dd><dt>Venu par</dt><dd>"+esc(f.referrer||f.utm_source||"accès direct")+"</dd></dl>":'<p class="empty">Visite non retrouvée dans les données chargées (inscription faite avant le suivi par client, ou bloqueur).</p>')
 +'<h3 class="sb-h">Position</h3>'+(g||WP.length?'<div class="ib-pos"><div id="sbMap"></div>'+(g?'<p class="ib-pl"><i class="dot s"></i><b>Dernière position</b> '+g.lat+", "+g.lon+" (±"+g.accuracy+" m) · "+esc(full(g.created_at))+" · "+GP.length+" point"+(GP.length>1?"s":"")+'</p>':'<p class="ib-pl ib-nopos"><i class="dot n"></i><b>Position non captée</b></p>')+(WP.length?'<p class="ib-pl"><i class="dot w"></i><b>Lieu indiqué dans '+(WP.length>1?WP.length+" témoignages":"son témoignage")+'</b></p>':"")+'<div style="display:flex;gap:6px;flex-wrap:wrap">'+(g?'<a class="ib-b" target="_blank" rel="noopener" href="'+GMURL(g.lat,g.lon)+'">Ouvrir dans Maps</a>':"")+'<button class="ib-b" data-a="kml">Export KML du parcours</button></div></div>':'<p class="ib-pl ib-nopos"><i class="dot n"></i><b>Position non captée</b></p>')
 +'<h3 class="sb-h">Témoignages ('+T.length+")</h3>"+(T.length?T.map(function(t){return'<a class="sb-tm" href="#inbox/'+esc(t.id)+'"><time>'+esc(full(t.created_at))+"</time>"+(EX(t).reason?"<b>"+esc(EX(t).reason)+"</b> · ":"")+esc(EX(t).body.slice(0,220))+"</a>"}).join(""):'<p class="empty">Aucun témoignage envoyé.</p>')
 +'<h3 class="sb-h">Activité sur le site</h3>'+(ev.length?'<ul class="sb-ev">'+ev.map(function(e){return"<li><time>"+esc(new Date(e.created_at).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+"</time>"+esc(LB[e.type])+(e.target&&e.type!=="subscribe"?" · <span class=muted>"+esc(e.target)+"</span>":"")+"</li>"}).join("")+"</ul>":'<p class="empty">Pas d\'activité enregistrée.</p>');
 R.scrollTop=0;
 R.querySelector(".ib-acts").onclick=function(e){var b=e.target.closest("[data-a]");if(!b)return;
  if(b.dataset.a==="cp")return A.copy(x.email,"E-mail");
  if(b.dataset.a==="del"){A.ask("Supprimer cet abonné ?",x.email+" sera supprimé définitivement de la base.").then(function(ok){if(!ok)return;sb.from("subscribers").delete().eq("id",x.id).then(function(r){if(r.error)return A.toast("Échec : "+r.error.message,1);S=S.filter(function(y){return y.id!==x.id});delete ST.pick[x.id];badge();A.toast("Abonné supprimé");location.hash="#subs"})})}};
 var kb=R.querySelector('[data-a="kml"]');if(kb)kb.onclick=function(){A.dl("parcours-"+x.email.split("@")[0]+".kml",'<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Parcours '+esc(x.email)+"</name>"+GP.map(function(p){return"<Placemark><name>"+esc(new Date(p.created_at).toLocaleString("fr-FR"))+"</name><description>±"+p.accuracy+" m</description><Point><coordinates>"+p.lon+","+p.lat+",0</coordinates></Point></Placemark>"}).join("")+(GP.length>1?"<Placemark><name>Trajet</name><LineString><coordinates>"+GP.map(function(p){return p.lon+","+p.lat+",0"}).join(" ")+"</coordinates></LineString></Placemark>":"")+"</Document></kml>","application/vnd.google-earth.kml+xml")};
 if((g||WP.length)&&window.maplibregl){var c=g?[g.lon,g.lat]:[WP[0].where_lon,WP[0].where_lat];mini=new maplibregl.Map({container:"sbMap",style:{version:8,sources:{s:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"© Esri"},l:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19}},layers:[{id:"bg",type:"background",paint:{"background-color":"#0b0c10"}},{id:"s",type:"raster",source:"s"},{id:"l",type:"raster",source:"l"}]},center:c,zoom:15,attributionControl:{compact:true}});
  window.mapBtn&&mapBtn(mini,c[1],c[0]);
  GP.forEach(function(p,i){var el=document.createElement("div");el.className=i===GP.length-1?"ib-me":"sb-dot";new maplibregl.Marker({element:el}).setLngLat([p.lon,p.lat]).addTo(mini)});
  WP.forEach(function(t){var el=document.createElement("div");el.className="ib-pin";new maplibregl.Marker({element:el,anchor:"bottom"}).setLngLat([t.where_lon,t.where_lat]).addTo(mini)});
  var AL=GP.map(function(p){return[p.lon,p.lat]}).concat(WP.map(function(t){return[t.where_lon,t.where_lat]}));if(AL.length>1){var bb=new maplibregl.LngLatBounds();AL.forEach(function(p){bb.extend(p)});mini.fitBounds(bb,{padding:40,maxZoom:16,duration:0})}}}

var css=document.createElement("style");css.textContent=
'.sb-it{cursor:pointer;align-items:flex-start}.sb-ck{flex:none;display:grid;place-items:center;width:22px;height:40px;cursor:pointer}.sb-ck input{width:17px;height:17px;accent-color:#ff1f3d;cursor:pointer}'+
'.sb-it .ib-tags i.t-ok{background:rgba(52,211,153,.14);color:#6ee7b7}.sb-it .ib-top b{font-weight:600;color:#e5e7eb}'+
'.sb-new{animation:sbIn 1.6s ease}@keyframes sbIn{0%{background:rgba(52,211,153,.25)}100%{background:transparent}}'+
'.sb-bulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:0 12px 10px;font-size:13px;color:#aab0b9}.sb-all{display:flex;align-items:center;gap:6px;cursor:pointer}.sb-all input{accent-color:#ff1f3d;width:16px;height:16px}'+
'.sb-cons{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px}.sb-cons div{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:#8b8d9a;font-size:14px}.sb-cons div b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);flex:none}.sb-cons div.on{color:#e5e7eb;border-color:rgba(52,211,153,.35);background:rgba(52,211,153,.08)}.sb-cons div.on b{background:#10b981;color:#fff}'+
'.sb-h{margin:18px 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8b8d9a}'+
'#sbMap{width:100%;height:240px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.1)}.sb-dot{width:10px;height:10px;border-radius:50%;background:#60a5fa;border:2px solid #fff}'+
'.sb-tm{display:block;padding:12px 14px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);color:#e5e7eb;text-decoration:none;font-size:14px;line-height:1.5;margin-bottom:8px}.sb-tm:hover{border-color:rgba(255,31,61,.45)}.sb-tm time{display:block;font-size:12px;color:#8b8d9a;margin-bottom:4px}'+
'.sb-ev{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:13.5px}.sb-ev li{display:flex;gap:10px;color:#e5e7eb}.sb-ev time{flex:none;width:96px;color:#8b8d9a;font-variant-numeric:tabular-nums}.sb-ev .muted{color:#8b8d9a}'+
'@media(max-width:900px){.sb-cons{grid-template-columns:1fr}}';
document.head.appendChild(css);
if(cur())A.route();
})();
