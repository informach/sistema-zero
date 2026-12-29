/**
 * Os mapas de Computação na tela comum (`public/computacao-comum/tela.js`): a plataforma
 * desenha o mapa com o que o jogo conta, e o jogo abre, desfaz, mostra as janelas dele e termina.
 * As perguntas, as respostas e a voz de cada rodada são conferidas em `computacao-pergunta.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import {
  abrirRodada,
  abrirTela,
  FAIXAS,
  type Faixa,
  NIVEIS,
  type Nivel,
  type Tela,
} from '../support/computacao-tela'

const niveis = FAIXAS.flatMap((faixa) => NIVEIS.map((nivel): [Faixa, Nivel] => [faixa, nivel]))
const abrir = async (faixa: Faixa, nivel: Nivel, jogo?: number, stars = 0) => {
  const tela = abrirTela(faixa, nivel, { stars })
  if (jogo === undefined) await tela.esperar()
  else await abrirRodada(tela, faixa, jogo)
  return tela
}
const tocar = async (tela: Tela, comando: string) => {
  const onde = tela.page.querySelector('dialog[open]') ?? tela.page.querySelector('main')
  onde?.querySelector<HTMLButtonElement>(`[data-go="${comando}"]`)?.click()
  await tela.esperar()
}
const nomes = (tela: Tela) =>
  tela.roteiro.games.map((g: { title?: string; t?: string }) => g.title ?? g.t)
// Na Faísca o número do jogo vem antes do nome.
const nomeNaBarra = (tela: Tela) =>
  [...tela.page.querySelectorAll('main .kz-placa .kz-nome')].at(-1)?.textContent
/** As peças da rodada. No Explorador o Desfazer mora entre elas, e ligar o botão não é jogada. */
const palco = (tela: Tela) => {
  const pecas = tela.page.querySelector('main .arena')?.cloneNode(true) as HTMLElement
  pecas.querySelector('[data-go="back"]')?.remove()
  return pecas.innerHTML
}
const titulo = (tela: Tela) => tela.page.querySelector('dialog[open] h2')?.textContent
const doTipo = (tela: Tela, tipo: string) => tela.enviadas.filter(({ type }) => type === tipo)

