import { describe, expect, test } from 'bun:test'
import { Clapperboard, Send } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { type ObjetivoDoProjeto, ObjetivosDoProjeto, OQueFalta } from '../../src/kids'

const OBJETIVOS: ObjetivoDoProjeto[] = [
  {
    id: 'pular',
    texto: 'O gato pula quando você toca nele.',
    estado: 'feito',
    lido: 'passou',
    figuras: <i>figura do gato</i>,
  },
  {
    id: 'andar',
    texto: 'O gato anda até a casa.',
    estado: 'quase',
    lido: 'ainda não',
    figuras: <i>figura da casa</i>,
  },
]

const quadro = (mais: Partial<Parameters<typeof ObjetivosDoProjeto>[0]> = {}) =>
  html(
    <ObjetivosDoProjeto
      titulo="Objetivos do projeto"
      conta="1 de 2 cumpridos"
      aberta={false}
      onAbrir={() => {}}
      objetivos={OBJETIVOS}
      verificado
      acao={<button type="button">Verificar projeto</button>}
      {...mais}
    />,
  )
const barra = (tela: string) => tela.match(/<ul class="kz-objetivos__barra".*?<\/ul>/)?.[0] ?? ''

describe('os objetivos do projeto', () => {
  test('a barra tem uma parte por objetivo, com o estado de cada um', () => {
    const estados = [...barra(quadro()).matchAll(/data-estado="(\w+)"/g)].map(([, e]) => e)
    expect(estados).toEqual(['feito', 'quase'])
  })

  test('as figuras entram na barra só quando a faixa pede', () => {
    expect(barra(quadro({ comFiguras: true }))).toContain('figura do gato')
    expect(barra(quadro())).not.toContain('figura do gato')
  })

  test('a barra é só para os olhos: o leitor lê a conta e o estado de cada frase', () => {
    const tela = quadro({ aberta: true })
    expect(barra(tela)).toContain('aria-hidden="true"')
    expect(tela).toContain('1 de 2 cumpridos')
    expect(tela).toContain('O gato pula quando você toca nele.<span class="kz-so-leitor">: passou')
    expect(tela).toContain('O gato anda até a casa.<span class="kz-so-leitor">: ainda não')
  })

  test('"Passou" e "Ainda não" aparecem escritos só com o selo', () => {
    expect(quadro({ comSelo: true })).toContain('Ainda não')
    expect(quadro()).not.toContain('Ainda não')
  })

  test('a lista fechada fica escondida, e o botão diz isso', () => {
    expect(quadro()).toMatch(/aria-expanded="false".*id="[^"]+-lista" hidden=""/)
    expect(quadro({ aberta: true })).not.toContain('hidden=""')
  })
})

describe('o que falta para seguir', () => {
  const PASSOS = [
    { id: 'v', icone: Clapperboard, cor: 'azul', nome: 'Assista', estado: 'agora', quanto: 0.4 },
    { id: 'e', icone: Send, cor: 'azul', nome: 'Envie', estado: 'depois' },
  ] as const

  test('cada passo leva o desenho, a palavra e em que pé está', () => {
    const tela = html(<OQueFalta passos={PASSOS} frase="Veja o vídeo até o fim." />)
    expect(tela).toContain('Assista<span class="kz-so-leitor">: é a vez deste')
    expect(tela).toContain('Envie<span class="kz-so-leitor">: depois')
    expect(tela).toContain('aria-valuenow="40"')
  })

  test('a porcentagem escrita só aparece quando a tela manda a conta', () => {
    expect(html(<OQueFalta passos={PASSOS} frase="Veja o vídeo." />)).not.toContain('<b>')
    expect(html(<OQueFalta passos={PASSOS} frase="Veja o vídeo." conta="40%" />)).toContain(
      '<b>40%</b>',
    )
  })

  test('o passo feito enche a ligação e perde a barra de andamento', () => {
    const tela = html(
      <OQueFalta passos={[{ ...PASSOS[0], estado: 'feito' }, PASSOS[1]]} frase="Agora, envie." />,
    )
    expect(tela).not.toContain('role="progressbar"')
    expect(tela).toContain('width:100%')
  })
})
