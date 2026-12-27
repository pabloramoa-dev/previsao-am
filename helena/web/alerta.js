const $=s=>document.querySelector(s),S=TL.seg,cv=$('#map').getContext('2d');
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3),mix=(a,b,k)=>a+(b-a)*k;
const back=x=>{x=cl(x);const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
// ===== dados do aviso (na automação, vêm do órgão oficial) =====
const AV=ED;
const COR={laranja:[255,122,0],vermelho:[222,28,40]}[AV.nivel],CX=`rgb(${COR})`;document.documentElement.style.setProperty('--al',CX);
const st=id=>S[id]?S[id][0]-.12:1e6;const FIMH=st('quando');const FOCO={},OR=[],M={};MAPA.M.forEach(m=>M[m.n]=m);const AF=new Set(AV.cidades);
const ZN={grande_manaus:'GRANDE MANAUS',medio_amazonas:'MÉDIO AMAZONAS',baixo_amazonas:'BAIXO AMAZONAS',vale_do_madeira:'VALE DO MADEIRA',vale_do_purus:'VALE DO PURUS',regiao_de_coari:'REGIÃO DE COARI',medio_solimoes:'MÉDIO SOLIMÕES',alto_rio_negro:'ALTO RIO NEGRO',alto_solimoes:'ALTO SOLIMÕES',vale_do_jurua:'VALE DO JURUÁ'};
// ---------- câmera do mapa: lon, lat, escala px/grau, y do foco
const LO=AV.cidades.map(n=>M[n].lon),LA=AV.cidades.map(n=>M[n].lat),cx=(Math.min(...LO)+Math.max(...LO))/2,cy=(Math.min(...LA)+Math.max(...LA))/2,wx=Math.max(...LO)-Math.min(...LO)+1.6,hy=Math.max(...LA)-Math.min(...LA)+1.4;
const Z=Math.max(34,Math.min(125,900/wx,330/hy)),grande=wx>7,ZA=grande?52:Math.min(94,Z),XA=grande?-65:cx-3.05*94/ZA,YA=grande?-3.6:cy,FA=grande?760:850;
const CAM=[[0,-65,-3.6,54,760],[1.1,-65,-3.6,55,760],[2.4,XA,YA,ZA,FA],[st('cidades')-.1,XA,YA,ZA*1.02,FA],[st('cidades')+.8,cx,cy,Z*.94,430],[st('cta')-.1,cx,cy,Z*1.03,430],[st('cta')+.8,-65,-3.6,56,470],[99,-65,-3.6,57,470]];
function cam(t){let i=0;while(i<CAM.length-2&&CAM[i+1][0]<t)i++;const a=CAM[i],b=CAM[i+1],k=ez((t-a[0])/(b[0]-a[0]));
 const far=Math.hypot(a[1]-b[1],a[2]-b[2])>2.5&&b[0]-a[0]<2?Math.sin(Math.PI*k)*.22:0;
 return{x:mix(a[1],b[1],k),y:mix(a[2],b[2],k),s:mix(a[3],b[3],k)*(1-far),fy:mix(a[4],b[4],k)}}
let C;const pr=(lo,la)=>[540+(lo-C.x)*C.s,C.fy-(la-C.y)*C.s];
function path(p){p.forEach((q,i)=>{const[a,b]=pr(q[0],q[1]);i?cv.lineTo(a,b):cv.moveTo(a,b)})}
const ZI=[];
function mapa(t){C=cam(t);cv.fillStyle='#1b222c';cv.fillRect(0,0,1080,1920);
 cv.lineJoin='round';cv.lineCap='round';
 cv.strokeStyle='#ffffff22';cv.lineWidth=2;for(const c of MAPA.C){cv.beginPath();path(c);cv.stroke()}
 const k=ez((t-.5)/.6),pu=.5+.5*Math.sin(t*4.2);
 // sombra do estado
 cv.fillStyle='#04292888';cv.beginPath();cv.save();cv.translate(8,16);MAPA.M.forEach(m=>m.p.forEach(p=>path(p)));cv.fill('nonzero');cv.restore();
 MAPA.M.forEach((m,i)=>{const h=AF.has(m.n);cv.beginPath();m.p.forEach(p=>{path(p);cv.closePath()});
  const b=[[62,74,88],[67,80,95],[58,70,84],[70,84,99]][i%4],g=COR.map(v=>v*(.80+.2*pu));const q=h?k:0;
  cv.fillStyle=`rgb(${b.map((v,j)=>mix(v,g[j]-(i%3)*7,q))})`;cv.fill();cv.strokeStyle=h&&k>.4?'#eef5cf99':'#2a333f';cv.lineWidth=h&&k>.4?2.5:1.5;cv.stroke()});
 for(const r of MAPA.R){cv.beginPath();path(r.c);const big=/Amazonas|Negro|Madeira|Solim/.test(r.n);cv.lineWidth=(big?.085:.035)*C.s**.93;cv.strokeStyle='#2b5f80';cv.stroke();cv.lineWidth*=.55;cv.strokeStyle='#4f93b8';cv.stroke()}
 fundoFx(t);{}
}
// ---------- cidades
const TD=AV.cidades;const mmt=0;
const ps=$('#pins');for(const n of TD){const d=document.createElement('div');d.className='pin'+(M[n].lon>-59?' l':'');d.innerHTML=`<u></u><span>${n}</span>`;ps.append(d);M[n].el=d}
const cur=t=>{let r='gancho';for(const k in S)if(t>=st(k))r=k;return r};
function gotas(n,t,int){const seco=int<2;const[x,y]=pr(M[n].lon,M[n].lat);cv.save();
 for(let k=0;k<3;k++){const q=(t*.7+k/3)%1;cv.beginPath();cv.arc(x,y,20+q*95,0,7);cv.strokeStyle=`rgba(255,255,255,${.55*(1-q)})`;cv.lineWidth=4;cv.stroke()}
 // nuvem com chuva
 const ny=y-128,nx=x+Math.sin(t)*7;cv.strokeStyle='#9fdcff';cv.lineWidth=5;
 for(let i=0;i<(seco?0:int);i++){const q=(t*1.7+i*.37)%1,gx=nx-62+(i*47%125);cv.globalAlpha=1-q*.6;cv.beginPath();cv.moveTo(gx,ny+18+q*72);cv.lineTo(gx-5,ny+40+q*72);cv.stroke()}
 cv.globalAlpha=1;if(seco){cv.save();cv.translate(nx+34,ny-44);cv.rotate(t*.35);cv.strokeStyle=cv.fillStyle='#ffc93c';cv.lineWidth=8;for(let i=0;i<10;i++){cv.rotate(Math.PI/5);cv.beginPath();cv.moveTo(0,50);cv.lineTo(0,66);cv.stroke()}cv.beginPath();cv.arc(0,0,40,0,7);cv.fill();cv.restore()}for(const[f,o]of[['#b9cdd6',6],['#f4f8f9',0]]){cv.fillStyle=f;cv.beginPath();cv.arc(nx-48,ny+o,32,0,7);cv.arc(nx,ny-22+o,46,0,7);cv.arc(nx+50,ny+o,34,0,7);cv.fill();cv.fillRect(nx-50,ny-4+o,100,36)}
 cv.restore()}
function pins(t){const c=cur(t);TD.forEach((n,i)=>{const e=M[n].el;const v=c=='cta'?0:.8*back((t-1.5-i*.06)/.35);const[x,y]=pr(M[n].lon,M[n].lat);e.style.display=v>0.01?'':'none';e.style.transform=`translate(${x}px,${y}px) scale(${v})`;
  const on=c!='alerta'&&n==AV.destaque;e.children[1].style.display=on?'':'none'})}
// ---------- cartões
const HAZ=AV.riscos.map(x=>x.id);const IC={"chuva": "<path d=\"M20 30a14 14 0 0 1 1-27 18 18 0 0 1 34 5 12 12 0 0 1-1 22z\" fill=\"currentColor\"/><path d=\"M24 38l-5 14M38 38l-5 14M52 38l-5 14\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\"/>", "vento": "<path d=\"M4 20h38a9 9 0 1 0-9-9M4 32h54a10 10 0 1 1-10 10M4 44h26a7 7 0 1 1-7 7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\"/>", "raio": "<path d=\"M40 0L12 33h17l-8 25 30-36H33z\" fill=\"currentColor\"/>", "granizo": "<path d=\"M20 28a13 13 0 0 1 1-25 18 18 0 0 1 34 5 11 11 0 0 1-1 20z\" fill=\"currentColor\"/><circle cx=\"20\" cy=\"42\" r=\"6\" fill=\"currentColor\"/><circle cx=\"37\" cy=\"51\" r=\"7\" fill=\"currentColor\"/><circle cx=\"53\" cy=\"40\" r=\"6\" fill=\"currentColor\"/>"};const HZ=Object.fromEntries(AV.riscos.map(x=>[x.id,[x.titulo,x.valor,x.nota]]));
const hz=c=>`<div class="tg">${HAZ.map(k=>`<span class="${k==c?'x':''}"><svg viewBox="0 0 64 60">${IC[k]}</svg></span>`).join('')}</div><div class="hz"><div><small>${HZ[c][0]}</small><strong>${HZ[c][1]}</strong><em>${HZ[c][2]}</em></div><svg viewBox="0 0 64 60">${IC[c]}</svg></div>`;
const CARD={cidades:`<h3>${AV.cab_cidades}</h3><div class="ls">${AV.lista.map(n=>`<span${n.length>19?' style="font-size:'+(n.length>23?27:31)+'px"':''}>${n}</span>`).join('')}</div>`,
quando:`<h3>QUANDO VALE</h3><div class="g2"><div class="z"><small>${AV.quando[0]}</small><strong><b>${AV.quando[1]}</b></strong></div><div class="v"><small>${AV.quando[2]}</small><strong><b>${AV.quando[3]}</b></strong></div></div><div class="ba"><i></i></div>`,
fazer:`<h3>O QUE FAZER</h3><div class="fz"><div class="or">${AV.fazer}</div><svg id="ag" style="${AV.agua?"":"display:none"}" viewBox="0 0 330 200"><rect width="330" height="200" rx="14" fill="#2b3745"/><path d="M0 128h40V62h50v66h26V40h62v88h30V74h54v54h68v72H0z" fill="#3d4d5f"/><rect y="164" width="330" height="36" fill="#222b35"/><g id="car"><path d="M4 66V46q2-9 13-11l22-4 20-22q5-5 13-5h42q9 0 15 6l20 23 20 5q11 3 11 13v15z" fill="#e2542a"/><path d="M50 32l15-17q3-3 8-3h15v20zM97 12h16q6 0 10 5l12 15H97z" fill="#cfe6f7"/><circle cx="42" cy="67" r="15" fill="#12171d"/><circle cx="140" cy="67" r="15" fill="#12171d"/><circle cx="42" cy="67" r="6" fill="#9aa7b4"/><circle cx="140" cy="67" r="6" fill="#9aa7b4"/></g><path id="ag1" fill="#3f8fc4" opacity=".7"/><path id="ag2" fill="#1f6ca6" opacity=".86"/></svg></div><div class="tel"><span>DEFESA CIVIL <b>199</b></span><span>BOMBEIROS <b>193</b></span></div>`};
HAZ.forEach(k=>CARD[k]=hz(k));
let CA='';function cards(t){const c=cur(t),K=$('#card');K.style.display=CARD[c]?'':'none';
 if(CARD[c]){if(CA!=c){K.innerHTML=CARD[c];CA=c}const u=t-st(c)-.1,a=HAZ.indexOf(c)>0?1:out(u/.4);K.style.opacity=a;K.style.transform=`translateY(${(1-a)*60}px)`;
  K.querySelectorAll('.ls span').forEach((e,i)=>{const b=out((u-.2-i*.06)/.3);e.style.opacity=b;e.style.transform=`translateX(${(1-b)*-30}px)`});
  K.querySelectorAll('[data-n]').forEach(e=>e.textContent=Math.round(e.dataset.n*out((u-.2)/.8)));const i=K.querySelector('.ba i');if(i)i.style.width=100*ez((u-.4)/2.6)+'%'}
 agua(t);const g=$('#gan'),b=1-ez((t-st('cidades')+.2)/.25);g.style.display=b>0?'':'none';g.style.opacity=b;const z=mix(1.25,1,out(t/.3));g.style.transform=`scale(${z})`;
 const ct=$('#cta'),w=t-st('cta')-1.5;ct.style.display=c=='cta'&&w>0?'':'none';ct.style.transform=`translateY(${(1-back(w/.4))*80}px)`;ct.style.opacity=cl(w/.2);
 const txt=AV.exemplo,nn=Math.floor(cl((w-.6)/1.5)*txt.length);ct.firstChild.textContent=nn?txt.slice(0,nn)+(t*2%1<.5?'|':''):'Adicione um comentário...';ct.firstChild.style.color=nn?'':'#7b8a89';
 $('#cp').style.display=c=='cta'?'':'none';$('#cp').style.opacity=out((t-st('cta')-.2)/.3)}
// ---------- Helena
const H=$('#hel');H.innerHTML=`<defs>
<linearGradient id="pele" x1="0" x2="1"><stop offset="0" stop-color="#c98a5e"/><stop offset=".6" stop-color="#c07f54"/><stop offset="1" stop-color="#a96a43"/></linearGradient>
<linearGradient id="cab" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d2620"/><stop offset="1" stop-color="#1d110f"/></linearGradient>
<linearGradient id="bl" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#46586c"/><stop offset="1" stop-color="#26323f"/></linearGradient>
<linearGradient id="mesa" x1="0" x2="0" y2="1"><stop offset="0" stop-color="#232c37"/><stop offset="1" stop-color="#10151b"/></linearGradient>
<clipPath id="cb"><path id="bocaC"/></clipPath></defs>
<g id="corpo"><g id="tras"><path fill="url(#cab)" d="M-6,-352 C-112,-352 -132,-262 -126,-178 C-122,-96 -150,-40 -128,40 C-112,84 -60,74 -40,30 L40,30 C60,74 112,84 128,40 C150,-40 122,-96 126,-178 C132,-262 104,-352 -6,-352Z"/></g>
<g id="bE"></g>
<path fill="url(#bl)" d="M-62,8 C-130,28 -186,44 -204,92 C-222,150 -196,300 -188,470 L188,470 C196,300 222,150 204,92 C186,44 130,28 62,8Z"/>
<path fill="#f7efe0" d="M-58,6 L0,215 L58,6 C40,40 -40,40 -58,6Z"/>
<path fill="#a86b45" d="M-39,-84 L-44,14 C-28,72 28,72 44,14 L39,-84Z"/><path fill="url(#pele)" d="M-41,-30 L-46,12 C-30,66 -4,84 0,100 C4,84 30,66 46,12 L41,-30 C20,-4 -20,-4 -41,-30Z"/>
<path fill="#3a4a5c" d="M-62,8 L-104,70 L-66,96 L-84,122 L0,262 L-12,190Z"/><path fill="#32404f" d="M62,8 L104,70 L66,96 L84,122 L0,262 L12,190Z"/>
<path stroke="#18212b" stroke-width="4" fill="none" d="M0,262 L0,470"/><circle cx="16" cy="300" r="9" fill="#ffc93c"/>
<g transform="translate(-44,168)"><rect x="-8" y="-16" width="16" height="30" rx="8" fill="#1a1a1c"/></g>
<g transform="translate(112,150)"><circle r="21" fill="#ffc93c"/><path d="M-11,5 Q-5,-3 0,5 T11,5" stroke="#0b2b2a" stroke-width="4.5" fill="none"/><path d="M-11,-4 Q-5,-12 0,-4 T11,-4" stroke="#0b2b2a" stroke-width="4.5" fill="none"/></g>
<g id="cab_">
<ellipse cx="-89" cy="-182" rx="15" ry="25" fill="#b8784e"/><ellipse cx="89" cy="-182" rx="15" ry="25" fill="#a0633e"/>
<path fill="url(#pele)" d="M-90,-218 C-92,-150 -78,-104 -42,-70 C-20,-50 20,-50 42,-70 C78,-104 92,-150 90,-218 C88,-300 -88,-300 -90,-218Z"/>
<ellipse cx="-56" cy="-138" rx="22" ry="14" fill="#d97f63" opacity=".32"/><ellipse cx="56" cy="-138" rx="22" ry="14" fill="#d97f63" opacity=".32"/>
<g id="olhos"></g>
<path d="M-5,-178 C-9,-160 -15,-150 -11,-143 C-6,-137 6,-137 11,-143" stroke="#94583a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<g id="boca"></g>
<path fill="url(#cab)" d="M24,-322 C-30,-346 -116,-316 -112,-196 C-111,-164 -104,-146 -97,-136 C-98,-196 -78,-238 -20,-262 C4,-273 20,-292 24,-322Z"/>
<path fill="url(#cab)" d="M14,-328 C74,-342 116,-292 112,-196 C111,-164 104,-146 97,-136 C98,-200 82,-248 30,-284 C20,-296 14,-310 14,-328Z"/>
<path d="M-88,-250 C-70,-288 -30,-304 6,-312" stroke="#6b463a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
<circle cx="-92" cy="-146" r="8" fill="#ffc93c"/><circle cx="92" cy="-146" r="8" fill="#ffc93c"/></g>
<path fill="url(#cab)" d="M-112,-200 C-136,-110 -158,-40 -128,44 C-108,62 -84,56 -72,34 C-104,-20 -88,-90 -98,-150Z"/><path fill="url(#cab)" d="M112,-200 C136,-110 158,-40 128,44 C108,62 84,56 72,34 C104,-20 88,-90 98,-150Z"/>
<g id="bD"></g></g>
<g id="desk"><path d="M0,1530 Q540,1486 1080,1530 L1080,1920 L0,1920Z" fill="url(#mesa)"/><path d="M0,1530 Q540,1486 1080,1530" stroke="${CX}" stroke-width="9" fill="none"/></g>`;
const mao=(x,y,a,fl,aberta)=>{const d=aberta?[[-20,-13,-14,62],[-7,-14,-4,72],[7,-13,6,69],[19,-9,16,56]]:[[-17,-8,-12,40],[-6,-9,-4,46],[6,-9,5,44],[16,-6,12,36]];
 return `<g transform="translate(${x},${y}) rotate(${a}) scale(${fl},1)"><rect x="-27" y="4" width="54" height="26" rx="8" fill="#f7efe0"/><path d="M-19,-6 L${aberta?-46:-34},${aberta?-34:-28}" stroke="#b8784e" stroke-width="17" stroke-linecap="round"/>${d.map(q=>`<path d="M${q[0]},${q[1]-14} L${q[2]*(aberta?1.7:1.2)},${-q[3]-12}" stroke="#94583a" stroke-width="18" stroke-linecap="round"/><path d="M${q[0]},${q[1]-14} L${q[2]*(aberta?1.7:1.2)},${-q[3]-12}" stroke="#c58457" stroke-width="14.5" stroke-linecap="round"/>`).join('')}<path d="M-25,10 C-31,-14 -26,-32 -12,-34 L14,-34 C27,-31 29,-10 24,10Z" fill="#c58457"/></g>`};
function braco(sx,sy,a1,a2,lado,ab,rot){const R=Math.PI/180,ex=sx+Math.cos(a1*R)*165,ey=sy+Math.sin(a1*R)*165,wx=ex+Math.cos(a2*R)*150,wy=ey+Math.sin(a2*R)*150;
 const q=`M${sx},${sy} L${ex},${ey} L${wx},${wy}`;
 return mao(wx,wy,a2+90+rot,lado,ab)+`<path d="${q}" fill="none" stroke="#1b2530" stroke-width="82" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="41" fill="#405164"/><path d="${q}" fill="none" stroke="#405164" stroke-width="75" stroke-linejoin="round"/><path d="M${mix(ex,wx,.94)},${mix(ey,wy,.94)} L${wx},${wy}" stroke="#26323f" stroke-width="75"/>`}
// poses: mão esquerda da tela (x,y), abertura, rotação
const POSE=[[0,0],[.3,0],[.9,1],[3.2,1],[3.7,0]];for(const[c,d]of[['cidades',2.6],['quando',2.8],['chuva',1.9],['raio',1.4],['cta',1.8]]){if(!S[c])continue;const a=st(c);POSE.push([a+.05,0],[a+.6,1],[a+d,1],[a+d+.5,0])}POSE.push([99,0]);POSE.sort((a,b)=>a[0]-b[0]);
const pose=t=>{let i=0;while(i<POSE.length-2&&POSE[i+1][0]<=t)i++;const a=POSE[i],b=POSE[i+1];return mix(a[1],b[1],ez((t-a[0])/Math.max(.01,b[0]-a[0])))};
const PISCA=[...[...Array(60)].map((_,i)=>1.1+i*2.9+(i*37%10)*.09)];
function helena(t){const f=Math.min(TL.N-1,Math.round(t*TL.fps)),amp=TL.amp[f]||0;
 const g=1-ez((t-st('cidades')+.2)/.7),q=ez((t-st('cta')+.1)/.6);
 const x=mix(mix(765,540,g),600,q),y=mix(1330,1290,g),s=mix(.92,1.06,g);
 const r=Math.sin(t*1.7)*3,p=pose(t);$('#corpo').setAttribute('transform',`translate(${x+Math.sin(t*.8)*4},${y+r*.6}) scale(${s})`);
 $('#cab_').setAttribute('transform',`rotate(${Math.sin(t*1.15)*1.4-p*2.6+amp*.8} 0 -70) translate(${-p*3},${-amp*2.5})`);
 const pk=PISCA.some(b=>t>=b&&t<b+.13)?1:0,gx=-p*5*(Math.sin(t*1.3)>-.2?1:.2);
 $('#olhos').innerHTML=[-38,38].map((e,i)=>{const br=`<path d="M${e-27*(i?-1:1)},${-222-p} Q${e},${-243-amp*4} ${e+25*(i?-1:1)},${-215-p}" stroke="#2a1814" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return br+(pk?`<path d="M${e-22},-188 Q${e},-178 ${e+22},-188" stroke="#2a1814" stroke-width="6.5" fill="none" stroke-linecap="round"/>`:
  `<path d="M${e-24},-188 Q${e},-214 ${e+24},-188 Q${e},-170 ${e-24},-188Z" fill="#fffaf2"/><circle cx="${e+gx}" cy="-191" r="12.2" fill="#4a2a1a"/><circle cx="${e+gx}" cy="-191" r="6" fill="#140b08"/><circle cx="${e+gx+4}" cy="-195.5" r="3.4" fill="#fff"/><path d="M${e-25},-187 Q${e},-216 ${e+25},-187" stroke="#2a1814" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M${e+(i?24:-24)},-189 l${i?8:-8},-8" stroke="#2a1814" stroke-width="5" stroke-linecap="round"/>`)}).join('');
 const o=amp*21,w=27-amp*4+Math.sin(t*9)*2.5*amp;
 $('#boca').innerHTML=o<2.2?`<path d="M-28,-107 Q0,-101 28,-107" stroke="#9c3a41" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M-12,-90 Q0,-86 12,-90" stroke="#a3643f" stroke-width="4" fill="none" stroke-linecap="round"/>`:
 `<path d="M${-w},-111 Q0,-110 ${w},-111 Q${w*.7},${-103+o*1.35} 0,${-102+o*1.35} Q${-w*.7},${-103+o*1.35} ${-w},-111Z" fill="#5b1a22" stroke="#a83f46" stroke-width="6" stroke-linejoin="round"/><path d="M${-w+7},-108 Q0,-108 ${w-7},-108 L${w-10},${-107+Math.min(7,o*.5)} Q0,${-104+Math.min(7,o*.5)} ${-w+10},${-107+Math.min(7,o*.5)}Z" fill="#fff"/>${o>9?`<ellipse cx="0" cy="${-106+o*1.05}" rx="${w*.45}" ry="${o*.2}" fill="#c4606a"/>`:''}`;
 const sw=Math.sin(t*2.6)*5*p+amp*4*p;
 $('#bD').innerHTML=braco(-163,108,mix(97,138,p),mix(42,244,p)+sw,1,p>.45,mix(0,-6,p))+braco(163,108,83-amp*1.5,138+Math.sin(t*1.6)*2,-1,false,0)}
function legenda(t){let g=null;for(let i=0;i<TL.W.length;i++){const a=TL.W[i],n=TL.W[i+1];if(t>=a[0].s-.04&&(!n?t<a.at(-1).e+.6:t<n[0].s-.04)){g=a;break}}
 $('#leg').innerHTML=g?'<span>'+g.map(w=>`<i class="${t>=w.s&&t<w.e+.05?'a':''}">${w.w}</i>`).join(' ')+'</span>':''}
// ===== efeitos de temporal: tudo depende só de t (renderiza igual sempre) =====
const FXC=$('#fx').getContext('2d'),h1=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)},TAU=Math.PI*2;
const env=(t,a,b,e=.35)=>ez((t-a)/e)*(1-ez((t-b)/e));
const TEMP=HAZ.length>0,tem=k=>HAZ.includes(k);const I={chuva:t=>!TEMP&&!AV.chuva?0:AV.chuva?.35+(tem('chuva')?.65*env(t,st('chuva'),Math.min(FIMH,S.chuva[1]+.6)):0)+.3*(tem('vento')?env(t,st('vento'),FIMH):0):0,vento:t=>tem('vento')?env(t,st('vento')-.1,FIMH+.2,.5)+.15:.15,granizo:t=>tem('granizo')?env(t,st('granizo')-.15,Math.min(FIMH,S.granizo[1]+.9)-.1,.2):0};
// raios: [tempo, x inicial, y inicial, x final, y final]. Clarões sempre com mais de 0,45 s entre si.
const R0=st('raio');const RAIOS=!AV.raios?[]:[[.12,900,250,800,760],[2.7,820,250,860,790],[st('cidades')+1.5,700,250,610,430],[st('chuva')+.9,250,250,330,560],[R0+.12,300,250,190,1330],[R0+.72,760,250,640,470],[R0+1.32,560,250,430,600],[st('quando')+1.7,860,250,930,560],[st('cta')+.5,250,250,180,700]].filter(r=>r[0]<1e5);
function trinca(a,b,n,s){let p=[a,b];let d=Math.hypot(b[0]-a[0],b[1]-a[1])*.17;for(let k=0;k<n;k++){const q=[p[0]];for(let i=1;i<p.length;i++){const u=p[i-1],v=p[i],r=(h1(s+k*31+i*7.3)-.5)*2*d,L=Math.hypot(v[0]-u[0],v[1]-u[1])||1;q.push([(u[0]+v[0])/2-(v[1]-u[1])/L*r,(u[1]+v[1])/2+(v[0]-u[0])/L*r],v)}p=q;d*=.53}return p}
const BOLT=RAIOS.map((r,i)=>{const m=trinca([r[1],r[2]],[r[3],r[4]],6,i*97+5),ga=[];for(let k=0;k<6;k++){const j=8+Math.floor(h1(i*13+k)*(m.length-22)),p=m[j],l=60+h1(i*17+k)*150,a=Math.PI/2+(h1(i*19+k)-.5)*2.1;ga.push(trinca(p,[p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l],4,i*41+k*9))}return{t:r[0],m,ga,fim:[r[3],r[4]]}});
const luz=t=>BOLT.reduce((a,b)=>Math.max(a,t>=b.t?Math.exp(-(t-b.t)*7):0),0);
const linha=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
function raios(c,t){for(const b of BOLT){const u=t-b.t;if(u<0||u>.55)continue;const a=(1-u/.55)*(u>.1&&u<.15?.45:1),cresce=Math.min(1,u/.05),m=b.m.slice(0,Math.max(2,Math.ceil(b.m.length*cresce)));c.save();c.lineJoin='round';c.lineCap='round';c.globalCompositeOperation='lighter';
  for(const[w,o,k]of[[58,.07,'#7fb4ff'],[30,.16,'#8fc0ff'],[14,.45,'#bcd9ff'],[6,1,'#ffffff']]){c.strokeStyle=k;c.globalAlpha=a*o;c.lineWidth=w;linha(c,m);if(cresce==1){c.lineWidth=w*.45;for(const g of b.ga)linha(c,g)}}
  if(cresce==1){const g=c.createRadialGradient(...b.fim,0,...b.fim,150);g.addColorStop(0,'rgba(225,238,255,.9)');g.addColorStop(1,'rgba(120,170,255,0)');c.globalAlpha=a*.8;c.fillStyle=g;c.fillRect(b.fim[0]-150,b.fim[1]-150,300,300)}c.restore()}}
// nuvens carregadas
const NV=document.createElement('canvas');NV.width=NV.height=256;{const c=NV.getContext('2d'),g=c.createRadialGradient(128,118,10,128,128,126);g.addColorStop(0,'rgba(92,104,122,.95)');g.addColorStop(.5,'rgba(58,68,84,.8)');g.addColorStop(1,'rgba(30,37,48,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}
const NL=document.createElement('canvas');NL.width=NL.height=256;{const c=NL.getContext('2d'),g=c.createRadialGradient(128,150,5,128,128,120);g.addColorStop(0,'rgba(205,222,255,.9)');g.addColorStop(1,'rgba(120,150,220,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}
function nuvens(c,t){const L=luz(t),v=14+0*t;for(let i=0;i<30;i++){const z=300+h1(i)*230,x=((h1(i+50)*1500+t*(v+h1(i+9)*26))%1500)-210,y=92+h1(i+80)*105+Math.sin(t*.5+i)*7;c.globalAlpha=.8;c.drawImage(NV,x-z/2,y-z*.36,z,z*.72);if(L>.03){c.globalAlpha=L*.55*h1(i+3);c.drawImage(NL,x-z/2,y-z*.36,z,z*.72)}}c.globalAlpha=1}
function chuvaF(c,t){const n=I.chuva(t),w=I.vento(t);if(t>=st('cta')+.3&&n<.36);const N=Math.round(150*n),inc=.16+.5*w;c.save();c.lineCap='round';
 for(let k=0;k<2;k++){c.strokeStyle=k?'rgba(222,238,255,.55)':'rgba(170,205,240,.38)';c.lineWidth=k?3.6:2.2;c.beginPath();for(let i=k;i<N;i+=2){const v=1500+h1(i)*700+k*500,l=(k?86:54)*(1+.3*w),y=((h1(i+200)*1700+t*v)%1700)-110,x=((h1(i+400)*1700-y*inc)%1700+1700)%1700-320;c.moveTo(x,y);c.lineTo(x-l*inc,y+l)}c.stroke()}
 // respingos na bancada
 for(let i=0;i<46*n;i++){const P=.34+h1(i+7)*.3,q=((t+h1(i)*P)%P)/P,cyc=Math.floor((t+h1(i)*P)/P),x=h1(i*3.1+cyc*7.7)*1080,y=1532-Math.sin(x/1080*Math.PI)*20+h1(i+cyc)*70;c.globalAlpha=(1-q)*.75;c.strokeStyle='#d5e9ff';c.lineWidth=2.6;c.beginPath();c.ellipse(x,y,4+q*22,1.5+q*6,0,0,TAU);c.stroke();if(q<.5){c.beginPath();c.moveTo(x-5,y-4-q*26);c.lineTo(x-9,y-12-q*34);c.moveTo(x+5,y-4-q*26);c.lineTo(x+10,y-13-q*30);c.stroke()}}c.restore()}
// vento: rajadas, folhas e açaizeiro
function folha(c,x,y,r,s,k){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s*(.35+.65*Math.abs(Math.sin(r*1.7))));c.fillStyle=k;c.beginPath();c.moveTo(-22,0);c.quadraticCurveTo(0,-17,24,0);c.quadraticCurveTo(0,17,-22,0);c.fill();c.strokeStyle='rgba(20,40,20,.5)';c.lineWidth=2;c.beginPath();c.moveTo(-20,0);c.lineTo(22,0);c.stroke();c.restore()}
function vento(c,t){const w=Math.max(0,I.vento(t)-.15);if(w<.02)return;c.save();c.lineCap='round';for(let i=0;i<13;i++){const P=.75+h1(i)*.6,q=((t+h1(i+5)*P)%P)/P,y=300+h1(i+70)*1080,x=1250-q*1650,l=230+h1(i+4)*260;c.globalAlpha=w*Math.sin(q*Math.PI)*.5;c.strokeStyle='#e4eefb';c.lineWidth=3+h1(i+2)*4;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y-26,x+l*.6,y+26,x+l,y-6);if(i%4==0){c.moveTo(x,y);c.bezierCurveTo(x-70,y+10,x-80,y-62,x-28,y-58);c.bezierCurveTo(x+4,y-55,x,y-22,x-24,y-24)}c.stroke()}
 c.globalAlpha=w;for(let i=0;i<20;i++){const P=1+h1(i+30)*.8,q=((t+h1(i+33)*P)%P)/P,x=1180-q*1380,y=330+h1(i+36)*1000+Math.sin(q*9+i)*60+q*90;folha(c,x,y,t*(5+h1(i)*6)+i,.8+h1(i+2)*.9,['#6fae4d','#8dbb52','#b98f3e','#4f8f49'][i%4])}c.restore()}
function palmeira(c,t){if(!tem('vento'))return;const a=env(t,st('vento')-.1,st('quando')+.1,.45);if(a<.01)return;const w=1.0+.16*Math.sin(t*7)+.1*Math.sin(t*11.3),bx=395,by=1535+(1-a)*620,H=400,tx=bx-105*w,ty=by-H+34*w;c.save();c.lineCap='round';c.strokeStyle='#6b5a49';c.lineWidth=24;c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+10,by-H*.6,tx,ty);c.stroke();c.strokeStyle='#8a7660';c.lineWidth=9;c.beginPath();c.moveTo(bx-4,by);c.quadraticCurveTo(bx+6,by-H*.6,tx-3,ty);c.stroke();
 for(let i=0;i<9;i++){const b0=-Math.PI*(.02+i/8*.96),dir=b0*.35-Math.PI*.65*1+.0,an=b0+(Math.PI*-1.0-b0)*.62*w+Math.sin(t*13+i*1.9)*.09+(i-4)*.10,L=205+h1(i)*45,ex=tx+Math.cos(an)*L,ey=ty+Math.sin(an)*L+40,mx=tx+Math.cos(an-.28)*L*.55,my=ty+Math.sin(an-.28)*L*.55-18;c.strokeStyle=['#2f6b3c','#3d8147','#4b9450'][i%3];c.lineWidth=7;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(mx,my,ex,ey);c.stroke();c.lineWidth=6;for(let k=2;k<13;k++){const q=k/13,X=(1-q)**2*tx+2*q*(1-q)*mx+q*q*ex,Y=(1-q)**2*ty+2*q*(1-q)*my+q*q*ey,l=62*Math.sin(q*Math.PI*.85+.35);for(const s of[-1,1]){const g=an+s*.75;c.beginPath();c.moveTo(X,Y);c.lineTo(X+Math.cos(g)*l,Y+Math.sin(g)*l+10);c.stroke()}}}c.restore()}
// granizo
const PED=document.createElement('canvas');PED.width=PED.height=64;{const c=PED.getContext('2d'),g=c.createRadialGradient(24,22,2,32,32,29);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#dcecfa');g.addColorStop(.85,'#92b4d2');g.addColorStop(1,'#6d90b2');c.fillStyle=g;c.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,r=25+h1(i+2)*5;c.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.ellipse(24,21,7,4,-.6,0,TAU);c.fill()}
const ped=(c,x,y,r,a)=>{c.save();c.translate(x,y);c.rotate(a);c.drawImage(PED,-r,-r,r*2,r*2);c.restore()};
function granizo(c,t){if(!tem('granizo'))return;const g=I.granizo(t),t0=st('granizo')-.15;if(g<.01)return;const fim=Math.min(FIMH,S.granizo[1]+.9);c.save();
 for(let i=0;i<95;i++){const P=.95+h1(i+11)*.35,o=h1(i+15)*P,cyc=Math.floor((t-t0-o)/P);if(cyc<0)continue;const u=t-t0-o-cyc*P;const s=i*3.3+cyc*17.1,x0=h1(s)*1240-60,r=10+h1(s+1)*h1(s+2)*24,naC=x0>70&&x0<1010&&h1(s+4)<.45,Y=naC?604-r*.6:1520+h1(s+5)*60,fall=naC?.24:.40;let x,y,a=1;
  if(u<fall){const q=u/fall;x=x0+(1-q)*120;y=-60+(Y+60)*q;c.globalAlpha=.35;c.strokeStyle='#dcebfa';c.lineWidth=r*.9;c.beginPath();c.moveTo(x+4,y-r);c.lineTo(x+16,y-r-70);c.stroke();c.globalAlpha=1}
  else{const q=(u-fall)/(P-fall),vx=(h1(s+6)-.6)*190;x=x0+vx*q;y=Y-Math.abs(Math.sin(Math.min(1,q)*Math.PI*1.9))*(95*(1-q)**1.4)*(.5+h1(s+7));a=q>.75?(1-q)/.25:1;if(q<.16){c.globalAlpha=1-q/.16;c.strokeStyle='#fff';c.lineWidth=4;for(let k=0;k<5;k++){const n=-Math.PI*(.12+k*.19),R=12+q*230;c.beginPath();c.moveTo(x0+Math.cos(n)*R*.5,Y+Math.sin(n)*R*.5);c.lineTo(x0+Math.cos(n)*R,Y+Math.sin(n)*R);c.stroke()}}}
  c.globalAlpha=a*(t>fim?g:1);ped(c,x,y,r,s+u*9)}
 // gelo acumulado na bancada
 const ac=ez((t-t0-.3)/1.6);for(let i=0;i<120*ac;i++){const x=h1(i+500)*1080,r=9+h1(i+510)*13;c.globalAlpha=g;ped(c,x,1536-Math.sin(x/1080*Math.PI)*22+h1(i+520)*26-r*.4,r,i)}c.restore()}
// gotas na lente
function lente(c,t){if(!tem('chuva'))return;const n=env(t,st('chuva')+.2,st('quando'),.6);if(n<.02)return;c.save();for(let i=0;i<20;i++){const P=2.6+h1(i)*2,q=((t+h1(i+2)*P)%P)/P,cy=Math.floor((t+h1(i+2)*P)/P),x=h1(i*2.3+cy*5)*1080,y=330+h1(i*4.1+cy*3)*1050+(q>.55?(q-.55)**2*900:0),r=9+h1(i+6)*15,a=n*Math.min(1,q*8)*(1-ez((q-.8)/.2));if(y>575&&y<985||y>1430)continue;const g=c.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.4,'rgba(190,215,240,.18)');g.addColorStop(.9,'rgba(210,230,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.ellipse(x,y,r*.86,r*1.1,0,0,TAU);c.fill()}c.restore()}
function tremor(t){let x=0,y=0;for(const b of BOLT){const u=t-b.t-.05;if(u>0&&u<.5){const a=9*Math.exp(-u*8);x+=Math.sin(u*70)*a;y+=Math.cos(u*83)*a}}const g=I.granizo(t)*2.2;x+=Math.sin(t*61)*g;y+=Math.cos(t*73)*g;for(const s of['#map','#pins','#hel'])$(s).style.transform=`translate(${x}px,${y}px)`}
function fundoFx(t){if(AV.nuvens)nuvens(cv,t);raios(cv,t);const L=luz(t);if(L>.02){cv.fillStyle=`rgba(190,212,255,${L*.26})`;cv.fillRect(0,0,1080,1920)}}
function frenteFx(t){const c=FXC;c.clearRect(0,0,1080,1920);palmeira(c,t);const K=$('#card'),on=K.style.display!='none'&&K.innerHTML;c.save();if(on){c.beginPath();c.rect(0,0,1080,1920);c.rect(60,604,960,K.offsetHeight+4);c.clip('evenodd')}chuvaF(c,t);vento(c,t);granizo(c,t);lente(c,t);c.restore();tremor(t);$('#hel').style.filter=luz(t)>.05?`brightness(${1+luz(t)*.45})`:''}
// água subindo no cartão "o que fazer"
function agua(t){const e=$('#ag');if(!e)return;const u=t-st('fazer'),n=ez((u-.8)/2.4),nv=mix(188,128,n),on=(f,a,d)=>{let p=`M0,200 L0,${nv+d}`;for(let x=0;x<=330;x+=15)p+=` L${x},${nv+d+Math.sin(x*.035+t*f)*a}`;return p+' L330,200Z'};
 $('#ag1').setAttribute('d',on(3.1,6,-7));$('#ag2').setAttribute('d',on(-4.2,5,6));const f=Math.max(0,150-nv)*.55;$('#car').setAttribute('transform',`translate(${70+Math.sin(t*1.3)*4*n},${92-f*.55+Math.sin(t*2.6)*3*n}) rotate(${(-5+Math.sin(t*2.1)*2.4)*n} 90 40)`)}

$('#fon').textContent=AV.fonte;$('#bar i').textContent=AV.barra;$('#gan em').innerHTML=AV.titulo;const _u=$('#gan u');_u.textContent=AV.subtitulo;_u.style.fontSize=Math.min(64,64*31/Math.max(31,AV.subtitulo.length)*1.0)+'px';document.querySelectorAll('.sim').forEach(e=>e.style.display=AV.simulacao?'':'none');
window.seek=t=>{$('#faixa').style.backgroundPositionX=-t*40+'px';mapa(t);pins(t);cards(t);helena(t);frenteFx(t);legenda(t)};
