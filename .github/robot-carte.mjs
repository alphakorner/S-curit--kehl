/* Robot de la carte : reçoit les cases publiées depuis l'admin et les écrit dans carte-maj.json. Aucune clé à saisir.
   1. Au départ, il fabrique une paire de clés en mémoire et met la clé publique sur le site (carte-robot.json).
   2. L'admin chiffre ses cases et sa session avec cette clé, et les envoie par le canal en direct de Supabase.
   3. Le robot demande à Supabase si cette session est bien celle d'un administrateur. Sinon, il n'écrit rien.
   Il écrit aussi les réglages du site (reglages.json), comme la fermeture de la page Flyers. */
import fs from "node:fs";import vm from "node:vm";import zlib from "node:zlib";import{webcrypto as W}from"node:crypto";
/* DOSSIER : « test/ » sur le dépôt de test, vide sur le site officiel */
const DOS=process.env.DOSSIER||"",FIC=DOS+"carte-maj.json",REG=DOS+"reglages.json",CANAL=DOS?"carte-robot-test":"carte-robot",DEP=process.env.GITHUB_REPOSITORY,BR=process.env.GITHUB_REF_NAME||"main",TK=process.env.GH_TOKEN,API=process.env.API_GITHUB||"https://api.github.com",DUREE=+(process.env.DUREE||20400)*1000;
const win={};vm.runInNewContext(fs.readFileSync(DOS+"config.js","utf8"),{window:win});const CFG=win.LK_CFG;
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a),dors=ms=>new Promise(r=>setTimeout(r,ms));
async function gh(u,o={}){return fetch(API+"/repos/"+DEP+u,{method:o.method||"GET",signal:AbortSignal.timeout(25000),headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+TK,"X-GitHub-Api-Version":"2022-11-28"},body:o.body?JSON.stringify(o.body):undefined})}
async function lit(f,ref){const r=await gh("/contents/"+f+"?ref="+encodeURIComponent(ref||BR));if(r.status===404&&!ref)return{sha:undefined,o:null};if(!r.ok)throw new Error("GitHub "+r.status);const j=await r.json();return{sha:j.sha,o:JSON.parse(Buffer.from(j.content,"base64").toString("utf8"))}}
async function ecrit(f,fait,msg){for(let e=0;;e++){const a=await lit(f),o=fait(a.o);if(!o)return a.o;const r=await gh("/contents/"+f,{method:"PUT",body:{message:msg,content:Buffer.from(JSON.stringify(o)+"\n").toString("base64"),branch:BR,sha:a.sha,committer:{name:"github-actions[bot]",email:"41898282+github-actions[bot]@users.noreply.github.com"}}});
 if(r.ok)return o;if((r.status===409||r.status===422)&&e<8){await dors(400+500*e);continue}throw new Error("GitHub "+r.status)}}
/* les écritures du robot ne relancent pas la mise en ligne toutes seules */
async function enLigne(){for(let i=0;i<3;i++){const r=await gh("/pages/builds",{method:"POST"}).catch(()=>null);if(r&&r.ok)return;await dors(3000)}log("mise en ligne non confirmée")}
const RXS=/^(O\d{1,3}|[A-HJ-NP-Z]{1,2})-(N?\d{1,3})$/;
export function valide(S){if(!S||typeof S!=="object"||Array.isArray(S))return false;const k=Object.keys(S);return k.length>0&&k.length<=20000&&k.every(s=>RXS.test(s)&&typeof S[s]==="string"&&/^([0-7.]|[0-7. ]{100})$/.test(S[s]))}
/* brouillon : un caractère par case ; espace = pas touchée, « . » = retour à l'origine */
export function fusion(o,S){const c={...o.c};for(const s in S){const v=c[s],a=!v?Array(100).fill("."):v.length===1?Array(100).fill(v):v.split(""),d=S[s].length===1?Array(100).fill(S[s]):S[s].split("");d.forEach((x,i)=>{if(x!==" ")a[i]=x});const t=a.join("");if(/^\.+$/.test(t))delete c[s];else c[s]=/^(.)\1{99}$/.test(t)?t[0]:t}
 return Object.fromEntries(Object.keys(c).sort().map(k=>[k,c[k]]))}
const NOM={3:"fouillé",5:"drone",4:"rhin / eau",6:"chiens",2:"à vérifier",7:"à refaire",1:"non fouillé",0:"retirer",".":"d’origine"};
export function resume(S){const C={};for(const s in S)for(const x of S[s].length===1?S[s].repeat(100):S[s])if(x!==" ")C[x]=(C[x]||0)+1;return Object.keys(NOM).sort((a,b)=>"354627 10.".indexOf(a)-"354627 10.".indexOf(b)).filter(k=>C[k]).map(k=>C[k]+" "+NOM[k]).join(", ")}
async function estAdmin(jwt){if(typeof jwt!=="string"||jwt.length>8000)return false;const r=await fetch(CFG.SUPABASE_URL+"/rest/v1/rpc/is_admin",{method:"POST",signal:AbortSignal.timeout(15000),headers:{apikey:CFG.SUPABASE_ANON_KEY,Authorization:"Bearer "+jwt,"Content-Type":"application/json"},body:"{}"});return r.ok&&(await r.json())===true}
async function traite(j){
 if(typeof j.id!=="string"||!/^[\w-]{16,64}$/.test(j.id))throw new Error("demande illisible");
 if(!(await estAdmin(j.jwt)))throw new Error("session non reconnue");
 let msg,fait,fic=FIC;const pose=(o,c)=>({n:(o?o.n:0)+1,maj:new Date().toISOString(),ids:[...((o&&o.ids)||[]),j.id].slice(-40),...(o&&o.fr?{fr:o.fr}:{}),c});
 if(j.op==="pub"){if(!valide(j.S))throw new Error("cases illisibles");msg="Carte : "+resume(j.S);fait=o=>o&&(o.ids||[]).includes(j.id)?null:pose(o,fusion(o||{c:{}},j.S))}
 else if(j.op==="ret"){if(!/^[0-9a-f]{40}$/.test(j.sha))throw new Error("version inconnue");const l=await gh("/commits?path="+encodeURIComponent(FIC)+"&sha="+BR+"&per_page=100");if(!l.ok||!(await l.json()).some(x=>x.sha===j.sha))throw new Error("version inconnue");const v=await lit(FIC,j.sha);msg="Carte : retour à une version précédente";fait=o=>o&&(o.ids||[]).includes(j.id)?null:pose(o,v.o.c)}
 else if(j.op==="opt"){const b=j.o&&j.o.flyers&&j.o.flyers.bloque;if(typeof b!=="boolean")throw new Error("réglage illisible");fic=REG;msg="Réglages : page Flyers "+(b?"bloquée":"ouverte");fait=o=>o&&(o.ids||[]).includes(j.id)?null:{...(o||{}),n:(o&&o.n||0)+1,maj:new Date().toISOString(),ids:[...((o&&o.ids)||[]),j.id].slice(-40),flyers:{bloque:b}}}
 else throw new Error("demande inconnue");
 const o=await ecrit(fic,fait,msg);await enLigne();log("écrit, révision",o.n,"·",msg)}
