/**
 * Capas das partes do curso para pais "Tecnologia para aprender a vida toda" (1672×941), no molde
 * dos cursos Kids (`docs/operations/cursos-passo-a-passo.md`): a ilustração em cima; embaixo, o selo
 * "AULA N DE 8", o título da parte com a última palavra em amarelo e o cartão com o que a parte
 * propõe e "SEÇÃO N DE M".
 *
 * A ilustração é a versão larga da arte PROVISÓRIA (`arte-capas-das-aulas.jpg`, feita por
 * `gerar-arte-capa.ts`). Quando a ilustração definitiva existir, troque esse arquivo e rode de novo.
 *
 * O script lê os títulos dos manifestos, fotografa cada capa no Chromium e reprova texto que saia do
 * lugar (o título diminui sozinho até caber, mas nunca abaixo de 52 px).
 *
 * Uso: bun docs/aulas-interativas-tecnico/recursos/tecnologia-para-aprender-a-vida-toda/gerar-capas.ts
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

import { FONTE as baloo } from '../../../../packages/studio/src/official-extensions/gameUiFonts/baloo2'
import { FONTE as nunito } from '../../../../packages/studio/src/official-extensions/gameUiFonts/nunito'

const root = resolve(import.meta.dir, '../../../..')
const slug = 'tecnologia-para-aprender-a-vida-toda'
const pasta = resolve(root, 'docs/aulas-interativas/pais', slug)
const saida = resolve(pasta, 'capas-das-aulas')
mkdirSync(saida, { recursive: true })
const arte = `data:image/jpeg;base64,${readFileSync(resolve(import.meta.dir, 'arte-capas-das-aulas.jpg')).toString('base64')}`

/** Uma frase curta por parte, na ordem dos clipes de cada aula. */
const cartoes: string[][] = [
  [
    'Conheça o Júlio e a família do almoço de domingo.',
    'Entenda por que a tecnologia se aprende a vida toda.',
    'Descubra as cinco coisas de quem sabe usar de verdade.',
  ],
  [
    'Veja como a criança pequena aprende com o corpo.',
    'Use quatro perguntas para separar apoio de substituição.',
    'Mostre, na cozinha, como a tecnologia funciona por dentro.',
  ],
  [
    'Ajude o adolescente a pensar, sem ficar só na proibição.',
    'Investigue a notícia antes de compartilhar.',
    'Entenda quem escolhe o que aparece na tela.',
  ],
  [
    'Entenda, sem mistério, como a inteligência artificial responde.',
    'Use junto e confira as respostas, até rindo dos erros.',
    'Ajude seu filho a usar com honestidade e cuidado.',
  ],
  [
    'Descubra o que muda quando a criança passa a criar.',
    'Monte um projeto de família, do papel até a tela.',
  ],
  [
    'Continue aprendendo e mostre ao seu filho como se aprende.',
    'Proteja os avós dos golpes mais comuns.',
    'Ensine sem tomar o celular da mão.',
  ],
  [
    'Cuide do que a família guarda e do que mostra.',
    'Trate bem quem está do outro lado da tela.',
    'Escreva com a família o acordo digital.',
  ],
  [
    'Transforme o mapa da família num plano de ação.',
    'Leve para casa o compromisso de aprender junto.',
  ],
]

const escapar = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const css = `@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${nunito.base64});font-weight:400 800}
@font-face{font-family:Baloo;src:url(data:font/woff2;base64,${baloo.base64});font-weight:400 800}
*{box-sizing:border-box;margin:0}html,body,.capa{width:1672px;height:941px;overflow:hidden;background:#0f4c5c}.capa{position:relative}
.arte{position:absolute;inset:0;width:1672px;height:941px;object-fit:cover}
.fundo{position:absolute;inset:0;background:linear-gradient(180deg,transparent 0%,transparent 52%,rgba(15,76,92,.6) 62%,#0f4c5c 70%,#0a3742 100%)}
.selo{position:absolute;left:92px;top:591px;display:flex;align-items:center;height:52px;padding:0 25px;border-radius:26px;background:#ffd45e;color:#0f3440;font:800 23px Nunito;letter-spacing:.05em}
.titulo{position:absolute;left:92px;top:663px;width:730px;color:white;font:800 82px/.99 Baloo}.titulo b{color:#ffd45e}
.cartao{position:absolute;left:862px;top:610px;width:714px;height:282px;padding:38px 43px;background:rgba(8,46,56,.86);border-radius:24px;border:1px solid #ffffff22}
.cartao:before{content:'';position:absolute;left:0;top:40px;width:7px;height:110px;background:#ffd45e;border-radius:0 5px 5px 0}
.texto{font:800 33px/1.27 Nunito;color:white}.secao{position:absolute;bottom:37px;left:43px;font:800 23px Nunito;letter-spacing:.06em;color:#cdeeea}`

type Manifesto = {
  sections: { title: string; blockKeys: string[] }[]
  blocks: { key: string; plannedVideo?: string }[]
}

const browser = await chromium.launch()
let total = 0
try {
  const page = await browser.newPage({ viewport: { width: 1672, height: 941 } })
  for (let aula = 1; aula <= 8; aula++) {
    const doc = JSON.parse(
      readFileSync(resolve(pasta, `${slug}-aula-${aula}.manifesto.json`), 'utf8'),
    ) as Manifesto
    const comVideo = doc.sections.filter((s) =>
      s.blockKeys.some((k) => doc.blocks.find((b) => b.key === k)?.plannedVideo),
    )
    if (comVideo.length !== cartoes[aula - 1].length)
      throw new Error(
        `Aula ${aula}: ${comVideo.length} partes com vídeo e ${cartoes[aula - 1].length} frases`,
      )
    for (const [i, secao] of comVideo.entries()) {
      const palavras = secao.title.split(' ')
      const ultima = palavras.pop() ?? ''
      const titulo = `${escapar(palavras.join(' '))} <b>${escapar(ultima)}</b>`
      await page.setContent(
        `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>${css}</style><body><div class="capa"><img class="arte" src="${arte}"><div class="fundo"></div><div class="selo">AULA ${aula} DE 8</div><h1 class="titulo">${titulo}</h1><div class="cartao"><p class="texto">${escapar(cartoes[aula - 1][i])}</p><p class="secao">SEÇÃO ${i + 1} DE ${comVideo.length}</p></div></div></body></html>`,
      )
      await page.evaluate(() => document.fonts.ready)
      // Título longo: diminui a letra até caber acima da borda de baixo.
      const tamanho = await page.evaluate(() => {
        const h1 = document.querySelector('.titulo') as HTMLElement
        let px = 82
        while (h1.getBoundingClientRect().bottom > 905 && px > 52) {
          px -= 2
          h1.style.fontSize = `${px}px`
        }
        return px
      })
      const erros = await page.evaluate(() =>
        [...document.querySelectorAll('.titulo,.texto,.secao,.selo')]
          .filter((e) => {
            const r = e.getBoundingClientRect()
            return (
              r.right > 1640 || r.bottom > 930 || (e.classList.contains('texto') && r.bottom > 817)
            )
          })
          .map((e) => e.className),
      )
      const nome = `aula-${String(aula).padStart(2, '0')}-parte-${String(i + 1).padStart(2, '0')}.png`
      if (erros.length) throw new Error(`${nome}: texto fora do lugar (${erros.join(', ')})`)
      await page.screenshot({ path: resolve(saida, nome) })
      console.log(`${nome} (título em ${tamanho} px)`)
      total++
    }
  }
} finally {
  await browser.close()
}
console.log(`${total} capas em ${saida}`)
