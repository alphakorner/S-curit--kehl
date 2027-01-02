/* Sélecteur de langue FR / EN / DE, intégré dans la barre de navigation, calé à droite.
   Un seul bouton compact (pour ne jamais déborder) qui ouvre un petit menu.
   Français = site d'origine (par défaut). EN / DE = traduction Google, la langue suit de page en page. */
(function(){
 "use strict";
 var TG=".translate.goog", host=location.hostname, onT=host.slice(-TG.length)===TG;
 function enc(h){return h.replace(/-/g,"--").replace(/\./g,"-");}
 function dec(s){return s.replace(/--/g,"\u0000").replace(/-/g,".").replace(/\u0000/g,"-");}
 var orig=onT?dec(host.slice(0,host.length-TG.length)):host;
 var path=location.pathname||"/";
 var cur="fr"; if(onT){var m=location.search.match(/[?&]_x_tr_tl=([a-z-]+)/);cur=m?m[1]:"en";}
 function frURL(){return location.protocol+"//"+orig+path+location.hash;}
 function trURL(l){return "https://"+enc(orig)+TG+path+"?_x_tr_sl=fr&_x_tr_tl="+l+"&_x_tr_hl="+l+"&_x_tr_pto=wapp"+location.hash;}
 var L=[["fr","Français"],["en","English"],["de","Deutsch"]];
 var globe='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 2.5 15.5 0 18M12 3c-2.5 2.5-2.5 15.5 0 18"/></svg>';
 var wrap=document.createElement("div"); wrap.className="lk-lang";
 var btn=document.createElement("button"); btn.type="button"; btn.className="lk-lang-b";
 btn.setAttribute("aria-haspopup","true"); btn.setAttribute("aria-expanded","false");
 btn.setAttribute("aria-label","Choisir la langue du site"); btn.title="Langue / Sprache / Language";
 btn.innerHTML=globe+'<span>'+cur.toUpperCase()+'</span>';
 var menu=document.createElement("div"); menu.className="lk-lang-m"; menu.hidden=true;
 L.forEach(function(x){var a=document.createElement("a");a.textContent=x[1];a.lang=x[0];a.hreflang=x[0];
   a.href=x[0]==="fr"?frURL():trURL(x[0]); if(x[0]===cur)a.setAttribute("aria-current","true"); menu.appendChild(a);});
 wrap.appendChild(btn); wrap.appendChild(menu);
 function close(){menu.hidden=true;btn.setAttribute("aria-expanded","false");}
 btn.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();var op=menu.hidden;menu.hidden=!op;btn.setAttribute("aria-expanded",String(op));});
 document.addEventListener("click",function(e){if(!wrap.contains(e.target))close();});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
 var css=document.createElement("style"); css.id="lk-lang-css";
 css.textContent=
 '.lk-lang{position:relative;flex:0 0 auto!important}'+
 '.lk-lang-b{display:inline-flex;align-items:center;gap:5px;min-height:40px;padding:0 11px;border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(255,255,255,.07);color:#fff;font:700 12.5px var(--gp-font,Inter,system-ui,sans-serif);cursor:pointer;white-space:nowrap}'+
 '.lk-lang-b svg{width:16px;height:16px;flex:none}'+
 '.lk-lang-m{position:absolute;top:calc(100% + 8px);right:0;display:flex;flex-direction:column;min-width:156px;padding:6px;border-radius:14px;background:rgba(13,14,19,.98);border:1px solid rgba(255,255,255,.14);box-shadow:0 16px 36px rgba(0,0,0,.55);z-index:2147483000}'+
 '.lk-lang-m a{padding:11px 13px;border-radius:10px;color:#dfe2e8;text-decoration:none;font:600 14px var(--gp-font,Inter,system-ui,sans-serif)}'+
 '.lk-lang-m a[aria-current]{background:#e30b2c;color:#fff}'+
 '.lk-lang-m a:not([aria-current]):hover{background:rgba(255,255,255,.08);color:#fff}'+
 '.lk-lang.in-top{margin-left:auto}'+
 '.lk-lang.float{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:10px;z-index:2147483000}'+
 '@media(max-width:345px){.lk-lang-b span{display:none}.lk-lang-b{padding:0 9px}}'+'@media print{.lk-lang{display:none}}';
 document.head.appendChild(css);
 function place(){
   var nav=document.querySelector("nav.lk-nav2")||document.querySelector("nav.lk-nav");
   var top=document.querySelector(".w>.top")||document.querySelector(".top");
   if(nav){nav.appendChild(wrap);}
   else if(top){wrap.classList.add("in-top");top.appendChild(wrap);}
   else {wrap.classList.add("float");document.body.appendChild(wrap);}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",place); else place();
})();