describe.each(niveis)('Computação, %s %s', (faixa, nivel) => {
  test('conta as paradas para o mapa da plataforma e fica escondido', async () => {
    const tela = await abrir(faixa, nivel)
    const mapa = doTipo(tela, 'mapa').at(-1) as unknown as {
      paradas: { nome: string; estrelas: number }[]
      ultima: number | null
    }
    expect(mapa.paradas.map(({ nome }) => nome)).toEqual(nomes(tela))
    expect(mapa.paradas.every(({ estrelas }) => estrelas === 0)).toBe(true)
    expect(mapa.ultima).toBeNull()
    expect(tela.page.querySelector('main')?.hidden).toBe(true)
  })

  if (faixa !== 'realizador' && faixa !== 'faisca') {
    test('Para o adulto abre no centro do mapa com a primeira parada expandida', async () => {
      const tela = await abrir(faixa, nivel)
      tela.responder({ type: 'janela', qual: 'adult' })
      await tela.esperar()
      const janela = tela.page.querySelector('dialog[open]')
      expect(janela?.classList.contains('kz-janela--larga')).toBe(true)
      expect(janela?.textContent).toContain('O que cada parada treina')
      expect(janela?.querySelector('details[open] summary')?.textContent).toBe(
        `1. ${nomes(tela)[0]}`,
      )
      expect(janela?.textContent).not.toMatch(/undefined|NaN/)
      await tocar(tela, 'close')
      expect(tela.page.querySelector('dialog[open]')).toBeNull()
    })
  }
  test('a orientação da rodada respeita a faixa e conserva o progresso', async () => {
    const tela = await abrir(faixa, nivel, 0, 1)
    const antes = palco(tela)
    await tocar(tela, 'adult')
    const janela = tela.page.querySelector('dialog[open]')
    expect(titulo(tela)).toBe(faixa === 'realizador' ? 'Meu registro' : 'Para o adulto')
    if (faixa === 'faisca') {
      expect(doTipo(tela, 'janela').at(-1)).toMatchObject({ aberta: true, central: true })
      expect(janela?.classList.contains('kz-janela--larga')).toBe(true)
      expect(
        janela?.querySelectorAll('.kz-janela__miolo > .kz-linhas-do-adulto > li'),
      ).toHaveLength(4)
      expect(janela?.textContent).toContain('O que a criança aprende')
      expect(janela?.textContent).toContain('1 rodada feita de 3')
    } else {
      expect(janela?.classList.contains('kz-janela--gaveta')).toBe(true)
      if (faixa !== 'realizador') {
        expect(janela?.querySelector('.kz-linhas-do-adulto')?.textContent).toContain(
          'O que se aprende',
        )
        expect(janela?.textContent).toContain('Na BNCC')
      }
    }
    expect(janela?.textContent).toContain('Voltar ao jogo')
    await tocar(tela, 'close')
    expect(palco(tela)).toBe(antes)
  })

  test('cancelar a abertura devolve o mapa e permite tentar de novo', async () => {
    const tela = await abrir(faixa, nivel)
    tela.responder({ type: 'jogar', jogo: 0 })
    tela.responder({ type: 'voltar' })
    await tela.esperar()
    expect(tela.page.querySelector('main')?.hidden).toBe(true)
    expect(doTipo(tela, 'mapa')).toHaveLength(2)
    tela.responder({ type: 'jogar', jogo: 0 })
    await tela.esperar()
    expect(doTipo(tela, 'jogo')).toHaveLength(2)
  })

  test('abre o jogo que a plataforma pede, com um botão principal, e volta ao mapa', async () => {
    const tela = await abrir(faixa, nivel)
    tela.responder({ type: 'jogar', jogo: 1 })
    await tela.esperar()
    expect(nomeNaBarra(tela)).toBe(nomes(tela)[1])
    const principal = 'main :is(.kz-pe-do-jogo__acao, .kz-abertura__acao) .kz-botao'
    expect(tela.page.querySelectorAll(principal).length).toBe(1)
    // Na primeira vez o jogo abre na abertura, e é o "Vamos!" que começa a rodada.
    if (faixa !== 'explorador') await tocar(tela, 'play')
    await tocar(tela, 'map')
    if (tela.page.querySelector('dialog[open]')) await tocar(tela, 'map')
    const mapa = doTipo(tela, 'mapa').at(-1) as unknown as { ultima: number }
    expect(mapa.ultima).toBe(2)
    expect(tela.page.querySelector('main')?.hidden).toBe(true)
  })

  if (faixa !== 'faisca' && faixa !== 'explorador')
    test('a primeira vez abre com o exemplo e as rodadas; depois do "Vamos!", o jogo volta direto', async () => {
      const tela = await abrir(faixa, nivel)
      const naAbertura = () => !!tela.page.querySelector('main .kz-telinha')
      tela.responder({ type: 'jogar', jogo: 0 })
      await tela.esperar()
      expect(naAbertura()).toBe(true)
      expect(tela.recado().texto).toStartWith('Exemplo: ')
      const rodadas = Array.from(
        tela.page.querySelectorAll('.kz-nomes-das-rodadas li b'),
        (b) => b.textContent,
      )
      expect(JSON.stringify(rodadas)).toBe(
        String(tela.correr('JSON.stringify(games[0].rounds.map(([nome]) => nome))')),
      )
      expect(tela.page.querySelector('main .palco')?.hasAttribute('inert')).toBe(true)
      expect(tela.botao('play')?.textContent).toBe('Vamos!')
      await tocar(tela, 'play')
      expect(naAbertura()).toBe(false)
      expect(tela.page.querySelector('main .palco')?.hasAttribute('inert')).toBe(false)
      await tocar(tela, 'map')
      tela.responder({ type: 'jogar', jogo: 0 })
      await tela.esperar()
      expect(naAbertura()).toBe(false)
    })

  test('Desfazer volta uma jogada, e também o Recomeçar', async () => {
    const tela = await abrir(faixa, nivel, 0)
    const inicio = palco(tela)
    const montagem = () => tela.correr('JSON.stringify(s)')
    const doZero = montagem()
    const pecas = [...tela.page.querySelectorAll<HTMLButtonElement>('main .arena [data-go]')]
      .filter((b) => !b.disabled && b.dataset.go !== 'back')
      .map((b) => String(b.dataset.go))
    const jogar = async (peca: string) => {
      const campo = tela.page.querySelector<HTMLInputElement>('main .arena [data-campo]')
      if (peca || !campo) return tocar(tela, peca)
      // A rodada em que só se escreve: a jogada é preencher o primeiro campo.
      campo.setAttribute('value', '7')
      campo.dispatchEvent(new Event('input', { bubbles: true }))
    }
    // A primeira peça que muda a montagem: há botões que só mostram, tocam ou abrem.
    let jogada = ''
    for (const peca of pecas) {
      if (montagem() !== doZero) break
      jogada = peca
      await jogar(peca)
      if (tela.page.querySelector('dialog[open]')) await tocar(tela, 'close')
    }
    if (!pecas.length) await jogar(jogada)
    expect(montagem()).not.toBe(doZero)
    // Na Faísca, e onde a primeira rodada é só de escolher, o Desfazer vem só depois do Recomeçar.
    const soNoAviso = faixa === 'faisca' || (faixa === 'explorador' && nivel === 'avancado')
    expect(!!tela.botao('back')).toBe(!soNoAviso)
    if (tela.botao('back')) {
      await tocar(tela, 'back')
      expect(palco(tela)).toBe(inicio)
      await jogar(jogada)
    }
    const montado = palco(tela)
    await tocar(tela, 'reset')
    expect(tela.page.querySelector('main .kz-aviso')?.textContent).toContain('voltou ao começo')
    expect(palco(tela)).toBe(inicio)
    await tocar(tela, 'back')
    expect(palco(tela)).toBe(montado)
  })

  test('toda janela à vista abre com título, sem nome faltando, e fecha de uma em uma', async () => {
    const tela = await abrir(faixa, nivel, 0)
    const existe = (qual: string) => tela.correr(`!!janelas['${qual}']`)
    const aVista = (onde: string) =>
      [...tela.page.querySelectorAll<HTMLButtonElement>(`${onde} [data-go]:not([disabled])`)]
        .map((b) => b.dataset.go ?? '')
        .filter(existe)
    const abertas: string[] = []
    const conferir = async (qual: string) => {
      await tocar(tela, qual)
      const texto = tela.page.querySelector('dialog[open]')?.textContent ?? ''
      abertas.push(qual)
      expect([qual, !!titulo(tela), /undefined|NaN|\[object /.test(texto)]).toEqual([
        qual,
        true,
        false,
      ])
    }
    for (const qual of aVista('main')) {
      await conferir(qual)
      const nome = titulo(tela)
      // A do adulto abre outras por cima: fechar volta para ela.
      for (const outra of aVista('dialog[open]')) {
        await conferir(outra)
        await tocar(tela, 'close')
        expect(titulo(tela)).toBe(nome)
      }
      await tocar(tela, 'close')
      expect(tela.page.querySelector('dialog[open]') === null).toBe(true)
      expect(doTipo(tela, 'janela').at(-1)).toMatchObject({ aberta: false })
    }
    expect(abertas).toContain('adult')
    expect(abertas.includes('journal')).toBe(!!tela.correr('nivel.diario'))
    // A busca do Explorador Avançado abre o mesmo documento da conferência.
    expect(doTipo(tela, 'bncc').length).toBe(
      abertas.filter((qual) => ['matrix', 'busca'].includes(qual)).length,
    )
  })

  test('a conquista leva à próxima parada', async () => {
    const tela = await abrir(faixa, nivel, 0, 2)
    tela.correr('data.stars[0] = 3; s.won = true; terminar()')
    expect(tela.page.querySelector('main .kz-fim h2')?.textContent).toBe('Você fez o jogo todo!')
    expect(/undefined|NaN|\[object /.test(tela.page.querySelector('main')?.textContent ?? '')).toBe(
      false,
    )
    await tocar(tela, 'onward')
    expect(nomeNaBarra(tela)).toBe(nomes(tela)[1])
  })
})
