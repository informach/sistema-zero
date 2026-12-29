import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CODIGO_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/codigo'
import {
  exampleLevels,
  faixaDaMatematica,
  type levelNames,
  mathBand,
  mathDrawingLevel,
} from '@/components/kids/construtor/matematica/tela'

export type NivelDeMatematica = keyof typeof levelNames
const PASTA = resolve(import.meta.dir, '../../public/mat-construtor')
const lido = (nome: string) => readFileSync(resolve(PASTA, nome), 'utf8')

/**
 * Os roteiros do nível, na ordem em que o `gameDocument` junta. O `comum.js` fica fora: ele só mede
 * (letra que encolhe, palco que rola) e isso é conferido em navegador de verdade.
 */
export function roteirosDoNivel(nivel: NivelDeMatematica): string[] {
  const pasta = (dono: string) => (dono === 'basico' ? '' : `${dono}/`)
  return [
    `${pasta(nivel)}mapa.js`,
    `${pasta(mathDrawingLevel(nivel))}desenhos.js`,
    `${pasta(nivel)}jogos.js`,
    ...(exampleLevels.includes(nivel) ? [`${pasta(nivel)}exemplos.js`] : []),
    'tela.js',
  ].map(lido)
}

/** O jogo usa o documento da prova: quem abre um mapa fecha no fim, para o arquivo seguinte. */
export const fecharMapa = () => document.body.replaceChildren()

export type RecadoDoJogo = { type: string; [campo: string]: unknown }

/**
 * O jogo inteiro no happy-dom, com a moldura de verdade: o mesmo corpo, os mesmos roteiros e a mesma
 * conversa com a plataforma. `correr` avalia código lá dentro, `recados` é o que ele mandou e
 * `depois` é um roteiro a mais, que a prova põe no fim para vigiar ou calar uma função do jogo.
 */
export function abrirMapa(
  nivel: NivelDeMatematica,
  primeira: Record<string, unknown> = {},
  depois = '',
) {
  document.documentElement.dataset.band = faixaDaMatematica(nivel)
  document.body.innerHTML = lido('tela.html')
  const ouvintes: ((evento: unknown) => void)[] = []
  const aoRedimensionar: ((evento: unknown) => void)[] = []
  const plataforma = {}
  const janela = Object.assign(Object.create(window), {
    parent: plataforma,
    innerWidth: 1366,
    addEventListener: (tipo: string, ouvinte: (evento: unknown) => void) => {
      if (tipo === 'message') ouvintes.push(ouvinte)
      if (tipo === 'resize') aoRedimensionar.push(ouvinte)
    },
  })
  // O navegador deixa chamar pelo nome o que tem `id`, e `window` é a própria janela do jogo.
  janela.window = janela
  for (const peca of document.querySelectorAll('[id]')) janela[peca.id] = peca
  const recados: RecadoDoJogo[] = []
  const porta = {
    onmessage: null as ((evento: unknown) => void) | null,
    postMessage: (recado: RecadoDoJogo) => recados.push(recado),
  }
  const imagens = {
    zappy: { happy: 'z', speaking: 'z', thinking: 'z', celebrating: 'z' },
    helena: 'h',
    cena: { zappy: 'z', quem: [] },
  }
  const onde = { materia: 'matematica', faixa: mathBand(nivel), nivel: 'Básico' }
  const antes = [
    CODIGO_DA_MOLDURA,
    `moldura.imagens=${JSON.stringify(imagens)};moldura.onde=${JSON.stringify(onde)};const biblioteca={title:'Matemática'}`,
  ].join('\n;\n')
  // Como na página, cada nome solto do jogo vale no documento inteiro: `window.x = …` vira `x`.
  const correr = new Function(
    'moradia',
    `with (moradia) {\n${[antes, ...roteirosDoNivel(nivel), depois].join('\n;\n')}\n;\nreturn (codigo) => eval(codigo) }`,
  )(janela) as (codigo: string) => unknown
  const evento = {
    source: plataforma,
    ports: [porta],
    data: { progress: null, stored: true, narracao: false, completed: [], labs: [], ...primeira },
  }
  for (const ouvir of ouvintes) ouvir(evento)
  return {
    correr,
    recados,
    redimensionar: (largura: number) => {
      janela.innerWidth = largura
      for (const ouvir of aoRedimensionar) ouvir(new Event('resize'))
    },
    /** O que a plataforma diz depois da primeira mensagem. */
    dizer: (data: Record<string, unknown>) => porta.onmessage?.({ data }),
  }
}
