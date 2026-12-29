/** A ficha editorial descreve a cena. Um esboço propõe posições e gestos para o diretor revisar. */
import { sha } from './kit'
import type { Entry } from './receita'

type Cue = {
  alvo: string
  ancora: string
  pose?: string
  mecanismo?: string
  ocorrencia?: number
  pausaS?: number
}
const gestures: Record<string, string> = {
  saudacao: 'aceno',
  pensando: 'pensar',
  'olhos-fechados': 'piscar',
  'apertar-no-ar': 'apresentar',
  'contar-dedos': 'apresentar',
  'balancar-cabeca-nao': 'pensar',
  esticar: 'maos-ao-alto',
  alivio: 'repouso',
  sentado: 'repouso',
  agachado: 'repouso',
}
export const gestosDoRoteiro = Object.values(gestures)

// Cada dupla segue a ordem dos dois clipes da aula. São peças de ensaio, ainda sem coreografia final.
const scenes: Record<string, string[][]> = {
  'computacao-faisca': [
    ['flor abelha vazio', 'lua estrela vazio'],
    ['flor abelha peixe', 'borboleta caracol peixe'],
    ['semente broto flor', 'laranja suco'],
    ['abelha direita cima flor', 'borboleta esquerda cima flor'],
    ['abelha direita pedra flor', 'borboleta pedra cima flor'],
    ['sol chuva guarda', 'sol chuva casa'],
    ['botao lampada ursinho', 'botao toque-ventilador'],
    ['tablet flor album', 'sol peixe barco'],
    ['folha-flor pergunta-fala', 'tablet camera'],
  ],
  'matematica-olimpica-faisca': [
    ['ursinho cadeirinha', 'ursinho lugar'],
    ['pato pato pato', 'pato ninho pedra'],
    ['carro azul amarelo', 'carro carro morango'],
    ['circulo quadrado circulo quadrado', 'musica estrela musica estrela'],
    ['quadrado tesoura', 'quadrado triangulo'],
    ['dado pino', 'pedra pedra pedra'],
    ['triangulo triangulo', 'quadrado triangulo'],
    ['corda-rosa corda-azul', 'corda-rosa cubo'],
    ['sabao agua toalha', 'casulo borboleta'],
    ['dado bola livro', 'bola listras dado'],
    ['caixa carro bola', 'caixa bola estrela'],
    ['carro boneca', 'boneca carro'],
  ],
  'olitef-faisca-fundamentos': [
    ['lapis ficha', 'celular picole'],
    ['lapis bola', 'carteira-fichas picole'],
    ['sol lapis lua', 'bola ficha'],
    ['cofre ficha', 'cofre pipoca sol'],
    ['ficha suco', 'ficha predio'],
    ['estrela sol chuva', 'laranja estrela'],
  ],
}
export function isSpark(e: Entry) {
  return Object.hasOwn(scenes, e.curso)
}
/** Os cursos de Criação de Jogos: o Estúdio da Cena Viva em SVG, com receita própria. */
export const CURSOS_DA_CENA_VIVA: readonly string[] = [
  'criacao-de-jogos-faisca',
  'criacao-de-jogos-explorador',
]
// Uma margem por ponta deixa três segundos livres na junção de duas partes.
export function margemDeEdicao(e: Entry) {
  if (e.curso === 'transformando-o-vilao-em-aliado') return 1.5
  return isSpark(e) ||
    e.faixa === 'explorador' ||
    e.faixa === 'construtor' ||
    e.faixa === 'inventor' ||
    (e.faixa === 'realizador' && e.papel === 'aluno') ||
    e.curso === 'computacao-visionario' ||
    e.curso === 'computacao-arquiteto' ||
    CURSOS_DA_CENA_VIVA.includes(e.curso)
    ? 1.5
    : 0
}
export function interventions(e: Entry) {
  const events: Cue[] = e.c.eventos
  return events
    .filter((v) => v.pose === 'falando' && v.alvo !== e.c.locutor)
    .map((v) => ({
      ator: v.alvo,
      fala: v.ancora,
      vez: v.ocorrencia,
      tomada:
        'fala-' +
        v.alvo +
        '-' +
        sha(JSON.stringify([e.id, v.alvo, v.ancora, v.ocorrencia ?? 1])).slice(0, 20),
    }))
}
export function sparkModel(e: Entry) {
  const part = /(?:-p02|-exemplo)$/.test(e.c.clipe) ? 1 : 0
  const names = scenes[e.curso]?.[e.c.aula - 1]?.[part]?.split(' ')
  if (!names) throw Error('Falta a composição inicial de ' + e.id)
  const events: Cue[] = e.c.eventos
  const children: string[] = e.c.elenco.filter((s: string) => s !== 'helena' && s !== 'zappy')
  const actors = e.c.elenco.map((id: string) =>
    id === 'helena'
      ? { id, x: 220, y: 135, escala: 1.12 }
      : id === 'zappy'
        ? { id, x: children.length ? 1530 : 1640, y: 39, escala: 0.56 }
        : {
            id,
            x: children.length === 1 ? 1690 : 1470 + children.indexOf(id) * 260,
            y: children.length === 1 ? 325 : 416,
            escala: children.length === 1 ? 0.9 : 0.73,
          },
  )
  const props = names.map((name, i) => {
    const step = Math.min(282, 920 / names.length)
    const scale = (step - 16) / (name === 'tablet' ? 800 : name === 'toque-ventilador' ? 350 : 200)
    return {
      id: name + '-' + i,
      arte: ['flor', 'abelha', 'lua', 'estrela', 'lugar', 'cadeirinha', 'vazio'].includes(name)
        ? name
        : 'faisca-' + name,
      x: 910 + (i - names.length / 2) * step,
      y: 510 - 100 * scale,
      escala: scale,
    }
  })
  const actions = []
  for (const [i, v] of events.entries()) {
    if (!v.pose || v.pose === 'falando' || v.alvo === 'zappy' || !e.c.elenco.includes(v.alvo))
      continue
    let pose = gestures[v.pose] ?? v.pose
    const same = events.filter((o) => o.mecanismo && o.ancora === v.ancora)
    const target =
      props.find((p) => same.some((o) => o.alvo?.includes(p.id.split('-')[0]!))) ??
      props[Math.floor(props.length / 2)]!
    if (pose.startsWith('apontar-')) pose = v.alvo === 'helena' ? 'apontar-d' : 'apontar-e'
    const aimed = pose.startsWith('apontar-') || pose === 'olhar'
    // Uma escuta ligada à pergunta deve começar antes da pausa, nunca durante a resposta.
    if (
      events
        .slice(0, i)
        .some(
          (o) =>
            o.alvo === v.alvo &&
            o.ancora === v.ancora &&
            o.ocorrencia === v.ocorrencia &&
            o.pose === v.pose,
        )
    )
      continue
    actions.push({
      ator: v.alvo,
      em: { fala: v.ancora, vez: v.ocorrencia, offset: 0.25 },
      pose,
      ...(aimed ? { alvo: target.id } : {}),
    })
  }
  const cenario = /jardim|praca|lagoa|varanda|porta|parque|feira|barraca|calcada/.test(e.c.cenario)
    ? 'faisca-jardim'
    : e.curso === 'olitef-faisca-fundamentos'
      ? 'faisca-loja'
      : 'tapete'
  const [first, next] = e.c.planos ?? []
  const presenter = actors.find((a: { id: string }) => a.id === e.c.locutor)
  // Acolhimento antes da primeira demonstração. As retomadas já precisam
  // do objeto em cena e não devem herdar este recorte automaticamente.
  const camera =
    first?.plano === 'medio-da-professora' &&
    next?.ancora &&
    presenter &&
    /^oi\b/i.test(first.ancora)
      ? [
          {
            plano: first.plano,
            alvo: presenter.id,
            ate: { fala: next.ancora, vez: next.ocorrencia },
            zoom: 2.35,
            centroX: 910,
            centroY: 306,
            saidaS: 0,
            compor: [
              { ids: [presenter.id], dx: 910 - presenter.x, dy: 73 - presenter.y },
              {
                ids: [
                  ...children,
                  ...e.c.elenco.filter((id: string) => id === 'zappy'),
                  ...props.map((p) => p.id),
                ],
                ocultar: true,
              },
            ],
          },
        ]
      : []
  return {
    versao: 1,
    cenario,
    atores: actors,
    pecas: props,
    gestos: actions,
    dialogos: interventions(e),
    situacoes: [],
    camera,
    som: { palma: 1, abelha: 0, ambiente: 'nenhum', volume: 0.8 },
  }
}

export function reviewPoses(e: Entry) {
  const events: Cue[] = e.c.eventos
  return [
    ...new Set(
      events.flatMap((v) =>
        v.pose && gestures[v.pose] && v.alvo !== 'zappy' ? [v.pose + ' → ' + gestures[v.pose]] : [],
      ),
    ),
  ]
}
