/**
 * Os 15 mapas de Matemática do Construtor ao Realizador rodam por inteiro na tela do design system: a
 * plataforma desenha o mapa com o que o jogo conta, e o jogo abre, ajuda, mostra o exemplo e fecha.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { levelNames } from '@/components/kids/construtor/matematica/tela'
import { abrirMapa, type NivelDeMatematica } from '../support/mapa-de-matematica'

const niveis = Object.keys(levelNames) as NivelDeMatematica[]
const nomeNaBarra = () => document.querySelector('.kz-placa .kz-nome')?.textContent
const botao = (nome: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('#tela button')).find(
    (b) => (b.textContent?.trim() || b.getAttribute('aria-label')) === nome,
  )
const naAbertura = () => !!document.querySelector('.kz-telinha')
/** Do mapa até a rodada: na primeira vez no jogo, o "Vamos!" da abertura vem antes. */
const abrirRodada = ({ correr, dizer }: ReturnType<typeof abrirMapa>, jogo: number) => {
  dizer({ type: 'jogar', jogo })
  if (naAbertura()) correr('fecharExemplo()')
}
const ultimoTipo = (recados: { type: string }[]) =>
  recados.filter(({ type }) => type === 'mapa' || type === 'jogo').at(-1)?.type

afterEach(() => {
  document.body.innerHTML = ''
  delete document.documentElement.dataset.band
})

test('Os dois clubes separa os totais dos esportes da interseção, sem revelar a resposta', () => {
  const { correr } = abrirMapa('basico')
  for (const [caso, natacao, ambos] of [
    [84, 6, '3'],
    [85, 5, '?'],
  ] as const) {
    const cartao = document.createElement('div')
    cartao.innerHTML = correr(`i = ${caso}; cardMode = true; clubes().tela`) as string
    const textos = Array.from(cartao.querySelectorAll('text'))
    expect(textos.map((t) => t.textContent)).toEqual([
      'Bola: 7',
      `Natação: ${natacao}`,
      'Os dois',
      ambos,
    ])
    const circulo = cartao.querySelector('circle')!
    const topo = Number(circulo.getAttribute('cy')) - Number(circulo.getAttribute('r'))
    for (const total of textos.slice(0, 2))
      expect(Number(total.getAttribute('y'))).toBeLessThan(topo)
  }
})

/** Se a rodada conta como feita com ajuda: cada faixa guarda isso no seu lugar. */
const comAjuda =
  "typeof exemploVisto === 'function' ? !!book.aid?.[id] : typeof helped === 'undefined' ? !!S.helped : helped"

