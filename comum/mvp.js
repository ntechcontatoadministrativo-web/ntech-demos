// Motor dos MVPs: cada página define window.MVP e este arquivo monta tudo.
(function () {
  const C = window.MVP;
  const $ = (s, r = document) => r.querySelector(s);
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'mvp-' + C.id;
  const termo = C.orcamento ? 'orçamento' : 'pedido';

  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
  const wa = msg => window.open('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg), '_blank');
  const aberto = () => { const h = new Date().getHours(); return h >= C.abre && h < C.fecha; };

  $('#app').innerHTML = `
    <div class="demo">Demonstração feita pela NTECH · itens e preços ilustrativos · <a href="https://wa.me/5591982309268" target="_blank">falar com a NTECH</a></div>
    <header class="wrap hero">
      <p class="kicker">${esc(C.local)}</p>
      <h1>${esc(C.nome)}</h1>
      <p class="slogan">${esc(C.slogan)}</p>
      <span class="status${aberto() ? '' : ' fechado'}"><i></i>${aberto() ? 'Aberto agora' : 'Fechado agora'} · ${C.abre}h às ${C.fecha}h</span>
    </header>
    <nav class="tabs"><div class="wrap" role="tablist">
      ${C.abas.map((a, i) => `<button role="tab" data-tab="${a[0]}" aria-selected="${i === 0}">${a[1]}</button>`).join('')}
    </div></nav>
    <main class="wrap">${C.abas.map((a, i) => `<section class="pane" id="p-${a[0]}"${i ? ' hidden' : ''}></section>`).join('')}</main>
    <p class="foot">Site criado pela NTECH · @ntech.bel</p>
    <button class="cartbar" id="cartbar"></button>
    <div class="sheet-bg" id="bg"></div>
    <div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>
    <div class="toast" id="toast" role="status"></div>`;

  function show(tab) {
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
    document.querySelectorAll('.pane').forEach(p => { p.hidden = p.id !== 'p-' + tab; });
    window.scrollTo({ top: $('.tabs').offsetTop, behavior: 'smooth' });
  }
  $('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });

  let tt;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800);
  }

  function openSheet(html) {
    $('#sheet').innerHTML = '<div class="grab"></div>' + html;
    $('#sheet').classList.add('on'); $('#bg').classList.add('on');
  }
  function closeSheet() { $('#sheet').classList.remove('on'); $('#bg').classList.remove('on'); }
  $('#bg').addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ---------- carrinho (pedido ou orçamento) ----------
  const itens = () => Object.keys(cart).filter(k => cart[k].q > 0);
  const total = () => itens().reduce((s, k) => s + cart[k].p * cart[k].q, 0);

  function add(key, n, p) {
    cart[key] = cart[key] || { n, p, q: 0 };
    cart[key].q++; save(); bar(); toast(n + ' adicionado');
  }
  function bar() {
    const q = itens().reduce((s, k) => s + cart[k].q, 0);
    const b = $('#cartbar');
    b.classList.toggle('on', q > 0);
    b.innerHTML = `<span>${q} ${q > 1 ? 'itens' : 'item'} · Ver ${termo}</span><span>${brl(total())}</span>`;
  }
  $('#cartbar').addEventListener('click', carrinho);

  function carrinho() {
    const P = C.pedido;
    openSheet(`
      <h2 class="sh-t">Seu ${termo}</h2>
      ${itens().map(k => `<div class="li"><div><strong>${esc(cart[k].n)}</strong><small>${brl(cart[k].p)}</small></div>
        <div class="qty"><button data-q="${k}" data-d="-1" aria-label="Diminuir">−</button><span>${cart[k].q}</span><button data-q="${k}" data-d="1" aria-label="Aumentar">+</button></div></div>`).join('')}
      <div class="tot"><span>Total${C.orcamento ? ' estimado' : ''}</span><strong>${brl(total())}</strong></div>
      <form id="fped">
        ${P.tipos ? `<div class="f"><label for="tp">${P.rotuloTipo}</label><select id="tp" name="tipo">${P.tipos.map(t => `<option>${t}</option>`).join('')}</select></div>` : ''}
        <div class="f"><label for="nm">Seu nome</label><input id="nm" name="nome" required autocomplete="name"></div>
        <div class="f"><label for="ob">Observação</label><textarea id="ob" name="obs" rows="2" placeholder="${esc(P.obs)}"></textarea></div>
        <button class="btn">Enviar ${termo} pelo WhatsApp</button>
      </form>`);
    $('#sheet').onclick = e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      cart[b.dataset.q].q += +b.dataset.d;
      if (cart[b.dataset.q].q <= 0) delete cart[b.dataset.q];
      save(); bar();
      itens().length ? carrinho() : closeSheet();
    };
    $('#fped').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const linhas = itens().map(k => `${cart[k].q}x ${cart[k].n} — ${brl(cart[k].p * cart[k].q)}`);
      const extras = [f.get('tipo') ? `${P.rotuloTipo}: ${f.get('tipo')}` : '', `Nome: ${f.get('nome')}`, f.get('obs') ? `Obs: ${f.get('obs')}` : ''].filter(Boolean);
      wa([`*${C.orcamento ? 'Pedido de orçamento' : 'Novo pedido'} — ${C.nome}*`, '', ...linhas, '', `*Total: ${brl(total())}*`, ...extras].join('\n'));
      cart = {}; save(); bar(); closeSheet(); toast(`${termo[0].toUpperCase() + termo.slice(1)} enviado!`);
    };
  }

  // ---------- abas ----------
  const R = {};

  R.cardapio = p => {
    p.innerHTML = `<div class="chips">${C.categorias.map((c, i) => `<button class="chip" data-go="cat${i}">${esc(c.nome)}</button>`).join('')}</div>` +
      C.categorias.map((c, i) => `<div class="sec" id="cat${i}"><h2>${esc(c.nome)}</h2>${c.itens.map((it, j) => `
        <div class="item"><div class="em" aria-hidden="true">${it.e}</div>
          <div class="tx"><h3>${esc(it.n)}</h3>${it.d ? `<p>${esc(it.d)}</p>` : ''}<div class="pr">${brl(it.p)}</div></div>
          ${C.carrinho ? `<button class="add" data-add="${i}-${j}" aria-label="Adicionar ${esc(it.n)}">+</button>` : ''}
        </div>`).join('')}</div>`).join('');
    p.addEventListener('click', e => {
      const g = e.target.closest('[data-go]');
      if (g) document.getElementById(g.dataset.go).scrollIntoView({ behavior: 'smooth' });
      const a = e.target.closest('[data-add]');
      if (a) { const [i, j] = a.dataset.add.split('-'); const it = C.categorias[i].itens[j]; add('c' + a.dataset.add, it.n, it.p); }
    });
  };

  R.reserva = p => {
    const r = C.reserva;
    const hoje = new Date(); hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
    p.innerHTML = `<div class="card"><h2 class="sh-t">${esc(r.titulo)}</h2><p class="muted" style="margin-bottom:14px">${esc(r.texto)}</p>
      <form id="fres">
        <div class="row">
          <div class="f"><label for="rd">Data</label><input id="rd" type="date" name="data" required min="${hoje.toISOString().slice(0, 10)}"></div>
          <div class="f"><label for="rh">Horário</label><select id="rh" name="hora">${r.horarios.map(h => `<option>${h}</option>`).join('')}</select></div>
        </div>
        <div class="row">
          <div class="f"><label for="rp">Pessoas</label><select id="rp" name="pessoas">${Array.from({ length: r.max }, (_, i) => `<option${i === 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></div>
          <div class="f"><label for="ra">Área</label><select id="ra" name="area">${r.areas.map(a => `<option>${a}</option>`).join('')}</select></div>
        </div>
        <div class="f"><label for="ro">Ocasião</label><select id="ro" name="ocasiao"><option value="">Nenhuma em especial</option>${r.ocasioes.map(o => `<option>${o}</option>`).join('')}</select></div>
        <div class="row">
          <div class="f"><label for="rn">Nome</label><input id="rn" name="nome" required autocomplete="name"></div>
          <div class="f"><label for="rt">Telefone</label><input id="rt" name="tel" type="tel" required autocomplete="tel" placeholder="(91) 9...."></div>
        </div>
        <div class="f"><label for="rob">Observação</label><textarea id="rob" name="obs" rows="2" placeholder="Cadeirinha, restrição alimentar, bolo..."></textarea></div>
        <button class="btn">Solicitar reserva</button>
        <p class="muted" style="margin-top:10px;text-align:center">A reserva é confirmada pela equipe no WhatsApp.</p>
      </form></div>`;
    $('#fres').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const d = new Date(f.get('data') + 'T12:00');
      const data = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
      wa([`*Pedido de reserva — ${C.nome}*`, '', `Data: ${data}`, `Horário: ${f.get('hora')}`, `Pessoas: ${f.get('pessoas')}`, `Área: ${f.get('area')}`,
        f.get('ocasiao') ? `Ocasião: ${f.get('ocasiao')}` : '', `Nome: ${f.get('nome')}`, `Telefone: ${f.get('tel')}`, f.get('obs') ? `Obs: ${f.get('obs')}` : '']
        .filter(Boolean).join('\n'));
      e.target.reset(); toast('Pedido de reserva enviado!');
    };
  };

  R.agenda = p => {
    p.innerHTML = `<h2 class="sh-t">Agenda da semana</h2>` + C.agenda.map((ev, i) => `
      <div class="card ev"><div class="dia">${ev.dia}<b>${ev.hora}</b></div>
        <div><h3>${esc(ev.titulo)}</h3><p class="muted">${esc(ev.desc)}</p><button class="lk" data-ev="${i}">Reservar mesa →</button></div></div>`).join('');
    p.addEventListener('click', e => {
      const b = e.target.closest('[data-ev]'); if (!b) return;
      show('reserva');
      $('#rob').value = 'Quero mesa para: ' + C.agenda[b.dataset.ev].titulo;
    });
  };

  R.orcamento = p => {
    const P = C.produtos;
    p.innerHTML = `<div class="card"><h2 class="sh-t">Orçamento na hora</h2><p class="muted" style="margin-bottom:14px">Escolha o produto e veja o preço antes de pedir.</p>
      <div class="f"><label for="op">Produto</label><select id="op">${P.map((x, i) => `<option value="${i}">${x.e} ${esc(x.n)}</option>`).join('')}</select></div>
      <div class="f"><label for="ov">Modelo</label><select id="ov"></select></div>
      <div class="f"><label for="oq">Quantidade</label><select id="oq"></select></div>
      <div class="f"><label for="oa">Arte</label><select id="oa"><option value="0">Já tenho a arte pronta</option><option value="${C.arte}">Quero que criem a arte (+${brl(C.arte)})</option></select></div>
      <div class="res"><div><small>Total</small><strong id="ot"></strong></div><div><small>Unidade</small><span id="ou"></span></div><div><small>Prazo</small><span id="oz"></span></div></div>
      <button class="btn" id="oadd">Adicionar ao orçamento</button></div>
      <h2 class="sh-t">Tudo o que fazemos</h2>` + P.map(x => {
        const min = Math.min(...x.variantes.map(v => Math.min(...Object.values(v.p))));
        return `<div class="item"><div class="em" aria-hidden="true">${x.e}</div><div class="tx"><h3>${esc(x.n)}</h3><p>${esc(x.desc)}</p><div class="pr">a partir de ${brl(min)}</div></div></div>`;
      }).join('');
    const op = $('#op'), ov = $('#ov'), oq = $('#oq'), oa = $('#oa');
    const prod = () => P[op.value], vari = () => prod().variantes[ov.value];
    const fillVar = () => { ov.innerHTML = prod().variantes.map((v, i) => `<option value="${i}">${esc(v.n)}</option>`).join(''); fillQtd(); };
    const fillQtd = () => { oq.innerHTML = Object.keys(vari().p).map(q => `<option value="${q}">${q} ${prod().unid}</option>`).join(''); calc(); };
    const preco = () => vari().p[oq.value] + +oa.value;
    function calc() {
      $('#ot').textContent = brl(preco());
      $('#ou').textContent = brl(vari().p[oq.value] / +oq.value);
      $('#oz').textContent = prod().prazo;
    }
    op.onchange = fillVar; ov.onchange = fillQtd; oq.onchange = calc; oa.onchange = calc;
    $('#oadd').onclick = () => {
      const n = `${prod().n} · ${vari().n} · ${oq.value} ${prod().unid}${+oa.value ? ' + criação de arte' : ''}`;
      add('o' + n, n, preco());
    };
    fillVar();
  };

  R.info = p => {
    const I = C.info;
    p.innerHTML = `<div class="card">
      <div class="inf"><span aria-hidden="true">📍</span><div><b>Onde estamos</b>${esc(I.endereco)}</div></div>
      <div class="inf"><span aria-hidden="true">🕙</span><div><b>Horário</b>${esc(I.horario)}</div></div>
      ${(I.extras || []).map(x => `<div class="inf"><span aria-hidden="true">${x[0]}</span><div><b>${esc(x[1])}</b>${esc(x[2])}</div></div>`).join('')}
      <a class="btn" style="margin-top:12px" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Mercado de São Brás, Belém')}" target="_blank">Abrir no mapa</a>
      <a class="btn ghost" href="https://wa.me/${C.whatsapp}" target="_blank">Falar no WhatsApp</a>
    </div>`;
  };

  C.abas.forEach(a => R[a[0]]($('#p-' + a[0])));
  bar();
})();