/* site de test : recopie la carte de luka.gaugein.fr à chaque publication faite là-bas (jamais l'inverse) */
const SOURCE=DOS?process.env.SOURCE_FR||"https://luka.gaugein.fr/carte-maj.json":"";let vuFr="";
const saine=c=>c&&typeof c==="object"&&!Array.isArray(c)&&Object.keys(c).length<=20000&&Object.keys(c).every(k=>RXS.test(k)&&typeof c[k]==="string"&&/^([0-7]|[0-7.]{100})$/.test(c[k]));
async function suitFr(){const r=await fetch(SOURCE+"?_="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(20000)});if(!r.ok)return;const f=await r.json();if(!f.maj||f.maj===vuFr||!saine(f.c))return;
 let fait=false;const o=await ecrit(FIC,a=>{fait=false;if(a&&a.fr&&a.fr>=f.maj)return null;fait=true;return{n:(a?a.n:0)+1,maj:new Date().toISOString(),ids:(a&&a.ids)||[],fr:f.maj,c:f.c}},"Carte : copie de luka.gaugein.fr");vuFr=f.maj;if(fait){await enLigne();log("copie du .fr, révision",o.n)}}
const ub=s=>Buffer.from(s,"base64");
async function main(){
 const K=await W.subtle.generateKey({name:"RSA-OAEP",modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["encrypt","decrypt"]),pub=await W.subtle.exportKey("jwk",K.publicKey);
 vm.runInThisContext("var window=globalThis;"+fs.readFileSync(DOS+"vendor/supabase/supabase.js","utf8"));
 const sb=globalThis.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const vus=new Map();let ch,bon=0,file=Promise.resolve(),der=0;
 const dit=(id,s,m)=>ch.send({type:"broadcast",event:"etat",payload:{id,s,m}}).catch(()=>{});
 async function recu({payload:p}){try{if(!p||typeof p.d!=="string"||p.d.length>400000||typeof p.c!=="string")return;const now=Date.now();if(now-der<60)return;der=now;
   let j;try{const cle=await W.subtle.importKey("raw",await W.subtle.decrypt({name:"RSA-OAEP"},K.privateKey,ub(p.c)),"AES-GCM",false,["decrypt"]);let b=Buffer.from(await W.subtle.decrypt({name:"AES-GCM",iv:ub(p.i)},cle,ub(p.d)));if(p.z)b=zlib.gunzipSync(b,{maxOutputLength:8e6});j=JSON.parse(b.toString("utf8"))}catch(e){return}
   const id=String(j.id),e=vus.get(id);if(e){dit(id,e);return}vus.set(id,"recu");dit(id,"recu");if(vus.size>500)vus.delete(vus.keys().next().value);
   file=file.then(()=>traite(j)).then(()=>{vus.set(id,"ecrit");dit(id,"ecrit")},er=>{log("refus :",er.message);vus.delete(id);dit(id,"refus",er.message)})}catch(e){log("erreur",e.message)}}
 function branche(){ch=sb.channel(CANAL,{config:{broadcast:{self:false}}});ch.on("broadcast",{event:"demande"},recu).subscribe(s=>{log("canal",s);if(s==="SUBSCRIBED")bon=Date.now();else bon=0})}
 branche();const t0=Date.now();while(!bon&&Date.now()-t0<60000)await dors(300);if(!bon)throw new Error("canal en direct injoignable");
 await ecrit(DOS+"carte-robot.json",()=>({k:{kty:pub.kty,n:pub.n,e:pub.e},t:new Date().toISOString()}),"Robot de la carte : prêt");await enLigne();log("prêt");
 let tf=0;while(Date.now()-t0<DUREE){await dors(5000);if(SOURCE&&Date.now()-tf>30000){tf=Date.now();file=file.then(suitFr).catch(e=>log("copie du .fr :",e.message))}if(!bon){await sb.removeChannel(ch).catch(()=>{});branche();for(let i=0;i<60&&!bon;i++)await dors(500);if(!bon&&(globalThis.__ko=(globalThis.__ko||0)+1)>8)break;if(bon)globalThis.__ko=0}}
 await file;log("relais au suivant")}
if(process.env.GH_TOKEN)main().then(()=>process.exit(0),e=>{log("arrêt :",e.message);process.exit(1)});
