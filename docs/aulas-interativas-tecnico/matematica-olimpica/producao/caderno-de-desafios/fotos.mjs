/**
 * Foto do desenho que abre cada rodada, para o Caderno de desafios (Construtor ao Realizador).
 * Precisa da bancada das bibliotecas no ar (`packages/community-kids/qa/bibliotecas/LEIA-ME.md`).
 *
 *   BANCADA=http://127.0.0.1:5311 node fotos.mjs construtor/matematica/basico           (o nível inteiro)
 *   BANCADA=http://127.0.0.1:5311 node fotos.mjs construtor/matematica/basico 5.1 7.3   (só essas)
 *   BANCADA=http://127.0.0.1:5311 node fotos.mjs construtor/matematica/basico 5.1:2     (com o 3º caso da rodada)
 *
 * Saem em `.cache/caderno-de-desafios/<faixa>/<nivel>-<jogo>-<rodada>.png` e não vão para o repositório.
 * Do Inventor em diante, rodada sem figura vai para `sem-figura/`: no papel ela fica só com a pergunta.
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../..')
const noPapel = JSON.parse(
  readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'no-papel.json'), 'utf8'),
)
const { entrar } = await import(
  new URL(`file:///${raiz.replaceAll('\\', '/')}/packages/community-kids/qa/bibliotecas/jogar.mjs`)
)
const [biblioteca, ...pedidos] = process.argv.slice(2)
const [faixa, , nivel] = biblioteca.split('/')
const pasta = resolve(raiz, '.cache/caderno-de-desafios', faixa)
mkdirSync(pasta, { recursive: true })
const s = await entrar({ largura: 1280, altura: 800, pasta })
let feitas = 0
const erros = []
const semFigura = []
try {
  const m = await s.mapa(biblioteca)
  /** O jogo roda dentro do quadro: `games` e `enter` são do escopo dele. */
  // biome-ignore lint/security/noGlobalEval: `const` de script não vira propriedade de `window`.
  const noJogo = (codigo) => m.tela.evaluate((c) => globalThis.eval(c), codigo)
  await m.tela.waitForFunction(() => {
    try {
      // biome-ignore lint/security/noGlobalEval: idem.
      return globalThis.eval('games.length > 0 && typeof enter === "function"')
    } catch {
      return false
    }
  })
  const total = await noJogo('games.length')
  const lista = pedidos.length
    ? pedidos.map((p) => p.split(/[.:]/).map(Number))
    : Array.from({ length: total }, (_, i) => [1, 2, 3].map((r) => [i + 1, r])).flat()
  for (const [jogo, rodada, posicao = 0] of lista) {
    const caso = `games[${jogo - 1}][${rodada}][${posicao}]`
    try {
      await noJogo(
        faixa === 'construtor'
          ? `enter(${jogo - 1}, ${rodada - 1}, ${posicao})`
          : `id = ${caso}; game = ${jogo - 1}; enter(${caso})`,
      )
      await m.pausa(350)
      const ref = `${faixa} ${nivel} ${jogo}.${rodada}`
      const opcoes = {
        todoDesenho: faixa === 'construtor' || noPapel.comDesenho.includes(ref),
        semBotoes: noPapel.semBotoes.includes(ref),
      }
      const achou = await m.tela.evaluate(({ todoDesenho, semBotoes }) => {
        const tamanho = (e) => e.getBoundingClientRect()
        document.querySelector('[data-foto]')?.removeAttribute('data-foto')
        const quadro = document.getElementById('board')
        let alvo = quadro?.querySelector('.viz') ?? quadro
        if (!alvo || tamanho(alvo).width < 40 || tamanho(alvo).height < 30) return ''
        // No papel não se toca: saem os botões que só comandam o brinquedo.
        const comando =
          /^([+−→↑←↓↶-]|.*[→↷]$|(Por pares|Em duas filas|De frente|De lado|De cima|Limpar|Furar)$|(Desfazer|Saltar|Voltar|Pôr|Tirar|Retirar|Separar|Girar|Dar|Trocar|Abrir|Fazer|Andar|Ande|Vire|Comece|Começar|Recomeçar|Encher|Mudar|Dobrar|Avançar|Usar|Cortar|Anotar|Passar|Espelhar|Guardar|Pintar|Ver|Mover|Levantar|Próxim[ao]|Somar|Achar|Medir|Malha|Anterior|Revelar|Fatorar)( |$))/
        for (const x of alvo.querySelectorAll('button'))
          if (semBotoes || comando.test(x.textContent.trim())) x.style.display = 'none'
          else if (x.ariaPressed === 'true') x.ariaPressed = 'false'
        // Nem os avisos do que a criança fez até agora, que no começo dizem "0" ou "toque".
        const aviso =
          /^(0 (g |de |no|na|em|nos|giro|peça|criança|jeito|caminho|grupo).*|.*: 0( cm)?$|Peças: \?|Começo: 1|Etapa 1|Pinos: 0.*|Posição 1|Toque.*|Um toque.*|Escolha .*|Chegue .*|Comece .*|Os caminhos que você.*|As formas que você.*|Cada salto aparece.*|A peça da direita ainda.*|A vírgula ainda.*|Falta no lado.*|Ponha mais peso.*|O robô está.*|Em cada parte.*|Casas livres.*|Até agora.*|Marcados.*|Quais pistas.*|Clar[ao]s: \d+|\d{1,2}h(\d\d)?|→|\d giros?)$/
        for (const x of alvo.querySelectorAll('*'))
          if (!x.children.length && aviso.test(x.textContent.trim())) x.style.visibility = 'hidden'
        // O aviso que divide a linha com outra coisa é um texto solto, sem elemento próprio.
        const textos = document.createTreeWalker(alvo, NodeFilter.SHOW_TEXT)
        for (let x = textos.nextNode(); x; x = textos.nextNode())
          if (aviso.test(x.data.trim())) x.data = ''
        let desenho = true
        if (!todoDesenho) {
          // Só vai para o papel o que é figura: gráfico, régua, balança, conjunto, forma.
          const figuras = [...alvo.querySelectorAll('svg, img, canvas')].filter(
            (e) => tamanho(e).width >= 90 && tamanho(e).height >= 34,
          )
          desenho = figuras.length > 0
          if (desenho) {
            alvo = figuras[0]
            while (!figuras.every((e) => alvo.contains(e))) alvo = alvo.parentElement
          }
        }
        alvo.dataset.foto = ''
        return desenho ? 'desenho' : 'texto'
      }, opcoes)
      if (!achou) throw Error('quadro vazio')
      // O que não tem figura fica à parte: o caderno usa só a pergunta, e a lista serve para conferir.
      const nome = `${nivel}-${jogo}-${rodada}.png`
      const lugares = [resolve(pasta, nome), resolve(pasta, 'sem-figura', nome)]
      for (const x of lugares) rmSync(x, { force: true })
      await m.tela.locator('[data-foto]').screenshot({ path: lugares[achou === 'desenho' ? 0 : 1] })
      if (achou === 'texto') semFigura.push(`${jogo}.${rodada}`)
      feitas++
    } catch (e) {
      erros.push(`${jogo}.${rodada} ${String(e).split('\n')[0].slice(0, 90)}`)
    }
  }
  console.log(
    biblioteca,
    feitas,
    'de',
    lista.length,
    'fotos;',
    semFigura.length,
    'sem figura',
    erros.length ? erros : '',
  )
} finally {
  await s.sair()
}
process.exit(erros.length ? 1 : 0)
