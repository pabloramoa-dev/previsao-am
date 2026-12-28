/* Capa editorial estática: usa somente os dados da edição renderizada. */
(() => {
  const ed = window.ED, tl = window.TL;
  const alert = Array.isArray(ed.cidades);
  const plain = value => {
    const node = document.createElement('div');
    node.innerHTML = String(value ?? '').replace(/<br\s*\/?\s*>/gi, ' ');
    node.querySelectorAll('[data-n]').forEach(n => n.textContent = n.dataset.n);
    return node.textContent.replace(/\s+/g, ' ').trim();
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = v => Number(v).toLocaleString('pt-BR', {maximumFractionDigits:1});
  let badge, title, detail, tiles, names;
  if (alert) {
    badge = plain(ed.titulo);
    title = ed.subtitulo.replace(/ EM (?:TODO O AMAZONAS|\d+ CIDADES?)$/, '');
    if (title.split(' ').length === 2) title = title.replace(' ', '\n');
    detail = ed.cidades.length === 62 ? 'TODO O AMAZONAS' : `${ed.cidades.length} MUNICÍPIO${ed.cidades.length === 1 ? '' : 'S'} NO AVISO`;
    names = ed.cidades.slice(0, 3).join(' • ') + (ed.cidades.length > 3 ? ` • +${ed.cidades.length - 3}` : '');
    tiles = (ed.riscos || []).filter(r => ['chuva','vento'].includes(r.id)).slice(0,2).map(r => [r.titulo, plain(r.valor), r.nota]);
    if (tiles.length < 2) tiles.push(... [['VALIDADE', ed.quando.slice(2).join(' '), 'Horário de Manaus']]);
  } else {
    const rows = Object.entries(tl.cid || {}).filter(([,v]) => Number.isFinite(v.mx) && Number.isFinite(v.mm));
    const wet = [...rows].sort((a,b) => b[1].mm-a[1].mm)[0];
    const hot = [...rows].sort((a,b) => b[1].mx-a[1].mx)[0];
    badge = ed.barra;
    title = wet ? (wet[1].mm >= 50 ? 'CHUVA\nVOLUMOSA' : wet[1].mm >= 1 ? 'CHUVA\nNO RADAR' : 'TEMPO\nMAIS SECO') : 'PREVISÃO\nDO TEMPO';
    detail = `${rows.length} CIDADES • MÍNIMA, MÁXIMA E CHUVA`;
    names = rows.slice(0, 3).map(([n]) => n).join(' • ');
    tiles = rows.length ? [['MAIOR MÁXIMA', `${num(hot[1].mx)}°C`, hot[0]], ['MAIOR CHUVA', `${num(wet[1].mm)} mm`, wet[0]]] : [];
  }
  const color = alert ? (ed.nivel === 'vermelho' ? '#ff4355' : '#ff9c38') : '#f7d46a';
  const style = document.createElement('style');
  style.textContent = `
    #bar,#gan,#card,#tab,#pins,#leg,#fon,#cta,#cp,#faixa,#fx,.sim{display:none!important}
    #hel{transform:translate(210px,-160px) scale(.66)!important;transform-origin:540px 1400px;z-index:0!important;filter:none!important}
    #cover{position:absolute;inset:0;z-index:5;font-family:BC,Arial,sans-serif;color:#fff;background:linear-gradient(180deg,#052b38e8 0%,#052b38c9 35%,#052b3833 65%,#052b38f5 90%);padding:0 86px}
    #cover>div,#cover h1{z-index:1}#cover .brand{position:absolute;top:304px;font:700 38px PP,Arial;letter-spacing:4px;color:#b6e5dc}
    #cover .badge{position:absolute;top:388px;max-width:908px;padding:14px 24px;border-radius:12px;background:${color};color:#092d38;font:800 43px BC;letter-spacing:1px}
    #cover h1{position:absolute;top:494px;width:908px;font:800 134px/.94 BC;white-space:pre-line;letter-spacing:-1px;text-shadow:0 6px 24px #001c25}
    #cover .detail{position:absolute;top:786px;font:700 40px BC;color:#d0ede7;width:908px}
    #cover .tiles{position:absolute;top:868px;width:510px;display:grid;gap:18px}
    #cover .tile{padding:20px 25px;background:#062d3bef;border:2px solid #72b8bb66;border-left:8px solid ${color};border-radius:18px}
    #cover small{display:block;font:700 31px BC;color:#b6e5dc;letter-spacing:1px}
    #cover strong{display:block;font:800 76px/1.08 BC;color:${color};margin:4px 0}
    #cover .city{font:700 35px/1.1 BC}
    #cover .names{position:absolute;top:1320px;width:908px;font:700 36px/1.2 BC;padding:18px 20px;background:#062d3bf2;border-radius:12px;border-top:2px solid #ffffff55}
    #cover .foot{position:absolute;top:1442px;width:908px;font:700 31px/1.25 BC;color:#cce4e5}
    #cover .demo{position:absolute;top:1528px;color:#fff;background:#a81931;padding:10px 20px;font:800 38px BC}
  `;
  document.head.append(style);
  const cover = document.createElement('section'); cover.id = 'cover';
  cover.innerHTML = `${ed.simulacao ? '<div class="demo">SIMULAÇÃO • NÃO É AVISO REAL</div>' : ''}<div class="brand">${ed.simulacao ? 'SIMULAÇÃO • AMAZONAS' : 'PREVISÃO AMAZONAS'}</div><div class="badge">${esc(badge)}</div><h1>${esc(title)}</h1><div class="detail">${esc(detail)}</div><div class="tiles">${tiles.map(([label,value,city]) => `<div class="tile"><small>${esc(label)}</small><strong>${esc(value)}</strong><div class="city">${esc(city)}</div></div>`).join('')}</div><div class="names">${esc(names)}</div><div class="foot">${esc(alert ? ed.quando.join(' · ') + ' • Horário de Manaus' : 'Extremos entre as cidades deste boletim')}<br>${esc(ed.fonte)}</div>`;
  document.body.append(cover);
  cover.prepend(document.querySelector('#hel'));
  // Ajusta títulos longos sem cortar eventos oficiais ou nomes de municípios.
  const fit = (el, height, min) => {while ((el.scrollHeight > height || el.scrollWidth > el.clientWidth) && parseFloat(getComputedStyle(el).fontSize) > min) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize)-1)+'px';};
  fit(cover.querySelector('h1'), 270, 64);
  cover.querySelectorAll('strong').forEach(el => fit(el, 92, 42));
})();
