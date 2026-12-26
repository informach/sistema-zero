import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import {
  abrirRodada,
  abrirTela,
  FAIXAS,
  NIVEIS,
  sairDoJogo,
  type Tela,
} from './support/computacao-tela'

// A pergunta não sai da tela, o recado vem embaixo dela, o botão da ação responde o que falta e a
// voz lê a pergunta e o recado. Vale para toda rodada das sete faixas.
const vozDe = (t: Tela) => t.botao('listen') ?? t.botao('hear')
const parar = (t: Tela) => /Parar/.test(`${vozDe(t)?.textContent} ${vozDe(t)?.ariaLabel}`)
/** Um nome que faltou aparece como "undefined" no que a criança lê ou no que o leitor de tela diz. */
const semNome = (t: Tela) => {
  const main = t.page.querySelector('main')
  const rotulos = [...(main?.querySelectorAll('[aria-label]') ?? [])].map((e) =>
    e.getAttribute('aria-label'),
  )
  return /\bundefined\b|\bNaN\b|\[object /.test([main?.textContent, ...rotulos].join(' | '))
}
const zona = '.arena,.playground,.stage,.board,.scene,.inner'
const comando = (b: HTMLElement) => b.dataset.go ?? b.dataset.action ?? ''
const fora =
  /^(lab|inspect|adult|journal|map|exit|fonte|hint|exemplo|reset|listen|repeat|check|hear|play|playVoice|compose|headline|review|download)\b/

for (const nivel of NIVEIS)
  test(`faisca ${nivel}: toda figura do "Veja como joga" tem nome`, async () => {
    const t = abrirTela('faisca', nivel, {})
    for (let g = 0; g < t.roteiro.games.length; g++) {
      if (t.naMoldura) t.responder({ type: 'jogar', jogo: g })
      else t.botao(`open:${g}`)?.click()
      await t.esperar()
      const figuras = (
        t.page.querySelector('.demo .opcoes') ?? t.page.querySelector('.intro .roundList')
      )?.children[0]?.textContent
      expect({ jogo: g + 1, figuras: !!figuras, semNome: semNome(t) }).toEqual({
        jogo: g + 1,
        figuras: true,
        semNome: false,
      })
      t.botao('map')?.click()
      await t.esperar()
    }
  }, 30_000)

for (const faixa of FAIXAS)
  for (const nivel of NIVEIS)
    test(`${faixa} ${nivel}: a pergunta fica, o botão responde e a voz lê o recado`, async () => {
      const defeitos: string[] = []
      for (const r of [0, 1, 2]) {
        const t = abrirTela(faixa, nivel, { stars: r })
        for (let g = 0; g < t.roteiro.games.length; g++) {
          const onde = `${g + 1}.${r + 1} `
          const defeito = (texto: string) => defeitos.push(onde + texto)
          await abrirRodada(t, faixa, g)
          const pergunta = t.pergunta()
          if (!pergunta) defeito('sem pergunta no balão')
          const conferir = (passo: string) => {
            if (semNome(t)) defeito('texto sem nome (undefined): ' + passo)
            if (!t.pergunta().includes(pergunta)) defeito('a pergunta sumiu: ' + passo)
          }
          const ouvir = () => {
            if (parar(t)) vozDe(t)?.click()
            const antes = t.enviadas.length
            vozDe(t)?.click()
            const lido = t.enviadas.slice(antes).find((m) => m.type === 'narrate')?.texts ?? []
            const recado = t.recado().texto
            // O pai pula o que não é texto do jogo (os números de uma tabela). A pergunta e o recado, não.
            const diz = lido.filter((x) => t.falas.has(x))
            if (!diz.some((x) => pergunta.includes(x))) defeito('a voz não leu a pergunta')
            if (recado && !diz.some((x) => recado.includes(x.replace(/[.!?…]$/, ''))))
              defeito('a voz não leu o recado: ' + recado)
            vozDe(t)?.click()
          }
          const apertar = async () => {
            const b = t.botao('check')
            if (!b) return
            if (b.disabled) return void defeito('botão desligado: ' + b.textContent)
            b.click()
            await t.esperar()
            conferir('botão')
            if (!t.recado().texto && !t.enviadas.some((m) => m.type === 'submit'))
              defeito('o botão não respondeu')
          }
          const salvou = () => t.enviadas.some((m) => m.type === 'submit' && m.game === g)
          await apertar()
          if (salvou()) defeito('a rodada abre resolvida')

          const dica = t.botao('hint')
          if (!/^Dica$/.test(dica?.textContent?.trim() ?? '')) defeito('o botão não se chama Dica')
          dica?.click()
          await t.esperar()
          conferir('dica')
          if (t.recado().tipo !== 'dica') defeito('dica sem marca')
          ouvir()
          if (faixa !== 'faisca') {
            t.botao('exemplo')?.click()
            await t.esperar()
            conferir('exemplo')
            if (!/^Exemplo: /.test(t.recado().texto)) defeito('sem exemplo')
            ouvir()
          }
          // Mexe em tudo o que é da rodada e confere a cada passo, até acertar sem querer.
          for (let n = 0; n < 7 && !salvou(); n++) {
            const pecas = [
              ...t.page.querySelectorAll<HTMLButtonElement>('main button:not([disabled])'),
            ].filter((b) => b.closest(zona) && !fora.test(comando(b)))
            pecas[(n * 5 + g) % pecas.length]?.click()
            await t.esperar()
            // Um painel de apoio (o laboratório, as válvulas) não faz parte da resposta.
            t.page.querySelector<HTMLButtonElement>('dialog[open] [data-go="close"]')?.click()
            conferir('peça')
            if (salvou()) break
            await apertar()
            if (salvou()) break
            const { texto: primeiro, tipo } = t.recado()
            if (tipo && !['dica', 'quase', 'certa'].includes(tipo)) defeito('marca ' + tipo)
            if (tipo === 'quase') {
              ouvir()
              await apertar()
              if (t.botao('check') && !salvou() && t.recado().texto === primeiro)
                defeito('o segundo erro repetiu: ' + primeiro)
            }
          }
          // A estrela pedida fica sem resposta: o mapa abre a próxima atividade do mesmo jeito.
          const envio = t.enviadas.filter((m) => m.type === 'submit' && m.game === g).at(-1)
          if (envio) {
            t.responder({ game: g, round: envio.round, saved: true })
            await t.esperar()
            conferir('acerto')
            if (t.recado().tipo !== 'certa') defeito('acerto sem marca')
          }
          await sairDoJogo(t)
        }
      }
      expect([...new Set(defeitos)]).toEqual([])
    }, 60_000)

for (const [faixa, nivel] of [
  ['faisca', 'basico'],
  ['faisca', 'intermediario'],
  ['faisca', 'avancado'],
  ['explorador', 'basico'],
  ['explorador', 'intermediario'],
  ['explorador', 'avancado'],
] as const)
  test(`${faixa} ${nivel}: a tela pergunta antes de sair e recebe quem volta`, async () => {
    const t = abrirTela(faixa, nivel, { stars: 1 })
    const janela = () => t.page.querySelector('dialog[open]')?.textContent ?? ''
    await abrirRodada(t, faixa, 0)
    expect(t.recado().texto).toBe('Você parou na rodada 2. Vamos seguir?')
    expect(t.page.querySelector('main')?.textContent).not.toContain('Diário')
    t.botao('map')?.click()
    expect(janela()).toContain('Quer parar agora?')
    expect(janela()).toContain('O jogo fica guardado na rodada 2.')
    t.page.querySelector<HTMLButtonElement>('dialog [data-go="listen"]')?.click()
    expect(t.enviadas.at(-1)?.texts?.every((x) => t.falas.has(x))).toBe(true)
    // "Continuar jogando" fecha a janela e a rodada segue aberta.
    t.page.querySelector<HTMLButtonElement>('dialog .kz-botao[data-go="close"]')?.click()
    expect([janela(), !!t.botao('hint')]).toEqual(['', true])
    expect(await sairDoJogo(t)).toBe(true)
    expect(t.enviadas.at(-1)?.type).toBe('mapa')
  })

test('todo jogo tem um exemplo por rodada, com outro caso', () => {
  for (const faixa of FAIXAS.filter((f) => f !== 'faisca'))
    for (const nivel of NIVEIS) {
      const { roteiro } = abrirTela(faixa, nivel, {})
      for (const g of roteiro.games) {
        expect(g.exemplos).toHaveLength(3)
        expect(new Set(g.exemplos).size).toBe(3)
      }
    }
})

test('o mesmo engano sobe um degrau: o que aconteceu, a dica e o exemplo', () => {
  const fonte = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-comum/fala.js'),
    'utf8',
  )
  const fala = runInNewContext(fonte + ';fala') as {
    engano: (qual: string, texto: string, ...ajudas: string[]) => string | string[]
    balao: (perguntas: string[], recado: string, tom: string) => string
  }
  const erro = () => [fala.engano('1.0', 'Bateu.', 'Meça antes.', 'Exemplo: 3 + 2.')].flat()
  expect(erro()).toEqual(['Bateu.'])
  expect(erro()).toEqual(['Ainda não.', 'Meça antes.'])
  expect(erro()).toEqual(['Ainda não.', 'Exemplo: 3 + 2.'])
  // Outro engano, ou outra rodada, começa do primeiro degrau.
  expect([fala.engano('1.0', 'Parou cedo.', 'Meça antes.')].flat()).toEqual(['Parou cedo.'])
  fala.balao(['Onde parar?'], 'Certo.', 'yes')
  expect(erro()).toEqual(['Bateu.'])
  // Sem dica diferente do engano, a frase ainda muda.
  expect([fala.engano('2.0', 'Bateu.', 'Bateu.')].flat()).toEqual(['Bateu.'])
  expect([fala.engano('2.0', 'Bateu.', 'Bateu.')].flat()).toEqual(['Ainda não.', 'Bateu.'])
})

test('no Realizador, o mostrador só responde depois da primeira previsão', async () => {
  const t = abrirTela('realizador', 'basico', { stars: 1 })
  await abrirRodada(t, 'realizador', 0)
  const mostrador = () => t.page.querySelector('output')?.textContent
  expect(mostrador()).toBe('?')
  t.botao('more')!.click()
  expect(mostrador()).toBe('?')
  t.botao('check')!.click()
  expect(mostrador()).toBe('5')
})
