/**
 * Texto e foto de cada rodada de uma biblioteca:
 *   node qa/bibliotecas/capturar.mjs <pasta> <biblioteca> [<biblioteca>…]
 * Grava `<pasta>/<biblioteca>/telas.md` e `fotos/*.jpg` (nome `jJJ-rR` ou `jJJ-rR-cNNN`).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entrar } from './jogar.mjs'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..')
const [pasta, ...nomes] = process.argv.slice(2)
const dois = (n) => String(n).padStart(2, '0')
const foto = { type: 'jpeg', quality: 72 }
const limpar = (t) =>
  t
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim()

for (const nome of nomes) {
  const [faixa, materia, nivel] = nome.split('/')
  const saida = join(pasta, nome.replaceAll('/', '-'))
  mkdirSync(join(saida, 'fotos'), { recursive: true })
  const s = await entrar({ largura: 1000, altura: 650 })
  const linhas = [`# ${nome}`]
  const guardar = async (j, id, titulo) => {
    await j.page.screenshot({ path: join(saida, 'fotos', `${id}.jpg`), ...foto })
    linhas.push(`\n## ${id} · ${titulo}`, limpar(await j.texto()))
  }
  try {
    const b = (await s.lista()).find((each) => each.nome === nome)
    if (!b) throw Error(`Biblioteca desconhecida: ${nome}`)
    const nivelDoMapa = ['basico', 'intermediario', 'avancado'].includes(nivel)
    if (nivelDoMapa) await guardar(await s.mapa(nome), 'mapa', 'Mapa')
    if (materia === 'matematica' && nivelDoMapa && !['faisca', 'explorador'].includes(faixa)) {
      const { jogos } = JSON.parse(
        readFileSync(
          join(
            raiz,
            `docs/aulas-interativas/${faixa}/bibliotecas/matematica-olimpica/mapa-${nivel}.json`,
          ),
          'utf8',
        ),
      )
      const j = await s.mapa(nome)
      for (const g of jogos)
        for (const [r, casos] of g.rodadas.entries())
          for (const [v, { caso, chave }] of casos.entries()) {
            // biome-ignore-start lint/security/noGlobalEval: o jogo guarda `enter` no escopo do script.
            await j.tela.evaluate(
              ([construtor, g, r, v, caso]) =>
                construtor
                  ? globalThis.eval(`enter(${g},${r},${v})`)
                  : globalThis.eval(`game=${g};enter(${caso})`),
              [faixa === 'construtor', g.numero - 1, r, v, caso],
            )
            // biome-ignore-end lint/security/noGlobalEval: fim do trecho.
            await j.pausa(120)
            await guardar(
              j,
              `j${dois(g.numero)}-r${r + 1}-c${String(caso).padStart(3, '0')}`,
              `${g.titulo} (${chave})`,
            )
          }
    } else
      for (const [i, a] of b.atividades.entries()) {
        for (let r = 1; r <= a.rodadas; r++) {
          const id = `j${dois(i + 1)}-r${r}`
          // Uma segunda chance: com a máquina cheia, a primeira às vezes estoura o tempo.
          for (let vez = 1; vez <= 2; vez++)
            try {
              const j = await s.jogo(nome, i + 1, r)
              if (materia === 'computacao' && nivelDoMapa) {
                const parada = j.tela.getByRole('button', { name: a.title }).last()
                await parada.click()
                await j.pausa(450)
                const vamos = j.tela.getByRole('button', {
                  name: /^(Vamos|Continuar o jogo|Começar o jogo|Jogar)/,
                })
                if (await vamos.count()) {
                  if (r === 1) await guardar(j, `${id}-abertura`, `${a.title} · abertura`)
                  await vamos.first().click()
                  await j.pausa(450)
                }
              }
              await guardar(j, id, `${a.title} · rodada ${r}`)
              break
            } catch (causa) {
              if (vez === 2)
                linhas.push(`\n## ${id} · NÃO ABRIU: ${String(causa).split('\n')[0].slice(0, 200)}`)
            }
        }
      }
  } catch (causa) {
    linhas.push(`\nFALHOU: ${String(causa).slice(0, 400)}`)
  } finally {
    if (s.erros.length) linhas.push('\n## Erros da página', ...new Set(s.erros))
    writeFileSync(join(saida, 'telas.md'), `${linhas.join('\n')}\n`)
    await s.sair()
  }
  const falhas = linhas.filter((l) => /NÃO ABRIU|FALHOU/.test(l)).length
  console.log(
    nome,
    linhas.filter((l) => l.startsWith('\n## j')).length,
    'telas',
    falhas ? `${falhas} FALHAS` : 'ok',
  )
}
