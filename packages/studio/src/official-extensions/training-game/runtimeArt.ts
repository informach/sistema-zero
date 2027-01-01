import { READY_ART } from './art'
import poses from './visual/celebration.generated.json' with { type: 'json' }

/**
 * As artes prontas no motor do Jogo de Treino (a fonte é `art.ts`, a mesma do seletor de imagem).
 * Um nome sem `pronta:` é um desenho do projeto (vindo do Pinta), lido do manifesto de imagens
 * da prévia (`window.__SZGAME_ASSETS`).
 *
 * Trecho inserido dentro do IIFE do motor (ES5, sem crase): usa `el`, definido lá. Os dados
 * entram como JSON, que não tem crase nem interpolação.
 */
const scenes = Object.fromEntries(
  READY_ART.filter((art) => art.kind === 'scene').map((art) => [art.id, art.background ?? '']),
)
const darkScenes = Object.fromEntries(
  READY_ART.filter((art) => art.kind === 'scene' && art.dark).map((art) => [art.id, true]),
)
const drawings = Object.fromEntries(
  READY_ART.filter(
    (art) => art.kind !== 'scene' && (art.kind !== 'character' || art.id === 'zappy'),
  ).map((art) => [
    art.id,
    art.id === 'zappy'
      ? art.svg.replace(/data:image\/webp;base64,[^"]+/, poses.speaking.dataUrl)
      : art.svg,
  ]),
)

export const trainingArtRuntime = `
  var SCENES = ${JSON.stringify(scenes)};
  var DARK_SCENES = ${JSON.stringify(darkScenes)};
  var SVG = ${JSON.stringify(drawings)};
  function readyId(art) {
    var s = String(art || '');
    return s.indexOf('pronta:') === 0 ? s.slice(7) : null;
  }
  function projectImage(art) {
    var assets = window.__SZGAME_ASSETS;
    return assets && typeof assets === 'object' && Object.prototype.hasOwnProperty.call(assets, art)
      ? assets[art] : null;
  }
  /** Endereço seguro dentro de url("…"): aspas, parênteses, barra invertida e espaços viram %XX. */
  function cssUrl(url) {
    return String(url).replace(/["'()\\\\\\s]/g, function (ch) {
      return ch === '(' ? '%28' : ch === ')' ? '%29' : ch === "'" ? '%27' : encodeURIComponent(ch);
    });
  }
  ART.cssUrl = cssUrl;
  ART.paintScene = function (root, art) {
    var id = readyId(art);
    if (id && Object.prototype.hasOwnProperty.call(SCENES, id)) {
      root.style.background = SCENES[id];
      root.style.color = DARK_SCENES[id] ? '#eef2ff' : '#1b2340';
      return;
    }
    var url = projectImage(art);
    root.style.background = url ? 'center / cover no-repeat url("' + cssUrl(url) + '")' : SCENES.feira;
  };
  /** Desenha uma arte (pronta ou do projeto) dentro de um elemento, ocupando todo o espaço. */
  ART.paint = function (target, art, label) {
    var id = readyId(art);
    target.setAttribute('role', 'img');
    target.setAttribute('aria-label', label || (id || String(art)));
    if (id==='robo'||id==='gata'||id==='coruja') {mascot(target,'normal',art);return;}
    if (id && Object.prototype.hasOwnProperty.call(SVG, id)) {
      target.innerHTML = SVG[id];
      var drawing = target.firstChild;
      if (drawing && drawing.setAttribute) { drawing.setAttribute('width', '100%'); drawing.setAttribute('height', '100%'); }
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
