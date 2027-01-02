/*verrou*/(function(h){if(!/^(luka\.gaugein\.fr|alphakorner\.github\.io|localhost|127\.0\.0\.1|luka-gaugein-fr\.translate\.goog|alphakorner-github-io\.translate\.goog|web\.archive\.org)$/.test(h))location.replace("https://luka.gaugein.fr/")})(location.hostname);/*fin*/
/* Défilement stable. Sur certains navigateurs mobiles, la barre d'adresse qui se replie décale la page sous le doigt :
   le navigateur croit que le doigt a changé de sens et la page tremble de haut en bas, sans fin.
   Ici : dès que la page change de sens plusieurs fois en un instant (aucun doigt ne fait ça), on guide nous-mêmes la page
   avec la position du doigt sur l'écran, qui ne tremble pas, jusqu'à ce que le doigt se lève. Sinon, rien n'est touché. */
(function(){if(!("ontouchstart"in window))return;
var R=document.documentElement,doigt=false,pris=false,ly=0,sens=0,T=[],y0=0,s0=0,yF=0,tF=0,v=0,raf=0,cible=0;
function pos(){return window.scrollY||R.scrollTop||0}
function va(y){cible=y;try{window.scrollTo({left:window.scrollX,top:y,behavior:"instant"})}catch(e){window.scrollTo(window.scrollX,y)}}
function ech(){var z=window.visualViewport&&visualViewport.scale;return z>0?z:1}
function prend(){pris=true;s0=ly;y0=yF;v=0;R.style.setProperty("overflow-y","hidden","important");va(s0)}
function rend(){if(!pris)return;pris=false;R.style.removeProperty("overflow-y")}
function raz(){T=[];sens=0;ly=pos()}
addEventListener("touchstart",function(e){cancelAnimationFrame(raf);rend();doigt=e.touches.length===1;yF=e.touches[0].screenY;tF=e.timeStamp;v=0;raz()},{passive:true,capture:true});
addEventListener("touchmove",function(e){if(e.touches.length!==1){doigt=false;rend();return}var y=e.touches[0].screenY,d=e.timeStamp-tF;if(d>0)v=.6*v+.4*(yF-y)/d;yF=y;tF=e.timeStamp;if(pris)va(s0+(y0-y)/ech())},{passive:true,capture:true});
function fin(e){if(e.touches&&e.touches.length)return;doigt=false;if(!pris)return;var w=v/ech();if(e.timeStamp-tF>60)w=0;
 /* petit élan, comme un défilement normal */
 var y=pos(),p=0;(function f(n){if(!pris)return;var d=p?Math.min(40,n-p):16;p=n;w*=Math.pow(.9965,d);y+=w*d;if(Math.abs(w)<.03||y<0||y>R.scrollHeight-innerHeight){rend();raz();return}va(y);raf=requestAnimationFrame(f)})(performance.now())}
addEventListener("touchend",fin,{passive:true,capture:true});addEventListener("touchcancel",fin,{passive:true,capture:true});
addEventListener("scroll",function(){var y=pos(),d=y-ly;if(pris||!doigt){ly=y;return}if(Math.abs(d)<1.5)return;var s=d>0?1:-1,n=performance.now();if(sens&&s!==sens){T.push(n);while(T.length&&n-T[0]>260)T.shift();if(T.length>=4){ly=(y+ly)/2;T=[];sens=0;prend();return}}sens=s;ly=y},{passive:true})})();
