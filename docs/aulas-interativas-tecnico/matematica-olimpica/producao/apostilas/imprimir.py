"""Confere cada página da apostila, imprime o PDF e fotografa os desenhos para o Word.

Rode depois do gerar.ts: `python imprimir.py explorador familia professores`. Com problema em alguma
página, nada é gravado e o programa sai com erro.

Para olhar um trecho: `python imprimir.py --olhar construtor-9-16` confere as páginas e fotografa cada
aula (as duas páginas lado a lado) em `.cache/apostilas/construtor-9-16-fotos/`.
"""
import json
import sys
from io import BytesIO
from pathlib import Path

import pymupdf
from PIL import Image
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
RAIZ = Path(__file__).resolve().parents[5]
CACHE = RAIZ / '.cache/apostilas'

# Texto que passou do rodapé ou da caixa dele, desenho encolhido demais, texto sobre texto e foto que não abriu.
CONFERE = """() => { const r = []
  document.querySelectorAll('.pagina').forEach((p, i) => { const n = i + 1, erro = (x) => r.push('página ' + n + ': ' + x)
    const rodape = p.querySelector('.rodape')
    if (rodape) { const lim = rodape.getBoundingClientRect().top
      for (const e of p.children) if (e !== rodape && e.getBoundingClientRect().bottom > lim + 1) erro('passa do rodapé: ' + e.className) }
    p.querySelectorAll('.parte,.questao,.vez,.q,.semana,.engano,.respostas,.preencha>*,.modulos,.passos div').forEach((e) => {
      if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) erro('não coube: ' + e.className + ' ' + e.textContent.slice(0, 40)) })
    p.querySelectorAll('.fig,.dfig').forEach((f) => { const s = f.querySelector('svg'), v = s.viewBox.baseVal, w = s.getBoundingClientRect()
      const e = Math.min(w.width / v.width, w.height / v.height) / (w.width / Math.max(v.width, 600))
      if (e < 0.75) erro('desenho pequeno (' + e.toFixed(2) + '): ' + s.getAttribute('aria-label').slice(0, 60))
      const ts = [...s.querySelectorAll('text')].map((t) => [t.textContent, t.getBoundingClientRect()])
      for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { const a = ts[i][1], b = ts[j][1]
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (x > 1 && y > a.height * 0.35) erro('texto sobre texto: "' + ts[i][0] + '" e "' + ts[j][0] + '"') } })
    p.querySelectorAll('img').forEach((im) => { if (!im.naturalWidth) erro('foto não abriu') }) })
  return r }"""

# Para a foto, cada desenho fica do tamanho que ele pede, sem a caixa arredondada em volta.
SOLTA = """.pagina{contain:none!important;height:auto!important;overflow:visible!important;display:block!important}.parte,.engano,.vez,.questao,.q{display:block!important}
.fig,.dfig{height:var(--h)!important;max-height:none!important;border-radius:0!important;margin:4mm 0!important}.fig{width:174mm!important}.dfig{width:171mm!important;background:#fff}"""


def abrir(navegador, nome, **o):
    pagina = navegador.new_page(viewport={'width': 794, 'height': 1123}, **o)
    pagina.goto((CACHE / f'{nome}.html').as_uri())
    pagina.wait_for_selector('body[data-pronto]')
    pagina.wait_for_timeout(300)
    return pagina


def fotografar(navegador, nome):
    pasta = CACHE / f'{nome}-desenhos'
    pasta.mkdir(exist_ok=True)
    for velha in pasta.glob('*.png'):
        velha.unlink()
    pagina = abrir(navegador, nome, device_scale_factor=2.4)
    pagina.add_style_tag(content=SOLTA)
    medidas = {}
    for f in pagina.locator('[data-f]').all():
        n = f.get_attribute('data-f')
        im = Image.open(BytesIO(f.screenshot())).convert('RGB')
        medidas[n] = [round(im.width / 2.4 / 96 * 2.54, 2), round(im.height / 2.4 / 96 * 2.54, 2), f.locator('svg').get_attribute('aria-label')]
        im.quantize(128, dither=Image.Dither.NONE).save(pasta / f'{n}.png', optimize=True)
    for f in pagina.locator('.fala').all():
        # Um rosto de cada personagem, com o nome do arquivo dele.
        quem = Path(f.locator('img').get_attribute('src')).stem
        if not (pasta / f'{quem}.png').exists():
            f.locator('.cara').screenshot(path=str(pasta / f'{quem}.png'))
    pagina.locator('.dupla img').screenshot(path=str(pasta / 'quem.png'))
    (pasta / 'medidas.json').write_text(json.dumps(medidas, ensure_ascii=False), 'utf8')
    pagina.close()
    return len(medidas)


