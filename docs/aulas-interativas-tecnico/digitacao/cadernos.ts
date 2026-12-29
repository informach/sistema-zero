/** Usa as peças do caderno visual, a marca e o Zappy do Kids. Rode depois de gerar.ts. */

import { readFileSync } from 'node:fs'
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
      pasta = join(AULAS_DA_FAIXA(f), 'digitacao/nativo')
    const zappy = arquivo(
      `packages/community-kids/public/zappy/${i % 2 ? 'happy' : 'celebrating'}.webp`,
    )
    const teclas = ['AEIOU', 'PARQUE', 'HORTA', 'SENSOR', 'CÓDIGO', 'SHOW', 'AGENDA'][i]!
    const cor = cores[i]
    const coresTeclas = ['#fbca38', '#57e3cc', '#ff92bb', '#ffcd41', '#7dcfff', '#60efd0']
    const arte = `<style>${fontes}
 body{margin:0;background:radial-gradient(ellipse at 50% 15%,#ffffff36,transparent 72%),${cor};font:800 65px "Baloo 2";color:#1c2453}
 main{position:relative;display:grid;height:720px;place-items:center;overflow:hidden}
 img{position:absolute;height:454px;top:15px;filter:drop-shadow(0 16px 6px #23105325)}
 .teclas{display:flex;gap:10px;position:absolute;top:430px;transform:rotate(-4deg)}
 b,em{box-shadow:inset 0 4px 1px #fff9,0 9px #dde4ff,0 16px #26246462;border:4px solid #fff;border-radius:24px;width:105px;height:100px;display:grid;place-items:center;line-height:1;font-style:normal}
 em{position:absolute;color:#363360;font-size:52px;width:84px;height:78px;background:white}
 i{position:absolute;color:#ffdb4e;font-size:50px;font-style:normal}
 </style><main>
 ${['F', 'J', 'Ç', '?'].map((k, j) => `<em style="left:${[265, 854, 68, 1048][j]}px;top:${[112, 83, 344, 380][j]}px;transform:rotate(${j % 2 ? 14 : -15}deg)">${k}</em>`).join('')}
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
 <img src="data:image/webp;base64,${zappy}" alt="Zappy"><div class="teclas">${[...teclas].map((k, j) => `<b style="background:${coresTeclas[j]}">${k}</b>`).join('')}</div></main>`
    await pagina.setContent(arte)
    await pagina.evaluate(() => document.fonts.ready)
    const capa = await pagina.screenshot({
      type: 'jpeg',
      quality: 92,
      path: join(pasta, 'capa.jpg'),
    })
    const cena = `data:image/jpeg;base64,${capa.toString('base64')}`
    const titulo = `Digitação · ${curso.nome}`
    const fim = libraryLearnerName(`digitacao-${f}-desafio-final`)!
    const folhas = [
      capaHtml({
        tema: 'capa--digitacao',
        arte: cena,
        iconeSelo: 'livro',
        linha1: 'Digitação',
        linha2: curso.nome,
        frase:
          f === 'faisca'
            ? 'Vamos brincar de achar as teclas?'
            : 'Pratique com o teclado físico ou na tela.',
        fraseBaixo: fim.title,
      }),
    ]
    for (const [j, [nome, ...aulas]] of curso.modulos.entries()) {
      const nivel = ['basico', 'intermediario', 'avancado'][j]
      const biblioteca = libraryLearnerName(`digitacao-${f}-${nivel}`)!
      for (const [indice, aula] of aulas.entries()) {
        const numero = j * 3 + indice + 1
        await pagina.setContent(`<!doctype html><html lang="pt-BR"><style>${fontes}
          body{margin:0;background:${cor};color:white;font:800 38px Nunito}
          main{display:grid;align-content:center;gap:26px;height:720px;width:455px;padding-left:60px}
          h1{font:800 60px/1.03 "Baloo 2";margin:0;text-wrap:balance}
          img{position:absolute;right:5px;top:108px;width:450px;height:500px;object-fit:contain}
          strong{display:block;width:fit-content;background:white;color:#1c2453;border-radius:28px;box-shadow:0 10px #dde4ff;padding:10px 28px;font:800 44px "Baloo 2";overflow-wrap:anywhere;max-width:395px}
          </style><main><div>Digitação · Aula ${numero}</div>
          <h1>${escapar(aula.titulo)}</h1><strong>${escapar(f === 'faisca' ? aula.treino[0].toUpperCase() : aula.treino[0])}</strong>
          <img alt="Zappy" src="data:image/webp;base64,${zappy}"></main></html>`)
        await pagina.evaluate(() => document.fonts.ready)
        await pagina.screenshot({
          scale: 'css',
          path: join(pasta, 'capas-das-aulas', `aula-0${numero}-parte-01.png`),
        })
      }
      const dicas = [
        'No bloco Faça você, toque em Dica para ver a próxima tecla.',
        'Trocou a tecla? O Zappy mostra a certa. Continue no seu ritmo.',
        'A última letra certa já confere. Depois, toque em Próxima rodada.',
      ]
      const corpo = aulas
        .map(
          (a, k) =>
            passo(j * 3 + k + 1, a.titulo, escapar(a.dica)) +
            `<div class="amostras">${a.treino.map((x) => `<span>${escapar(f === 'faisca' ? x.toUpperCase() : x)}</span>`).join('')}</div>`,
        )
        .join('')
      folhas.push(`<section class="page tema-${['verde', 'azul', 'roxo'][j]}"><div class="inner">${cabecalho({ cena, alt: 'Zappy no teclado', kicker: `Módulo ${j + 1} de 3`, titulo: nome, resumo: dicas[j]! })}
      <div class="content">${corpo}${caixa({ tom: 'verde', icone: 'toque', titulo: biblioteca.title, html: biblioteca.invitation })}
      ${j === 2 ? caixa({ tom: 'amarelo', icone: 'brilho', titulo: `Desafio final · ${fim.title}`, html: fim.invitation }) : ''}</div></div>${rodape(titulo, String(j + 2))}</section>`)
    }
    await pagina.setContent(`<!doctype html><html lang="pt-BR"><title>${titulo}</title><style>${cssDoCaderno(fontes)}
  :root{--tinta:#1a2450;--texto:#36435e;--fundo:#fffaf0;--caminho:#5533bb}
  .capa--digitacao{--capa-painel:${cor};--capa-amarelo:#ffdb4c;--capa-frase:#fff;--selo-fundo:#272252;--selo-altura:62px;--selo-largura:420px;--selo-topo:606px;--selo-letra:21px;--titulo-topo:690px}
  .cabecalho-cena{position:relative}.cabecalho-cena img{position:absolute;inset:0}
  .passo p,.cartao p{font-size:13pt;line-height:1.45}.passo h3{font-size:17pt}.content{gap:4.5mm}.amostras{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px 58px}
  .amostras span{font-size:17px;font-weight:800;color:var(--destaque);background:var(--destaque-claro);padding:5px 13px;border-radius:10px;white-space:pre}
  </style>${folhas.join('')}</html>`)
    await pagina.evaluate(() => document.fonts.ready)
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
