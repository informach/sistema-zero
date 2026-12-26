// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.
import type {
  ActivityCheckMethod,
  ActivitySkipReason,
} from '@sistemazero/core/activity-interactions'
import type { Correcao, Simulado } from './modelo'

/**
 * O que muda nas cascas do Construtor ao Realizador quando a prova é a de Computação (24/12/2026):
 * as questões são situações em palavras, com quatro ou cinco alternativas em frases. Não há conta,
 * estimativa, calculadora, folha de fórmulas nem jogo de Matemática para treinar. Os textos daqui
 * entram no lugar dos da prova de Matemática; as telas são as mesmas.
 */
export const ehDeComputacao = (simulado: Simulado) => simulado.materia === 'computacao'

/** Os quatro cartões da abertura do Arquiteto. */
export const CARTOES_DE_COMPUTACAO: readonly (readonly [string, string])[] = [
  ['Riscar alternativas', 'Risque as que você já descartou. Dá para desfazer.'],
  ['Como conferi', 'Diga como conferiu: refez o raciocínio, foi por outro caminho ou testou.'],
  ['Vou verificar', 'Hipótese guardada no plano, para a segunda volta.'],
  ['A correção vem depois de entregar', 'Em cada questão, a resposta certa e como pensar.'],
]

/** Os do Visionário e os do Realizador: a consulta no lugar das fórmulas. */
export const CARTOES_COM_CONSULTA: readonly (readonly [string, string])[] = [
  ['Consulta', 'O que querem dizer as palavras da Computação. Abrir não tira ponto.'],
  ['Riscar e conferir', 'Risque o que descartou e diga como conferiu.'],
  ['Pular com motivo', 'Diga por que pulou. Na segunda volta, você recebe uma dica.'],
  ['A correção vem depois de entregar', 'Em cada questão, a resposta certa e como pensar.'],
]

/** Os jeitos de conferir uma pergunta sem conta (os mesmos nomes que o servidor já guarda). */
export const METODOS_DE_COMPUTACAO: readonly (readonly [ActivityCheckMethod, string])[] = [
  ['back', 'Refiz o raciocínio'],
  ['other-way', 'Outro caminho'],
  ['case', 'Testei um caso'],
]

/**
 * A folha de consulta: as palavras que aparecem nas provas do Ensino Médio e dos adultos, as mesmas
 * em todas as questões. Só o que a palavra quer dizer, sem a resposta de nenhuma questão.
 */
export const CONSULTA_DE_COMPUTACAO: readonly Readonly<{
  id: string
  titulo: string
  texto: string
}>[] = [
  {
    id: 'funcao',
    titulo: 'Função',
    texto: 'Um trecho do programa com nome. Ele recebe dados e devolve um resultado.',
  },
  {
    id: 'pior-caso',
    titulo: 'Pior caso',
    texto: 'A situação que dá mais trabalho ao programa. A letra n indica quantos itens há.',
  },
  {
    id: 'rede',
    titulo: 'Rede',
    texto:
      'Os dados viajam em partes pequenas, os pacotes. Atraso é o tempo da viagem. Perda é o pacote que não chegou.',
  },
  {
    id: 'servico',
    titulo: 'Serviço e instância',
    texto:
      'Serviço é um programa que atende outros aparelhos. Cada cópia dele em uso é uma instância.',
  },
  {
    id: 'modelo',
    titulo: 'Modelo e treino',
    texto:
      'Modelo é uma versão simples da realidade, usada para prever ou classificar. Os exemplos usados para montar um classificador são os dados de treino.',
  },
  {
    id: 'dados-pessoais',
    titulo: 'Dados pessoais e agregados',
    texto:
      'Dado pessoal identifica alguém, como nome, foto ou documento. Dado agregado é um total do grupo, sem dizer quem é quem.',
  },
  {
    id: 'licenca',
    titulo: 'Licença',
    texto: 'Diz o que se pode fazer com uma obra e em quais condições.',
  },
]
export const AVISO_DA_CONSULTA_DE_COMPUTACAO =
  'O que as palavras querem dizer. É a mesma para todas as questões. Consultar não tira ponto.'
