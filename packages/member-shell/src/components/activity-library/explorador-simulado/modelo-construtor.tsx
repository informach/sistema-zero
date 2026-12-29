// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`).
import {
  ALGARISMOS_MAXIMOS,
  type Correcao,
  EM_BRANCO,
  missaoNoResumo,
  type Questao,
  quantasAlternativas,
  type Simulado,
} from './modelo'
import { ehDeComputacao, quaisFaltam, valeTreinarEmComputacao } from './modelo-computacao'

/**
 * Os textos e as contas da casca do Construtor (canvas do simulado do Construtor, 17/12/2026).
 * Puro, para o player e para os testes.
 */

/**
 * Os 25 jogos do Básico do Construtor, na ordem do mapa (jogo NN = aula NN do curso). A mesma
 * lista de `docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica/mapa-basico.json`
 * (o teste confere) e dos jogos de `community-kids/public/mat-construtor/mapa.js`.
 */
export const JOGOS_DO_CONSTRUTOR_BASICO: readonly string[] = [
  'A caixa dos pares',
  'A corrida dos ponteiros',
  'A pista dos saltos',
  'A fita em seis partes',
  'Os pratos do mercado',
  'O bloco escondido',
  'Gira e confere',
  'O chão e a cerca',
  'A fábrica de combinações',
  'A trilha das setas',
  'A mesa de pesquisa',
  'As pistas da fila',
  'Quatro partes do todo',
  'O mosaico de duas cores',
  'A última peça',
  'Os dois clubes',
  'O cofre das centenas',
  'A encomenda das caixas',
  'A central de trocas',
  'O painel de produtos',
  'Lotes e sobras',
  'A régua que perdeu o zero',
  'De segunda a segunda',
  'A maior senha',
  'O leque de triângulos',
]

const nn = (n: number) => String(n).padStart(2, '0')

/** "Treinar: jogo 08 · O chão e a cerca" (sem o título, só o número). */
export function rotuloDoTreino(aula: number): string {
  const titulo = JOGOS_DO_CONSTRUTOR_BASICO[aula - 1]
  return `Treinar: jogo ${nn(aula)}${titulo ? ` · ${titulo}` : ''}`
}

/** Os cartões, a frase de cima e a do relógio da abertura, com os números da prova. */
export function textosDaAberturaDoConstrutor(simulado: Simulado) {
  const total = simulado.questoes.length
  const trechos = simulado.trechos.length
  const tamanho = simulado.trechos[0] ? simulado.trechos[0].fim + 1 : total
  const iguais = simulado.trechos.every((t) => t.fim - t.inicio + 1 === tamanho)
  const numeros = simulado.questoes.filter((q) => q.tipo === 'numero').length
  const formato =
    numeros === 0
      ? `com ${quantasAlternativas(simulado)} alternativas`
      : numeros === total
        ? 'e a resposta é um número que você escreve no teclado da tela'
        : 'com alternativas ou com um número para escrever no teclado da tela'
  const prova =
    simulado.materia === 'computacao'
      ? 'São perguntas de Computação'
      : 'É no formato da prova da olimpíada'
  const subtitulo = `${prova}: uma questão de cada vez, ${formato}. Ninguém diz se acertou até você entregar.`
  const cartoes: [string, string][] = [
    [
      trechos > 1
        ? `${total} questões, em ${trechos} trechos${iguais ? ` de ${tamanho}` : ''}`
        : `${total} questões`,
      trechos > 1 ? 'Entre um trecho e outro, uma pausa.' : 'Uma de cada vez, no seu tempo.',
    ],
    ['O Zappy lê quando você pedir', 'Toque em Ouvir em qualquer questão.'],
    ['Marque para revisar depois', 'A bandeirinha guarda a dúvida no plano.'],
    ['A correção vem depois de entregar', 'Até lá, dá para mudar qualquer resposta.'],
  ]
  const relogio = `Sem relógio na tela. Leva uns ${simulado.minutos} minutos, com as pausas.`
  const relogioLongo = `${relogio} Dá para sair e continuar outro dia.`
  const ouvir = [
    'Hoje é dia de simulado.',
    subtitulo,
    ...cartoes.map(([a, b]) => `${a}. ${b}`),
    relogioLongo,
  ]
  return { subtitulo, cartoes, relogio, relogioLongo, ouvir }
}

