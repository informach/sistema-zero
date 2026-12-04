/**
 * Artes prontas do Jogo de Treino, desenhadas pelo motor (visual esquemático: é o que a pesquisa
 * recomenda para jogo de aprender). Guardadas UMA vez, aqui; o projeto só guarda o nome
 * `pronta:<id>`. Um nome sem `pronta:` é um desenho do projeto (vindo do Pinta), lido do
 * manifesto de imagens da prévia (`window.__SZGAME_ASSETS`).
 *
 * Trecho inserido dentro do IIFE do motor (ES5, sem crase): usa `el`, definido lá.
 */
export const TRAINING_READY_ART = {
  scene: [
    ['Feira', 'pronta:feira'],
    ['Fazenda', 'pronta:fazenda'],
    ['Espaço', 'pronta:espaco'],
    ['Fundo do mar', 'pronta:mar'],
    ['Sala de aula', 'pronta:sala'],
    ['Floresta', 'pronta:floresta'],
  ],
  character: [
    ['Zappy', 'pronta:zappy'],
    ['Robô', 'pronta:robo'],
    ['Gata', 'pronta:gata'],
    ['Coruja', 'pronta:coruja'],
  ],
  object: [
    ['Maçã', 'pronta:maca'],
    ['Estrela', 'pronta:estrela'],
    ['Bola', 'pronta:bola'],
    ['Flor', 'pronta:flor'],
    ['Peixe', 'pronta:peixe'],
    ['Moeda', 'pronta:moeda'],
    ['Bloco', 'pronta:bloco'],
  ],
} as const

export const trainingArtRuntime = `
  var SCENES = {
    feira: 'linear-gradient(#cfe8ff 0 58%, #f7e7c6 58%)',
    fazenda: 'linear-gradient(#bfe3ff 0 55%, #8fd17a 55%)',
    espaco: 'radial-gradient(circle at 80% 20%, #ffffff 0 2px, transparent 3px), radial-gradient(circle at 20% 35%, #ffffff 0 1px, transparent 2px), linear-gradient(#1d2b52, #0f1733)',
    mar: 'linear-gradient(#bde6ff 0 30%, #3aa0d8 30%, #1d5f9e)',
    sala: 'linear-gradient(#f4efe3 0 62%, #c79a6b 62%)',
    floresta: 'linear-gradient(#d9f2d0 0 50%, #4f9d5d 50%, #2f6b3c)'
  };
  var DARK_SCENES = { espaco: true, mar: false };
  var SVG = {
    maca: '<svg viewBox="0 0 40 40"><circle cx="20" cy="23" r="14" fill="#e23b3b"/><circle cx="14" cy="18" r="4" fill="#ff8a8a"/><path d="M20 9c1-4 4-6 8-6-1 4-4 6-8 6z" fill="#2f9e44"/></svg>',
    estrela: '<svg viewBox="0 0 40 40"><path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#f4b400" stroke="#b07d00" stroke-width="1.5"/></svg>',
    bola: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#2f6fde"/><path d="M4 20h32M20 4c6 5 6 27 0 32" stroke="#fff" stroke-width="2.5" fill="none"/></svg>',
    flor: '<svg viewBox="0 0 40 40"><circle cx="20" cy="11" r="7" fill="#f472b6"/><circle cx="29" cy="20" r="7" fill="#f472b6"/><circle cx="20" cy="29" r="7" fill="#f472b6"/><circle cx="11" cy="20" r="7" fill="#f472b6"/><circle cx="20" cy="20" r="5" fill="#f4b400"/></svg>',
    peixe: '<svg viewBox="0 0 40 40"><ellipse cx="18" cy="20" rx="13" ry="9" fill="#f97316"/><path d="M30 20l8-7v14z" fill="#f97316"/><circle cx="12" cy="18" r="2" fill="#1b2340"/></svg>',
    moeda: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#f4c542" stroke="#a67c00" stroke-width="3"/><text x="20" y="25" font-size="13" text-anchor="middle" font-weight="800" fill="#5a4200">R$</text></svg>',
    bloco: '<svg viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="30" rx="5" fill="#4f46e5"/></svg>',
    zappy: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#4f46e5"/><text x="20" y="27" font-size="20" text-anchor="middle" font-weight="800" fill="#fff">Z</text></svg>',
    robo: '<svg viewBox="0 0 40 40"><rect x="6" y="9" width="28" height="24" rx="7" fill="#55607f"/><circle cx="15" cy="20" r="3.5" fill="#fff"/><circle cx="25" cy="20" r="3.5" fill="#fff"/><path d="M20 3v6" stroke="#55607f" stroke-width="3"/></svg>',
    gata: '<svg viewBox="0 0 40 40"><path d="M8 14l4-10 6 7h4l6-7 4 10v12a12 12 0 0 1-24 0z" fill="#f4b400"/><circle cx="15" cy="21" r="2.5" fill="#1b2340"/><circle cx="25" cy="21" r="2.5" fill="#1b2340"/></svg>',
    coruja: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="15" ry="16" fill="#8d5a2b"/><circle cx="14" cy="18" r="6" fill="#fff"/><circle cx="26" cy="18" r="6" fill="#fff"/><circle cx="14" cy="18" r="2.5" fill="#1b2340"/><circle cx="26" cy="18" r="2.5" fill="#1b2340"/></svg>'
  };
  function readyId(art) {
    var s = String(art || '');
    return s.indexOf('pronta:') === 0 ? s.slice(7) : null;
  }
  function projectImage(art) {
    var assets = window.__SZGAME_ASSETS;
    return assets && typeof assets === 'object' && Object.prototype.hasOwnProperty.call(assets, art)
      ? assets[art] : null;
  }
  ART.paintScene = function (root, art) {
    var id = readyId(art);
    if (id && SCENES[id]) {
      root.style.background = SCENES[id];
      root.style.color = DARK_SCENES[id] ? '#eef2ff' : '#1b2340';
      return;
    }
    var url = projectImage(art);
    root.style.background = url
      ? 'center / cover no-repeat url("' + url + '")'
      : SCENES.feira;
  };
  /** Desenha uma arte (pronta ou do projeto) dentro de um elemento, ocupando todo o espaço. */
  ART.paint = function (target, art, label) {
    var id = readyId(art);
    target.setAttribute('role', 'img');
    target.setAttribute('aria-label', label || (id || String(art)));
    if (id && SVG[id]) {
      target.innerHTML = SVG[id];
      var svg = target.firstChild;
      if (svg && svg.setAttribute) { svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); }
      return;
    }
    var url = projectImage(art);
    if (url) {
      var img = el('img');
      img.src = url;
      img.alt = '';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';
      target.appendChild(img);
      return;
    }
    target.innerHTML = SVG.bloco;
  };
  ART.paintHost = function (target, art) { ART.paint(target, art, 'Quem faz as perguntas'); };
`
