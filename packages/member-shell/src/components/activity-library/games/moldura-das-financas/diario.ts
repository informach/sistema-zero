import type { Bloco, JanelaDoJogo } from '@sistemazero/ui/kids/moldura'

import { verbeteDoCaderno } from './verbete'

const VOLTAR = {
  nome: 'Voltar ao jogo',
  papel: 'outro',
  icone: 'voltar',
  liga: { 'data-do': 'close' },
} as const

/** A palavra do jogo, com o que ela quer dizer e um exemplo. */
const aPalavra = (palavra: readonly string[], falando: boolean): readonly Bloco[] => [
  {
    cru: `<div class="palavra"><b class="kz-nome" id="word" tabindex="-1">${palavra[0]}</b><p>${palavra[1]}</p><p class="kz-apoio">${palavra[2]}</p></div>`,
  },
  { ouvir: { 'data-do': 'readWord' }, estado: falando ? 'falando' : 'parado' },
]

/** O Caderno de palavras do Construtor. */
export const cadernoDePalavras =
  (palavra: readonly string[]) =>
  (falando: boolean): JanelaDoJogo => ({
    titulo: 'Caderno de palavras',
    simbolo: { icone: 'caderno', cor: 'laranja' },
    fechar: { 'data-do': 'close' },
    conteudo: [
      { cru: verbeteDoCaderno(palavra) },
      { ouvir: { 'data-do': 'readWord' }, estado: falando ? 'falando' : 'parado' },
    ],
    acoes: [VOLTAR],
  })

export type DiarioDoJogo = {
  palavra: readonly string[]
  /** "Investigar", o nome da rodada aberta. */
  rodada: string
  /** A previsão que dá para tocar, já em texto. */
  previsao?: string
  /** O que só um jogo tem: a lista do que conferir, a pesquisa. */
  extra?: string
  rotulo: string
  /** Onde o texto fica guardado. */
  ajuda?: string
  dica: string
  texto: string
  /** Os dois últimos, cada um com o seu Retomar enquanto a rodada está aberta. */
  testes: readonly { texto: string; retomar: boolean; atual: boolean }[]
  /** O teste que está na mesa agora. Vazio: a rodada acabou, e o diário só mostra. */
  agora: string
  /** O que está na mesa já é o último teste guardado. */
  jaGuardado: boolean
  nota?: string
  acoes?: JanelaDoJogo['acoes']
}

/**
 * O Diário de testes, do Inventor ao Realizador: a hipótese, o que foi testado e o que mudou. A frase
 * que compara os dois testes (`#compareNote`) é o jogo que escreve.
 */
export const diarioDeTestes =
  (ler: () => DiarioDoJogo) =>
  (falando: boolean): JanelaDoJogo => {
    const d = ler()
    return {
      titulo: 'Diário de testes',
      frase: `Rodada ${d.rodada}`,
      simbolo: { icone: 'diario', cor: 'laranja' },
      fechar: { 'data-do': 'close' },
      conteudo: [
        ...aPalavra(d.palavra, falando),
        ...(d.previsao || d.extra
          ? [{ cru: `<div class="do-jogo janela">${d.previsao ?? ''}${d.extra ?? ''}</div>` }]
          : []),
        {
          campo: { nome: 'hyp', rotulo: d.rotulo, valor: d.texto },
          ajuda: d.ajuda,
          dica: d.dica,
          ate: 280,
          linhasDoCampo: 3,
        },
        { titulo: 'O que testei e o que mudou' },
        ...(d.testes.length
          ? [
              {
                itens: d.testes.map(({ texto, retomar, atual }, i) => ({
                  titulo: `Teste ${i + 1}`,
                  texto,
                  botao: retomar
                    ? ({
                        nome: atual ? 'Na mesa' : 'Retomar',
                        rotulo: atual ? undefined : `Retomar o teste ${i + 1}`,
                        papel: 'outro',
                        desligado: atual,
                        liga: { 'data-do': `recall:${i}` },
                      } as const)
                    : undefined,
                })),
              },
            ]
          : []),
        { cru: '<p id="compareNote" role="status" data-fica></p>' },
        ...(d.agora
          ? [
              { texto: `Agora na mesa: <b>${d.agora}</b>` },
              {
                botoes: [
                  {
                    nome: d.jaGuardado ? 'Teste guardado' : 'Guardar este teste',
                    papel: 'outro',
                    icone: d.jaGuardado ? 'conferir' : 'guardar',
                    desligado: d.jaGuardado,
                    liga: { 'data-do': 'recordTest' },
                  } as const,
                  ...(d.testes.length
                    ? [
                        {
                          nome: 'Tirar o último teste',
                          papel: 'tirar',
                          liga: { 'data-do': 'clearTest', id: 'clearTest' },
                        } as const,
                      ]
                    : []),
                ],
              },
            ]
          : []),
        ...(d.nota ? [{ texto: d.nota, discreto: true }] : []),
      ],
      acoes: [...(d.acoes ?? []), VOLTAR],
    }
  }

