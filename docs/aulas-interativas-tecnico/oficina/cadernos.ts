/** Usa as peças do caderno visual, a marca e o Zappy do Kids. Rode depois de gerar.ts. */

import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { libraryLearnerName } from '../../../packages/core/src/activity-library/learner-names'
import { AULAS_DA_FAIXA, FAIXAS, RAIZ } from '../computador/bibliotecas'
import {
  cabecalho,
  caixa,
  capaHtml,
  cssDoCaderno,
  passo,
  rodape,
} from '../recursos/caderno-visual/visual'
import { cursos } from './conteudo'

const { chromium } = createRequire(join(RAIZ, 'packages/community-kids/package.json'))(
  '@playwright/test',
)
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM })
const arquivo = (caminho: string) => readFileSync(join(RAIZ, caminho)).toString('base64')
const fontes = ['Nunito', 'Baloo2']
  .map(
    (nome) =>
      `@font-face{font-family:"${nome.replace('2', ' 2')}";src:url(data:font/woff2;base64,${arquivo(`docs/aulas-interativas-tecnico/matematica-olimpica/assets/fontes/${nome}.woff2`)});font-weight:200 1000}`,
  )
  .join('')
const cores = ['#7b42df', '#0a8e99', '#176dd2', '#6137c2', '#126599', '#603abe', '#146677']
const escapar = (texto: string) =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
try {
  const pagina = await navegador.newPage({
    viewport: { width: 1200, height: 720 },
    deviceScaleFactor: 1.5,
  })
  for (const [i, f] of FAIXAS.entries()) {
    const curso = cursos[f],
      pasta = join(AULAS_DA_FAIXA(f), 'empreendedorismo/nativo')
    const zappy = arquivo(
      `packages/community-kids/public/zappy/${i % 2 ? 'happy' : 'celebrating'}.webp`,
    )
    mkdirSync(join(pasta, 'capas-das-aulas'), { recursive: true })
    const projeto = [
      'Feirinha',
      'Quitanda',
      'Limonada',
      'Protótipos',
      'Gráfica',
      'Copo Circular',
      'Propostas',
    ][i]!
    const cor = cores[i]
    const lampada =
      '<svg viewBox="0 0 100 100" fill="#ffd037" stroke="#1c2453" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M38 72v-6a27 27 0 1 1 24 0v6Z"/><path d="M37 81h26M43 91h14M50 4V1M12 40H5M88 40h7M18 13l5 5m59-5-5 5M50 71V51l-9-9m9 9 9-9" fill="none"/></svg>'
    const arte = `<style>${fontes}
 body{margin:0;background:radial-gradient(ellipse at 50% 15%,#ffffff36,transparent 72%),${cor};font:800 65px "Baloo 2";color:#1c2453}
 main{position:relative;display:grid;height:720px;place-items:center;overflow:hidden}
 img{position:absolute;height:475px;top:30px;filter:drop-shadow(0 16px 6px #23105325)}
 .placa{display:flex;align-items:center;gap:20px;position:absolute;top:436px;transform:rotate(-3deg);background:white;font-size:84px;line-height:1.25;border-radius:34px;box-shadow:0 12px #dddffd,0 22px #19145342;padding:14px 48px 12px 28px}
 svg{width:110px;height:110px}
 i{position:absolute;color:#ffdb4e;font-size:64px;font-style:normal}
 </style><main>
 ${[
   [118, 128],
   [930, 248],
   [826, 334],
   [290, 280],
   [115, 520],
   [912, 526],
   [780, 37],
 ]
   .map(([x, y]) => `<i style="left:${x}px;top:${y}px">✦</i>`)
   .join('')}
 <img src="data:image/webp;base64,${zappy}" alt="Zappy"><div class="placa">${lampada}${projeto}</div></main>`
    await pagina.setContent(arte)
    await pagina.evaluate(() => document.fonts.ready)
    const capa = await pagina.screenshot({
      type: 'jpeg',
      quality: 92,
      path: join(pasta, 'capa.jpg'),
    })
    const cena = `data:image/jpeg;base64,${capa.toString('base64')}`
    const titulo = `Empreendedorismo · ${curso.nome}`
    const fim = libraryLearnerName(`empreendedorismo-${f}-desafio-final`)!
    const folhas = [
      capaHtml({
        tema: 'capa--empreendedorismo',
        arte: cena,
        iconeSelo: 'livro',
        linha1: 'Empreendedorismo',
        linha2: curso.nome,
        frase: f === 'faisca' ? 'Vamos cuidar da feira?' : 'Crie e teste na Oficina de Ideias.',
        fraseBaixo: fim.title,
      }),
    ]
    for (const [j, [nome, ...aulas]] of curso.modulos.entries()) {
      const nivel = ['basico', 'intermediario', 'avancado'][j]
      const biblioteca = libraryLearnerName(`empreendedorismo-${f}-${nivel}`)!
      for (const [indice, aula] of aulas.entries()) {
        const numero = j * 3 + indice + 1
        await pagina.setContent(`<!doctype html><html lang="pt-BR"><style>${fontes}
          body{margin:0;background:${cor};color:white;font:800 27px Nunito}
          main{display:grid;align-content:center;gap:26px;height:720px;width:532px;padding-left:52px}
          h1{font:800 51px/1.03 "Baloo 2";margin:0;text-wrap:balance}
          img{position:absolute;right:5px;top:108px;width:450px;height:500px;object-fit:contain}
          strong{display:block;width:fit-content;background:white;color:#1c2453;border-radius:28px;box-shadow:0 10px #dde4ff;padding:10px 28px;font:800 33px "Baloo 2";overflow-wrap:anywhere;max-width:395px}
          </style><main><div>Empreendedorismo · Aula ${numero}</div>
          <h1>${escapar(aula.titulo)}</h1><strong>${escapar(projeto)}</strong>
          <img alt="Zappy" src="data:image/webp;base64,${zappy}"></main></html>`)
        await pagina.evaluate(() => document.fonts.ready)
        await pagina.screenshot({
          scale: 'css',
          path: join(pasta, 'capas-das-aulas', `aula-0${numero}-parte-01.png`),
        })
      }
      const dicas = [
        'Abra a Oficina de Ideias no bloco Faça você.',
        'Escolha e toque em Conferir. Se precisar, use a Dica e tente de novo.',
        'Acertou? Toque em Próxima rodada. Você também pode fazer de novo.',
      ]
      const corpo = aulas
        .map(
          (a, k) =>
            passo(j * 3 + k + 1, a.titulo, escapar(a.dica)) +
            '<p class="meta">' +
            escapar(a.objetivo) +
            '</p>',
        )
        .join('')
      folhas.push(`<section class="page tema-${['verde', 'azul', 'roxo'][j]}"><div class="inner">${cabecalho({ cena, alt: 'Zappy na Oficina de Ideias', kicker: `Módulo ${j + 1} de 3`, titulo: nome, resumo: dicas[j]! })}
      <div class="content">${corpo}${caixa({ tom: 'verde', icone: 'toque', titulo: biblioteca.title, html: biblioteca.invitation })}
      ${j === 2 ? caixa({ tom: 'amarelo', icone: 'brilho', titulo: `Desafio final · ${fim.title}`, html: fim.invitation }) : ''}</div></div>${rodape(titulo, String(j + 2))}</section>`)
    }
    await pagina.setContent(`<!doctype html><html lang="pt-BR"><title>${titulo}</title><style>${cssDoCaderno(fontes)}
  :root{--tinta:#1a2450;--texto:#36435e;--fundo:#fffaf0;--caminho:#5533bb}
  .capa--empreendedorismo{--capa-painel:${cor};--capa-amarelo:#ffdb4c;--capa-frase:#fff;--selo-fundo:#272252;--selo-altura:62px;--selo-largura:480px;--selo-topo:606px;--selo-letra:21px;--titulo-topo:690px}
  .capa-titulo span{font-size:69px;margin:10px 0 14px}.capa-titulo em{font-size:78px}
  .cabecalho-cena{position:relative}.cabecalho-cena img{position:absolute;inset:0}
  .passo p,.cartao p{font-size:12.5pt;line-height:1.45}.passo h3{font-size:17pt}.content{gap:4.5mm}.meta{font:800 14px Nunito;color:var(--destaque);padding-left:64px;margin:-10px 0 8px}  </style>${folhas.join('')}</html>`)
    await pagina.evaluate(() => document.fonts.ready)
    if (await pagina.locator('.capa-titulo span').evaluate((el) => el.scrollWidth > el.clientWidth))
      throw Error('Título cortado em ' + f)
    const cortes = await pagina.evaluate(() =>
      Array.from(document.querySelectorAll('.content'), (el) =>
        Math.ceil(
          el.getBoundingClientRect().bottom -
            el.closest('section')!.querySelector('.page-no')!.getBoundingClientRect().top,
        ),
      ),
    )
    if (Math.max(...cortes) > -8) throw Error(`${f}: ${cortes}`)
    await pagina.pdf({
      path: join(pasta, 'passo-a-passo-do-projeto.pdf'),
      printBackground: true,
      preferCSSPageSize: true,
    })
  }
} finally {
  await navegador.close()
}
