/*verrou*/(function(h){if(!/^(luka\.gaugein\.fr|alphakorner\.github\.io|localhost|127\.0\.0\.1|luka-gaugein-fr\.translate\.goog|alphakorner-github-io\.translate\.goog|web\.archive\.org)$/.test(h))location.replace("https://luka.gaugein.fr/")})(location.hostname);/*fin*/
/* Outil de coloriage de la carte, ouvert dans l'admin (onglet Carte). Même moteur, mêmes cases et mêmes numéros que la carte publique.
   Rien n'est publié d'ici : le brouillon est remis à l'admin (parent.ADM.carte), qui l'enregistre. */
(function(){"use strict";
var K=window.LKC,P=null;try{P=parent.ADM}catch(e){}if(!K||!P||!P.carte)return;
var map=K.map,$=function(i){return document.getElementById(i)};
/* ---------- types de cases ---------- */
var TY=[["3","Fouillé","#3ddc68"],["5","Drone","#a78bfa"],["4","Rhin / eau","#4da3ff"],["6","Chiens","#f472b6"],["2","À vérifier","#ffa51f"],["7","À refaire","#ff4254"],["1","Non fouillé","#a5aebd"],["0","Retirer","#0b1018"],[".","D’origine","#ffffff"]];
var NOM={};TY.forEach(function(t){NOM[t[0]]=t[1]});
var OUT=[["move","Déplacer",'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>'],
["case","Case",'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>'],
["pin","Pinceau",'<path d="M20 4c-5 2-9 6-11 10l2 2c4-2 8-6 10-11zM8 15c-3 0-4 2-4 5 3 0 6-1 6-4"/>'],
["sec","Secteur",'<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>'],
["rec","Rectangle",'<path stroke-dasharray="3 2.5" d="M4 6h16v12H4z"/><path d="M2 4h4v4H2zM18 16h4v4h-4z" fill="currentColor"/>'],
["las","Entourer",'<path d="M12 4c5 0 9 2.500 9 6s-4 6-9 6-9-2.500-9-6 4-6 9-6zM7 15c-2 1-2 4 0 5"/>']];
var type="3",tool="case",taille=1,vide=false,D={},U=[],RE=[],CLE="lk_ed_brouillon";
try{D=JSON.parse(localStorage.getItem(CLE)||"{}")||{}}catch(e){D={}}

/* ---------- état d'une case ---------- */
function cle(E,N){var s=K.secName(E+50,N+50);return s?s+"-"+K.caseNo(E+50,N+50):""}
function coupe(k){var i=k.lastIndexOf("-");return[k.slice(0,i),+k.slice(i+1)]}
var ORG={};function org(s){return ORG[s]||(ORG[s]=K.secOrg(s))}
function coin(k){var a=coupe(k),o=org(a[0]),q=a[1]-1;return o?[o[0]+(q%10)*100,o[1]+(9-Math.floor(q/10))*100]:null}
function pub(k){var a=coupe(k),v=K.ov().c[a[0]];if(!v)return".";v=String(v);return v.length===1?v:v[a[1]-1]}
function eff(k){var c=coin(k);if(!c)return"0";var g=K.geo(c[0]+50,c[1]+50),x=K.cellAt(g[0],g[1]);return x?String(x.st):"0"}
function vu(k){return D[k]&&D[k]!=="."?D[k]:eff(k)}
/* pose une valeur ; ne garde dans le brouillon que ce qui change vraiment la carte en ligne */
function pose(k,v,J){if(!(k in J))J[k]=D[k]||"";var n;if(v===".")n=pub(k)==="."?"":".";else n=v===eff(k)?"":v;if(n)D[k]=n;else delete D[k]}
function peint(L,v){if(!L.length)return 0;var J={},n=0;L.forEach(function(k){if(!k)return;if(vide&&K.couv(+vu(k)))return;pose(k,v,J);n++});return fini(J)?n:0}
function fini(J){var ch=Object.keys(J).some(function(k){return(D[k]||"")!==J[k]});if(ch){U.push(J);if(U.length>80)U.shift();RE=[];garde()}dessine();return ch}
var TPS=0;try{TPS=+localStorage.getItem("lk_ed_t")||0}catch(e){}
function local(){try{localStorage.setItem(CLE,JSON.stringify(D));localStorage.setItem("lk_ed_t",TPS)}catch(e){}ui()}
function garde(){TPS=Date.now();local();P.carte.garde(D,TPS)}
/* reprend le brouillon le plus récent, quel que soit l'appareil ; un ancien brouillon local jamais partagé est complété, jamais effacé */
function reprend(){return P.carte.reprend().then(function(o){var n=Object.keys(D).length;if(o&&o.t>TPS&&(TPS||!n)){D=o.D;TPS=o.t;U=[];RE=[];local();dessine();return Object.keys(D).length}
 if(n&&(!o||!TPS||o.t<TPS)){if(o&&!TPS)Object.keys(o.D).forEach(function(k){if(!(k in D))D[k]=o.D[k]});if(!TPS)garde();else P.carte.garde(D,TPS);dessine()}return 0})}
function bascule(de,vers){var J=de.pop();if(!J)return;var R={};Object.keys(J).forEach(function(k){R[k]=D[k]||"";if(J[k])D[k]=J[k];else delete D[k]});vers.push(R);garde();dessine()}

/* ---------- dessin du brouillon ---------- */
function poly(E,N,w,h){return[[K.geo(E,N),K.geo(E+w,N),K.geo(E+w,N+h),K.geo(E,N+h),K.geo(E,N)]]}
function traits(S){var F=[];Object.keys(S).forEach(function(s){var o=org(s),a=S[s];if(!o)return;var one=a.n===100&&a.every(function(x){return x===a[0]});
  if(one){F.push({type:"Feature",properties:{k:a[0]},geometry:{type:"Polygon",coordinates:poly(o[0],o[1],1000,1000)}});return}
  for(var r=0;r<10;r++)for(var c=0;c<10;c++){var v=a[r*10+c];if(!v)continue;var u=c;while(c<9&&a[r*10+c+1]===v)c++;F.push({type:"Feature",properties:{k:v},geometry:{type:"Polygon",coordinates:poly(o[0]+u*100,o[1]+(9-r)*100,(c-u+1)*100,100)}})}});return F}
function groupe(O){var S={};Object.keys(O).forEach(function(k){var a=coupe(k),x=S[a[0]];if(!x){x=S[a[0]]=[];for(var i=0;i<100;i++)x.push("");x.n=0}x[a[1]-1]=O[k];x.n++});return S}
var rf=0;function dessine(){if(rf)return;rf=requestAnimationFrame(function(){rf=0;var s=map.getSource("ed");if(s)s.setData(K.FC(traits(groupe(D))))})}
function guide(L,ferme){map.getSource("edg").setData(K.FC(L&&L.length>1?[{type:"Feature",properties:{},geometry:ferme?{type:"Polygon",coordinates:[L.concat([L[0]])]}:{type:"LineString",coordinates:L}}]:[]))}
function couches(){var col=["match",["get","k"]];TY.forEach(function(t){col.push(t[0],t[2])});col.push("#fff");var av=map.getLayer("num-l")?"num-l":undefined;
 map.addSource("ed",{type:"geojson",data:K.FC([])});map.addSource("edg",{type:"geojson",data:K.FC([])});map.addSource("eds",{type:"geojson",data:K.FC([])});
 map.addLayer({id:"ed-f",type:"fill",source:"ed",paint:{"fill-antialias":false,"fill-color":col,"fill-opacity":["match",["get","k"],"0",.72,".",.4,.62]}},av);
 map.addLayer({id:"ed-l",type:"line",source:"ed",paint:{"line-color":"#fff","line-width":["interpolate",["linear"],["zoom"],10,.5,14,1.6]}},av);
 map.addLayer({id:"eds-f",type:"fill",source:"eds",filter:["==",["get","t"],"case"],paint:{"fill-color":["case",["get","f"],"#1ddf62","#ffb020"],"fill-opacity":["case",["get","a"],.5,.22]}},av);
 map.addLayer({id:"eds-l",type:"line",source:"eds",filter:["==",["get","t"],"trait"],paint:{"line-color":["case",["get","f"],"#1ddf62","#ffb020"],"line-width":["case",["get","a"],4,2.4],"line-dasharray":[2,1.2]}});
 map.addLayer({id:"edg-f",type:"fill",source:"edg",filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":"#fff","fill-opacity":.16}});
 map.addLayer({id:"edg-l",type:"line",source:"edg",paint:{"line-color":"#fff","line-width":2.5,"line-dasharray":[2,1.4]}})}

/* ---------- gestes : un doigt colorie, deux doigts déplacent et zooment ---------- */
var pan=map.dragPan,tp=pan._touchPan,G=null,doigts={};
if(tp){tp._shouldBePrevented=function(n){return n<(tool==="move"?1:2)}}
try{map.cooperativeGestures.notifyGestureBlocked=function(){}}catch(e){}
map.doubleClickZoom.disable();if(map.touchZoomRotate._tapDragZoom)map.touchZoomRotate._tapDragZoom.disable();
function choix(t){tool=t;if(pan._mousePan)t==="move"?pan._mousePan.enable():pan._mousePan.disable();document.body.classList.toggle("ed-peint",t!=="move");if(t!=="move")K.shut();ui()}
window.LKE={actif:function(){return tool!=="move"}};
var Z=map.getCanvasContainer();
function xy(e){var r=Z.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function sol(p){var g=map.unproject(p),u=K.utm(g.lng,g.lat);return{g:[g.lng,g.lat],u:u,E:Math.floor(u[0]/100)*100,N:Math.floor(u[1]/100)*100}}
function trop(min){if(map.getZoom()>=min)return false;dit("Zoomez encore un peu, ou prenez « Secteur » pour cocher 1 km d’un coup.");return true}
function touche(s,J){var d=(taille-1)/2;for(var a=-d;a<=d;a++)for(var b=-d;b<=d;b++){var k=cle(s.E+a*100,s.N+b*100);if(!k||G.vus[k])continue;G.vus[k]=1;if(vide&&K.couv(+vu(k)))continue;pose(k,G.v,J)}}
function jeter(){if(!G)return;if(G.J)Object.keys(G.J).forEach(function(k){if(G.J[k])D[k]=G.J[k];else delete D[k]});G=null;guide(null);dessine();ui()}
Z.addEventListener("pointerdown",function(e){doigts[e.pointerId]=1;if(Object.keys(doigts).length>1){jeter();return}
 if(tool==="move"||(e.pointerType==="mouse"&&e.button!==0))return;var p=xy(e),s=sol(p);G={id:e.pointerId,p0:p,s0:s,v:type,vus:{},L:[s.g],PL:[s.u],bouge:false};
 if(tool==="pin"){if(trop(12.3)){G=null;return}G.J={};touche(s,G.J);dessine()}
 if(e.pointerType==="mouse")e.preventDefault()},true);
addEventListener("pointermove",function(e){if(!G||e.pointerId!==G.id)return;var p=xy(e);if(!G.bouge&&Math.hypot(p[0]-G.p0[0],p[1]-G.p0[1])>7)G.bouge=true;if(!G.bouge)return;var s=sol(p);
 if(tool==="pin"){var a=G.der||G.s0,n=Math.max(1,Math.ceil(Math.hypot(s.u[0]-a.u[0],s.u[1]-a.u[1])/50));if(n<400)for(var i=1;i<=n;i++)touche({E:Math.floor((a.u[0]+(s.u[0]-a.u[0])*i/n)/100)*100,N:Math.floor((a.u[1]+(s.u[1]-a.u[1])*i/n)/100)*100},G.J);G.der=s;dessine()}
 else if(tool==="rec"){var o=G.s0.u,u=s.u;G.fin=u;guide([K.geo(o[0],o[1]),K.geo(u[0],o[1]),K.geo(u[0],u[1]),K.geo(o[0],u[1])],true)}
 else if(tool==="las"){G.L.push(s.g);G.PL.push(s.u);guide(G.L,G.L.length>3)}},true);
function leve(e){delete doigts[e.pointerId];if(!G||e.pointerId!==G.id)return;var g=G;if(e.type==="pointercancel"){jeter();return}G=null;guide(null);
 if(tool==="pin"){fini(g.J);return}
 if(tool==="rec"||tool==="las"){if(!g.bouge)return dit(tool==="rec"?"Glissez le doigt pour tracer un rectangle.":"Entourez la zone avec le doigt, sans lever.");var L=zone(tool==="rec"?[g.s0.u,[g.fin[0],g.s0.u[1]],g.fin,[g.s0.u[0],g.fin[1]]]:g.PL,tool==="rec");if(L)resume(peint(L,type));return}
 if(g.bouge)return;var s=g.s0;
 if(tool==="sec"){var n=K.secName(s.E+50,s.N+50);if(!n)return;if(map.getZoom()<9.3)return dit("Zoomez pour voir les secteurs de 1 km.");var T=[];for(var i=1;i<=100;i++)T.push(n+"-"+i);
  /* secteur déjà entièrement dans ce type : on revient en arrière */
  var tous=T.every(function(k){return vu(k)===type}),br=T.some(function(k){return D[k]});if(tous&&br){var J={};T.forEach(function(k){if(D[k]){J[k]=D[k];delete D[k]}});fini(J);return dit("Secteur "+n+" : retour à l’état en ligne.")}
  resume(peint(T,tous&&type==="3"?"1":type),n);return}
 if(tool==="case"){if(trop(12.3))return;var k=cle(s.E,s.N);if(!k)return;var J2={};
  if(vu(k)===type&&type!=="."){if(D[k]){J2[k]=D[k];delete D[k]}else pose(k,pub(k)!=="."?".":"1",J2)}else pose(k,type,J2);fini(J2);dit(k.replace(/-(\d+)$/," · case $1")+" : "+(D[k]?NOM[D[k]]:etat(k)))}}
function etat(k){return{"0":"vide","1":"non fouillé","2":"à vérifier","3":"fouillé","4":"Rhin vérifié","5":"drone","6":"chiens","7":"à refaire"}[eff(k)]+" (état en ligne)"}
addEventListener("pointerup",leve,true);addEventListener("pointercancel",leve,true);
/* cases dont le centre est dans la zone (rectangle : toute case touchée) */
function zone(Q,rec){var X=Q.map(function(c){return c[0]}),Y=Q.map(function(c){return c[1]}),x0=Math.floor(Math.min.apply(0,X)/100),x1=Math.floor(Math.max.apply(0,X)/100),y0=Math.floor(Math.min.apply(0,Y)/100),y1=Math.floor(Math.max.apply(0,Y)/100),L=[];
 if((x1-x0+1)*(y1-y0+1)>60000){dit("Zone trop grande d’un coup (600 km² au plus).");return null}
 for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)if(rec||K.dedans(Q,x*100+50,y*100+50)){var k=cle(x*100,y*100);if(k)L.push(k)}return L}
function resume(n,s){dit(n?(s?"Secteur "+s+" : ":"")+K.nf(n)+" case"+(n>1?"s":"")+" en « "+NOM[type]+" »":"Rien à changer ici.")}

/* ---------- saisie par numéros : « L-09 », « L-09-45 », « Y-N11 : 12, 13, 22-25 » ---------- */
function lire(q){var L=[],mal=[];q.toUpperCase().replace(/[À–—]/g,"-").split(/[\n;]+/).forEach(function(l){l=l.trim();if(!l)return;
 var m=l.match(/^((?:O\d{1,3}|[A-HJ-NP-Z]{1,2})[\s-]*N?\d{1,3})(?:\s*(?:[:,-]|\s)\s*(?:CASES?\s*)?([\d,\s-]+))?$/);if(!m){mal.push(l);return}
 var a=m[1].match(/^(O\d{1,3}|[A-HJ-NP-Z]{1,2})[\s-]*(N?)(\d{1,3})$/),s=a[1]+"-"+(a[2]?"N"+(+a[3]):a[3].length<2?"0"+a[3]:a[3]);if(!org(s)){mal.push(l);return}
 if(!m[2]){for(var i=1;i<=100;i++)L.push(s+"-"+i);return}
 m[2].replace(/\s*-\s*/g,"-").split(/[,\s]+/).forEach(function(p){if(!p)return;var r=p.match(/^(\d{1,3})(?:-(\d{1,3}))?$/),x=r&&+r[1],y=r&&(r[2]?+r[2]:x);if(!r||x<1||y>100||y<x){mal.push(s+" "+p);return}for(var j=x;j<=y;j++)L.push(s+"-"+j)})});return{L:L,mal:mal}}
function vaVers(L){var B=null;L.forEach(function(k){var c=coin(k);if(!c)return;[K.geo(c[0],c[1]),K.geo(c[0]+100,c[1]+100)].forEach(function(g){if(!B)B=new maplibregl.LngLatBounds(g,g);else B.extend(g)})});if(B)map.fitBounds(B,{padding:{top:80,left:40,right:70,bottom:190},maxZoom:15.6,duration:700})}

/* ---------- dessins reçus ---------- */
var DS=[],act=null;
function dessins(){DS=(P.carte.dessins()||[]).map(function(x){try{var d=K.trDec(x.tr);if(!d.t.length)return null;x.d=d;x.C=K.trAll(d);x.k=x.C.map(function(c){return cle(c[0],c[1])}).filter(Boolean);x.l=K.nums(x.C);return x}catch(e){return null}}).filter(Boolean);trDes();ui()}
function reste(x){return x.k.filter(function(k){return!K.couv(+vu(k))}).length}
function trDes(){var F=[];DS.forEach(function(x){var a=x.id===act;x.d.t.forEach(function(t){F.push({type:"Feature",properties:{t:"trait",f:x.d.f,a:a},geometry:{type:"LineString",coordinates:t.c?t.p.concat([t.p[0]]):t.p}})});if(a)x.C.forEach(function(c){F.push({type:"Feature",properties:{t:"case",f:x.d.f,a:true},geometry:{type:"Polygon",coordinates:poly(c[0],c[1],100,100)}})})});var s=map.getSource("eds");if(s)s.setData(K.FC(F))}
function voir(id){var x=DS.filter(function(y){return y.id===id})[0];if(!x)return;act=id;trDes();vaVers(x.k);pan2(null);bandeau(x)}
function bandeau(x){var b=$("edB");if(!x){act=null;trDes();b.hidden=true;return}b.hidden=false;var n=reste(x);b.innerHTML="<div><b>"+K.esc(x.nom)+"</b><small>"+(x.d.f?"Fait et fini":"Fait en partie")+" · "+K.nf(x.k.length)+" case"+(x.k.length>1?"s":"")+" · "+K.esc(x.l.slice(0,3).map(function(y){return y.s}).join(", "))+(x.l.length>3?"…":"")+'</small></div><button type="button" class="p" data-b="ok"'+(n?"":" disabled")+">"+(n?"Colorier en « "+NOM[type]+" »":"Déjà couvert")+'</button><button type="button" data-b="x" aria-label="Fermer">'+svg('<path d="M18 6 6 18M6 6l12 12"/>')+"</button>";
 b.onclick=function(e){var q=e.target.closest("[data-b]");if(!q)return;if(q.dataset.b==="x")return bandeau(null);var m=peint(x.k,type);resume(m);bandeau(x)}}

/* ---------- interface ---------- */
function svg(d){return'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+"</svg>"}
var I={u:'<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',r:'<path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',n:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',d:'<path d="M16.500 3.800a2.400 2.400 0 0 1 3.500 3.400L8 19.200l-4.500 1.300 1.300-4.500z"/>',h:'<path d="M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5M12 7v5l3 2"/>',f:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',t:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',p:'<path d="M12 19V5M5 12l7-7 7 7"/>',s:'<path d="m12 19-7-7 7-7M19 12H5"/>'};
var st=document.createElement("style");st.textContent=
'body{--edh:118px}html.emb-edit{--nav:var(--edh)}html.emb-edit .lg{display:none}body.ed-peint .maplibregl-marker{pointer-events:none!important}body.ed-peint .maplibregl-canvas-container{cursor:crosshair;touch-action:none}html.emb-edit .card{top:60px!important}'+
'.ed-g{background:rgba(9,20,48,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(143,184,255,.28);box-shadow:0 10px 30px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.1)}'+
'.ed-t{position:fixed;z-index:29;left:8px;right:8px;top:8px;display:flex;align-items:center;gap:4px;padding:4px;border-radius:14px}.ed-t button{position:relative;height:42px;min-width:40px;padding:0 7px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:650;color:#fff}.ed-t svg,.ed-d svg,.edB svg,.edP svg{width:20px;height:20px;flex:none}.ed-t button:disabled{opacity:.32}.ed-t button:not(:disabled):active{background:rgba(255,255,255,.14)}.ed-t .sp{flex:1}'+
'.ed-t .pub{flex:none;white-space:nowrap;padding:0 14px;background:#1fa84a;font-size:14.5px;font-weight:750;box-shadow:0 4px 14px -4px rgba(31,168,74,.9)}.ed-t .pub:disabled{background:#33456e;opacity:.75;box-shadow:none}.ed-t i{position:absolute;top:1px;right:0;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#e30b2c;font:700 11px/17px var(--font);color:#fff}'+
'.ed-d{position:fixed;z-index:29;left:8px;right:8px;bottom:calc(8px + var(--sab));max-width:820px;margin:0 auto;border-radius:16px;padding:7px}.ed-r{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none}.ed-r::-webkit-scrollbar{display:none}'+
'.ed-d .ty button{flex:none;height:36px;padding:0 12px 0 9px;border-radius:10px;display:flex;align-items:center;gap:7px;font-size:13px;font-weight:650;color:#dbe6fb;border:1.5px solid transparent;background:rgba(143,184,255,.1);white-space:nowrap}.ed-d .ty em{width:15px;height:15px;border-radius:4px;border:1.5px solid rgba(255,255,255,.65)}.ed-d .ty .on{border-color:#fff;background:rgba(143,184,255,.26);color:#fff}'+
'.ed-d .ou{margin-top:6px;justify-content:space-between}.ed-d .ou button{flex:1 0 auto;min-width:50px;height:50px;padding:0 5px;border-radius:11px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11.5px;font-weight:650;color:#c5d5f7;white-space:nowrap}.ed-d .ou .on{background:#fff;color:#0b2766}'+
'.ed-d .op{margin-top:6px;align-items:center;font-size:13px;color:#c5d5f7;padding:0 4px}.ed-d .op button{height:32px;padding:0 11px;border-radius:9px;background:rgba(143,184,255,.12);font-weight:650;white-space:nowrap}.ed-d .op .on{background:#2458bd;color:#fff}.ed-d .op .sp{flex:1}'+
'.edB{position:fixed;z-index:28;left:8px;right:8px;top:66px;max-width:620px;margin:0 auto;border-radius:13px;padding:8px 8px 8px 13px;display:flex;align-items:center;gap:8px}.edB[hidden]{display:none}.edB>div{flex:1;min-width:0}.edB b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.edB small{color:#b7c8ea;font-size:12.5px}.edB button{height:40px;padding:0 10px;border-radius:10px;font-size:13px;font-weight:700}.edB .p{background:#1fa84a;color:#fff;padding:0 13px}.edB .p:disabled{background:#33456e}'+
'.edP{position:fixed;z-index:40;left:0;right:0;bottom:0;max-width:640px;max-height:82%;margin:0 auto;border-radius:18px 18px 0 0;padding:14px 16px calc(16px + var(--sab));overflow:auto;transform:translateY(105%);visibility:hidden;transition:transform .3s cubic-bezier(.2,.85,.3,1),visibility 0s .3s;background:#0a1b45}.edP.on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.2,.85,.3,1)}.edP h2{display:flex;justify-content:space-between;align-items:center;margin:0 0 8px;font-size:18px}.edP h2 button{width:42px;height:42px;display:grid;place-items:center}.edP p{margin:0 0 10px;font-size:13.5px;color:#c5d5f7;line-height:1.45}.edP textarea,.edP input{width:100%;padding:11px 12px;border-radius:11px;border:1px solid rgba(143,184,255,.35);background:rgba(0,0,0,.28);color:#fff;font:500 16px/1.45 var(--font)}.edP .go{width:100%;min-height:46px;margin-top:10px;border-radius:11px;background:#1fa84a;font-weight:750;font-size:15px}.edP .go.b{background:#e0212d}.edP .go.n{background:rgba(143,184,255,.16)}.edP .go:disabled{opacity:.5}'+
'.edP .li{display:flex;align-items:center;gap:11px;width:100%;min-height:56px;padding:8px 2px;text-align:left;border-bottom:1px solid rgba(143,184,255,.18)}.edP .li span{flex:1;min-width:0}.edP .li b{display:block;font-size:14.5px}.edP .li small{display:block;color:#b7c8ea;font-size:12.5px;line-height:1.35}.edP .li em{font:700 12px var(--font);padding:4px 9px;border-radius:99px;background:rgba(255,165,31,.18);color:#ffc061;white-space:nowrap}.edP .li em.k{background:rgba(61,220,104,.16);color:#6fe892}'+
'.edV{position:fixed;inset:0;z-index:39;background:rgba(3,8,24,.55);opacity:0;pointer-events:none;transition:opacity .25s}.edV.on{opacity:1;pointer-events:auto}html.emb-edit .toast{z-index:70;bottom:calc(var(--edh) + 18px)}'+
'.ed-t .pub small{font-size:inherit}@media(max-width:520px){.ed-t [data-t="s"]{flex:none}.ed-t .pub{flex-direction:column;gap:0;line-height:1.12}.ed-t .pub small{font-size:12px;font-weight:650}.ed-t .tx{display:none}.ed-t button{min-width:34px;padding:0 5px}.ed-t [data-t="s"]{gap:3px;padding:0 6px 0 3px}.ed-t [data-t="r"]:disabled{display:none}.ed-t{gap:0}.ed-t .pub{padding:0 11px}.ed-d .ou{gap:1px}.ed-d .ou button{min-width:0;padding:0 2px;font-size:10.8px;letter-spacing:-.01em}}@media(max-height:520px){.ed-d .ou button{height:42px}.ed-d{max-width:none}}';
document.head.appendChild(st);
var T=document.createElement("div");T.className="ed-t ed-g";T.innerHTML='<button type="button" data-t="s" aria-label="Quitter la carte et revenir à l’admin">'+svg(I.s)+'<span>Admin</span></button><button type="button" data-t="u" aria-label="Annuler">'+svg(I.u)+'</button><button type="button" data-t="r" aria-label="Rétablir">'+svg(I.r)+'</button><button type="button" data-t="n" aria-label="Saisir des numéros">'+svg(I.n)+'<span class="tx">Numéros</span></button><button type="button" data-t="d" aria-label="Dessins reçus">'+svg(I.d)+'<span class="tx">Dessins</span><i id="edN" hidden></i></button><button type="button" data-t="h" aria-label="Historique">'+svg(I.h)+'<span class="tx">Historique</span></button><button type="button" data-t="f" aria-label="Plein écran">'+svg(I.f)+'</button><span class="sp"></span><button type="button" class="pub" data-t="p" disabled></button>';document.body.appendChild(T);
var B=document.createElement("div");B.className="ed-d ed-g";B.innerHTML='<div class="ed-r ty" role="radiogroup" aria-label="Type de case">'+TY.map(function(t){return'<button type="button" role="radio" data-y="'+t[0]+'"><em style="background:'+t[2]+'"></em>'+t[1]+"</button>"}).join("")+'</div><div class="ed-r ou" role="radiogroup" aria-label="Outil">'+OUT.map(function(o){return'<button type="button" role="radio" data-o="'+o[0]+'">'+svg(o[2])+o[1]+"</button>"}).join("")+'</div><div class="ed-r op" id="edO"></div>';document.body.appendChild(B);
var bd=document.createElement("div");bd.id="edB";bd.className="edB ed-g";bd.hidden=true;document.body.appendChild(bd);
var Vv=document.createElement("div");Vv.className="edV";document.body.appendChild(Vv);var PN=document.createElement("section");PN.className="edP ed-g";PN.setAttribute("role","dialog");document.body.appendChild(PN);
function pan2(t,h){if(!t){PN.classList.remove("on");Vv.classList.remove("on");return}PN.innerHTML="<h2>"+t+'<button type="button" data-fx aria-label="Fermer">'+svg('<path d="M18 6 6 18M6 6l12 12"/>')+"</button></h2>"+h;PN.scrollTop=0;PN.classList.add("on");Vv.classList.add("on");PN.querySelector("[data-fx]").onclick=function(){pan2(null)}}
Vv.onclick=function(){pan2(null)};addEventListener("keydown",function(e){if(e.key==="Escape")pan2(null);if(/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||""))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?bascule(RE,U):bascule(U,RE)}var i=+e.key;if(!e.ctrlKey&&!e.metaKey&&i>=1&&i<=OUT.length)choix(OUT[i-1][0])});
var tt=0;function dit(t,ms){var x=$("toast");x.textContent=t;x.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){x.classList.remove("on")},ms||2600)}
function ui(){var n=Object.keys(D).length;T.querySelector('[data-t="u"]').disabled=!U.length;T.querySelector('[data-t="r"]').disabled=!RE.length;var p=T.querySelector(".pub");p.disabled=!n||envoi;p.innerHTML=envoi?"Envoi…":n?"Publier <small>("+K.nf(n)+")</small>":"Publier";
 B.querySelectorAll("[data-y]").forEach(function(b){var o=b.dataset.y===type;b.classList.toggle("on",o);b.setAttribute("aria-checked",o)});B.querySelectorAll("[data-o]").forEach(function(b){var o=b.dataset.o===tool;b.classList.toggle("on",o);b.setAttribute("aria-checked",o)});
 var o=$("edO");o.innerHTML=tool==="move"?"":(tool==="pin"?"<span>Taille</span>"+[1,3,5].map(function(t){return'<button type="button" data-s="'+t+'" class="'+(t===taille?"on":"")+'">'+t+" × "+t+"</button>"}).join(""):"")+(tool!=="case"?'<button type="button" data-v class="'+(vide?"on":"")+'" aria-pressed="'+vide+'">Garder ce qui est couvert</button>':"<span>Touchez une case. Deux doigts pour bouger.</span>")+'<span class="sp"></span>'+(n?'<button type="button" data-z>Vider</button>':"");o.style.display=o.innerHTML?"":"none";
 var r=DS.filter(function(x){return reste(x)}).length;$("edN").hidden=!r;$("edN").textContent=r;requestAnimationFrame(function(){document.documentElement.style.setProperty("--nav",B.offsetHeight+4+"px");document.body.style.setProperty("--edh",B.offsetHeight+"px")})}
B.onclick=function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.y){type=b.dataset.y;if(tool==="move")choix("case");ui();if(act)bandeau(DS.filter(function(x){return x.id===act})[0])}else if(b.dataset.o)choix(b.dataset.o);else if(b.dataset.s){taille=+b.dataset.s;ui()}else if("v"in b.dataset){vide=!vide;ui()}
 else if("z"in b.dataset){var J={};Object.keys(D).forEach(function(k){J[k]=D[k]});D={};fini(J);dit("Brouillon vidé. « Annuler » le ramène.")}};
