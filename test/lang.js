/* Bouton de langue FR / EN / DE, en haut à droite. Traduit tout le site (pages + carte + boutons)
   via Google Traduction, et la langue suit le visiteur de page en page. Le français = le site d'origine. */
(function(){
 "use strict";
 var TG=".translate.goog";
 var host=location.hostname, onT=host.slice(-TG.length)===TG;
 function enc(h){return h.replace(/-/g,"--").replace(/\./g,"-");}
 function dec(s){return s.replace(/--/g,"\u0000").replace(/-/g,".").replace(/\u0000/g,"-");}
 var orig = onT ? dec(host.slice(0,host.length-TG.length)) : host;
 var path = location.pathname || "/";
 var cur="fr";
 if(onT){var m=location.search.match(/[?&]_x_tr_tl=([a-z-]+)/); cur=m?m[1]:"en";}
 function frURL(){return location.protocol+"//"+orig+path+location.hash;}
 function trURL(l){return "https://"+enc(orig)+TG+path+"?_x_tr_sl=fr&_x_tr_tl="+l+"&_x_tr_hl="+l+"&_x_tr_pto=wapp"+location.hash;}
 var L=[["fr","FR"],["en","EN"],["de","DE"]];
 var box=document.createElement("div"); box.id="lkLang"; box.setAttribute("role","group"); box.setAttribute("aria-label","Choisir la langue du site");
 L.forEach(function(x){
   var a=document.createElement("a");
   a.textContent=x[1]; a.hreflang=x[0];
   a.href = x[0]==="fr" ? frURL() : trURL(x[0]);
   if(x[0]===cur){a.setAttribute("aria-current","true");}
   box.appendChild(a);
 });
 var css=document.createElement("style");
 css.textContent='#lkLang{position:fixed;top:calc(54px + env(safe-area-inset-top,0px));right:10px;z-index:2147483000;display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(10,11,16,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);box-shadow:0 6px 18px rgba(0,0,0,.35)}#lkLang a{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:30px;padding:0 9px;border-radius:999px;font:700 12.5px/1 Inter,system-ui,sans-serif;color:#cdd1da;text-decoration:none;letter-spacing:.02em}#lkLang a[aria-current]{background:#e30b2c;color:#fff}#lkLang a:not([aria-current]):hover{background:rgba(255,255,255,.1);color:#fff}@media print{#lkLang{display:none}}';
 document.head.appendChild(css);
 (document.body||document.documentElement).appendChild(box);
})();
