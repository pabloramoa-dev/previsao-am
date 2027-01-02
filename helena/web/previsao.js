const $=s=>document.querySelector(s),S=TL.seg,cv=$('#map').getContext('2d');
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3),mix=(a,b,k)=>a+(b-a)*k;
const back=x=>{x=cl(x);const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const st=id=>S[id][0]-.12+(id=='cta'?.3:0);
const FOCO=ED.foco,OR=Object.keys(FOCO),P0=OR[0],DIA=ED.turno=='manha',M={};MAPA.M.forEach(m=>M[m.n]=m);
const ZN={grande_manaus:'GRANDE MANAUS',medio_amazonas:'MÉDIO AMAZONAS',baixo_amazonas:'BAIXO AMAZONAS',vale_do_madeira:'VALE DO MADEIRA',vale_do_purus:'VALE DO PURUS',regiao_de_coari:'REGIÃO DE COARI',medio_solimoes:'MÉDIO SOLIMÕES',alto_rio_negro:'ALTO RIO NEGRO',alto_solimoes:'ALTO SOLIMÕES',vale_do_jurua:'VALE DO JURUÁ'};
// ---------- câmera do mapa: lon, lat, escala px/grau, y do foco
const CAM=[[0,-65,-3.6,54,700],[st(P0)-.25,-65,-3.6,57,700]];OR.forEach((k,i)=>{const m=M[FOCO[k]],a=st(k),f=i+1<OR.length?st(OR[i+1]):st('quadro');CAM.push([a+.65,m.lon,m.lat,118,500],[f-.2,m.lon,m.lat,125,500])});
CAM.push([st('quadro')+.8,-65,-3.6,55,560],[st('cta')-.1,-65,-3.6,55,560],[st('cta')+.8,-65,-3.6,56,470],[99,-65,-3.6,57,470]);
function cam(t){let i=0;while(i<CAM.length-2&&CAM[i+1][0]<t)i++;const a=CAM[i],b=CAM[i+1],k=ez((t-a[0])/(b[0]-a[0]));
 const far=Math.hypot(a[1]-b[1],a[2]-b[2])>2.5&&b[0]-a[0]<2?Math.sin(Math.PI*k)*.22:0;
 return{x:mix(a[1],b[1],k),y:mix(a[2],b[2],k),s:mix(a[3],b[3],k)*(1-far),fy:mix(a[4],b[4],k)}}
let C;const pr=(lo,la)=>[540+(lo-C.x)*C.s,C.fy-(la-C.y)*C.s];
function path(p){p.forEach((q,i)=>{const[a,b]=pr(q[0],q[1]);i?cv.lineTo(a,b):cv.moveTo(a,b)})}
const reg=t=>{const c=cur(t);return FOCO[c]?[M[FOCO[c]].z,ez((t-st(c)-.1)/.5)]:['todas',1]};const ZI=Object.keys(ZN);
function mapa(t){C=cam(t);if(DIA){const gr=cv.createLinearGradient(0,0,0,1500);gr.addColorStop(0,'#ffbe78');gr.addColorStop(.55,'#ffe0b2');gr.addColorStop(1,'#fff1d6');cv.fillStyle=gr}else cv.fillStyle='#0a4743';cv.fillRect(0,0,1080,1920);
 cv.lineJoin='round';cv.lineCap='round';
 cv.strokeStyle=(DIA?'#7a4a2433':'#ffffff22');cv.lineWidth=2;for(const c of MAPA.C){cv.beginPath();path(c);cv.stroke()}
 const[z,k]=reg(t);
 // sombra do estado
 cv.fillStyle=(DIA?'#7a4a2455':'#04292888');cv.beginPath();cv.save();cv.translate(8,16);MAPA.M.forEach(m=>m.p.forEach(p=>path(p)));cv.fill('nonzero');cv.restore();
 MAPA.M.forEach((m,i)=>{const h=m.z==z||z=='todas';cv.beginPath();m.p.forEach(p=>{path(p);cv.closePath()});
  const b=(DIA?[[108,176,122],[116,184,128],[101,169,117],[122,189,134]]:[[31,122,92],[35,130,98],[28,114,87],[38,137,101]])[i%4],g=z=='todas'?(DIA?[[108,176,122],[128,190,120],[92,166,128],[150,196,112],[116,184,146]]:[[150,190,84],[58,142,136],[92,170,120],[176,150,92],[110,186,150]])[ZI.indexOf(m.z)*3%5]:(DIA?[244,190,72]:[150,190,84]);const q=h?k:0;
  cv.fillStyle=`rgb(${b.map((v,j)=>mix(v,g[j]-(i%3)*7,q))})`;cv.fill();cv.strokeStyle=h&&k>.4?'#eef5cf99':'#0b4a3d77';cv.lineWidth=h&&k>.4?2.5:1.5;cv.stroke()});
 for(const r of MAPA.R){cv.beginPath();path(r.c);const big=/Amazonas|Negro|Madeira|Solim/.test(r.n);cv.lineWidth=(big?.085:.035)*C.s**.93;cv.strokeStyle=(DIA?'#2f7fae':'#1c5f86');cv.stroke();cv.lineWidth*=.55;cv.strokeStyle=(DIA?'#5fb4de':'#3d93bd');cv.stroke()}
}
// ---------- cidades
const mmt=v=>(v<1?String(v).replace('.',','):Math.round(v))+' mm';const TD=MAPA.M.map(m=>m.n);
const ps=$('#pins');for(const n of TD){const d=document.createElement('div');d.className='pin'+(M[n].lon>-59?' l':'');d.innerHTML=`<u></u><span>${n}${TL.cid[n]?`<b>${mmt(TL.cid[n].mm)}</b>`:''}</span>`;ps.append(d);M[n].el=d}
const cur=t=>{let r=Object.keys(S)[0];for(const k in S)if(t>=st(k))r=k;return r};
function gotas(n,t,int){const seco=int<2;const[x,y]=pr(M[n].lon,M[n].lat);cv.save();
 for(let k=0;k<3;k++){const q=(t*.7+k/3)%1;cv.beginPath();cv.arc(x,y,20+q*95,0,7);cv.strokeStyle=`rgba(255,255,255,${.55*(1-q)})`;cv.lineWidth=4;cv.stroke()}
 // nuvem com chuva
 const ny=y-128,nx=x+Math.sin(t)*7;cv.strokeStyle=(DIA?'#1f7fc4':'#9fdcff');cv.lineWidth=5;
 for(let i=0;i<(seco?0:int);i++){const q=(t*1.7+i*.37)%1,gx=nx-62+(i*47%125);cv.globalAlpha=1-q*.6;cv.beginPath();cv.moveTo(gx,ny+18+q*72);cv.lineTo(gx-5,ny+40+q*72);cv.stroke()}
 cv.globalAlpha=1;if(seco){cv.save();cv.translate(nx+34,ny-44);cv.rotate(t*.35);cv.strokeStyle=cv.fillStyle='#ffc93c';cv.lineWidth=8;for(let i=0;i<10;i++){cv.rotate(Math.PI/5);cv.beginPath();cv.moveTo(0,50);cv.lineTo(0,66);cv.stroke()}cv.beginPath();cv.arc(0,0,40,0,7);cv.fill();cv.restore()}if(int>=0)for(const[f,o]of[['#b9cdd6',6],['#f4f8f9',0]]){cv.fillStyle=f;cv.beginPath();cv.arc(nx-48,ny+o,32,0,7);cv.arc(nx,ny-22+o,46,0,7);cv.arc(nx+50,ny+o,34,0,7);cv.fill();cv.fillRect(nx-50,ny-4+o,100,36)}
 cv.restore()}
function pins(t){const c=cur(t),f=FOCO[c],des=OR.map(k=>FOCO[k]);TD.forEach((n,k)=>{const e=M[n].el;let v=0,on=n==f;const i=des.indexOf(n);
  if((c=='gancho'||c=='atencao')&&i>=0)v=back((t-1.2-i*.17)/.4);else if(on)v=back((t-st(c)-.35)/.35);if(c=='cta')v=0;
  const[x,y]=pr(M[n].lon,M[n].lat);e.style.display=v>0.01?'':'none';e.style.transform=`translate(${x}px,${y}px) scale(${v})`;
  e.classList.toggle('on',on);e.children[1].style.display=on?'':'none'});
 if(f&&t>st(c)+.45)gotas(f,t,TL.cid[f].mm<.1?-1:TL.cid[f].mm<1?0:Math.min(34,Math.round(7+TL.cid[f].mm*.8)))}
// ---------- cartões
// Hora em que cada número é falado: o cartão acende junto com a voz.
const NUM={};OR.forEach(k=>{const[a,b]=S[k],w=TL.W.flat().filter(x=>x.s>=a-.01&&x.s<b&&/^-?\d+\D*$/.test(x.w));NUM[k]=w.length>1?[w[0].s,w.at(-1).s]:[a+.5,a+1]});
const caixa=(cl_,rot,v,t,t0,t1)=>{const a=out((t-t0+.06)/.22),on=t>=t0-.06&&t<t1,z=1+.07*Math.sin(Math.PI*cl((t-t0+.06)/.3));
 return`<div class="${cl_}${on?' fala':''}" style="transform:scale(${z});filter:saturate(${mix(.45,1,a)}) brightness(${mix(.72,1,a)})"><small>${rot}</small><strong style="display:block;opacity:${a};transform:translateY(${(1-a)*34}px)">${v}°</strong></div>`};
const vir=x=>x.toFixed(1).replace('.',',');
function cards(t){const c=cur(t),f=FOCO[c],K=$('#card');K.style.display=f?'':'none';
 if(f){const d=TL.cid[f],u=t-st(c)-.15,a=out(u/.4),q=out((u-.15)/.6);K.style.opacity=a;K.style.transform=`translateY(${(1-a)*60}px)`;
  const cv=d.mm>=1,zero=d.mm<.1;K.innerHTML=`<h2>${f}</h2><div class="g">${caixa('mi','MÍNIMA',d.mn,t,NUM[c][0],NUM[c][1]-.06)}${caixa('ma','MÁXIMA',d.mx,t,NUM[c][1],S[c][1]+.1)}<div class="cv ${cv?'':'n'}"><small>CHUVA</small><strong>${cv?'CHOVE':zero?'NÃO<br>CHOVE':'QUASE<br>NÃO CHOVE'}</strong></div></div>`}
 const T=$('#tab'),v=c=='quadro'||c=='cta';T.style.display=v?'':'none';if(v){const u=t-st('quadro');T.querySelectorAll('.r').forEach((e,i)=>{const a=out((u-i*.05)/.3);e.style.opacity=a;e.style.transform=`translateX(${(1-a)*-50}px)`});T.style.opacity=out(u/.25);const e=ez((t-st('cta'))/.45);T.style.transformOrigin='50% 0';T.style.transform=`scale(${mix(1,.9,e)})`;const li=Math.floor((u-.55)/((TL.D-st('quadro')-1.1)/OR.length));T.querySelectorAll('.r:not(.h)').forEach((r,i)=>r.classList.toggle('t',i==li))}
 const g=$('#gan'),b=1-ez((t-st(P0)+.25)/.25);g.style.display=b>0?'':'none';g.style.opacity=b;const at=c=='atencao';if(g.dataset.m!=String(at)){g.dataset.m=at;g.innerHTML=at?ED.titulo_atencao:ED.titulo}g.style.transform=`scale(${mix(1.06,1,out(t/.4))})`;g.style.transformOrigin='0 0';
 const ct=$('#cta'),w=t-st('cta')-.15;ct.style.display=c=='cta'&&w>0?'':'none';ct.style.transform=`translateY(${(1-back(w/.4))*80}px)`;ct.style.opacity=cl(w/.2);
 const txt=ED.exemplo,nn=Math.floor(cl((w-.6)/1.5)*txt.length);ct.firstChild.textContent=nn?txt.slice(0,nn)+(t*2%1<.5?'|':''):'Adicione um comentário...';ct.firstChild.style.color=nn?'':'#7b8a89'}
$('#tab').innerHTML='<div class="r h"><span>'+ED.cab_tabela+'</span><span>MÍN.</span><span>MÁX.</span><span>CHUVA</span></div>'+OR.map(k=>FOCO[k]).map(n=>`<div class="r"><span>${n}</span><span class="a">${TL.cid[n].mn}°</span><span class="b">${TL.cid[n].mx}°</span><span>${mmt(TL.cid[n].mm)}</span></div>`).join('');
// ---------- Helena
const H=$('#hel');H.innerHTML=`<defs>
<linearGradient id="pele" x1="0" x2="1"><stop offset="0" stop-color="#c98a5e"/><stop offset=".6" stop-color="#c07f54"/><stop offset="1" stop-color="#a96a43"/></linearGradient>
<linearGradient id="cab" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d2620"/><stop offset="1" stop-color="#1d110f"/></linearGradient>
<linearGradient id="bl" x1="0" x2="1" y2="1"><stop offset="0" stop-color="${DIA?'#1f8f95':'#8b3560'}"/><stop offset="1" stop-color="${DIA?'#0f5f6b':'#5e1f42'}"/></linearGradient>
<linearGradient id="mesa" x1="0" x2="0" y2="1"><stop offset="0" stop-color="${DIA?'#17324a':'#0d4b47'}"/><stop offset="1" stop-color="${DIA?'#0d1f31':'#04201f'}"/></linearGradient>
<clipPath id="cb"><path id="bocaC"/></clipPath></defs>
<g id="corpo"><g id="tras"><path fill="url(#cab)" d="M-6,-352 C-112,-352 -132,-262 -126,-178 C-122,-96 -150,-40 -128,40 C-112,84 -60,74 -40,30 L40,30 C60,74 112,84 128,40 C150,-40 122,-96 126,-178 C132,-262 104,-352 -6,-352Z"/></g>
<g id="bE"></g>
<path fill="url(#bl)" d="M-62,8 C-130,28 -186,44 -204,92 C-222,150 -196,300 -188,470 L188,470 C196,300 222,150 204,92 C186,44 130,28 62,8Z"/>
<path fill="#f7efe0" d="M-58,6 L0,215 L58,6 C40,40 -40,40 -58,6Z"/>
<path fill="#a86b45" d="M-39,-84 L-44,14 C-28,72 28,72 44,14 L39,-84Z"/><path fill="url(#pele)" d="M-41,-30 L-46,12 C-30,66 -4,84 0,100 C4,84 30,66 46,12 L41,-30 C20,-4 -20,-4 -41,-30Z"/>
<path fill="${DIA?'#187a83':'#7a2c53'}" d="M-62,8 L-104,70 L-66,96 L-84,122 L0,262 L-12,190Z"/><path fill="${DIA?'#146a74':'#6b2548'}" d="M62,8 L104,70 L66,96 L84,122 L0,262 L12,190Z"/>
<path stroke="${DIA?'#0a4450':'#471531'}" stroke-width="4" fill="none" d="M0,262 L0,470"/><circle cx="16" cy="300" r="9" fill="#ffc93c"/>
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
<g id="desk"><path d="M0,1530 Q540,1486 1080,1530 L1080,1920 L0,1920Z" fill="url(#mesa)"/><path d="M0,1530 Q540,1486 1080,1530" stroke="${DIA?'#ff8a3d':'#ffc93c'}" stroke-width="7" fill="none"/></g>`;
const mao=(x,y,a,fl,aberta)=>{const d=aberta?[[-20,-13,-14,62],[-7,-14,-4,72],[7,-13,6,69],[19,-9,16,56]]:[[-17,-8,-12,40],[-6,-9,-4,46],[6,-9,5,44],[16,-6,12,36]];
 return `<g transform="translate(${x},${y}) rotate(${a}) scale(${fl},1)"><rect x="-27" y="4" width="54" height="26" rx="8" fill="#f7efe0"/><path d="M-19,-6 L${aberta?-46:-34},${aberta?-34:-28}" stroke="#b8784e" stroke-width="17" stroke-linecap="round"/>${d.map(q=>`<path d="M${q[0]},${q[1]-14} L${q[2]*(aberta?1.7:1.2)},${-q[3]-12}" stroke="#94583a" stroke-width="18" stroke-linecap="round"/><path d="M${q[0]},${q[1]-14} L${q[2]*(aberta?1.7:1.2)},${-q[3]-12}" stroke="#c58457" stroke-width="14.5" stroke-linecap="round"/>`).join('')}<path d="M-25,10 C-31,-14 -26,-32 -12,-34 L14,-34 C27,-31 29,-10 24,10Z" fill="#c58457"/></g>`};
function braco(sx,sy,a1,a2,lado,ab,rot){const R=Math.PI/180,ex=sx+Math.cos(a1*R)*165,ey=sy+Math.sin(a1*R)*165,wx=ex+Math.cos(a2*R)*150,wy=ey+Math.sin(a2*R)*150;
 const q=`M${sx},${sy} L${ex},${ey} L${wx},${wy}`;
 return mao(wx,wy,a2+90+rot,lado,ab)+`<path d="${q}" fill="none" stroke="${DIA?'#0b4a55':'#4d1735'}" stroke-width="82" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="41" fill="${DIA?'#1a808a':'#7d2e55'}"/><path d="${q}" fill="none" stroke="${DIA?'#1a808a':'#7d2e55'}" stroke-width="75" stroke-linejoin="round"/><path d="M${mix(ex,wx,.94)},${mix(ey,wy,.94)} L${wx},${wy}" stroke="${DIA?'#0f5f6b':'#5e1f42'}" stroke-width="75"/>`}
// poses: mão esquerda da tela (x,y), abertura, rotação
const POSE=[[0,0],[.5,0],[1.1,1],[2.8,1],[3.3,0]];OR.forEach((k,i)=>{const a=st(k),f=S[k][1];if(i%3!=1)POSE.push([a+.05,0],[a+.55,1],[Math.max(a+1.6,f-.9),1],[Math.max(a+2,f-.4),0])});
POSE.push([st('quadro')+.1,0],[st('quadro')+.6,1],[st('quadro')+2.6,1],[st('quadro')+3.1,0],[st('cta')+.2,0],[st('cta')+.7,1],[st('cta')+2,1],[st('cta')+2.5,0],[99,0]);POSE.sort((a,b)=>a[0]-b[0]);
const pose=t=>{let i=0;while(i<POSE.length-2&&POSE[i+1][0]<=t)i++;const a=POSE[i],b=POSE[i+1];return mix(a[1],b[1],ez((t-a[0])/Math.max(.01,b[0]-a[0])))};
const PISCA=[...[...Array(60)].map((_,i)=>1.1+i*2.9+(i*37%10)*.09)];
function helena(t){const f=Math.min(TL.N-1,Math.round(t*TL.fps)),amp=TL.amp[f]||0;
 const g=1-ez((t-st(P0)+.2)/.7),q=ez((t-st('cta')+.1)/.6);
 const x=mix(mix(765,540,g),600,q),y=mix(mix(1330,1290,g),1392,q),s=mix(.92,1.06,g);
 const r=Math.sin(t*1.7)*3,p=pose(t);$('#corpo').setAttribute('transform',`translate(${x+Math.sin(t*.8)*4},${y+r*.6}) scale(${s})`);
 $('#cab_').setAttribute('transform',`rotate(${Math.sin(t*1.15)*1.4-p*2.6+amp*.8} 0 -70) translate(${-p*3},${-amp*2.5})`);
 const pk=PISCA.some(b=>t>=b&&t<b+.13)?1:0,gx=-p*5*(Math.sin(t*1.3)>-.2?1:.2);
 $('#olhos').innerHTML=[-38,38].map((e,i)=>{const br=`<path d="M${e-27*(i?-1:1)},${-221-p*2} Q${e},${-243-amp*4} ${e+25*(i?-1:1)},${-222-p}" stroke="#2a1814" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  return br+(pk?`<path d="M${e-22},-188 Q${e},-178 ${e+22},-188" stroke="#2a1814" stroke-width="6.5" fill="none" stroke-linecap="round"/>`:
  `<path d="M${e-24},-188 Q${e},-214 ${e+24},-188 Q${e},-170 ${e-24},-188Z" fill="#fffaf2"/><circle cx="${e+gx}" cy="-191" r="12.2" fill="#4a2a1a"/><circle cx="${e+gx}" cy="-191" r="6" fill="#140b08"/><circle cx="${e+gx+4}" cy="-195.5" r="3.4" fill="#fff"/><path d="M${e-25},-187 Q${e},-216 ${e+25},-187" stroke="#2a1814" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M${e+(i?24:-24)},-189 l${i?8:-8},-8" stroke="#2a1814" stroke-width="5" stroke-linecap="round"/>`)}).join('');
 const o=amp*21,w=27-amp*4+Math.sin(t*9)*2.5*amp;
 $('#boca').innerHTML=o<2.2?`<path d="M-28,-107 Q0,-90 28,-107" stroke="#9c3a41" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M-12,-90 Q0,-86 12,-90" stroke="#a3643f" stroke-width="4" fill="none" stroke-linecap="round"/>`:
 `<path d="M${-w},-111 Q0,-110 ${w},-111 Q${w*.7},${-103+o*1.35} 0,${-102+o*1.35} Q${-w*.7},${-103+o*1.35} ${-w},-111Z" fill="#5b1a22" stroke="#a83f46" stroke-width="6" stroke-linejoin="round"/><path d="M${-w+7},-108 Q0,-108 ${w-7},-108 L${w-10},${-107+Math.min(7,o*.5)} Q0,${-104+Math.min(7,o*.5)} ${-w+10},${-107+Math.min(7,o*.5)}Z" fill="#fff"/>${o>9?`<ellipse cx="0" cy="${-106+o*1.05}" rx="${w*.45}" ry="${o*.2}" fill="#c4606a"/>`:''}`;
 const sw=Math.sin(t*2.6)*5*p+amp*4*p;
 $('#bD').innerHTML=braco(-163,108,mix(97,138,p),mix(42,244,p)+sw,1,p>.45,mix(0,-6,p))+braco(163,108,83-amp*1.5,138+Math.sin(t*1.6)*2,-1,false,0)}
function legenda(t){let g=null;for(let i=0;i<TL.W.length;i++){const a=TL.W[i],n=TL.W[i+1];if(t>=a[0].s-.04&&(!n?t<a.at(-1).e+.6:t<n[0].s-.04)){g=a;break}}
 $('#leg').innerHTML=g?'<span>'+g.map(w=>`<i class="${t>=w.s&&t<w.e+.05?'a':''}">${w.w}</i>`).join(' ')+'</span>':''}
document.body.className=ED.turno;$('#fon').textContent=ED.fonte;
window.seek=t=>{$('#bar i').textContent=cur(t)=='cta'?'62 MUNICÍPIOS EM RODÍZIO':FOCO[cur(t)]?`${OR.indexOf(cur(t))+1}/${OR.length} · ${ZN[M[FOCO[cur(t)]].z]}`:ED.barra;mapa(t);pins(t);cards(t);helena(t);legenda(t)};
