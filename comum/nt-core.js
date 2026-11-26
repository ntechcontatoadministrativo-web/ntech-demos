// Núcleo compartilhado das demos: carrinho, reserva por chips, toast e envio pelo WhatsApp.
window.NT = (function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let C, cart = {}, KEY;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
  const wa = msg => window.open('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg), '_blank');
  const itens = () => Object.keys(cart).filter(k => cart[k].q > 0);
  const total = () => itens().reduce((s, k) => s + cart[k].p * cart[k].q, 0);
  const qtd = () => itens().reduce((s, k) => s + cart[k].q, 0);

  function init(cfg) {
    C = Object.assign({ termo: 'pedido', titulo: 'Seu pedido', enviar: 'Enviar pedido pelo WhatsApp' }, cfg);
    KEY = 'nt-' + C.id;
    try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    document.body.insertAdjacentHTML('beforeend', `
      <a class="nt-badge" href="https://wa.me/5591982309268" target="_blank" rel="noopener">Demonstração <b>NTECH</b> · preços ilustrativos</a>
      <button class="nt-bar" id="nt-bar" aria-live="polite"></button>
      <div class="nt-scrim" id="nt-scrim"></div>
      <div class="nt-sheet" id="nt-sheet" role="dialog" aria-modal="true" aria-label="${esc(C.titulo)}"></div>
      <div class="nt-toast" id="nt-toast" role="status"></div>`);
    $('#nt-bar').addEventListener('click', openCart);
    $('#nt-scrim').addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    bar(false);
  }

  let tt;
  function toast(msg) {
    const t = $('#nt-toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900);
  }

  function open(html) {
    const s = $('#nt-sheet');
    s.innerHTML = '<div class="nt-grab"></div>' + html;
    s.classList.add('on'); $('#nt-scrim').classList.add('on');
  }
  function close() { $('#nt-sheet').classList.remove('on'); $('#nt-scrim').classList.remove('on'); }

  function bar(pulse = true) {
    const b = $('#nt-bar'), q = qtd();
    b.classList.toggle('on', q > 0);
    document.body.classList.toggle('nt-has-bar', q > 0);
    b.innerHTML = `<span><span class="q">${q}</span>Ver ${C.termo}</span><span>${brl(total())}</span>`;
    if (pulse && q) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
    if (C.onChange) C.onChange(cart);
  }

  function add(key, n, p, d = 1) {
    cart[key] = cart[key] || { n, p, q: 0 };
    cart[key].q += d;
    if (cart[key].q <= 0) delete cart[key];
    save(); bar();
    if (d > 0) toast(n + ' adicionado');
  }
  const qtdDe = key => (cart[key] ? cart[key].q : 0);

  function openCart() {
    const P = C.pedido || {};
    open(`<h2>${esc(C.titulo)}</h2>
      ${itens().map(k => `<div class="nt-li"><div><strong>${esc(cart[k].n)}</strong><small>${brl(cart[k].p)}</small></div>
        <div class="nt-step"><button data-q="${k}" data-d="-1" aria-label="Remover um">−</button><span>${cart[k].q}</span><button data-q="${k}" data-d="1" aria-label="Adicionar um">+</button></div></div>`).join('')}
      <div class="nt-total"><span>Total${C.termo === 'orçamento' ? ' estimado' : ''}</span><strong>${brl(total())}</strong></div>
      <form id="nt-fped">
        ${P.tipos ? `<div class="nt-field"><span class="lbl">${esc(P.rotuloTipo)}</span><div class="nt-chips wrap" data-grupo="tipo">${P.tipos.map((t, i) => `<button type="button" class="nt-chip" aria-pressed="${!i}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : ''}
        <div class="nt-field"><label for="nt-nm">Seu nome</label><input id="nt-nm" name="nome" required autocomplete="name"></div>
        <div class="nt-field"><label for="nt-ob">Observação</label><textarea id="nt-ob" name="obs" rows="2" placeholder="${esc(P.obs || '')}"></textarea></div>
        <button class="nt-btn">${esc(C.enviar)}</button>
      </form>`);
    const s = $('#nt-sheet');
    chips(s);
    // muda a quantidade sem redesenhar a folha, para não perder o que já foi preenchido
    s.onclick = e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      const k = b.dataset.q;
      add(k, cart[k].n, cart[k].p, +b.dataset.d);
      if (!itens().length) return close();
      const li = b.closest('.nt-li');
      if (cart[k]) li.querySelector('.nt-step span').textContent = cart[k].q; else li.remove();
      s.querySelector('.nt-total strong').textContent = brl(total());
    };
    $('#nt-fped').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target), tipo = valor(s, 'tipo');
      const linhas = itens().map(k => `${cart[k].q}x ${cart[k].n} — ${brl(cart[k].p * cart[k].q)}`);
      const extras = [tipo ? `${P.rotuloTipo}: ${tipo}` : '', `Nome: ${f.get('nome')}`, f.get('obs') ? `Obs: ${f.get('obs')}` : ''].filter(Boolean);
      wa([`*${C.termo === 'orçamento' ? 'Pedido de orçamento' : 'Novo pedido'} — ${C.nome}*`, '', ...linhas, '', `*Total: ${brl(total())}*`, ...extras].join('\n'));
      cart = {}; save(); bar(false); close(); toast(C.termo === 'orçamento' ? 'Orçamento enviado' : 'Pedido enviado');
    };
  }

  // Grupos de chips com seleção única: [data-grupo] > .nt-chip[data-v]
  function chips(root) {
    root.querySelectorAll('[data-grupo]').forEach(g => g.addEventListener('click', e => {
      const c = e.target.closest('.nt-chip'); if (!c) return;
      const multi = g.hasAttribute('data-opcional');
      g.querySelectorAll('.nt-chip').forEach(x => { if (x !== c) x.setAttribute('aria-pressed', 'false'); });
      c.setAttribute('aria-pressed', multi ? String(c.getAttribute('aria-pressed') !== 'true') : 'true');
    }));
  }
  const valor = (root, g) => { const c = root.querySelector(`[data-grupo="${g}"] [aria-pressed=true]`); return c ? c.dataset.v : ''; };

  // Reserva toda por toque: dia, horário, pessoas, área e ocasião.
  function reserva(el, r) {
    const dias = Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
    const rot = (d, i) => i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    el.innerHTML = `<form class="nt-res">
      <div class="nt-field"><span class="lbl">Dia</span><div class="nt-chips" data-grupo="dia">${dias.map((d, i) => `<button type="button" class="nt-chip" aria-pressed="${!i}" data-v="${d.toISOString()}"><small>${rot(d, i)}</small>${d.getDate()}/${d.getMonth() + 1}</button>`).join('')}</div></div>
      <div class="nt-field"><span class="lbl">Horário</span><div class="nt-chips" data-grupo="hora">${r.horarios.map((h, i) => `<button type="button" class="nt-chip" aria-pressed="${i === r.horaPadrao}" data-v="${h}">${h}</button>`).join('')}</div></div>
      <div class="nt-field"><span class="lbl">Pessoas</span><div class="nt-step nt-pessoas"><button type="button" data-p="-1" aria-label="Menos uma pessoa">−</button><span>2</span><button type="button" data-p="1" aria-label="Mais uma pessoa">+</button></div></div>
      <div class="nt-field"><span class="lbl">Onde quer sentar</span><div class="nt-chips wrap" data-grupo="area">${r.areas.map((a, i) => `<button type="button" class="nt-chip" aria-pressed="${!i}" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div></div>
      <div class="nt-field"><span class="lbl">É uma ocasião especial?</span><div class="nt-chips wrap" data-grupo="ocasiao" data-opcional>${r.ocasioes.map(o => `<button type="button" class="nt-chip" aria-pressed="false" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>
      <div class="nt-two">
        <div class="nt-field"><label for="nt-rn">Nome</label><input id="nt-rn" name="nome" required autocomplete="name"></div>
        <div class="nt-field"><label for="nt-rt">WhatsApp</label><input id="nt-rt" name="tel" type="tel" required autocomplete="tel" placeholder="(91) 9…"></div>
      </div>
      <div class="nt-field"><label for="nt-ro">Observação</label><input id="nt-ro" name="obs" placeholder="${esc(r.obs || 'Cadeirinha, restrição alimentar…')}"></div>
      <button class="nt-btn">Pedir reserva</button>
      <p class="nt-note">A equipe confirma pelo WhatsApp em poucos minutos.</p>
    </form>`;
    const f = el.querySelector('form');
    chips(f);
    let pessoas = 2;
    f.querySelector('.nt-pessoas').addEventListener('click', e => {
      const b = e.target.closest('[data-p]'); if (!b) return;
      pessoas = Math.min(r.max, Math.max(1, pessoas + +b.dataset.p));
      f.querySelector('.nt-pessoas span').textContent = pessoas;
    });
    f.onsubmit = e => {
      e.preventDefault();
      const d = new Date(valor(f, 'dia')), fd = new FormData(f);
      wa([`*Pedido de reserva — ${C.nome}*`, '',
        `Dia: ${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}`,
        `Horário: ${valor(f, 'hora')}`, `Pessoas: ${pessoas}`, `Lugar: ${valor(f, 'area')}`,
        valor(f, 'ocasiao') ? `Ocasião: ${valor(f, 'ocasiao')}` : '',
        `Nome: ${fd.get('nome')}`, `WhatsApp: ${fd.get('tel')}`, fd.get('obs') ? `Obs: ${fd.get('obs')}` : ''].filter(Boolean).join('\n'));
      toast('Pedido de reserva enviado');
    };
    return {
      set(campo, v) {
        if (campo === 'obs') f.querySelector('#nt-ro').value = v;
        else { const c = f.querySelector(`[data-grupo="${campo}"] [data-v="${v}"]`); if (c) c.click(); }
      }
    };
  }

  return { init, add, qtdDe, openCart, toast, wa, reserva, esc, brl, $ };
})();
