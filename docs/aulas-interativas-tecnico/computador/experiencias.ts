import type { Missao, Passo, Programa, Regra } from './missao'

type Modelo = Extract<Missao['oficina'], string>
const programas: Partial<Record<Modelo, Programa>> = {
  gravador: 'Ajustes',
  conversa: 'Mensagens',
  mural: 'Texto',
  amostra: 'Planilha',
  dados: 'Planilha',
  extrato: 'Banco',
  plano: 'Banco',
  oferta: 'Mercado',
  preco: 'Mercado',
  juros: 'Banco',
  credito: 'Banco',
  jornal: 'Jornal',
  prazo: 'Investimentos',
  indice: 'Investimentos',
  retirada: 'Banco',
  garantia: 'Investimentos',
  bolsa: 'Investimentos',
  anuncio: 'Mercado',
}
/** Cada ensaio é um conjunto de controles que a criança testa. O porquê fica na pergunta final. */
export function investigar(
  oficina: Modelo,
  nome: string,
  demonstracao: string,
  dica: string,
  ensaios: [string, string][],
  texto: string,
  conclusao: string,
  distrator: string,
  fim: string,
): Missao {
  const app = programas[oficina] ?? 'Laboratório'
  const passos: Passo[] = ensaios.map(([config, say], i) => [
    `Teste ${i + 1}`,
    app,
    `${say} Use Testar.`,
    dica,
    `ensaio:${config}`,
  ])
  const confere: Regra[] = ensaios.map(([config, say]) => [`ensaio:${config}`, 'sim', say])
  const certa = nome.codePointAt(1)! % 2
  const opcoes = certa ? [distrator, conclusao] : [conclusao, distrator]
  return {
    nome,
    demonstracao,
    oficina,
    apps: app,
    fala: `${ensaios[0]![1]} Compare os testes antes de concluir.`,
    dica,
    passos: [
      ...passos,
      ['Explicar', '', 'Abra Comparar testes e responda à pergunta abaixo.', dica, 'respondeu'],
    ],
    faz: ['prever Ainda vou descobrir', ...ensaios.map(([config]) => `ensaiar ${config}`)],
    confere,
    perguntas: [{ texto, opcoes, certa, dica }],
    fim,
  }
}
type Rede = NonNullable<Missao['fluxo']>['inicial']
export function programar(
  nome: string,
  demonstracao: string,
  fala: string,
  dica: string,
  entradas: number[],
  rede: Rede,
  saidas: number[],
  fim: string,
  inicial: Rede = [],
): Missao {
  const ramo = rede.some(([op]) => ['par', 'maior', 'menor', 'igual'].includes(op))
  const confere: Regra[] = saidas.map((n, i) => [
    `resultado:${i}`,
    String(n),
    `Com a entrada ${entradas[i]}, use Um passo e confira onde a regra mudou.`,
  ])
  if (ramo) confere.push(['caminhos', 'sim', 'Use uma pergunta para separar os dois caminhos.'])
  return {
    nome,
    demonstracao,
    fala,
    dica,
    apps: 'Fluxograma',
    fluxo: { entradas, inicial },
    passos: [
      ['Programar', 'Fluxograma', fala, dica, 'fluxo'],
      [
        'Testar as entradas',
        'Fluxograma',
        'Selecione cada entrada e use Rodar. Ao editar, repita os testes.',
        dica,
        entradas.map((_, i) => `resultado:${i}`).join(' + '),
      ],
    ],
    faz: [`fluxo ${JSON.stringify(rede)}`, ...entradas.map((_, i) => `rodar ${i}`)],
    confere,
    fim,
  }
}
