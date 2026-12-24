/**
 * A foto que cobre a troca do documento da prévia (24/12/2026). Trocar o `srcDoc` deixa o iframe
 * branco até o jogo novo pintar (medido: de 50 ms a alguns décimos num jogo 3D), e a cada mudança
 * nos blocos o palco piscava. O Estúdio pede a foto ao documento que vai sair, cobre o iframe com
 * ela, troca o documento e tira a foto quando o novo avisa que pintou.
 *
 * O iframe é sandbox sem `allow-same-origin`: a foto é feita DENTRO dele. É a própria página em
 * SVG (`foreignObject`), com os estilos dela e cada canvas no lugar como imagem. Num `<img>`, um
 * SVG não roda script nem busca nada na rede. É diferente da foto do card (`snapshotBridge.ts`),
 * que é uma miniatura do palco. O script só entra na prévia do Estúdio: o player não muda.
 */
export const TROCA_FOTO = 'sz:troca-foto'
export const TROCA_PINTOU = 'sz:troca-pintou'
/** Um documento maior que isto troca sem foto. */
const MAX_CHARS = 6_000_000
/** O jogo que não pinta nada (ou espera modelos) solta a foto depois disto. */
const PINTOU_MAX_MS = 1500

export interface TrocaFoto {
  id: number
  svg: string
}

export function readTrocaFoto(value: unknown): TrocaFoto | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (data.type !== TROCA_FOTO || typeof data.id !== 'number' || typeof data.svg !== 'string')
    return null
  return data.svg.length <= MAX_CHARS ? { id: data.id, svg: data.svg } : null
}

export function isTrocaPintou(value: unknown): boolean {
  return typeof value === 'object' && value !== null && 'type' in value
    ? value.type === TROCA_PINTOU
    : false
}

/** JS ES5, texto puro (entra num `<script>`): sem imports e sem crase. */
export function buildTrocaSemPiscarRuntime(parentOrigin: string): string {
  return `;(function () {
  var ORIGEM = ${JSON.stringify(parentOrigin)};
  var COPIAR = ['display', 'position', 'left', 'top', 'right', 'bottom', 'zIndex', 'transform', 'transformOrigin',
    'margin', 'border', 'borderRadius', 'boxShadow', 'objectFit', 'opacity', 'background', 'flex', 'alignSelf', 'imageRendering', 'filter'];
  function avisar(d) {
    // Não transferir uma imagem que o editor já descartaria por tamanho.
    if (d.svg && d.svg.length > ${MAX_CHARS}) d.svg = '';
    try { window.parent.postMessage(d, ORIGEM); } catch (e) { /* sem Estúdio */ }
  }
  // No tamanho em que aparece e em JPEG quando não há transparência: comprimir o canvas inteiro em
  // WebP levou 0,5 s na medida de 24/12/2026, e a foto precisa chegar antes da troca.
  function figura(tela, r) {
    var dpr = window.devicePixelRatio || 1, menor = document.createElement('canvas');
    menor.width = Math.max(1, Math.min(tela.width, Math.round(r.width * dpr)));
    menor.height = Math.max(1, Math.min(tela.height, Math.round(r.height * dpr)));
    var c = menor.getContext('2d', { willReadFrequently: true });
    c.drawImage(tela, 0, 0, menor.width, menor.height);
    var cor = c.getImageData(0, 0, menor.width, menor.height).data, opaca = true;
    for (var i = 3; i < cor.length && opaca; i += 52) opaca = cor[i] === 255;
    return menor.toDataURL(opaca ? 'image/jpeg' : 'image/png', 0.92);
  }
  function foto(id) {
    try {
      var W = window.innerWidth, H = window.innerHeight, corpo = document.body;
      if (!corpo || !W || !H) { avisar({ type: '${TROCA_FOTO}', id: id, svg: '' }); return; }
      var telas = corpo.querySelectorAll('canvas'), copia = corpo.cloneNode(true);
      var lugares = copia.querySelectorAll('canvas');
      for (var i = 0; i < telas.length; i++) {
        var r = telas[i].getBoundingClientRect(), viva = window.getComputedStyle(telas[i]), img = document.createElement('img');
        if (r.width && r.height && viva.visibility !== 'hidden') img.src = figura(telas[i], r);
        for (var k = 0; k < COPIAR.length; k++) img.style[COPIAR[k]] = viva[COPIAR[k]];
        img.style.boxSizing = 'border-box';
        img.style.maxWidth = 'none';
        img.style.width = telas[i].offsetWidth + 'px';
        img.style.height = telas[i].offsetHeight + 'px';
        lugares[i].parentNode.replaceChild(img, lugares[i]);
      }
      copia.querySelectorAll('script,style,link,iframe,audio,video,object').forEach(function (n) { n.remove(); });
      var css = '';
      document.querySelectorAll('style').forEach(function (n) { css += n.textContent + '\\n'; });
      var estilo = document.createElement('style');
      estilo.textContent = css + '*,*::before,*::after{animation:none!important;transition:none!important}';
      var raiz = document.documentElement.cloneNode(false), fundo = window.getComputedStyle(document.documentElement);
      raiz.style.cssText += ';display:block;position:relative;overflow:hidden;width:' + W + 'px;height:' + H + 'px';
      if (fundo.backgroundColor === 'rgba(0, 0, 0, 0)' && fundo.backgroundImage === 'none') {
        // O fundo do body pinta a janela inteira, não só a caixa dele.
        var chao = window.getComputedStyle(corpo);
        raiz.style.backgroundColor = chao.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#fff' : chao.backgroundColor;
      }
      if (window.scrollY || window.scrollX) copia.style.transform = 'translate(' + -window.scrollX + 'px,' + -window.scrollY + 'px)';
      raiz.appendChild(estilo);
      raiz.appendChild(copia);
      avisar({ type: '${TROCA_FOTO}', id: id, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H +
        '"><foreignObject width="' + W + '" height="' + H + '">' + new XMLSerializer().serializeToString(raiz) + '</foreignObject></svg>' });
    } catch (e) { avisar({ type: '${TROCA_FOTO}', id: id, svg: '' }); }
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window.parent || !d || d.type !== '${TROCA_FOTO}') return;
    // Dentro do quadro, depois do desenho do jogo: um canvas WebGL lido fora dele volta vazio.
    requestAnimationFrame(function () { foto(d.id); });
  });
  var prova = null;
  function pintado() {
    if (window.__szModelosPendentes > 0) return false;
    var telas = document.querySelectorAll('canvas');
    if (!telas.length) return true;
    try {
      if (!prova) { prova = document.createElement('canvas'); prova.width = prova.height = 8; prova = prova.getContext('2d', { willReadFrequently: true }); }
      for (var i = 0; i < telas.length; i++) {
        if (!telas[i].width || !telas[i].height) continue;
        prova.clearRect(0, 0, 8, 8);
        prova.drawImage(telas[i], 0, 0, 8, 8);
        var cor = prova.getImageData(0, 0, 8, 8).data;
        for (var k = 3; k < cor.length; k += 4) if (cor[k]) return true;
      }
      return false;
    } catch (e) { return true; }
  }
  window.addEventListener('load', function () {
    var ate = Date.now() + ${PINTOU_MAX_MS}, quadros = 0;
    (function olhar() {
      requestAnimationFrame(function () {
        // Um quadro a mais depois do primeiro desenho: as figuras chegam decodificadas.
        if ((pintado() && ++quadros > 2) || Date.now() > ate) avisar({ type: '${TROCA_PINTOU}' });
        else olhar();
      });
    })();
  });
})();`
}