var envoi=false;
T.onclick=function(e){var b=e.target.closest("[data-t]");if(!b)return;var t=b.dataset.t;
 if(t==="u")bascule(U,RE);else if(t==="r")bascule(RE,U);else if(t==="f")P.carte.plein();else if(t==="s")P.carte.sortir();else if(t==="n")pNum();else if(t==="d")pDes();else if(t==="h")pHis();else if(t==="p")pPub()};
function pNum(){pan2("Cocher par numéros","<p>Un secteur par ligne. « L-09 » coche tout le secteur, « Y-N11 : 12, 13, 22-25 » seulement ces cases.</p><textarea id=\"edQ\" rows=\"4\" autocapitalize=\"characters\" spellcheck=\"false\" placeholder=\"L-09&#10;Y-N11 : 12, 13, 22-25\"></textarea><button type=\"button\" class=\"go\" id=\"edQg\">Colorier en « "+NOM[type]+" »</button><button type=\"button\" class=\"go n\" id=\"edQv\">Voir seulement</button><p id=\"edQe\" role=\"alert\" style=\"margin-top:10px;color:#ffb3b9\"></p>");
 function f(col){var r=lire($("edQ").value);if(r.mal.length||!r.L.length){$("edQe").textContent=r.mal.length?"Pas compris : "+r.mal.slice(0,4).join(" · "):"Écrivez au moins un secteur.";return}pan2(null);vaVers(r.L);if(col)resume(peint(r.L,type))}$("edQg").onclick=function(){f(1)};$("edQv").onclick=function(){f(0)}}
