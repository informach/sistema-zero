"""Recorta os desenhos, confere se cada página coube e escreve os cadernos em PDF e Word."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[5]
CACHE = RAIZ / '.cache' / 'caderno-de-desafios'
FONTES = RAIZ / 'docs/aulas-interativas-tecnico/matematica-olimpica/assets/fontes'
FAIXAS = ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']


def miolo(im):
    """Tira a sobra em volta do desenho e as molduras claras do quadro da tela."""
    x0, y0, x1, y1 = 0, 0, *im.size
    limite = (0, 0, *im.size)
    limpa = im.copy()  # só para medir: o recorte sai da foto inteira

    def clara(px):
        return min(px) > 120 and sum(px) > 540

    for _ in range(4):
        parte = limpa.crop((x0, y0, x1, y1))
        # O fundo é branco ou a cor clara do quadro, que aparece logo depois da borda.
        claro = parte.getpixel((parte.width // 2, min(7, parte.height - 1)))
        muda = [
            ImageChops.difference(parte, Image.new('RGB', parte.size, cor)).convert('L').point(lambda v: 255 if v > 6 else 0)
            for cor in ((255, 255, 255), claro)
        ]
        a, b, c, d = ImageChops.multiply(*muda).getbbox() or (0, 0, *parte.size)
        desenho = parte.crop((a, b, c, d))
        x0, y0, x1, y1 = x0 + a, y0 + b, x0 + c, y0 + d
        if desenho.width < 80 or desenho.height < 60:
            break
        xs = range(desenho.width // 5, desenho.width * 4 // 5)
        ys = range(desenho.height // 4, desenho.height * 3 // 4)
        linha = [desenho.getpixel((x, 0)) for x in xs] + [desenho.getpixel((0, y)) for y in ys]
        dentro = {desenho.getpixel((x, 5)) for x in xs} | {desenho.getpixel((5, y)) for y in ys}
        # Moldura: linha contínua, clara e colorida, com uma cor só por dentro. Tabela tem mais de uma.
        if not (len(dentro) == 1 and clara(min(dentro)) and all(clara(q) and max(q) - min(q) > 8 and q != claro for q in linha)):
            break
        # O canto arredondado da moldura vira fundo; o que é escuro ali é letra e fica.
        fundo = dentro.pop()
        for cx in (x0, x1 - 30):
            for cy in (y0, y1 - 30):
                canto = limpa.crop((cx, cy, cx + 30, cy + 30))
                canto.putdata([fundo if clara(q) else q for q in canto.getdata()])
                limpa.paste(canto, (cx, cy))
        x0, y0, x1, y1 = x0 + 5, y0 + 5, x1 - 5, y1 - 5
        limite = (x0, y0, x1, y1)
    return im.crop((max(limite[0], x0 - 6), max(limite[1], y0 - 6), min(limite[2], x1 + 6), min(limite[3], y1 + 6)))


LETRAS = ''.join(
    f"@font-face{{font-family:'{nome}';src:url({(FONTES / arquivo).as_uri()});font-weight:400 900}}"
    for nome, arquivo in (('Nunito', 'Nunito.woff2'), ('Baloo 2', 'Baloo2.woff2'))
)


def desenhar(navegador, faixa):
    """Os desenhos feitos para o papel (SVG) viram a foto da rodada."""
    desenhos = sorted((CACHE / faixa).glob('*.svg'))
    if not desenhos:
        return
    folha = CACHE / faixa / 'desenhos.html'
    corpo = ''.join(f'<div id="{d.stem}">{d.read_text(encoding="utf-8")}</div>' for d in desenhos)
    folha.write_text(
        f'<!doctype html><meta charset="utf-8"><style>{LETRAS}body{{margin:20px;background:#fff}}'
        f'div{{width:max-content;padding:8px}}svg{{display:block}}</style>{corpo}',
        encoding='utf-8',
    )
    pagina = navegador.new_page(viewport={'width': 700, 'height': 900}, device_scale_factor=2)
    pagina.goto(folha.as_uri())
    # O SVG não diz a largura: cada um sai no tamanho em que foi desenhado.
    pagina.evaluate("""async () => { for (const s of document.querySelectorAll('svg')) {
      s.setAttribute('width', s.viewBox.baseVal.width); s.setAttribute('height', s.viewBox.baseVal.height) }
      await document.fonts.ready }""")
    for d in desenhos:
        pagina.locator(f'[id="{d.stem}"]').screenshot(path=str(d.with_suffix('.png')))
    pagina.close()


def recortar(faixa):
    destino = CACHE / faixa / 'jpg'
    destino.mkdir(exist_ok=True)
    for foto in (CACHE / faixa).glob('*.png'):
        im = miolo(Image.open(foto).convert('RGB'))
        im.thumbnail((640, 360), Image.LANCZOS)
        im.save(destino / (foto.stem + '.jpg'), quality=78, optimize=True, subsampling=0)


# Página com muito texto: o desenho encolhe um pouco e, se ainda faltar lugar, o texto também.
APERTA = """() => { let n = 0
  for (const p of document.querySelectorAll('.pagina.jogo')) {
    const rodape = p.querySelector('.rodape').getBoundingClientRect().top
    const passou = () => [...p.querySelectorAll('.rodada')].at(-1).getBoundingClientRect().bottom > rodape - 5
    if (!passou()) continue
    n++
    for (const a of [36, 31]) { p.style.setProperty('--altura', a + 'mm'); if (!passou()) break }
    if (!passou()) continue
    p.classList.add('justa')
    for (const a of [28, 24]) { if (!passou()) break; p.style.setProperty('--altura', a + 'mm') }
  }
  return n }"""

# As resoluções correm em duas colunas; um jogo nunca é partido entre duas páginas.
PAGINA = """() => {
  const texto = document.getElementById('rodape').innerHTML; let numero = 1
  for (const fluxo of document.querySelectorAll('.fluxo')) {
    const itens = [...fluxo.children]; let coluna, limite, pagina, colunas
    const nova = () => { numero++
      pagina = document.createElement('section'); pagina.className = 'pagina'; pagina.style.cssText = fluxo.style.cssText
      pagina.innerHTML = `<h2 class="nivel-res">${fluxo.dataset.nivel}</h2><div class="colunas"><div class="coluna"></div><div class="coluna"></div></div><div class="rodape"><span>${texto}</span><span>${numero}</span></div>`
      fluxo.before(pagina); colunas = [...pagina.querySelectorAll('.coluna')]; coluna = colunas.shift()
      limite = pagina.querySelector('.rodape').getBoundingClientRect().top - 8 }
    nova()
    for (const item of itens) {
      coluna.append(item)
      if (item.getBoundingClientRect().bottom <= limite) continue
      if (coluna.children.length > 1) { if (colunas.length) coluna = colunas.shift(); else nova(); coluna.append(item) }
    }
    fluxo.remove()
  }
  return numero }"""

CONFERE = """() => [...document.querySelectorAll('.pagina')].flatMap((p, i) => {
  const erros = []
  const caixa = p.getBoundingClientRect()
  const rodape = p.querySelector('.rodape')?.getBoundingClientRect().top ?? caixa.bottom
  for (const e of p.querySelectorAll('.rodada, .solucao, .lista a, .niveis div')) {
    const c = e.getBoundingClientRect()
    if (c.bottom > rodape - 4) erros.push('passou do rodapé')
    if (e.scrollWidth > e.clientWidth + 1) erros.push('texto mais largo que o quadro')
  }
  for (const im of p.querySelectorAll('img')) if (!im.complete || !im.naturalWidth) erros.push('foto não abriu')
  return erros.length ? [[i + 1, p.id, [...new Set(erros)]]] : []
})"""


def imprimir(faixas, livros=('atividades', 'resolucoes')):
    ruim = 0
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel='chrome')
        for faixa in faixas:
            desenhar(navegador, faixa)
            recortar(faixa)
            saida = RAIZ / 'docs/aulas-interativas' / faixa / 'matematica-olimpica/materiais'
            for livro in livros:
                pagina = navegador.new_page(viewport={'width': 794, 'height': 1123})
                pagina.goto((CACHE / f'{faixa}-{livro}.html').as_uri())
                pagina.evaluate('document.fonts.ready')
                apertadas = pagina.evaluate(APERTA if livro == 'atividades' else PAGINA)
                erros = pagina.evaluate(CONFERE)
                for e in erros:
                    print(faixa, livro, e)
                ruim += len(erros)
                total = pagina.locator('.pagina').count()
                arquivo = saida / f'{livro}.pdf'
                pagina.pdf(path=str(arquivo), prefer_css_page_size=True, print_background=True, tagged=True, outline=True)
                pagina.close()
                print(faixa, livro, total, 'páginas', arquivo.stat().st_size // 1024, 'KB;', apertadas if livro == 'atividades' else 0, 'apertadas;', len(erros), 'com problema')
        navegador.close()
    return ruim


if __name__ == '__main__':
    sys.exit(1 if imprimir(sys.argv[1:] or FAIXAS) else 0)
