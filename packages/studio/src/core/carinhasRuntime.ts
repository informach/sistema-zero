/** Same offline code for preview, converted projects, and the Pro ES module. */
export const carinhasRuntime = `(function () {
  var nomes = Object.freeze(['normal','feliz','triste','bravo','surpreso']);
  var proprios = new WeakMap();
  // Quadro zero é o primeiro, como no Jogo 2D. A imagem é a folha completa.
  function quadro(item, imagem, expressao, indice) {
    var s = item && item.sprite;
    if (!s || !s.faceRows || !imagem || !(s.frameW > 0 && s.frameH > 0)) return null;
    var w = imagem.naturalWidth || imagem.width, h = imagem.naturalHeight || imagem.height;
    var cols = w / s.frameW, linhas = s.faceRows;
    if (!Number.isInteger(cols) || cols < 1 || !Number.isInteger(linhas) || linhas < 1 ||
        h !== linhas * s.frameH * nomes.length) return null;
    var i = Number.isInteger(indice) && indice >= 0 && indice < cols * linhas ? indice : 0;
    var faixa = Math.max(0, nomes.indexOf(expressao));
    return { sx: (i % cols) * s.frameW, sy: (faixa * linhas + Math.floor(i / cols)) * s.frameH, sw: s.frameW, sh: s.frameH };
  }
  function desenhar(ctx, item, imagem, expressao, x, y, w, h, indice) {
    var q = quadro(item, imagem, expressao, indice);
    if (!q) return false;
    ctx.drawImage(imagem, q.sx, q.sy, q.sw, q.sh, x, y, w, h);
    return true;
  }
  function modelo(raiz, expressao) {
    if (!raiz || !raiz.traverse) return false;
    var mudou = false, faixa = Math.max(0, nomes.indexOf(expressao));
    raiz.traverse(function (no) {
      if (!no.userData || no.userData.szCarinha !== 1 || !no.material || !no.material.map) return;
      var dados = proprios.get(no);
      if (!dados) {
        var material = no.material.clone();
        material.map = no.material.map.clone();
        dados = { original: no.material, material: material };
        proprios.set(no, dados);
        no.material = material;
      }
      dados.material.map.offset.x = faixa / nomes.length;
      mudou = true;
    });
    return mudou;
  }
  function liberar(raiz) {
    raiz.traverse(function (no) {
      var dados = proprios.get(no);
      if (!dados) return;
      if (no.material === dados.material) no.material = dados.original;
      dados.material.map.dispose();
      dados.material.dispose();
      proprios.delete(no);
    });
  }
  return Object.freeze({ nomes: nomes, quadro: quadro, desenhar: desenhar, modelo: modelo, liberar: liberar });
})()`

export const carinhasModule = `// Carinhas do Sistema Zero. Este módulo funciona sem o Cena Viva.
// const { default: caras } = await import('/studio-assets/carinhas.js')
// const lista = await fetch('/studio-assets/manifest.json').then(r => r.json())
// const item = lista.assets.find(a => a.sprite?.faceRows)
// const img = new Image()
// img.src = item.url
// await img.decode()
// caras.desenhar(ctx, item, img, 'feliz', 10, 10, 96, 96, 0)
// caras.modelo(gltf.scene, 'surpreso')
// caras.liberar(gltf.scene) // ao remover o personagem
export default ${carinhasRuntime};
`
