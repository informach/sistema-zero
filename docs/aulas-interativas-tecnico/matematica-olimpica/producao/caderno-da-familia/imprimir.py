"""Recorta as fotos, confere se cada página coube e imprime o PDF do caderno da família."""
import sys
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[5]
CACHE = RAIZ / '.cache' / 'caderno-da-familia'


def recortar(faixa):
    destino = CACHE / faixa / 'jpg'
    destino.mkdir(exist_ok=True)
    for foto in (CACHE / faixa).glob('*.png'):
        im = Image.open(foto).convert('RGB')
        caixa = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).getbbox()
        folga = 8
        im = im.crop((max(0, caixa[0] - folga), max(0, caixa[1] - folga), min(im.width, caixa[2] + folga), min(im.height, caixa[3] + folga)))
        im.thumbnail((780, 390), Image.LANCZOS)
        im.save(destino / (foto.stem + '.jpg'), quality=80, optimize=True, subsampling=0)


# Página com muito texto: as fotos ficam um pouco mais baixas e, se ainda faltar, o texto diminui.
APERTA = """() => { let n = 0
  for (const p of document.querySelectorAll('.pagina')) {
    const rodape = p.querySelector('.rodape'), fim = p.querySelector('.respostas')
    if (!rodape || !fim) continue
    const passou = () => fim.getBoundingClientRect().bottom > rodape.getBoundingClientRect().top - 5
    for (let altura = 45; altura >= 39 && passou(); altura -= 2) {
      p.style.setProperty('--foto', altura + 'mm'); if (altura === 45) n++
    }
    if (passou()) p.classList.add('justa')
  }
  return n }"""

# Texto que passou do rodapé, resposta por cima de outra parte ou foto que não abriu.
CONFERE = """() => [...document.querySelectorAll('.pagina')].flatMap((p, i) => {
  const erros = []
  const rodape = p.querySelector('.rodape')?.getBoundingClientRect().top ?? p.getBoundingClientRect().bottom
  const partes = [...p.children].filter((e) => !['rodape', 'ceu', 'pessoa', 'cartao'].some((c) => e.classList.contains(c)))
  let antes = -1
  for (const e of partes) {
    const c = e.getBoundingClientRect()
    if (c.bottom > rodape - 4) erros.push('passou do rodapé: ' + e.className)
    if (c.top < antes - 1) erros.push('uma parte sobre a outra: ' + e.className)
    antes = c.bottom
  }
  for (const im of p.querySelectorAll('img')) if (!im.complete || !im.naturalWidth) erros.push('foto não abriu')
  return erros.length ? [[i + 1, p.id, erros]] : []
})"""


def imprimir(faixas):
    ruim = 0
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel='chrome')
        for faixa in faixas:
            recortar(faixa)
            pagina = navegador.new_page(viewport={'width': 794, 'height': 1123})
            pagina.goto((CACHE / f'{faixa}.html').as_uri())
            pagina.evaluate('document.fonts.ready')
            pagina.evaluate(APERTA)
            erros = pagina.evaluate(CONFERE)
            for e in erros:
                print(faixa, e)
            ruim += len(erros)
            saida = RAIZ / 'docs/aulas-interativas' / faixa / 'matematica-olimpica/materiais/caderno-da-familia.pdf'
            pagina.pdf(path=str(saida), prefer_css_page_size=True, print_background=True, tagged=True, outline=True)
            print(faixa, saida.stat().st_size // 1024, 'KB;', len(erros), 'páginas com problema')
            pagina.close()
        navegador.close()
    return ruim


if __name__ == '__main__':
    sys.exit(1 if imprimir(sys.argv[1:] or ['faisca', 'explorador']) else 0)