def encosta(pdf):
    """O PDF quebra algumas linhas de outro jeito que a tela: aqui se confere o papel, letra por letra."""
    erros = []
    for n, pagina in enumerate(pdf, 1):
        letras = []  # a faixa do meio de cada pedaço de texto, da linha de base até perto do alto das minúsculas
        for bloco in pagina.get_text('dict')['blocks']:
            for linha in bloco.get('lines', []):
                for s in linha['spans']:
                    if s['text'].strip():
                        letras.append((s['bbox'][0], s['origin'][1] - s['size'] * 0.5, s['bbox'][2], s['origin'][1], s['text'].strip()))
        desenhos = [(d['rect'], d.get('fill') is not None and (d.get('fill_opacity') or 0) > 0.99) for d in pagina.get_drawings()]
        riscos = [(k, r) for k, (r, _) in enumerate(desenhos) if r.height < 1.6 and r.width > 120]
        for i, a in enumerate(letras):
            for b in letras[i + 1 :]:
                if min(a[2], b[2]) - max(a[0], b[0]) > 1.5 and min(a[3], b[3]) - max(a[1], b[1]) > 1:
                    erros.append(f'página {n}: texto sobre texto no PDF: "{a[4][:40]}" e "{b[4][:40]}"')
            for k, r in riscos:
                # A linha que passa por trás de um quadro cheio não aparece atrás do texto dele.
                coberta = any(cheio and q.x0 <= a[0] and q.x1 >= a[2] and q.y0 <= r.y0 <= q.y1 for q, cheio in desenhos[k + 1 :])
                if not coberta and min(a[2], r.x1) - max(a[0], r.x0) > 1.5 and a[1] - 1 < r.y0 < a[3]:
                    erros.append(f'página {n}: linha sobre o texto no PDF: "{a[4][:40]}"')
    return erros


def olhar(nomes):
    ruim = 0
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel='chrome')
        for nome in nomes:
            pagina = abrir(navegador, nome, device_scale_factor=1.35)
            erros = pagina.evaluate(CONFERE)
            folhas = pagina.pdf(prefer_css_page_size=True, print_background=True)
            erros += encosta(pymupdf.open(stream=folhas, filetype='pdf'))
            for e in erros:
                print(nome, e)
            ruim += len(erros)
            pasta = CACHE / f'{nome}-fotos'
            pasta.mkdir(exist_ok=True)
            for velha in pasta.glob('*.png'):
                velha.unlink()
            fotos = [Image.open(BytesIO(f.screenshot())).convert('RGB') for f in pagina.locator('.pagina').all()]
            for i in range(0, len(fotos), 2):
                par = fotos[i : i + 2]
                folha = Image.new('RGB', (sum(f.width for f in par) + 16 * (len(par) - 1), par[0].height), '#8893a8')
                x = 0
                for f in par:
                    folha.paste(f, (x, 0))
                    x += f.width + 16
                folha.save(pasta / f'{i // 2 + 1:02}.png')
            print(nome, len(fotos), 'páginas em', pasta.relative_to(RAIZ).as_posix(), '·', len(erros), 'problemas')
            pagina.close()
        navegador.close()
    return ruim


def main(nomes):
    ruim = 0
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel='chrome')
        for nome in nomes:
            livro = json.loads((CACHE / f'{nome}.json').read_text('utf8'))
            pagina = abrir(navegador, nome)
            erros = pagina.evaluate(CONFERE)
            for e in erros:
                print(nome, e)
            ruim += len(erros)
            if erros:
                pagina.close()
                continue
            saida = RAIZ / livro['pasta'] / 'apostila.pdf'
            prova = pagina.pdf(prefer_css_page_size=True, print_background=True, tagged=True, outline=True)
            pagina.close()
            pdf = pymupdf.open(stream=prova, filetype='pdf')
            erros = encosta(pdf)
            for e in erros:
                print(nome, e)
            if len(pdf) != livro['paginas']:
                erros.append('páginas')
                print(f'{nome}: o PDF saiu com {len(pdf)} páginas, e eram {livro["paginas"]}')
            ruim += len(erros)
            if erros:
                continue
            saida.write_bytes(prova)
            capa = pdf[0].get_pixmap(dpi=110)
            Image.frombytes('RGB', (capa.width, capa.height), capa.samples).quantize(200).save(saida.with_name('apostila-capa.png'), optimize=True)
            print(nome, len(pdf), 'páginas,', saida.stat().st_size // 1024, 'KB;', fotografar(navegador, nome), 'desenhos; 0 problemas')
        navegador.close()
    return ruim


if __name__ == '__main__':
    pedido = sys.argv[1:]
    if pedido[:1] == ['--olhar']:
        sys.exit(1 if olhar(pedido[1:]) else 0)
    if not pedido:
        sys.exit('Diga quais: por exemplo, explorador familia professores.')
    sys.exit(1 if main(pedido) else 0)
