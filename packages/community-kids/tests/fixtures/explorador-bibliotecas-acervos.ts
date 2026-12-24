import {
  EXPLORADOR_AVANCADO_STOPS,
  EXPLORADOR_BASICO_STOPS,
} from '@sistemazero/core/activity-games'
import { VILA_MISSOES } from '@sistemazero/core/activity-games/vila'
import { estacao, festas, parque, vila } from '../../src/components/kids/computacao/catalogo'

/** As bibliotecas do Explorador para a prova no navegador, em JSON na saída (só nomes públicos). */
const uuid = (prefixo: string, n: number) =>
  `${prefixo}000000-0000-4000-8000-${String(n).padStart(12, '0')}`
let contador = 0
const item = (title: string, variantes: readonly string[] = []) => {
  contador += 1
  const n = contador
  return {
    activityId: uuid('9b', n),
    revisionId: uuid('9e', n),
    number: n,
    title,
    publishedAt: '2026-12-15T00:00:00.000Z',
    variants: variantes.map((nome, i) => ({ id: uuid('9a', n * 10 + i), title: nome })),
    levels: null,
    ...(variantes.length ? { ageBand: 'explorador', learningArea: 'computacao' } : {}),
  }
}
const acervo = (n: number, title: string, items: ReturnType<typeof item>[]) => ({
  biblioteca: {
    libraryId: uuid('9d', n),
    title,
    description: '',
    libraryLicenseId: uuid('9f', n),
  },
  items,
})

process.stdout.write(
  JSON.stringify({
    comandos: acervo(
      1,
      'Computação · Explorador · Básico',
      vila.map((title) => item(title, ['Explorar a vila'])),
    ),
    estacao: acervo(
      2,
      'Computação · Explorador · Intermediário',
      estacao.map((title) =>
        item(title, title === estacao[4] ? Object.values(festas) : ['Explorar a estação']),
      ),
    ),
    parque: acervo(
      3,
      'Computação · Explorador · Avançado',
      parque.map((title) => item(title, ['Explorar o parque'])),
    ),
    expedicao: acervo(
      4,
      'Matemática · Explorador · Básico',
      EXPLORADOR_BASICO_STOPS.map((stop) => item(stop.title)),
    ),
    expedicaoLonga: acervo(
      5,
      'Matemática · Explorador · Avançado',
      EXPLORADOR_AVANCADO_STOPS.map((stop) => item(stop.title)),
    ),
    // O nome das missões já sem o "· Vila das Moedas" repetido.
    vila: acervo(
      6,
      'Educação financeira · Explorador · Básico',
      VILA_MISSOES.map((missao) => item(missao.title)),
    ),
  }),
)