describe.each(niveis)('Matemática, %s', (nivel) => {
  test('a ficha do adulto e o diário abrem antes da primeira rodada e preservam o mapa', () => {
    const { dizer, correr, recados } = abrirMapa(nivel)
    dizer({ type: 'janela', qual: 'adult', jogo: 1 })
    const titulo = () => document.querySelector('dialog[open] h2')?.textContent
    expect(titulo()).toBe(nivel.startsWith('realizador') ? 'Meu registro' : 'Para o adulto')
    correr('library.close()')
    if (!correr('doConstrutor')) {
      dizer({ type: 'janela', qual: 'journal' })
      expect(titulo()).toBe('Diário de testes')
      correr('library.close()')
    }
    expect(ultimoTipo(recados)).toBe('mapa')
    dizer({ type: 'jogar', jogo: 0 })
    expect(ultimoTipo(recados)).toBe('jogo')
    dizer({ type: 'voltar' })
    expect(ultimoTipo(recados)).toBe('mapa')
  })

  test('continua na rodada ao girar o celular e mudar de largura', () => {
    const mapa = abrirMapa(nivel)
    abrirRodada(mapa, 0)
    const jogo = nomeNaBarra()
    expect(jogo).toBeTruthy()
    for (const largura of [320, 844, 390, 1440]) {
      mapa.redimensionar(largura)
      expect(nomeNaBarra()).toBe(jogo)
      expect(ultimoTipo(mapa.recados)).toBe('jogo')
    }
  })

  test('conta as paradas para o mapa da plataforma e fica escondido', () => {
    const { correr, recados } = abrirMapa(nivel)
    const mapa = recados.find(({ type }) => type === 'mapa')
    const paradas = mapa?.paradas as { nome: string; estrelas: number }[]
    expect(paradas.map(({ nome }) => nome)).toEqual(
      correr('games.map(([nome]) => nome)') as string[],
    )
    expect(paradas.every(({ estrelas }) => estrelas === 0)).toBe(true)
    expect(mapa?.ultima).toBeNull()
    expect(document.querySelector<HTMLElement>('#play')?.hidden).toBe(true)
  })

  test('o jogo pedido no endereço abre direto, e só de 1 ao último', () => {
    const pedido = abrirMapa(nivel, { jogo: 11 })
    const nomes = pedido.correr('games.map(([nome]) => nome)') as string[]
    expect(ultimoTipo(pedido.recados)).toBe('jogo')
    expect(nomeNaBarra()).toBe(nomes[10])
    for (const jogo of [undefined, 0, nomes.length + 1, '3'])
      expect([jogo, ultimoTipo(abrirMapa(nivel, { jogo }).recados)]).toEqual([jogo, 'mapa'])
  })

  test('o progresso guardado volta como estava, com o que já ficou pronto na conta', () => {
    const guardado = JSON.parse(String(abrirMapa(nivel).correr('JSON.stringify(book)')))
    const { correr, recados } = abrirMapa(nivel, { progress: guardado, completed: [0] })
    expect(correr('JSON.stringify(book)')).toBe(
      JSON.stringify(
        guardado.cases
          ? { ...guardado, cases: { ...guardado.cases, 0: { complete: true } } }
          : { ...guardado, retests: guardado.retests ?? {}, done: { ...guardado.done, 0: true } },
      ),
    )
    expect(ultimoTipo(recados)).toBe('mapa')
  })

  test('toda parada abre com a pergunta, as peças do palco e um botão principal', () => {
    const mapa = abrirMapa(nivel)
    const nomes = mapa.correr('games.map(([nome]) => nome)') as string[]
    for (const [jogo, nome] of nomes.entries()) {
      abrirRodada(mapa, jogo)
      expect(nomeNaBarra()).toBe(nome)
      const tela = {
        pergunta: !!document.querySelector('#normal')?.textContent?.trim(),
        palco: !!document.querySelector('#board')?.innerHTML,
        principal: document.querySelectorAll('.kz-pe-do-jogo__acao .kz-botao').length,
      }
      expect([nome, tela]).toEqual([nome, { pergunta: true, palco: true, principal: 1 }])
    }
  })

  test('a primeira vez abre pelo exemplo, que não conta como ajuda; depois, direto', () => {
    const { correr, dizer } = abrirMapa(nivel)
    dizer({ type: 'jogar', jogo: 0 })
    expect(naAbertura()).toBe(true)
    // No Realizador o exemplo é escrito: o caso e, depois, a conta explicada.
    const passos = nivel.startsWith('realizador') ? 2 : 3
    expect(document.querySelector('.kz-telinha .kz-nome')?.textContent).toBe(
      `Exemplo, passo 1 de ${passos}`,
    )
    expect(botao('Próximo passo')?.getAttribute('onclick')).toBe('verPasso(1)')
    for (let passo = 1; passo < passos; passo++) correr('verPasso(1)')
    expect(botao('Ver de novo')?.getAttribute('onclick')).toBe('verPasso(0)')
    expect(botao('Vamos!')?.getAttribute('onclick')).toBe('fecharExemplo()')
    correr('fecharExemplo()')
    expect(naAbertura()).toBe(false)
    expect(correr(comAjuda)).toBe(false)
    correr('menu()')
    dizer({ type: 'jogar', jogo: 0 })
    expect(naAbertura()).toBe(false)
  })

  test('dica no balão, exemplo que não muda a montagem, e a volta ao mapa', () => {
    const mapa = abrirMapa(nivel)
    const { correr, recados } = mapa
    abrirRodada(mapa, 0)
    expect(botao('Dica')?.getAttribute('onclick')).toBe('pedirDica()')
    correr('pedirDica()')
    expect(document.querySelector('[data-resposta="dica"] #feedback')?.textContent).toBeTruthy()
    const antes = correr('JSON.stringify(montagem())')
    correr('abrirExemplo()')
    expect(correr(comAjuda)).toBe(true)
    expect(document.querySelector('.kz-aviso')?.textContent).toContain('Exemplo, passo 1 de ')
    correr('verPasso(1)')
    expect(document.querySelector('.kz-aviso')?.textContent).toContain('Exemplo, passo 2 de ')
    correr('fecharExemplo()')
    expect(document.querySelector('.kz-aviso') === null).toBe(true)
    expect(correr('JSON.stringify(montagem())')).toBe(antes)
    correr('menu()')
    expect(ultimoTipo(recados)).toBe('mapa')
    expect(recados.filter(({ type }) => type === 'mapa').at(-1)?.ultima).toBe(1)
  })
})

test.each(
  niveis.filter((nivel) => nivel.startsWith('realizador')),
)('a Calculadora abre pela barra, faz a conta e fecha: %s', (nivel) => {
  const mapa = abrirMapa(nivel)
  const { correr } = mapa
  abrirRodada(mapa, 0)
  expect(botao('Calculadora')?.getAttribute('onclick')).toBe('calculator()')
  correr('calculator()')
  const tecla = (nome: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('#calcR button')).find(
      (b) => (b.textContent?.trim() || b.getAttribute('aria-label')) === nome,
    )
  for (const nome of ['1', '2', ',', '5', '×', '4', '=']) tecla(nome)?.click()
  expect(document.querySelector('#calcR output')?.textContent).toBe('50')
  tecla('Fechar')?.click()
  expect(document.querySelector('#calcR') === null).toBe(true)
})
