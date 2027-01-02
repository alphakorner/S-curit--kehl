/* Sélecteur de langue FR / EN / DE dans la barre de nav, à droite. Fermé au chargement.
   Bouton = petit drapeau rond + code de la langue. FR = site d'origine (défaut) ; EN/DE = traduction Google, qui suit de page en page. */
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
  function flag(l){
   var body;
   if(l==="fr") body='<rect width="60" height="60" fill="#fff"/><rect width="20" height="60" fill="#0b5fca"/><rect x="40" width="20" height="60" fill="#e8112d"/>';
   else if(l==="de") body='<rect width="60" height="60" fill="#ffce00"/><rect width="60" height="40" fill="#d00"/><rect width="60" height="20" fill="#000"/>';
   else body='<rect width="60" height="60" fill="#00247d"/><path d="M0 0L60 60M60 0L0 60" stroke="#fff" stroke-width="12"/><path d="M0 0L60 60M60 0L0 60" stroke="#cf142b" stroke-width="6"/><path d="M30 0V60M0 30H60" stroke="#fff" stroke-width="20"/><path d="M30 0V60M0 30H60" stroke="#cf142b" stroke-width="12"/>';
   return '<svg class="lkflag" viewBox="0 0 60 60" aria-hidden="true">'+body+'</svg>';
 }
 var L=[["fr","Français"],["en","English"],["de","Deutsch"]];
 var wrap=document.createElement("div"); wrap.className="lk-lang";
 var btn=document.createElement("button"); btn.type="button"; btn.className="lk-lang-b";
 btn.setAttribute("aria-haspopup","true"); btn.setAttribute("aria-expanded","false");
 btn.setAttribute("aria-label","Choisir la langue du site"); btn.title="Langue / Sprache / Language";
 btn.innerHTML=flag(cur)+'<span>'+cur.toUpperCase()+'</span>';
 var menu=document.createElement("div"); menu.className="lk-lang-m"; menu.hidden=true;
 L.forEach(function(x){var a=document.createElement("a");a.lang=x[0];a.hreflang=x[0];
   a.href=x[0]==="fr"?frURL():trURL(x[0]); a.innerHTML=flag(x[0])+"<span>"+x[1]+"</span>";
   if(x[0]===cur)a.setAttribute("aria-current","true"); menu.appendChild(a);});
 wrap.appendChild(btn); wrap.appendChild(menu);
 function close(){menu.hidden=true;btn.setAttribute("aria-expanded","false");}
 btn.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();var op=menu.hidden;menu.hidden=!op;btn.setAttribute("aria-expanded",String(op));});
 document.addEventListener("click",function(e){if(!wrap.contains(e.target))close();});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
 var css=document.createElement("style"); css.id="lk-lang-css";
 css.textContent=
 '.lk-lang{position:relative;flex:0 0 auto!important;animation:none!important}.lk-lang *{animation:none!important}'+
 '.lk-lang .lkflag{width:16px;height:16px;flex:none;border-radius:50%;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.55),0 1px 2px rgba(0,0,0,.4)}'+
 '.lk-lang-b{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 11px;border:1px solid rgba(255,255,255,.18)!important;border-radius:999px;background:rgba(255,255,255,.08)!important;color:#fff!important;font:700 12.5px var(--gp-font,Inter,system-ui,sans-serif);cursor:pointer;white-space:nowrap}'+
 '.lk-lang-m{position:absolute;top:calc(100% + 8px);right:0;flex-direction:column;gap:2px;min-width:168px;padding:6px;border-radius:14px;background:rgba(13,14,19,.98);border:1px solid rgba(255,255,255,.14);box-shadow:0 16px 36px rgba(0,0,0,.55);z-index:2147483000}'+
 '.lk-lang-m:not([hidden]){display:flex}'+
 '.lk-lang-m[hidden]{display:none}'+
 '.lk-lang-m a{display:flex!important;align-items:center;gap:10px;min-height:0!important;padding:11px 12px!important;border-radius:10px;color:#dfe2e8!important;text-decoration:none;font:600 14px var(--gp-font,Inter,system-ui,sans-serif)!important;background:none!important}'+
 '.lk-lang-m a[aria-current]{background:#e30b2c;color:#fff}'+
 '.lk-lang-m a:not([aria-current]):hover{background:rgba(255,255,255,.08);color:#fff}'+
 '.lk-lang.in-top{margin-left:auto}'+
 '.lk-lang.float{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:10px;z-index:2147483000}'+
 '@media(max-width:345px){.lk-lang-b span{display:none}.lk-lang-b{padding:0 9px}}'+
 '@media print{.lk-lang{display:none}}';
 document.head.appendChild(css);
 function place(){
   var nav=document.querySelector("nav.lk-nav2")||document.querySelector("nav.lk-nav");
   var top=document.querySelector(".w>.top")||document.querySelector(".top");
   if(nav){nav.appendChild(wrap);} else if(top){wrap.classList.add("in-top");top.appendChild(wrap);}
   else{wrap.classList.add("float");document.body.appendChild(wrap);}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",place); else place();
})();
