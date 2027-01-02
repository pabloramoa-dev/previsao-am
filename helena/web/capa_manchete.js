/* Capa do boletim diário: um número gigante, uma cidade, mapa fechado na região. */
(() => {
  const k = ED.capa, dia = ED.turno === 'manha', m = M[k.cidade], c = TL.cid[k.cidade];
  // [fundo, texto, destaque] de manhã (claro) e à noite (escuro). Vermelho e laranja ficam só para alertas.
  const P = {
    chuva:[['#cfe8fa','#08304f','#0864b0'],['#06213f','#fff','#6cc8ff']],
    calor:[['#ffdf80','#472400','#9c3d00'],['#352503','#fff','#ffce45']],
    fresca:[['#cdf0e8','#073a35','#08766a'],['#04302d','#fff','#7ee8d3']],
    hora:[['#dddcf6','#211b52','#4d3bb8'],['#1b1747','#fff','#bdb0ff']],
    mudanca:[['#d9efc8','#1b3a10','#33761a'],['#10300f','#fff','#a9e87e']],
    seco:[['#f1e0c6','#3d2a12','#85541a'],['#2c2015','#fff','#f3ca90']],
  }[k.angulo][dia ? 0 : 1];
  const [bg, tx, ac] = P, s = 105;
  CAM.length = 0; for (const t of [0, 99]) CAM.push([t, m.lon - 190 / s, m.lat, s, 640]);
  mapa(0);
  // Mapa em tom único; região e cidade acesas.
  cv.globalCompositeOperation = 'color'; cv.fillStyle = bg; cv.fillRect(0, 0, 1080, 1920);
  cv.globalCompositeOperation = 'source-over'; cv.globalAlpha = dia ? .62 : .58; cv.fillStyle = bg; cv.fillRect(0, 0, 1080, 1920);
  const pinta = (q, a, l) => { cv.beginPath(); q.p.forEach(p => { path(p); cv.closePath(); }); cv.globalAlpha = a; cv.fillStyle = ac; cv.fill(); cv.globalAlpha = l ? 1 : .55; cv.strokeStyle = l ? tx : ac; cv.lineWidth = l ? 6 : 2; cv.stroke(); };
  MAPA.M.filter(q => q.z === m.z).forEach(q => pinta(q, .2)); pinta(m, .75, 1); cv.globalAlpha = 1;
  const st_ = document.createElement('style');
  st_.textContent = `
  #vin,#bar,#gan,#card,#tab,#pins,#leg,#fon,#cta,#cp,.sim{display:none!important}
  #cv0{position:absolute;inset:0;background:linear-gradient(90deg,${bg} 0%,${bg}e6 38%,${bg}00 78%),linear-gradient(180deg,${bg} 0,${bg}00 22%,${bg}00 38%,${bg} 54%)}
  #hel{z-index:2}#cv1{position:absolute;inset:0;z-index:3;color:${tx};font-family:BC,Arial}
  #cv1>*{position:absolute;left:70px;margin:0}
  #cv1 .br{top:288px;font:700 34px PP;letter-spacing:3px;opacity:.85}
  #cv1 .dt{top:346px;background:${tx};color:${bg};font:800 62px/1 BC;padding:14px 24px 16px;border-radius:12px;letter-spacing:.5px}
  #cv1 .nu{top:452px;font:800 ${{seco:225,mudanca:330}[k.angulo] || 430}px/${{seco:.86,mudanca:1.07}[k.angulo] || .82} BC;color:${ac};letter-spacing:-8px;white-space:nowrap}
  #cv1 .nu i{font:800 150px BC;font-style:normal;letter-spacing:-2px;margin-left:18px}
  #cv1 .nu b{display:inline-block;width:96px;height:96px;margin:0 20px 58px 26px;background:${ac};clip-path:polygon(0 34%,50% 34%,50% 0,100% 50%,50% 100%,50% 66%,0 66%)}
  #cv1 .li{top:838px;font:700 64px/1 BC}
  #cv1 .ci{top:932px;width:940px;font:800 150px/.9 BC;letter-spacing:-1px;text-transform:uppercase}
  #cv1 .ap{width:470px;font:700 54px/1.08 BC}
  #cv1 .fo{left:auto;right:60px;top:1606px;font:700 28px BC;color:#fff;opacity:.9;text-align:right}`;
  document.head.append(st_);
  const g = document.createElement('div'); g.id = 'cv0'; document.querySelector('#map').after(g);
  const d = document.createElement('section'); d.id = 'cv1';
  d.innerHTML = `<div class="br">PREVISÃO AMAZONAS</div><div class="dt">${ED.barra}</div><div class="nu">${k.grande}${k.unidade ? `<i>${k.unidade}</i>` : ''}</div><div class="li">${k.linha}</div><div class="ci">${k.cidade}</div><div class="ap">${k.apoio}</div><div class="fo">${ED.fonte.split(' · ')[0]}</div>`;
  document.body.append(d);
  const ci = d.querySelector('.ci'); let f = 150;
  while (f > 92 && (ci.scrollWidth > 940 || ci.offsetHeight > f * 1.1)) ci.style.fontSize = --f + 'px';   // tenta 1 linha
  if (ci.offsetHeight > f * 1.1) { f = 118; ci.style.fontSize = f + 'px'; }                              // senão, 2 linhas
  d.querySelector('.ap').style.top = 932 + ci.offsetHeight + 34 + 'px';
  const alto = 932 + ci.offsetHeight + 20, esc = Math.min(1.12, (1530 - alto) / 560);
  $('#corpo').setAttribute('transform', `translate(800,${alto + 345 * esc}) scale(${esc})`);
})();
