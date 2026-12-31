const P=process.argv[2];
let t=performance.now(); const {render,parse}=await import(P+'/dist/pele.js'); console.log('import full ms',(performance.now()-t).toFixed(1));
t=performance.now(); render('flowchart LR\n A-->B'); console.log('first render ms',(performance.now()-t).toFixed(2));
let seed=7; const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const mesh=(n,x)=>{seed=7;let s='flowchart TD\n';for(let i=1;i<n;i++)s+=` n${Math.floor(rnd()*i)} --> n${i}\n`;for(let i=0;i<x;i++)s+=` n${Math.floor(rnd()*n)} -->|label ${i}| n${Math.floor(rnd()*n)}\n`;return s};
const dense=(n,m)=>{seed=9;let s='flowchart TD\n';for(let i=0;i<m;i++)s+=` n${Math.floor(rnd()*n)} --> n${Math.floor(rnd()*n)}\n`;return s};
const groups=(g,k,x)=>{seed=5;let s='flowchart TD\n';for(let i=0;i<g;i++){s+=` subgraph G${i}\n`;for(let j=1;j<k;j++)s+=`  g${i}_${j-1} --> g${i}_${j}\n`;s+=' end\n'}for(let i=0;i<x;i++)s+=` g${Math.floor(rnd()*g)}_${Math.floor(rnd()*k)} --> g${Math.floor(rnd()*g)}_${Math.floor(rnd()*k)}\n`;return s};
const seq=n=>{let s='sequenceDiagram\n';for(let i=0;i<n;i++)s+=` P${i%12}->>P${(i*7+1)%12}: message ${i}\n`;return s};
const cls=n=>{let s='classDiagram\n';for(let i=1;i<n;i++)s+=` C${i>>1} <|-- C${i}\n C${i} : +field${i} string\n`;return s};
const cases={'mesh 50/20':mesh(50,20),'mesh 500/200':mesh(500,200),'mesh 2000/800':mesh(2000,800),'dense 200n/1000e':dense(200,1000),'dense 300n/3000e':dense(300,3000),'groups 8x8 +40e':groups(8,8,40),'groups 20x10 +150e':groups(20,10,150),'groups 40x10 +300e':groups(40,10,300),'groups 60x20 +600e':groups(60,20,600),'sequence 500 msg':seq(500),'class 500':cls(500)};
for(const [k,src] of Object.entries(cases)){const o={limit:1e7,outputLimit:1e9,maxEdges:1e6};const med=f=>{const a=[];for(let i=0;i<9;i++){const t=performance.now();f();a.push(performance.now()-t)}return a.sort((x,y)=>x-y)[4]};
 try{const m=parse(src,o);const tp=med(()=>parse(src,o)),tr=med(()=>render(m,o));const r=render(m,o);console.log(k.padEnd(22),'parse',tp.toFixed(2).padStart(8),'layout+svg',tr.toFixed(2).padStart(9),'svgKB',(r.svg.length/1024).toFixed(0))}catch(e){console.log(k,'ERR',e.message)}}