/** O número com a unidade ("55 cm"). */
export const comUnidade = (numero: string, unidade: string | null) =>
  unidade ? `${numero} ${unidade}` : numero

/**
 * "Sua resposta: …" da correção. Escolha: "C, a certa!" / "B. <porquê>"; número: "55 cm, a
 * certa!" / "89. <porquê>"; branco: "ficou em branco. Tudo bem."
 */
export function suaRespostaNoConstrutor(questao: Questao, corr: Correcao): string {
  if (!corr.escolha || corr.escolha === EM_BRANCO) return 'ficou em branco. Tudo bem.'
  const dita =
    questao.tipo === 'numero'
      ? comUnidade(corr.escolha, questao.unidade)
      : (questao.alternativas.find((a) => a.id === corr.escolha)?.letra ?? corr.escolha)
  if (corr.acertou) return `${dita}, a certa!`
  return `${dita}. ${corr.porque || 'Essa não é a certa.'}`
}

/** "Faltam 3 questões e 2 marcadas para revisar. Quer entregar mesmo assim?" */
export function avisoDeEntrega(
  faltam: number,
  marcadas: number,
  /** Computação: diz quais faltam ("Faltam as questões 2 e 7"). */
  quais?: string,
): string {
  const marcadasTxt = `${marcadas} marcada${marcadas === 1 ? '' : 's'} para revisar`
  if (faltam === 0) return `Todas respondidas, com ${marcadasTxt}. Quer entregar mesmo assim?`
  const faltamTxt = quais ?? (faltam === 1 ? 'Falta 1 questão' : `Faltam ${faltam} questões`)
  return `${faltamTxt}${marcadas ? ` e ${marcadasTxt}` : ''}. Quer entregar mesmo assim?`
}

/** O aviso da prova: em Computação, com o número das questões que faltam. */
export const avisoDaProva = (
  simulado: Simulado,
  resp: readonly unknown[],
  faltam: number,
  marcadas: number,
) =>
  avisoDeEntrega(
    faltam,
    marcadas,
    ehDeComputacao(simulado) && faltam ? quaisFaltam(resp) : undefined,
  )

/** "Você marcou 2 questões para revisar." / "Nenhuma questão marcada para revisar." */
export function marcadasNaPausa(marcadas: number): string {
  return marcadas
    ? `Você marcou ${marcadas} ${marcadas === 1 ? 'questão' : 'questões'} para revisar.`
    : 'Nenhuma questão marcada para revisar.'
}

/**
 * O "Vale treinar" do resultado: "3. O chão e a cerca · jogo 08", até `limite`, e "e mais N: veja
 * na correção"; acertou todas: "Nada. Você acertou todas!".
 */
export function valeTreinarNoConstrutor(
  simulado: Simulado,
  correcao: readonly Correcao[],
  limite: number,
): string[] {
  if (ehDeComputacao(simulado)) return valeTreinarEmComputacao(simulado, correcao, limite)
  const erradas = simulado.questoes.flatMap((questao, i) => {
    const c = correcao[i]
    if (c?.acertou) return []
    const tema = questao.tema ?? `Questão ${questao.numero}`
    const treino = c?.jogo?.curto ?? (c?.aula ? `jogo ${nn(c.aula)}` : null)
    return [`${questao.numero}. ${tema}${treino ? ` · ${treino}` : missaoNoResumo(c)}`]
  })
  if (!erradas.length) return ['Nada. Você acertou todas!']
  const mais = erradas.length - limite
  return [...erradas.slice(0, limite), ...(mais > 0 ? [`e mais ${mais}: veja na correção`] : [])]
}

/**
 * O teclado da tela: um algarismo a mais (até 4; o zero sozinho é trocado), apagar o último ou
 * limpar. Devolve o número novo ('' = sem resposta).
 */
export function tocarTecla(atual: string, tecla: string): string {
  if (tecla === 'apagar') return atual.slice(0, -1)
  if (tecla === 'limpar') return ''
  if (!/^\d$/.test(tecla) || atual.length >= ALGARISMOS_MAXIMOS) return atual
  return (atual === '0' ? '' : atual) + tecla
}
