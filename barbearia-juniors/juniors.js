// Dados e regras da agenda da Barbearia Juniors, usados pelo agendamento, painel e cartão.
// Sem servidor: a agenda "dos outros clientes" é gerada de forma determinística por dia e
// barbeiro, e os agendamentos feitos neste aparelho ficam no localStorage.
window.J = (function () {
  const cfg = {
    nome: 'Barbearia Juniors',
    whatsapp: '5591982309268', // trocar pelo WhatsApp da barbearia
    servicos: [
      { id: 'corte', n: 'Corte', d: 'Máquina e tesoura, com lavagem', min: 40, p: 40 },
      { id: 'combo', n: 'Corte + barba', d: 'O completo, com toalha quente', min: 60, p: 65 },
      { id: 'barba', n: 'Barba', d: 'Toalha quente e navalha', min: 30, p: 30 },
      { id: 'pezinho', n: 'Pezinho + sobrancelha', d: 'Acabamento rápido', min: 20, p: 20 },
      { id: 'luzes', n: 'Luzes ou platinado', d: 'Inclui matização', min: 90, p: 120 },
      { id: 'infantil', n: 'Corte infantil', d: 'Até 10 anos', min: 30, p: 30 }
    ],
    barbeiros: [
      { id: 'junior', n: 'Junior', e: 'Degradê e navalhado', cor: '#ff3b2f' },
      { id: 'kaua', n: 'Kauã', e: 'Desenho e freestyle', cor: '#ffc21a' },
      { id: 'rafa', n: 'Rafa', e: 'Barba e terapia capilar', cor: '#5fd4ff' }
    ],
    // minutos desde 00:00; domingo fechado
    horario: d => (d.getDay() === 0 ? null : d.getDay() === 6 ? [9 * 60, 18 * 60] : [10 * 60, 20 * 60])
  };
  const KEY = 'juniors-agendamentos';
  const NOMES = ['Lucas', 'Gabriel', 'Pedro', 'Matheus', 'Davi', 'Arthur', 'Enzo', 'João', 'Caio', 'Thiago', 'Bruno', 'Felipe', 'Diego', 'Vitor', 'Renan', 'Igor'];

  const pad = n => String(n).padStart(2, '0');
  const chave = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deChave = k => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d); };
  const hora = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const serv = id => cfg.servicos.find(s => s.id === id);
  const barb = id => cfg.barbeiros.find(b => b.id === id);

  function rng(txt) { // gerador pseudoaleatório com semente (mulberry32)
    let h = 1779033703;
    for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 3432918353), h = h << 13 | h >>> 19;
    return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  function fixos(k, b) {
    const h = cfg.horario(deChave(k)); if (!h) return [];
    const r = rng(k + b), out = [];
    for (let t = h[0]; t < h[1] - 20;) {
      if (r() < 0.42) { t += 30; continue; }
      const s = cfg.servicos[Math.floor(r() * 4)], dur = Math.ceil(s.min / 30) * 30;
      if (t + dur > h[1]) break;
      out.push({ id: `f-${k}-${b}-${t}`, data: k, ini: t, dur, barbeiro: b, servicos: [s.id], total: s.p, nome: NOMES[Math.floor(r() * NOMES.length)], fixo: true });
      t += dur;
    }
    return out;
  }

  const meus = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const gravar = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} };

  function agenda(k, b) {
    return fixos(k, b).concat(meus().filter(a => a.data === k && a.barbeiro === b && !a.cancelado)).sort((x, y) => x.ini - y.ini);
  }

  function livre(k, b, ini, dur) {
    const h = cfg.horario(deChave(k)); if (!h || ini < h[0] || ini + dur > h[1]) return false;
    const agora = new Date();
    if (k === chave(agora) && ini <= agora.getHours() * 60 + agora.getMinutes() + 15) return false;
    return !agenda(k, b).some(a => ini < a.ini + a.dur && a.ini < ini + dur);
  }

  // horários de 30 em 30 min; b = null significa "qualquer barbeiro"
  function horarios(k, b, dur) {
    const h = cfg.horario(deChave(k)); if (!h) return [];
    const out = [];
    for (let t = h[0]; t + dur <= h[1]; t += 30) {
      const quem = b ? (livre(k, b, t, dur) ? b : null) : (cfg.barbeiros.find(x => livre(k, x.id, t, dur)) || {}).id;
      out.push({ ini: t, barbeiro: quem || null });
    }
    return out;
  }

  function salvar(a) {
    a.id = 'a' + Date.now();
    a.cod = 'J' + Math.random().toString(36).slice(2, 6).toUpperCase();
    a.criado = new Date().toISOString();
    gravar(meus().concat(a));
    return a;
  }
  function cancelar(id) { gravar(meus().map(a => (a.id === id ? Object.assign(a, { cancelado: true }) : a))); }
  function concluir(id, v) { gravar(meus().map(a => (a.id === id ? Object.assign(a, { feito: v }) : a))); }

  function ics(a) {
    const d = deChave(a.data), z = m => { const x = new Date(d); x.setHours(0, m, 0, 0); return x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NTECH//Juniors//PT', 'BEGIN:VEVENT', `UID:${a.id}@juniors`, `DTSTAMP:${z(0)}`,
      `DTSTART:${z(a.ini)}`, `DTEND:${z(a.ini + a.dur)}`, `SUMMARY:${a.servicos.map(s => serv(s).n).join(' + ')} na Barbearia Juniors`,
      `DESCRIPTION:Com ${barb(a.barbeiro).n}. Código ${a.cod}.`, 'LOCATION:Mercado de São Brás\\, Belém', 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Seu horário na Juniors', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const l = document.createElement('a');
    l.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' }));
    l.download = `juniors-${a.data}-${hora(a.ini).replace(':', 'h')}.ics`;
    l.click();
  }

  return { cfg, chave, deChave, hora, serv, barb, agenda, livre, horarios, meus, salvar, cancelar, concluir, ics };
})();