function pDes(){dessins();pan2("Dessins reçus",DS.length?"<p>Secteurs dessinés par les visiteurs. Touchez-en un pour le voir sur la carte.</p>"+DS.map(function(x){var n=reste(x);return'<button type="button" class="li" data-d="'+K.esc(x.id)+'"><span><b>'+K.esc(x.nom)+"</b><small>"+K.esc(x.quand)+" · "+(x.d.f?"fait et fini":"en partie")+" · "+K.esc(x.l.slice(0,4).map(function(y){return y.s}).join(", "))+(x.l.length>4?"…":"")+"</small></span><em"+(n?"":' class="k"')+">"+(n?K.nf(n)+" à colorier":"Déjà couvert")+"</em></button>"}).join(""):"<p>Aucun secteur dessiné pour l’instant. Ils apparaîtront ici dès leur arrivée.</p>");PN.onclick=function(e){var b=e.target.closest("[data-d]");if(b)voir(b.dataset.d)}}
function pHis(){pan2("Historique",'<p id="edH">Chargement…</p>');PN.onclick=null;P.carte.histo().then(function(L){if(!$("edH"))return;if(!L.length){$("edH").textContent="Rien n’a encore été publié depuis l’admin.";return}$("edH").textContent="Chaque publication est gardée. Revenir à une version remet toute la carte dans cet état.";
  $("edH").insertAdjacentHTML("afterend",L.map(function(x,i){return'<div class="li"><span><b>'+K.esc(x.t)+"</b><small>"+K.esc(x.d)+"</small></span>"+(i?'<button type="button" class="go n" style="width:auto;margin:0;padding:0 14px;min-height:40px" data-h="'+K.esc(x.s)+'">Revenir</button>':'<em class="k">En ligne</em>')+"</div>"}).join(""));
  PN.onclick=function(e){var b=e.target.closest("[data-h]");if(!b)return;if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmer";b.classList.add("b");return}b.disabled=true;b.textContent="…";dit("Retour en cours, une minute environ.",6000);P.carte.revenir(b.dataset.h).then(function(o){K.maj(o);pan2(null);dit("Version remise en ligne.")},err)}},err);
 function err(e){if($("edH"))$("edH").textContent=e.message||String(e)}}
function bilan(){var C={};Object.keys(D).forEach(function(k){C[D[k]]=(C[D[k]]||0)+1});return TY.filter(function(t){return C[t[0]]}).map(function(t){return[t,C[t[0]]]})}
function pPub(){var L=bilan();if(!L.length||envoi)return;envoi=true;ui();var S={};Object.keys(D).forEach(function(k){S[k]=D[k]});
 dit("Envoi de "+L.map(function(x){return K.nf(x[1])+" "+x[0][1].toLowerCase()}).join(", ")+". En ligne dans une minute environ.",6000);
 P.carte.publier(S).then(function(o){envoi=false;
   /* ce qui a été coché pendant l'envoi reste dans le brouillon */
   Object.keys(S).forEach(function(k){if(D[k]===S[k])delete D[k]});U=[];RE=[];K.maj(o);garde();dessine();dit("C’est en ligne pour tout le monde.",5000)},
  function(e){envoi=false;ui();pan2("Pas encore publié","<p>"+K.esc(e.message||e)+"</p><p>Rien n’est perdu : vos cases sont gardées. Touchez « Publier » pour réessayer.</p>")})}
/* la carte en ligne a changé (autre appareil) : le brouillon ne garde que ce qui diffère encore */
K.onov=function(){Object.keys(D).forEach(function(k){if(D[k]==="."?pub(k)===".":D[k]===eff(k))delete D[k]});local();dessine()};

/* ---------- départ ---------- */
P.carte.outil={dessins:function(){dessins()},voir:voir};
(function go(){if(!K.pret()||!map.isStyleLoaded()&&!map.getLayer("num-l"))return setTimeout(go,150);couches();choix("case");dessine();dessins();reprend().then(function(n){if(n)dit("Brouillon repris : "+K.nf(n)+" cases.")});var id=P.carte.demande();if(id)voir(id);else{var v=null;try{v=JSON.parse(localStorage.getItem("lk_ed_vue")||"null")}catch(e){}if(v)map.jumpTo({center:v.c,zoom:v.z});else K.core(0)}
 map.on("moveend",function(){var c=map.getCenter();try{localStorage.setItem("lk_ed_vue",JSON.stringify({c:[c.lng,c.lat],z:map.getZoom()}))}catch(e){}});document.addEventListener("visibilitychange",function(){if(!document.hidden&&!envoi&&!G)reprend()});window.LKE.pret=1;window.LKE.D=function(){return D};window.LKE.lire=lire})();
})();