/** Os testes guardados, com quem ainda pode voltar para a mesa. */
export const testesGuardados = (
  { tests, trials }: { tests: readonly string[]; trials?: readonly (readonly number[] | null)[] },
  { aberta, mesa }: { aberta: boolean; mesa: readonly number[] },
): DiarioDoJogo['testes'] =>
  tests.map((texto, i) => {
    const teste = trials?.length === tests.length ? trials[i] : null
    return { texto, retomar: aberta && !!teste, atual: teste?.join() === mesa.join() }
  })

/** "Para o adulto" e, no Realizador, "Meu registro": uma ideia por linha. */
export const paraOAdulto = ({
  registro,
  helena,
  jogo,
  nesteJogo,
  seAprende,
  comoAjudar,
  paraPerguntar,
  asTeclas,
  nota,
  conteudo = [],
}: {
  registro?: boolean
  helena?: string
  jogo: string
  /** Em que rodada a pessoa está, no registro dela. */
  nesteJogo?: string
  seAprende: string
  comoAjudar: string
  paraPerguntar: string
  asTeclas: string
  nota: string
  conteudo?: readonly Bloco[]
}): JanelaDoJogo => ({
  titulo: registro ? 'Meu registro' : 'Para o adulto',
  frase: jogo,
  simbolo:
    registro || !helena
      ? { icone: registro ? 'projeto' : 'adulto', cor: 'azul' }
      : { rosto: helena },
  fechar: { 'data-do': 'close' },
  conteudo: [
    {
      linhas: [
        ...(nesteJogo
          ? [{ titulo: 'Neste jogo', texto: nesteJogo, icone: 'mapa', cor: 'azul' } as const]
          : []),
        {
          titulo: registro ? 'O que você treina' : 'O que se aprende',
          texto: seAprende,
          icone: 'aprender',
          cor: 'roxo',
        },
        {
          titulo: registro ? 'Como praticar' : 'Como ajudar',
          texto: comoAjudar,
          icone: registro ? 'conferir' : 'ajudar',
          cor: registro ? 'verde' : 'rosa',
        },
        {
          titulo: registro ? 'Para pensar' : 'Para perguntar',
          texto: paraPerguntar,
          icone: 'perguntar',
          cor: 'azul',
        },
        { titulo: 'Os botões do jogo', texto: asTeclas, icone: 'continuar', cor: 'laranja' },
      ],
    },
    ...conteudo,
    { texto: nota, discreto: true },
  ],
  acoes: [VOLTAR],
})

const ESTRELAS = ['Nenhuma estrela', 'Uma estrela', 'Duas estrelas', 'Três estrelas']

/** A mesma janela do Arquiteto ao Realizador, onde a pessoa registra, testa e compara. */
export const adultoDasMaiores = ({
  registro,
  helena,
  jogo,
  seAprende,
  rodada,
  nomeDaRodada,
  estrelas,
  pergunta,
  noMapa = '',
}: {
  registro: boolean
  helena?: string
  jogo: string
  seAprende: string
  rodada: number
  nomeDaRodada: string
  estrelas: number
  /** A segunda pergunta da terceira rodada. */
  pergunta: string
  noMapa?: string
}) =>
  paraOAdulto({
    registro,
    helena,
    jogo,
    nesteJogo: registro
      ? `Rodada ${rodada + 1} de 3, ${nomeDaRodada}. ${ESTRELAS[estrelas]} até agora.`
      : undefined,
    seAprende,
    comoAjudar:
      'No diário, registre uma previsão. Mude uma condição, guarde dois testes e compare. Vale mostrar, falar ou escrever a explicação.',
    paraPerguntar:
      rodada === 2
        ? pergunta
        : rodada === 1
          ? 'Que dado você mudou? O que seria preciso verificar fora desta simulação?'
          : 'Quais são as restrições? Existe outro jeito de cumprir o objetivo?',
    asTeclas: `São três rodadas, e cada uma vale uma estrela. ${noMapa}Dica dá uma pista, Desfazer volta um passo e Recomeçar limpa a rodada. Nas simulações, use Guardar teste e mude um dado para comparar. Ouvir lê a atividade em voz alta.`,
    conteudo: registro
      ? [
          {
            botoes: [
              {
                nome: 'Abrir o meu diário',
                papel: 'outro',
                icone: 'diario',
                liga: { 'data-do': 'words' },
              },
            ],
          },
        ]
      : [],
    nota: 'Simulação educativa com valores fictícios. O texto livre do diário fica nesta aba.',
  })
