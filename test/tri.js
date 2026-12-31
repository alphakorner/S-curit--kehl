/* Tri et pistes : logique seule, sans affichage. Ne modifie jamais un message.
   TRI.classer(message, autresDuMemeAppareil) -> dossier, raison, étiquettes, repères, proposition
   TRI.depot(base) -> enregistre le classement à côté, sans rien écraser */
(function(G){
"use strict";
var DOS=[["urgent","Urgent"],["verifier","À vérifier"],["benevoles","Bénévoles"],["transmis","Transmis"],["froide","Piste froide"],["soutien","Soutien"],["sans","Sans suite"]];
var NOM={};DOS.forEach(function(d){NOM[d[0]]=d[1]});
var DISPARITION=Date.UTC(2026,11,11,12),H=36e5;

/* ---------- texte ---------- */
/* minuscules, sans accents ; la ponctuation devient « | » pour qu'une négation ne passe pas d'une phrase à l'autre */
function plat(s){return String(s||"").toLowerCase().replace(/ß/g,"ss").replace(/œ/g,"oe").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/['’ʼ`\-\/]/g," ").replace(/[^a-z0-9 ]+/g," | ").replace(/\s+/g," ").trim()}
function ecart(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){var c=[i];for(j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
/* petites fautes acceptées seulement sur les mots longs */
function mot(t,m){if(t===m)return true;var x=m.length>=9?2:m.length>=6?1:0;return x>0&&t.length>4&&ecart(t,m,x)<=x}
function ou(T,exp,flou){var W=exp.split(" ");for(var i=0;i+W.length<=T.length;i++){for(var k=0;k<W.length;k++)if(!(flou?mot(T[i+k],W[k]):T[i+k]===W[k]))break;if(k===W.length)return i}return -1}
function un(T,L,flou){for(var i=0;i<L.length;i++)if(ou(T,L[i],flou)>=0)return true;return false}
var NON={pas:1,jamais:1,aucun:1,aucune:1,sans:1,ni:1,nicht:1,kein:1,keine:1,keinen:1,nie:1,ohne:1,plus:1};
/* vrai si l'expression est là et qu'elle n'est pas niée dans la même phrase */
function affirme(T,L){return L.some(function(e){var W=e.split(" ");for(var i=0;i+W.length<=T.length;i++){for(var k=0;k<W.length;k++)if(T[i+k]!==W[k])break;if(k<W.length)continue;
 var nie=false;for(var a=i-1;a>=0&&a>=i-3&&T[a]!=="|";a--)if(NON[T[a]])nie=true;for(var b=i+W.length;b<T.length&&b<i+W.length+2&&T[b]!=="|";b++)if(T[b]==="pas"||T[b]==="nicht")nie=true;if(!nie)return true}return false})}

/* ---------- repères ---------- */
var LIEUX=[["Pont de l'Europe",["pont de l europe","europabrucke","europabruecke"]],["Passerelle des Deux Rives",["passerelle"]],["Arrêt Hochschule/Läger",["hochschule","haltestelle lager","hochschule laeger"]],["Gold Club",["gold club","goldclub"]],["Königsberger Straße",["konigsberger","koenigsberger"]],["Lidl de Kehl",["lidl"]],["Carrefour Geiger",["geiger"]],["Gare de Kehl",["gare de kehl","bahnhof kehl","kehler bahnhof"]],["Pont du tram Beatus-Rhenanus",["beatus rhenanus","pont du tram","trambrucke"]],["Place de l'Hippodrome",["hippodrome"]],["Rhin",["rhin","rhein"]]];
var VEH=["voiture","camionnette","fourgon","utilitaire","camion","scooter","moto","velo","trottinette","taxi","berline","break","suv","auto","wagen","lieferwagen","transporter","fahrrad","roller","motorrad","kombi"];
var COUL=["noir","noire","blanc","blanche","gris","grise","rouge","bleu","bleue","vert","verte","sombre","foncee","claire","argentee","schwarz","weiss","grau","rot","blau","dunkel","silber"];
var BENEV=["peux aider","veux aider","voudrais aider","aimerais aider","peux imprimer","peux coller","peux venir","peux distribuer","proposer mon aide","offre mon aide","benevole","battue","battues","affiches","kann helfen","mochte helfen","gerne helfen","helfe gerne","meine hilfe","hilfe anbieten","freiwillig","flugzettel","flyer verteilen"];
var DANGER=["blesse","blessee","inconscient","en danger","au secours","a l aide","saigne","verletzt","bewusstlos","in gefahr","hilfe","blutet"];
var PLACE=["encore la","encore sur place","je suis sur place","je le vois","devant moi","bin noch da","sehe ihn","noch vor ort"];
var RECENT=["maintenant","a l instant","ce soir","cette nuit","ce matin","cet apres midi","aujourd hui","tout a l heure","hier soir","jetzt","gerade eben","heute","gestern abend","vorhin"];
var RIEN=["rien vu","rien trouve","vu personne","nichts gesehen","nichts gefunden","niemanden gesehen","niemand gesehen"];

function age(p){ /* « il y a 20 minutes », « vor einer Stunde » → heures ; null si absent */
 var N={une:1,un:1,deux:2,trois:3,einer:1,einem:1,zwei:2,drei:3,quelques:3,ein:1,paar:3},U=[[/^min/,1/60],[/^(h|heures?|stunden?)$/,1],[/^(jours?|tag(en?)?)$/,24],[/^(semaines?|wochen?)$/,168],[/^(mois|monat(en?)?)$/,720],[/^(ans?|annees?|jahr(en?)?)$/,8760]];
 var m=p.match(/(?:il y a|ca fait|vor)(?: environ| etwa| ca| ein)? (\d+|une?|deux|trois|quelques|einer|einem|ein|zwei|drei|paar) ?([a-z]+)/);if(!m)return null;
 for(var i=0;i<U.length;i++)if(U[i][0].test(m[2]))return(+m[1]||N[m[1]]||1)*U[i][1];return null}

function classer(m,autres){
 var txt=String(m.content||""),p=plat(txt),T=p.split(" "),pw=plat(m.where_text),motif=m.reason||"Autre",recu=+new Date(m.created_at),E=[],R={};
 var W=pw&&!/non precise|ne sais/.test(pw)?pw.split(" "):[];
 R.lieux=LIEUX.filter(function(l){return un(T,l[1],true)||un(W,l[1],true)}).map(function(l){return l[0]});
 var lieu=R.lieux.length>0||W.length>0||m.where_lat!=null;
 R.veh=[];T.forEach(function(t,i){if(VEH.indexOf(t)<0||(t==="auto"&&T[i+1]==="stop"))return;var c=COUL.indexOf(T[i+1])>=0?" "+T[i+1]:COUL.indexOf(T[i-1])>=0?" "+T[i-1]:"";var v=t+c;if(R.veh.indexOf(v)<0)R.veh.push(v)});
 var pl=txt.match(/\b([A-Z]{2}[- ]?\d{3}[- ]?[A-Z]{2}|[A-ZÄÖÜ]{1,3}-[A-Z]{1,2} ?\d{1,4})\b/);if(pl)R.veh.push("plaque "+pl[0]);
 /* quand */
 var h=age(p),an=p.match(/\b(19\d\d|20[01]\d|202[0-5])\b/),fait=m.when_iso?+new Date(m.when_iso):null;
 var nuit=/nuit du 11|11 au 12|nacht vom 11|11 auf den 12|11 12 decembre/.test(p)||/nuit du 11/.test(plat(motif)),ancien=false,rec=false;
 if(fait)rec=recu-fait<24*H&&fait-recu<H;
 if(h==null&&!fait&&/\bavant hier\b|\bvorgestern\b/.test(p)){h=48}
 if(h!=null){rec=h<24;if(!fait)fait=recu-h*H}
 if(!rec&&h==null&&!(fait&&recu-fait>=24*H)&&un(T,RECENT))rec=true;
 if(an&&!rec||h!=null&&recu-h*H<DISPARITION||m.when_iso&&fait<DISPARITION)ancien=true;
 if(nuit)ancien=false;
 R.quand=nuit?"Nuit du 11 au 12 décembre":ancien?"Avant la disparition":rec?"Moins de 24 h avant l'envoi":fait?new Date(fait).toISOString().slice(0,10):"";
 /* sens du message */
 var annonce=/\bvu (votre|vos|l|la|le|les|une|un) (annonce|affiche|affiches|site|publication|post|article|page|appel)\b/.test(p);
 var rien=un(T,RIEN),vu=!rien&&!annonce&&(/\b(vu|vue|apercu|apercue|croise|reconnu)\b/.test(p)||un(T,["gesehen","entdeckt","erkannt","je le vois","sehe ihn"]));
 var aide=un(T,BENEV),sur=affirme(T,PLACE),tel=!!m.phone||/(\+|\b0)\d[\d .]{6,}\d/.test(txt);
 var dgr=affirme(T,DANGER.filter(function(x){return!(x==="a l aide"&&/a l aide (de|d|des|du)\b/.test(p))&&!(x==="hilfe"&&aide)}));
 var doute=/\bpas (tres |vraiment |totalement |completement )?(sure?|certaine?)\b(?! (place|le|la|les|un|une|ce|cette|mon))/.test(p)||/\bressembl/.test(p)||un(T,["je crois","peut etre","sans certitude","nicht sicher","vielleicht","ich glaube","sah aus wie"]);
 var police=/(signale|transmis|dit|declare) (deja )?(au|a la|aux) (commissariat|police|gendarmerie|enqueteurs)/.test(p)||/(prevenu|contacte|appele) (deja )?la (police|gendarmerie)/.test(p)||/polizei (gemeldet|informiert)|der polizei (schon |bereits )?gemeldet/.test(p);
 var pub=[/cliquez ici|klicken sie/,/\bpromo/,/\bassurance/,/\bcredits?\b|\bkredit/,/schufa/,/jetzt (beantragen|bestellen)/,/\bcasino|\bbitcoin|\bcrypto/,/\breferencement\b|\bseo\b/].filter(function(x){return x.test(p)}).length;
 var coeur=/\bcourage\b|pens(e|ons|ees?) (tres |bien )?(fort|a vous|a la famille|a luka)|de tout coeur|viel kraft|gedanken (sind )?bei/.test(p);

 if(autres&&autres.length)E.push("déjà écrit");
 if(doute)E.push("pas sûr");
 if(police)E.push("dit avoir prévenu la police");
 if(rien)E.push("rien vu");
 if(m.media_path)E.push("pièce jointe");

 /* 1) le motif donne le départ  2) le texte peut monter en Urgent, jamais descendre */
 var dos="verifier",rai="";
 if(motif==="J'ai vu Luka"){dos="urgent";rai="Vu Luka"}
 else if(/^Images ou vid/.test(motif)){dos="urgent";rai="Images de la nuit du 11 au 12"}
 else if(sur&&tel&&(vu||!aide)){dos="urgent";rai="Témoin sur place"}
 else if(dgr&&!ancien&&(lieu||rec||nuit)){dos="urgent";rai="Danger + "+(lieu?"lieu":"date")}
 else if(rec&&!ancien&&lieu&&!rien&&(vu||!aide)&&!pub&&!(coeur&&!vu)&&!/^(Zone|Aider)/.test(vu?"":motif)){dos="urgent";rai="Moins de 24 h + lieu"}
 else if(/^(Aider aux battues|Zone de recherche)/.test(motif)&&!vu){dos="benevoles";rai=/^Zone/.test(motif)?"Secteur fouillé":"Aide proposée"}
 else if(aide&&!vu){dos="benevoles";rai="Aide proposée"}
 else if(rien&&!vu){rai="A cherché, rien vu"}
 else if(autres&&autres.length&&/\b(je precise|en fait|finalement|correction|je me suis trompe|doch nicht|sondern|ich korrigiere)\b/.test(p))rai="Corrige un message précédent";
 else if(police)rai="Dit avoir prévenu la police";
 else if(vu||motif==="Comportement suspect"||motif==="Informations de témoins")rai=lieu?(rec||nuit||fait?"À recouper":"Heure manquante"):(rec||nuit||fait?"Lieu manquant":"Lieu et heure manquants");
 else rai=lieu||rec?"À lire":"Sans lieu ni date";
 /* 3) les autres dossiers sont proposés, jamais décidés */
 var pro=null;
 if(dos!=="urgent"&&!dgr){
  if(pub>1||pub&&!vu)pro=["sans","Publicité"];
  else if(ancien)pro=["froide","Avant la disparition"];
  else if(coeur&&!vu&&!lieu&&!aide&&!rec)pro=["soutien","Sympathie, aucun fait"]}
 R.dossier=dos;R.raison=rai;R.etiq=E;R.propose=pro;R.lieuOK=lieu;return R}

/* ---------- enregistrement ----------
   base : lire(prefixe)→[{k,v,u}] ; creer(k,v,u)→true, ou false si la ligne existe ; changer(k,v,u,ancienU)→true, ou false si elle a bougé.
   Une coupure lève une erreur : l'opération reste en attente, jamais annoncée comme enregistrée. */
var PRE="cfg:tri:v1:";
function cle(type,id,id2){return PRE+type+":"+id+(id2?":"+id2:"")}
function applique(v,op){var n=v?JSON.parse(JSON.stringify(v)):{h:[]},de={};Object.keys(op.set).forEach(function(k){de[k]=n[k]===undefined?null:n[k];n[k]=op.set[k]});n.h.push({t:op.t,par:op.par,de:de,a:op.set});return n}
function depot(base,o){o=o||{};var L={},att=[],busy=null,seq=0,moi=o.appareil||"Cet appareil";
 function u(){return new Date().toISOString().replace("Z",String(1000+Math.floor(Math.random()*8999)).slice(1)+"Z")+""}
 function dit(){o.change&&o.change()}
 function charge(){return Promise.resolve(base.lire(PRE)).then(function(R){var N={};R.forEach(function(r){N[r.k]={v:r.v,u:r.u}});L=N;dit()})}
 function relit(k){return Promise.resolve(base.lire(k)).then(function(R){R=R.filter(function(r){return r.k===k});if(R[0])L[k]={v:R[0].v,u:R[0].u};else delete L[k]})}
 function ecrit(op,tour){var a=L[op.k],n=applique(a&&a.v,op),x=u();
  return Promise.resolve(a?base.changer(op.k,n,x,a.u):base.creer(op.k,n,x)).then(function(ok){
   if(ok){L[op.k]={v:n,u:x};return tour>0}
   if(tour>6)throw new Error("Trop de changements en même temps");
   return relit(op.k).then(function(){return ecrit(op,tour+1)})})}
 function vide(){if(busy)return busy;busy=(function suite(){if(!att.length)return Promise.resolve();var op=att[0];return ecrit(op,0).then(function(conflit){att.shift();o.garde&&o.garde(att);op.fin&&op.fin({conflit:conflit});dit();return suite()})})().then(function(){busy=null;if(att.length)return vide()},function(e){busy=null;att.forEach(function(op){if(op.fin){var f=op.fin;op.fin=null;f({erreur:e})}});dit()});return busy}
 return{charge:charge,relit:relit,cle:cle,
  /* valeur affichée : l'enregistré, puis ce qui attend encore */
  lit:function(k){var v=L[k]&&L[k].v;att.forEach(function(op){if(op.k===k)v=applique(v,op)});return v||null},
  liste:function(type){var S={},p=PRE+type+":";Object.keys(L).forEach(function(k){if(k.indexOf(p)===0)S[k]=1});att.forEach(function(op){if(op.k.indexOf(p)===0)S[op.k]=1});var s=this;return Object.keys(S).map(function(k){return{k:k,id:k.slice(p.length),v:s.lit(k)}})},
  pose:function(k,set){return new Promise(function(fin){att.push({k:k,set:set,t:new Date().toISOString(),par:moi,n:++seq,fin:fin});o.garde&&o.garde(att);dit();vide()})},
  reessaie:vide,attente:function(){return att.length},reprend:function(A){att=A.concat(att);dit()}}}

G.TRI={DOSSIERS:DOS,NOM:NOM,classer:classer,depot:depot,cle:cle,plat:plat,PRE:PRE,LIEUX:LIEUX.map(function(l){return l[0]})};
})(typeof window!=="undefined"?window:globalThis);
