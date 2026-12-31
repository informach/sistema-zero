import type { ActivitySkillObservation } from '@sistemazero/core/activity-learning'
import aulas from './aulas.json'
import computacao from './computacao.json'
import financas from './financas.json'
import matematica from './matematica.json'
import referencias from './referencias.json'

// As chaves editoriais também incluem frases livres. Só traduzimos chaves da fonte certa.
// Cada linha contém título, explicação e proposta de prática. Aulas seguem as apostilas por faixa.
const areas = new Map([
  ['sistemazero.matematica.olimpica', 'Matemática'],
  ['sistemazero.matematica.olimpica.avaliacoes', 'Matemática'],
  ['informach.missao-saber.acervo', 'Missão Saber'],
  ['informach.educacao-financeira', 'Educação financeira'],
  ['informach.empreendedorismo', 'Empreendedorismo'],
  ['informach.digitacao', 'Digitação'],
  ['informach.computacao', 'Computação'],
  ['sistemazero.computacao.avaliacoes', 'Computação'],
])
const faixas = new Map(
  Object.entries({
    explorador: 'Explorador',
    construtor: 'Construtor',
    inventor: 'Inventor',
    arquiteto: 'Arquiteto',
    visionario: 'Visionário',
    realizador: 'Realizador',
  }),
)
function ler<T>(fonte: Record<string, T>, chave: string) {
  return Object.hasOwn(fonte, chave) ? fonte[chave] : undefined
}
export function ficha(fonte: string, chave: string) {
  const area = areas.get(fonte)
  const aula = area === 'Matemática' ? /^([a-z]+)-aula-(\d{1,2})$/.exec(chave) : null
  const codigo = area === 'Computação' ? chave.toUpperCase() : ''
  const dados = !area
    ? undefined
    : aula
      ? ler(aulas, `${aula[1]}-aula-${(aula[2] ?? '').padStart(2, '0')}`)
      : area === 'Educação financeira'
        ? ler(financas, chave)
        : area === 'Computação'
          ? (ler(computacao, codigo) ?? ler(matematica, chave))
          : ler(matematica, chave)
  const referencia = ler(referencias, codigo)
  const ano = codigo.slice(2, 4)
  const etapa = codigo.startsWith('EI')
    ? 'Educação infantil'
    : codigo.startsWith('EM')
      ? 'Ensino médio'
      : ano[0] === '0'
        ? `${ano[1]}º ano`
        : `${ano[0]}º ao ${ano[1]}º ano`
  return {
    area: area ?? 'Outras atividades',
    titulo: dados?.[0] ?? `Prática de ${area ?? 'outra biblioteca'}`,
    explicacao:
      dados?.[1] ??
      'A atividade já tem registros. A descrição desta habilidade ainda não está disponível.',
    casa:
      dados?.[2] ??
      'Peça que a pessoa mostre um passo da atividade. O que ela tentaria de outra forma?',
    identificada: !!dados,
    aula: aula && dados ? `${faixas.get(aula[1] ?? '')} · Aula ${Number(aula[2])}` : null,
    bncc: referencia ? { codigo, etapa, texto: referencia[0], pagina: referencia[1] } : null,
  }
}
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export function fichas(skills: readonly ActivitySkillObservation[]) {
  return skills
    .map((s) => {
      const dados = ficha(s.sourceNamespace, s.skillKey)
      return {
        ...dados,
        s,
        id: JSON.stringify([s.sourceNamespace, s.skillKey]),
        busca: normalizar([dados.titulo, dados.area, dados.bncc?.codigo, dados.aula].join(' ')),
      }
    })
    .sort(
      (a, b) =>
        (Date.parse(b.s.lastActivityAt ?? '') || 0) - (Date.parse(a.s.lastActivityAt ?? '') || 0) ||
        a.titulo.localeCompare(b.titulo, 'pt-BR'),
    )
}
export type Ficha = ReturnType<typeof fichas>[number]
