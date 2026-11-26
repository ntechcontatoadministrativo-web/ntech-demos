// Intro da NTECH: logo, "apresenta" e o nome do negócio; depois a cortina sobe e revela o site.
// Uso: <script src="../comum/nt-intro.js" data-nome="Mizu Sushi"></script> como primeiro item do <body>.
(function () {
  const me = document.currentScript;
  const nome = me.dataset.nome || '';
  const url = f => new URL(f, me.src).href;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  const css = `
  .nt-intro-on body{overflow:hidden}
  .nt-intro-on body *:not(.nt-in):not(.nt-in *){animation-play-state:paused!important}
  .nt-in{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;background:#0b0f0d;color:#fff;cursor:pointer;
    font-family:"Helvetica Neue",Arial,system-ui,sans-serif;transition:transform .85s cubic-bezier(.75,0,.2,1)}
  .nt-in::after{content:'';position:absolute;left:0;right:0;bottom:-14px;height:14px;background:#56ff4c}
  .nt-in.sai{transform:translateY(calc(-100% - 14px))}
  .nt-in .cx{display:grid;justify-items:center;gap:clamp(22px,4vh,36px);padding:24px;transition:opacity .35s,transform .6s cubic-bezier(.6,0,.3,1)}
  .nt-in.sai .cx{opacity:0;transform:translateY(-40px)}
  .nt-in .logo{display:flex;align-items:center;gap:clamp(12px,2.6vw,22px)}
  .nt-in .ic{width:clamp(56px,13vw,92px);height:auto;animation:nt-ic .9s cubic-bezier(.2,1.4,.4,1) .1s both}
  .nt-in .nm{height:clamp(24px,5.6vw,40px);width:auto;clip-path:inset(0 100% 0 0);animation:nt-nm .6s cubic-bezier(.6,0,.2,1) .55s forwards}
  .nt-in .ap{font-size:13px;letter-spacing:.32em;text-transform:uppercase;color:#56ff4c;font-weight:700;opacity:0;animation:nt-up .5s ease-out 1.05s forwards}
  .nt-in .cl{font-weight:800;font-size:clamp(28px,7.5vw,56px);letter-spacing:-.02em;line-height:1.05;text-align:center;max-width:16ch;opacity:0;animation:nt-up .6s cubic-bezier(.2,.8,.2,1) 1.2s forwards}
  .nt-in .pul{position:absolute;width:clamp(56px,13vw,92px);aspect-ratio:1;border-radius:28%;border:2px solid #56ff4c;opacity:0;animation:nt-pul 1.1s ease-out .45s}
  .nt-in .pula{position:absolute;bottom:22px;font-size:12px;color:rgba(255,255,255,.45);opacity:0;animation:nt-up .4s 1.6s forwards}
  @keyframes nt-ic{from{transform:scale(.4) rotate(-14deg);opacity:0}}
  @keyframes nt-nm{to{clip-path:inset(0 0 0 0)}}
  @keyframes nt-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  @keyframes nt-pul{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(2.6)}}
  @media (prefers-reduced-motion:reduce){.nt-in .pul{display:none}.nt-in *{animation:none!important;opacity:1!important;clip-path:none!important}.nt-in{transition:opacity .4s}.nt-in.sai{transform:none;opacity:0}}`;

  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  root.classList.add('nt-intro-on');

  const el = document.createElement('div');
  el.className = 'nt-in';
  el.setAttribute('role', 'presentation');
  el.innerHTML = `<div class="cx">
      <div class="logo"><span class="pul"></span><img class="ic" src="${url('ntech-icone.png')}" alt=""><img class="nm" src="${url('ntech-nome.png')}" alt="NTECH"></div>
      ${nome ? `<span class="ap">apresenta</span><span class="cl"></span>` : ''}
    </div><span class="pula">toque para pular</span>`;
  if (nome) el.querySelector('.cl').textContent = nome;
  document.body.prepend(el);

  let feito = false;
  function fim() {
    if (feito) return; feito = true;
    el.classList.add('sai');
    root.classList.remove('nt-intro-on');
    setTimeout(() => el.remove(), 900);
  }
  el.addEventListener('click', fim);
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { fim(); document.removeEventListener('keydown', k); } });
  setTimeout(fim, calmo ? 1200 : (nome ? 2700 : 1900));
})();