export const FALA_DA_CONSULTA_DE_COMPUTACAO =
  'A folha de consulta: as palavras da Computação. Consultar não tira ponto.'

/** Os motivos de pular: aqui não há conta, o que cansa é o texto. */
export const MOTIVOS_DE_COMPUTACAO: readonly (readonly [ActivitySkipReason, string])[] = [
  ['start', 'Não sei por onde começar'],
  ['long', 'O texto é longo'],
  ['think', 'Quero pensar mais'],
  ['none', 'Só pular'],
]

/** A dica da segunda volta para cada motivo (um jeito de retomar, sem a resposta). */
export function dicaDeComputacao(motivo: ActivitySkipReason): string {
  switch (motivo) {
    case 'start':
      return 'Comece pelo que a pergunta pede. Se uma palavra for nova, abra a consulta.'
    case 'long':
      return 'Leia em partes: primeiro o que aconteceu, depois o que a pergunta quer saber.'
    case 'think':
      return 'Imagine a situação com um caso pequeno e veja o que cada alternativa faria.'
    case 'none':
      return 'Risque o que não faz sentido e escolha entre as que sobram: aqui, errar não desconta.'
  }
}

/** A faixa da segunda volta na prova de Computação: por que pulou e a dica. */
export function lembreteDeComputacao(
  motivo: ActivitySkipReason,
): Readonly<{ titulo: string; dica: string }> {
  const nome = MOTIVOS_DE_COMPUTACAO.find(([id]) => id === motivo)?.[1] ?? ''
  return {
    titulo:
      motivo === 'none'
        ? 'Segunda volta · você pulou esta'
        : `Segunda volta · você pulou: ${nome.toLowerCase()}`,
    dica: dicaDeComputacao(motivo),
  }
}

/** A prova não tem conta: as frases de quem vê o quê saem sem a estimativa e sem a calculadora. */
export const semEstimativaNemCalculadora = (texto: string) =>
  texto
    .replace(', as estimativas', '')
    .replace(', a calculadora, a consulta', ', a consulta')
    .replace(', a calculadora e a consulta', ' e a consulta')

/** "1", "1 e 4", "1, 4 e 7" */
export const emLista = (numeros: readonly number[]) =>
  numeros.length < 2
    ? numeros.join('')
    : `${numeros.slice(0, -1).join(', ')} e ${numeros[numeros.length - 1]}`

/**
 * "Vale treinar" da prova de Computação: as erradas e as em branco, com o tema e o jogo que treina
 * aquilo ("4. Desenho em números · jogo Paleta em números"), até `limite`.
 */
export function valeTreinarEmComputacao(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
): string[] {
  const erradas = simulado.questoes.flatMap((questao, i) => {
    const c = correcao[i]
    if (c?.acertou) return []
    const tema = questao.tema ?? `Questão ${questao.numero}`
    return [`${questao.numero}. ${tema}${c?.jogo ? ` · jogo ${c.jogo.titulo}` : ''}`]
  })
  if (!erradas.length) return ['Nada. Você acertou todas!']
  const mais = erradas.length - limite
  return [...erradas.slice(0, limite), ...(mais > 0 ? [`e mais ${mais}: veja na correção`] : [])]
}

/** Quantos números cabem no aviso; com mais do que isso, o plano da prova mostra quais são. */
const NUMEROS_NO_AVISO = 6
/** "Falta a questão 2" / "Faltam as questões 2 e 7" / "Faltam 9 questões" */
export function quaisFaltam(resp: readonly unknown[]): string {
  const numeros = resp.flatMap((r, i) => (r ? [] : [i + 1]))
  if (numeros.length === 1) return `Falta a questão ${numeros[0]}`
  return numeros.length <= NUMEROS_NO_AVISO
    ? `Faltam as questões ${emLista(numeros)}`
    : `Faltam ${numeros.length} questões`
}

/** O botão que guarda a resposta e abre a próxima questão. */
export const rotuloDeSeguir = (simulado: Simulado, respondida: boolean, retrato: boolean) =>
  !ehDeComputacao(simulado) || !respondida
    ? 'Próxima'
    : retrato
      ? 'Guardar e seguir'
      : 'Guardar e ir para a próxima'
