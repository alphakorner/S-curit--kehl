/* IA des caméras : elle tourne à part (Web Worker) pour ne jamais ralentir la page.
   Modèle YOLOX-Nano (Apache 2.0). Reçoit une image 416×416, renvoie les objets en pixels de cette image. */
var V="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/",Z=416,G=null,S=null,X=new Float32Array(3*Z*Z);
var N={0:"ped",1:"bike",2:"car",3:"bike",5:"truck",7:"truck"},NK=Object.keys(N).map(Number);
function grille(){G=[];[8,16,32].forEach(function(s){var k=Z/s;for(var y=0;y<k;y++)for(var x=0;x<k;x++)G.push(x,y,s)})}
function iou(a,b){var x=Math.max(a[0],b[0]),y=Math.max(a[1],b[1]),X1=Math.min(a[0]+a[2],b[0]+b[2]),Y1=Math.min(a[1]+a[3],b[1]+b[3]),i=Math.max(0,X1-x)*Math.max(0,Y1-y);return i/(a[2]*a[3]+b[2]*b[3]-i||1)}
function lit(a,th){var R=[],n=a.length/85;for(var i=0;i<n;i++){var o=i*85,ob=a[o+4];if(ob<th)continue;var b=0,c=-1;for(var j=0;j<NK.length;j++){var v=a[o+5+NK[j]];if(v>b){b=v;c=NK[j]}}b*=ob;if(b<th)continue;
 var s=G[i*3+2],w=Math.exp(a[o+2])*s,h=Math.exp(a[o+3])*s;R.push({c:N[c],s:b,b:[(a[o]+G[i*3])*s-w/2,(a[o+1]+G[i*3+1])*s-h/2,w,h]})}
 R.sort(function(p,q){return q.s-p.s});var K=[];R.forEach(function(r){if(K.length<80&&!K.some(function(k){return iou(k.b,r.b)>.45}))K.push(r)});return K}
onmessage=function(e){var m=e.data;if(m.init){grille();try{importScripts(V+"ort.wasm.min.js");ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=V;ort.InferenceSession.create(m.init,{executionProviders:["wasm"],graphOptimizationLevel:"all"}).then(function(s){S=s;postMessage({pret:1})}).catch(function(x){postMessage({ko:String(x)})})}catch(x){postMessage({ko:String(x)})}return}
 var d=new Uint8ClampedArray(m.px),n=Z*Z,i;for(i=0;i<n;i++){X[i]=d[i*4+2];X[n+i]=d[i*4+1];X[2*n+i]=d[i*4]}
 var q={};q[S.inputNames[0]]=new ort.Tensor("float32",X,[1,3,Z,Z]);S.run(q).then(function(r){postMessage({id:m.id,r:lit(r[S.outputNames[0]].data,m.th)})}).catch(function(x){postMessage({id:m.id,ko:String(x)})})};
