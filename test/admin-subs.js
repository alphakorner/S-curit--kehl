/* Carnet des abonnés e-mail : liste, fiche (appareil, visites, position, témoignages), envoi groupé par Gmail. Aucune modification de la base requise.
   Les inscriptions bénévoles (nom, téléphone, position) sont déposées dans la table des messages : elles sont réunies ici avec l'abonné qui a la même adresse. */
(function(){"use strict";
var A=window.ADM;if(!A||!A.ready||!A.sb)return;
var sb=A.sb,esc=A.esc,$=A.$;A.TT.subs="Abonnés e-mails";
var S=[],D=[],OK=null,ST={f:"all",sort:"new",q:"",sel:null,pick:{}},mini=null,started=false,seen={};

function load(){return A.subsAll().then(function(r){
 if(r.error){OK=false;return}var first=OK===null;OK=true;var fresh=[];(r.data||[]).forEach(function(x){if(!first&&!seen[x.id])fresh.push(x.id);seen[x.id]=1});D=r.data||[];fuse();badge();
 if(fresh.length){A.toast&&A.toast("Nouvel abonné : "+(S.find(function(x){return x.id===fresh[0]})||{}).email,0,function(){location.hash="#subs/"+fresh[0]});ST.fresh=fresh}
 if(cur())render()})}
/* un abonné = sa ligne + ses inscriptions bénévoles. Une inscription sans ligne d'abonné est affichée quand même : personne n'est perdu. */
function cle(x){return String(x.email||"").trim().toLowerCase()}
function fuse(){var P={},vu={};(A.ins?A.ins():[]).forEach(function(m){var k=cle(m);(P[k]=P[k]||[]).push(m)});
 function plus(y,L){L.sort(function(a,b){return Date.parse(b.created_at)-Date.parse(a.created_at)});y.ins=L;y.dern=y.created_at;
  L.forEach(function(m){var e=A.ext(m),n=(m.name||[m.first_name,m.last_name].filter(Boolean).join(" ")).trim();if(!y.nom&&n)y.nom=n;if(!y.phone&&m.phone)y.phone=m.phone;if(!y.pos&&e.has)y.pos={lat:e.lat,lon:e.lon,acc:e.acc,t:m.created_at};if(y.bat==null&&e.bat!=null)y.bat=e.bat+" %"+(e.chg?" · en charge":"");if(!y.zone&&m.where_text)y.zone=m.where_text;
   y.consent_updates=y.consent_updates||m.consent_updates;y.consent_recontact=y.consent_recontact||m.consent_recontact;if(!y.client_id&&m.client_id)y.client_id=m.client_id;if(Date.parse(m.created_at)>Date.parse(y.dern))y.dern=m.created_at});return y}
 S=D.map(function(x){var y={},k=cle(x);for(var c in x)y[c]=x[c];vu[k]=1;return plus(y,(P[k]||[]).slice())});
 Object.keys(P).forEach(function(k){if(vu[k])return;var L=P[k].slice(),m=L[L.length-1];S.push(plus({id:"b-"+m.id,virt:true,email:m.email,created_at:m.created_at,source:"inscription bénévole",client_id:m.client_id,session_id:m.session_id,country:m.country},L))})}
/* adresse déjà abonnée qui s'inscrit comme bénévole : la liste ne gagne pas de ligne, on prévient quand même */
A.insNew=function(m){if(D.some(function(x){return cle(x)===cle(m)&&Date.now()-Date.parse(x.created_at)>6e4}))A.toast("Inscription bénévole : "+(m.name||m.email),0,function(){var x=S.find(function(y){return cle(y)===cle(m)});location.hash=x?"#subs/"+x.id:"#subs"})};
/* supprime l'abonné et ses inscriptions : sinon il reviendrait dans la liste */
function suppr(ids){var X=S.filter(function(x){return ids.indexOf(x.id)>-1}),vrai=X.filter(function(x){return!x.virt}).map(function(x){return x.id}),ms=[];X.forEach(function(x){x.ins.forEach(function(m){ms.push(m.id)})});
 return(vrai.length?sb.from("subscribers").delete().in("id",vrai):Promise.resolve({})).then(function(r){if(r.error)return r;D=D.filter(function(x){return vrai.indexOf(x.id)<0});return A.insDel(ms)}).then(function(r){fuse();badge();return r})}
function badge(){var b=$("nS");if(b)b.textContent=S.length||""}
function start(){if(started)return;started=true;load();
 /* temps réel sans changer la base : chaque inscription écrit aussi un événement « subscribe », déjà diffusé en direct */
 sb.channel("subs-live").on("postgres_changes",{event:"INSERT",schema:"public",table:"events",filter:"type=eq.subscribe"},function(){setTimeout(load,400)}).subscribe();
 setInterval(function(){if(!document.hidden)load()},60000)}
sb.auth.getSession().then(function(r){if(r.data&&r.data.session)start()});
sb.auth.onAuthStateChange(function(ev,s){if(!s)return;if(started&&ev==="SIGNED_IN")load();else start()});
function cur(){return(location.hash||"").indexOf("#subs")===0}

/* ---------- jointures ---------- */
function client(x){var SE=A.sess(),k=x.client_id;if(k&&FC[k])return FC[k];if(k)return SE[k]||null;if(x.session_id){var kk=A.KEY({session_id:x.session_id});if(SE[kk])return SE[kk]}
 return x.session_id?A.bySid(x.session_id):null}
var TI=null,TL=null,TN=-1;function tms(x){var T=A.tm?A.tm():[];if(TL!==T||TN!==T.length){TL=T;TN=T.length;TI={};T.forEach(function(t){[t.email&&"@"+t.email.toLowerCase(),t.client_id].forEach(function(k){if(k)(TI[k]=TI[k]||[]).push(t)})})}
 var a=x.email&&TI["@"+x.email.toLowerCase()]||[],b=x.client_id&&TI[x.client_id]||[];return b.length?a.concat(b.filter(function(t){return a.indexOf(t)<0})):a}
/* téléphone de l'abonné : celui de l'inscription bénévole, sinon celui d'un message envoyé avec la même adresse e-mail, le plus récent d'abord */
function tel(x){if(x.phone)return x.phone;tms(x);var L=(x.email&&TI["@"+x.email.toLowerCase()]||[]).filter(function(t){return t.phone});L.sort(function(a,b){return Date.parse(b.created_at)-Date.parse(a.created_at)});return L.length?L[0].phone:""}
function telA(p,c){return p?'<a class="'+(c||"sb-tel")+'" href="tel:'+esc(p.replace(/[^\d+]/g,""))+'">📞 '+esc(p)+"</a>":""}
/* les messages peuvent arriver après la liste : on réaffiche dès qu'ils sont là */
var NT=-1;setInterval(function(){var n=(A.tm?A.tm():[]).length+"/"+(A.ins?A.ins():[]).length;if(n===NT||!OK)return;NT=n;fuse();badge();if(cur()&&$("sbL")){list();var x=ST.sel&&S.find(function(y){return y.id===ST.sel});if(x)detail(x)}},1500);
var FC={};
function full(s){return new Date(s).toLocaleString("fr-FR",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function when(s){var d=new Date(s),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})}
var DEV={mobile:"📱 Mobile",tablette:"Tablette",ordinateur:"💻 Ordinateur"};

/* ---------- liste ---------- */
var FL=[["all","Tous"],["ben","Bénévoles"],["up","Tenus informés"],["rc","Recontact"],["tm","Avec témoignage"],["geo","Avec position"]];
function pass(x){var f=ST.f;if(f==="ben"&&!x.ins.length)return false;if(f==="up"&&!x.consent_updates)return false;if(f==="rc"&&!x.consent_recontact)return false;if(f==="tm"&&!tms(x).length)return false;if(f==="geo"){var o=client(x);if(!x.pos&&!x.zone&&(!o||!o.g.length))return false}
 if(ST.q){var q=ST.q.toLowerCase();return[x.nom,x.zone,x.email,tel(x),x.source,x.country,x.locale].join(" ").toLowerCase().indexOf(q)>-1}return true}
function rows(){var L=S.filter(pass);L.sort(function(a,b){var d=Date.parse(b.dern)-Date.parse(a.dern);return ST.sort==="old"?-d:d});return L}
function cnt(f){var o=ST.f,q=ST.q;ST.f=f;ST.q="";var n=S.filter(pass).length;ST.f=o;ST.q=q;return n}
/* lieu affiché dans la liste : ville déjà connue, sinon commune donnée à l'inscription, sinon coordonnées */
function lieu(x,o){var p=x.pos||o&&o.g[o.g.length-1],v=p&&A.ville?A.ville(p):"";return p||x.zone?'<i class="t-gp">📍 '+esc(v||x.zone||(+p.lat).toFixed(4)+", "+(+p.lon).toFixed(4))+"</i>":""}
function item(x){var o=client(x),n=tms(x).length;
 return'<div class="ib-it sb-it'+(ST.sel===x.id?" sel":!ST.sel&&ST.last===x.id?" lu":"")+((ST.fresh||[]).indexOf(x.id)>-1?" sb-new":"")+'" data-id="'+esc(x.id)+'" role="button" tabindex="0"><label class="sb-ck" title="Sélectionner"><input type="checkbox" data-pk="'+esc(x.id)+'"'+(ST.pick[x.id]?" checked":"")+'></label><span class="ib-av" style="--h:'+A.hue(x.email)+'">'+esc((x.email||"?")[0].toUpperCase())+'</span><span class="ib-mid"><span class="ib-top"><b>'+esc(x.nom||x.email)+"</b><time>"+esc(when(x.dern))+"</time></span>"+(x.nom?'<span class="ib-ex">'+esc(x.email)+"</span>":"")+(tel(x)?telA(tel(x)):'<span class="sb-tel no">Téléphone non communiqué</span>')+'<span class="ib-tags">'+
  (x.ins.length?'<i class="t-gp">Bénévole</i>':"")+'<i class="'+(x.consent_updates?"t-ok":"")+'">'+(x.consent_updates?"✓":"✕")+" tenu informé</i>"+'<i class="'+(x.consent_recontact?"t-ok":"")+'">'+(x.consent_recontact?"✓":"✕")+" recontact</i>"+(n?'<i class="t-new">✉️ '+n+" témoignage"+(n>1?"s":"")+"</i>":"")+lieu(x,o)+(A.puce?A.puce(x):"")+(o?"<i>"+esc(DEV[o.device]||o.device||"")+"</i>":"")+(x.country?"<i>"+esc(x.country)+"</i>":"")+"</span></span></div>"}

A.R.subs=function(arg){ST.sel=arg||null;var fb=$("fbar");if(fb)fb.style.display="none";
 var L=$("sbL"),p=A.keep.snap(L,arg);if(p){if(arg)p.back=1;ST.pos=p}if(arg)ST.last=arg;
 /* page déjà affichée : on la met à jour sur place au lieu de la reconstruire (la liste, la recherche et la lecture restent où elles sont) */
 render(!L);A.keep.put($("sbL"),ST.pos)};
function render(full_){var V=$("view");if(!V)return;
 if(OK===false){V.innerHTML='<p class="empty">Lecture des abonnés impossible pour l\'instant (connexion ?). Actualisez.</p>';return}
 if(OK===null){V.innerHTML='<p class="empty">Chargement des abonnés…</p>';return}
 var sel=ST.sel&&S.find(function(x){return x.id===ST.sel});
 if(!$("sbL")||full_){
  V.innerHTML='<div class="ib'+(sel?" has-sel":"")+'"><section class="ib-l gl"><div class="ib-tb"><input type="search" id="sbQ" placeholder="Nom, e-mail, téléphone…" value="'+esc(ST.q)+'" aria-label="Rechercher"><select id="sbS" aria-label="Trier"><option value="new">Plus récents</option><option value="old">Plus anciens</option></select></div><div class="ib-fl" id="sbF"></div><div class="sb-bulk" id="sbB"></div><div class="ib-list" id="sbL"></div><div class="ib-ft"><button class="bt2" id="sbCsv">Exporter CSV</button></div></section><section class="ib-r gl" id="sbR"></section></div>';
  $("sbS").value=ST.sort;$("sbQ").oninput=function(){ST.q=this.value;list(1)};$("sbS").onchange=function(){ST.sort=this.value;list(1)};
  $("sbF").onclick=function(e){var b=e.target.closest("[data-f]");if(b){ST.f=b.dataset.f;list(1)}};
  $("sbL").addEventListener("change",function(e){var c=e.target.closest("[data-pk]");if(c){if(c.checked)ST.pick[c.dataset.pk]=1;else delete ST.pick[c.dataset.pk];bulk()}});
  $("sbL").addEventListener("click",function(e){if(e.target.closest(".sb-ck,a"))return;var b=e.target.closest(".sb-it");if(b)location.hash="#subs/"+b.dataset.id});
  $("sbL").addEventListener("keydown",function(e){if(e.key==="Enter"){var b=e.target.closest(".sb-it");if(b)location.hash="#subs/"+b.dataset.id}});
  $("sbCsv").onclick=function(){var q=function(v){v=v==null?"":String(v);return'"'+v.replace(/"/g,'""')+'"'},H=["Inscrit le","Nom","Bénévole","E-mail","Téléphone","Tenu informé","Recontact","Source","Pays","Langue","Appareil","Visites","Dernière visite","Position","Commune","Témoignages"];
   A.dl("abonnes.csv","\ufeff"+H.join(";")+"\n"+rows().map(function(x){var o=client(x),g=x.pos||o&&o.g[o.g.length-1];return[new Date(x.created_at).toLocaleString("fr-FR"),x.nom,x.ins.length?"oui":"non",x.email,tel(x),x.consent_updates?"oui":"non",x.consent_recontact?"oui":"non",x.source,x.country,x.locale,o?[o.device,o.os,o.browser].filter(Boolean).join(" "):"",o?o.nsess:"",o?new Date(o.end).toLocaleString("fr-FR"):"",g?g.lat+", "+g.lon:"",x.zone||x.pos&&A.ville&&A.ville(x.pos)||"",tms(x).length].map(q).join(";")}).join("\n"),"text/csv")};
  detail(sel)}
 else{document.querySelector(".ib").classList.toggle("has-sel",!!sel);if(sel&&$("sbR").dataset.id!==sel.id)detail(sel);else if(!sel)detail(null)}
 list()}
function list(top){var K=top?null:A.keep.snap($("sbL")),L=rows();$("sbF").innerHTML=FL.map(function(f){var n=cnt(f[0]);return'<button type="button" data-f="'+f[0]+'" class="'+(ST.f===f[0]?"on":"")+'">'+f[1]+(n?" <em>"+n+"</em>":"")+"</button>"}).join("");
 $("sbL").innerHTML=L.length?L.map(item).join(""):'<p class="empty" style="padding:28px 16px;text-align:center">'+(S.length?"Aucun abonné pour ce filtre.":"Aucun abonné pour l'instant. Ils apparaîtront ici en direct.")+"</p>";bulk();if(top)$("sbL").scrollTop=0;else A.keep.put($("sbL"),K)}
function bulk(){var B=$("sbB");if(!B)return;var ids=Object.keys(ST.pick).filter(function(id){return S.some(function(x){return x.id===id})}),L=rows();
 B.innerHTML='<label class="sb-all"><input type="checkbox" id="sbAll"'+(L.length&&L.every(function(x){return ST.pick[x.id]})?" checked":"")+'> Tout sélectionner</label>'+(ids.length?'<span>'+ids.length+' sélectionné'+(ids.length>1?"s":"")+'</span><button class="ib-b dng" id="sbDel">🗑 Supprimer</button><a class="ib-b pri" id="sbGm" target="_blank" rel="noopener" href="#">✉️ Écrire dans Gmail (en Cci)</a><button class="ib-b" id="sbCp">Copier les adresses</button>':'<button class="ib-b" id="sbUp">Sélectionner les « tenus informés »</button>');
 $("sbAll").onchange=function(){var on=this.checked;L.forEach(function(x){if(on)ST.pick[x.id]=1;else delete ST.pick[x.id]});list()};
 var em=ids.map(function(id){return S.find(function(x){return x.id===id}).email});
 if($("sbGm"))$("sbGm").href="https://mail.google.com/mail/?view=cm&fs=1&bcc="+encodeURIComponent(em.join(","))+"&su="+encodeURIComponent("Recherche de Luka Gaugein · des nouvelles");
 if($("sbDel"))$("sbDel").onclick=function(){var n=ids.length;A.ask("Supprimer "+n+" abonné"+(n>1?"s":"")+" ?","Les adresses sélectionnées sont supprimées définitivement de la base. Ces personnes ne recevront plus de nouvelles.").then(function(ok){if(!ok)return;suppr(ids).then(function(r){if(r.error)return A.toast("Échec : "+r.error.message,1);ids.forEach(function(id){delete ST.pick[id]});A.toast(n+" abonné"+(n>1?"s":"")+" supprimé"+(n>1?"s":""));if(ST.sel&&ids.indexOf(ST.sel)>-1)location.hash="#subs";else list()})})};
 if($("sbCp"))$("sbCp").onclick=function(){A.copy(em.join(", "),em.length+" adresse"+(em.length>1?"s":""))};
 if($("sbUp"))$("sbUp").onclick=function(){ST.pick={};S.forEach(function(x){if(x.consent_updates)ST.pick[x.id]=1});list()}}

/* ---------- fiche ---------- */
function detail(x){var R=$("sbR");if(!R)return;if(mini){mini.remove();mini=null}
 if(!x){R.dataset.id="";var up=S.filter(function(y){return y.consent_updates}).length;R.innerHTML='<div class="ib-none"><span>📧</span><p>Choisissez un abonné à gauche.</p><small>'+S.length+" abonné"+(S.length>1?"s":"")+" · "+up+" veulent être tenus informés</small></div>";return}
 /* fiche complète : tout l'historique de l'appareil, demandé à l'ouverture */
 if(x.client_id&&FC[x.client_id]===undefined){FC[x.client_id]=null;A.fullOf(x.client_id).then(function(f){if(f){FC[x.client_id]=f;var r=$("sbR");if(cur()&&r&&r.dataset.id===String(x.id))detail(x)}},function(){delete FC[x.client_id]})}
 var ke=R.dataset.id===String(x.id)?[R.scrollTop,window.scrollY]:null;R.dataset.id=x.id;var o=client(x),T=tms(x),f=o&&(o.last||o.first)||{},g=o&&o.g.length?o.g[o.g.length-1]:null;
 var pages={};if(o)o.v.forEach(function(v){pages[v.page]=(pages[v.page]||0)+1});
 var lien=function(p){return'<a class="ib-b" target="_blank" rel="noopener" href="https://www.google.com/maps?q='+p.lat+","+p.lon+'">Google Maps</a>'},der=x.pos||g;
 var posH='<h3 class="sb-h">Position</h3>'+(der?'<div class="ib-pos"><div id="sbMap"></div><b id="sbV">'+esc(A.ville&&A.ville(der)||"")+"</b>"+(x.pos?'<span class="muted">À l\'inscription : '+x.pos.lat+", "+x.pos.lon+" (±"+(x.pos.acc||"?")+" m) · "+esc(full(x.pos.t))+"</span>":"")+(g?'<span class="muted">Dernière visite : '+g.lat+", "+g.lon+" (±"+g.accuracy+" m) · "+esc(full(g.created_at))+" · "+o.g.length+" point"+(o.g.length>1?"s":"")+"</span>":"")+'<div style="display:flex;gap:6px;flex-wrap:wrap">'+lien(der)+(g?'<button class="ib-b" data-a="kml">Export KML du parcours</button>':"")+"</div></div>":'<p class="empty">'+(x.zone?"GPS non partagé. Commune donnée : "+esc(x.zone)+".":"Position non partagée.")+"</p>");
 R.innerHTML='<div class="ib-hd"><a class="ib-back" href="#subs">‹ Abonnés</a><span class="ib-av lg" style="--h:'+A.hue(x.email)+'">'+esc((x.email||"?")[0].toUpperCase())+'</span><div><h2 style="word-break:break-all">'+esc(x.nom||x.email)+'</h2><small>Inscrit le '+esc(full(x.created_at))+(x.source?" · via "+esc(x.source):"")+"</small></div></div>"
 +'<div class="ib-acts"><a class="ib-b pri" target="_blank" rel="noopener" href="'+esc(A.gmail(x.email,"Recherche de Luka Gaugein",""))+'">✉️ Écrire dans Gmail</a><button class="ib-b" data-a="cp">Copier l\'e-mail</button>'+telA(tel(x),"ib-b")+(o?'<a class="ib-b" href="#visits/'+esc(o.sid)+'">Fiche visiteur complète</a>':"")+'<button class="ib-b dng" data-a="del">Supprimer</button></div>'
 +'<dl class="ib-kv"><dt>Nom</dt><dd>'+esc(x.nom||"Non communiqué")+"</dd><dt>Bénévole</dt><dd>"+(x.ins.length?"oui, depuis le "+esc(full(x.ins[x.ins.length-1].created_at)):"non")+"</dd><dt>E-mail</dt><dd>"+esc(x.email)+"</dd><dt>Téléphone</dt><dd>"+(telA(tel(x))||"Non communiqué")+"</dd>"+(x.zone?"<dt>Commune</dt><dd>"+esc(x.zone)+"</dd>":"")+(x.bat!=null?"<dt>Batterie</dt><dd>"+esc(x.bat)+"</dd>":"")+"</dl>"+posH
 +'<div class="sb-cons"><div class="'+(x.consent_updates?"on":"")+'"><b>'+(x.consent_updates?"✓":"✕")+'</b>Être tenu informé des suites</div><div class="'+(x.consent_recontact?"on":"")+'"><b>'+(x.consent_recontact?"✓":"✕")+'</b>Être recontacté en cas de besoin</div></div>'
 +'<h3 class="sb-h">Appareil et visites</h3>'+(o?'<dl class="ib-kv"><dt>Appareil</dt><dd>'+esc([DEV[o.device]||o.device,o.os,o.browser,f.screen].filter(Boolean).join(" · ")||"—")+"</dd><dt>Réseau</dt><dd>"+esc([f.connection_type?"vitesse niveau "+String(f.connection_type).toUpperCase():"",f.downlink!=null?f.downlink+" Mb/s":""].filter(Boolean).join(" · ")||"—")+"</dd><dt>Pays · langue</dt><dd>"+esc([o.country||x.country,f.langs||o.lang||x.locale].filter(Boolean).join(" · ")||"—")+"</dd><dt>Visites</dt><dd>"+o.nsess+" visite"+(o.nsess>1?"s":"")+" · "+o.pages+" page"+(o.pages>1?"s":"")+" vue"+(o.pages>1?"s":"")+"</dd><dt>Première visite</dt><dd>"+esc(full(o.start))+"</dd><dt>Dernière activité</dt><dd>"+esc(full(o.end))+"</dd><dt>Pages</dt><dd>"+esc(Object.keys(pages).map(function(k){return k.replace(".html","")+" ×"+pages[k]}).join(", ")||"—")+"</dd><dt>Venu par</dt><dd>"+esc(f.referrer||f.utm_source||"accès direct")+"</dd></dl>":x.ins.length&&x.ins[0].user_agent?'<dl class="ib-kv"><dt>Appareil</dt><dd>'+esc(A.dev(x.ins[0].user_agent))+"</dd><dt>Pays</dt><dd>"+esc(x.country||x.ins[0].country||"—")+"</dd></dl>":'<p class="empty">Visite non retrouvée dans les données chargées (inscription faite avant le suivi par client, ou bloqueur).</p>')
 +'<div class="tk" id="sbTk"></div>'
 +'<h3 class="sb-h">Témoignages ('+T.length+")</h3>"+(T.length?T.map(function(t){return'<a class="sb-tm" href="#inbox/'+esc(t.id)+'"><time>'+esc(full(t.created_at))+"</time>"+esc((t.content||"").slice(0,220))+"</a>"}).join(""):'<p class="empty">Aucun témoignage envoyé.</p>')
 if(A.resume)A.resume(x,$("sbTk"));R.scrollTop=ke?ke[0]:0;if(ke)window.scrollTo(0,ke[1]);
 R.querySelector(".ib-acts").onclick=function(e){var b=e.target.closest("[data-a]");if(!b)return;
  if(b.dataset.a==="cp")return A.copy(x.email,"E-mail");
  if(b.dataset.a==="del"){A.ask("Supprimer cet abonné ?",x.email+" sera supprimé définitivement de la base."+(x.ins.length?" Son inscription bénévole (nom, téléphone, position) est supprimée avec.":"")+(tms(x).length?" Ses témoignages restent dans la Messagerie.":"")).then(function(ok){if(!ok)return;suppr([x.id]).then(function(r){if(r.error)return A.toast("Échec : "+r.error.message,1);delete ST.pick[x.id];A.toast("Abonné supprimé");location.hash="#subs"})})}};
 var kb=R.querySelector('[data-a="kml"]');if(kb)kb.onclick=function(){A.dl("parcours-"+x.email.split("@")[0]+".kml",'<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Parcours '+esc(x.email)+"</name>"+o.g.map(function(p){return"<Placemark><name>"+esc(new Date(p.created_at).toLocaleString("fr-FR"))+"</name><description>±"+p.accuracy+" m</description><Point><coordinates>"+p.lon+","+p.lat+",0</coordinates></Point></Placemark>"}).join("")+(o.g.length>1?"<Placemark><name>Trajet</name><LineString><coordinates>"+o.g.map(function(p){return p.lon+","+p.lat+",0"}).join(" ")+"</coordinates></LineString></Placemark>":"")+"</Document></kml>","application/vnd.google-earth.kml+xml")};
 if(der&&A.geocode)A.geocode(der,function(v){var e=$("sbV");if(e&&R.dataset.id===String(x.id))e.textContent=v==="—"?"":v});
 if(der&&window.maplibregl){var c=[der.lon,der.lat],PT=(o?o.g.map(function(p){return{lat:p.lat,lon:p.lon}}):[]);if(x.pos)PT.push(x.pos);mini=new maplibregl.Map({container:"sbMap",style:{version:8,sources:{s:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"© Esri"},l:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19}},layers:[{id:"bg",type:"background",paint:{"background-color":"#0b0c10"}},{id:"s",type:"raster",source:"s"},{id:"l",type:"raster",source:"l"}]},center:c,zoom:15,attributionControl:{compact:true}});
  PT.forEach(function(p,i){var el=document.createElement("div"),fin=i===PT.length-1;el.className=fin?"ib-pin":"sb-dot";new maplibregl.Marker({element:el,anchor:fin?"bottom":"center"}).setLngLat([p.lon,p.lat]).addTo(mini)});
  if(PT.length>1){var bb=new maplibregl.LngLatBounds();PT.forEach(function(p){bb.extend([p.lon,p.lat])});mini.fitBounds(bb,{padding:40,maxZoom:16,duration:0})}}}

var css=document.createElement("style");css.textContent=
'.sb-tel{font-size:14px;font-weight:700;color:#4ade80;text-decoration:none;width:max-content;max-width:100%}.sb-tel.no{color:#fff;opacity:.6;font-weight:400;font-size:12.5px}'+
'.sb-it{cursor:pointer;align-items:flex-start}.sb-ck{flex:none;display:grid;place-items:center;width:22px;height:40px;cursor:pointer}.sb-ck input{width:17px;height:17px;accent-color:#e30b2c;cursor:pointer}'+
'.sb-it .ib-tags i.t-ok{background:rgba(52,211,153,.14);color:#6ee7b7}.sb-it .ib-top b{font-weight:600;color:#e5e7eb}'+
'.sb-new{animation:sbIn 1.6s ease}@keyframes sbIn{0%{background:rgba(52,211,153,.25)}100%{background:transparent}}'+
'.sb-bulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:0 12px 10px;font-size:13px;color:#aab0b9}.sb-all{display:flex;align-items:center;gap:6px;cursor:pointer}.sb-all input{accent-color:#e30b2c;width:16px;height:16px}'+
'.sb-cons{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px}.sb-cons div{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);color:#8b8d9a;font-size:14px}.sb-cons div b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);flex:none}.sb-cons div.on{color:#e5e7eb;border-color:rgba(52,211,153,.35);background:rgba(52,211,153,.08)}.sb-cons div.on b{background:#10b981;color:#fff}'+
'.sb-h{margin:18px 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8b8d9a}'+
'#sbMap{width:100%;height:240px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.1)}.sb-dot{width:10px;height:10px;border-radius:50%;background:#ff8a9c;border:2px solid #fff}'+
'.sb-tm{display:block;padding:12px 14px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);color:#e5e7eb;text-decoration:none;font-size:14px;line-height:1.5;margin-bottom:8px}.sb-tm:hover{border-color:rgba(227,11,44,.45)}.sb-tm time{display:block;font-size:12px;color:#8b8d9a;margin-bottom:4px}'+
'.sb-ev{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:13.5px}.sb-ev li{display:flex;gap:10px;color:#e5e7eb}.sb-ev time{flex:none;width:96px;color:#8b8d9a;font-variant-numeric:tabular-nums}.sb-ev .muted{color:#8b8d9a}'+
'@media(max-width:900px){.sb-cons{grid-template-columns:1fr}}';
document.head.appendChild(css);
if(cur())A.route();
})();
