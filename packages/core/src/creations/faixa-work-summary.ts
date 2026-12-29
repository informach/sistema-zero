/**
 * O trabalho da faixa (Arquiteto e Visionário) como a equipe lê no Admin (plano "Pinta e Molda do
 * Visionário", seção 6, 18/12/2026): a Proposta, os critérios, os testes com pessoas, as decisões,
 * os créditos com a licença, os limites e os marcos, em seções de texto para LER. Nada aqui grava
 * nem decide.
 *
 * Só pelo subpath `@sistemazero/core/creations/faixa-work-summary` (fora do barril `creations`).
 * Puro e sem zod: o Admin importa no navegador. Lê os campos `arquiteto` e `visionario` do topo do
 * asset do Pinta ou do documento do Molda pelos saneadores de cada faixa (o que o documento traz
 * fora da régua não aparece).
 *
 * ⚠️ Os textos são da pessoa que criou: a tela mostra como texto, nunca como HTML.
 * ⚠️ Teste com pessoas: só o rótulo de quem testou e o resumo escrito por quem testou (nunca nome).
 */

import {
  ARQUITETO_WORK_KEY,
  type ArquitetoCriterioEstado,
  type ArquitetoReferenciaTipo,
  type ArquitetoWork,
  sanitizeArquitetoWork,
} from './arquiteto-work'
import {
  folgaDasEstimativas,
  resumoDosTestes,
  sanitizeVisionarioWork,
  VISIONARIO_LICENCA_ROTULOS,
  VISIONARIO_WORK_KEY,
  type VisionarioBate,
  type VisionarioMarcoEstado,
  type VisionarioPergunta,
  type VisionarioWork,
} from './visionario-work'

/** Uma seção de leitura: o título e as linhas, na ordem. */
export interface FaixaWorkSection {
  titulo: string
  linhas: string[]
}

export interface FaixaWorkSummary {
  /** A faixa mais alta com trabalho no documento. */
  faixa: 'arquiteto' | 'visionario'
  secoes: FaixaWorkSection[]
}

/** O nome que a equipe lê para cada tipo de crédito do Arquiteto. */
export const FAIXA_CREDITO_ROTULOS: Readonly<Record<ArquitetoReferenciaTipo, string>> = {
  mim: 'Feito por mim',
  reuso: 'Referência',
  ajuda: 'Contribuição',
  zappy: 'Sugestão de IA',
}

const ESTADO_DO_CRITERIO: Readonly<Record<ArquitetoCriterioEstado, string>> = {
  hipotese: 'Hipótese',
  conferido: 'Conferido',
  naoPassou: 'Não passou',
}

const PERGUNTA: Readonly<Record<VisionarioPergunta, string>> = {
  aberta: 'Pergunta aberta',
  tarefa: 'Tarefa',
  induz: 'Pergunta que induz (fora da conta)',
}

const BATE: Readonly<Record<VisionarioBate, string>> = {
  sim: 'Bateu com a intenção',
  parcial: 'Bateu em parte',
  nao: 'Não bateu',
}

const ESTADO_DO_MARCO: Readonly<Record<VisionarioMarcoEstado, string>> = {
  afazer: 'A fazer',
  fazendo: 'Fazendo',
  feito: 'Feito',
}

const encontros = (n: number) => (n === 1 ? '1 encontro' : `${n} encontros`)
const vezes = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`)
const juntar = (partes: (string | false | null | undefined)[]) =>
  partes.filter((parte): parte is string => Boolean(parte)).join(' · ')

function propostaSecao(v: VisionarioWork): FaixaWorkSection | null {
  const p = v.proposta
  if (!p) return null
  const linhas: string[] = []
  if (p.objetivo) linhas.push(`Objetivo: ${p.objetivo}`)
  if (p.publico) linhas.push(`Público: ${p.publico}`)
  for (const c of p.criterios)
    linhas.push(`Critério: ${c.nome} (${c.origem === 'parte' ? 'da parte' : 'da pessoa'})`)
  for (const item of p.primeira) linhas.push(`Na primeira versão: ${item.texto}`)
  for (const item of p.fora) linhas.push(`Fora desta versão: ${item.texto}`)
  return linhas.length ? { titulo: 'Proposta', linhas } : null
}

function criteriosSecao(a: ArquitetoWork): FaixaWorkSection | null {
  const linhas = (a.criterios ?? []).map((c) =>
    juntar([`${c.nome}: ${ESTADO_DO_CRITERIO[c.estado]}`, c.evidencia && `Viu: ${c.evidencia}`]),
  )
  return linhas.length ? { titulo: 'Critérios conferidos', linhas } : null
}

function testesSecao(v: VisionarioWork): FaixaWorkSection | null {
  const testes = v.testes ?? []
  if (!testes.length) return null
  const resumo = resumoDosTestes(testes)
  const criterios = new Map((v.proposta?.criterios ?? []).map((c) => [c.id, c.nome]))
  const linhas = [
    `${vezes(resumo.validos, 'teste conta', 'testes contam')}: ${resumo.entenderam} ${
      resumo.entenderam === 1 ? 'entendeu' : 'entenderam'
    }, ${resumo.emParte} em parte.`,
  ]
  if (resumo.induzidos)
    linhas.push(
      `${vezes(resumo.induzidos, 'teste ficou', 'testes ficaram')} fora da conta (a pergunta já dava a resposta).`,
    )
  if (resumo.barreiras.length) linhas.push(`Barreiras: ${resumo.barreiras.join('; ')}`)
  for (const t of testes)
    linhas.push(
      juntar([
        t.quem,
        PERGUNTA[t.pergunta],
        t.texto && `Perguntou: ${t.texto}`,
        t.entendeu && `Entendeu: ${t.entendeu}`,
        BATE[t.bate],
        t.criterio && criterios.has(t.criterio) && `Critério: ${criterios.get(t.criterio)}`,
      ]),
    )
  return { titulo: 'Testes com pessoas', linhas }
}

function decisoesSecao(a: ArquitetoWork): FaixaWorkSection | null {
  const criterios = new Map((a.criterios ?? []).map((c) => [c.id, c.nome]))
  const linhas = (a.decisoes ?? []).map((d) =>
    juntar([
      `Decidiu: ${d.decidi}`,
      d.criterio && criterios.has(d.criterio) && `Critério: ${criterios.get(d.criterio)}`,
      d.vi && `Viu: ${d.vi}`,
      d.aberto && `Em aberto: ${d.aberto}`,
    ]),
  )
  return linhas.length ? { titulo: 'Decisões', linhas } : null
}

function creditosSecao(a: ArquitetoWork, v: VisionarioWork | null): FaixaWorkSection | null {
  const linhas = (a.referencias ?? []).map((r) => {
    const licenca = v?.licencas?.[r.id]
    const mudei = v?.mudei?.[r.id]
    return juntar([
      r.nome,
      FAIXA_CREDITO_ROTULOS[r.tipo],
      licenca && `Licença: ${VISIONARIO_LICENCA_ROTULOS[licenca]}`,
      r.como && `Como ajudou: ${r.como}`,
      mudei && `O que mudou: ${mudei}`,
    ])
  })
  return linhas.length ? { titulo: 'Créditos', linhas } : null
}

function limitesSecao(v: VisionarioWork): FaixaWorkSection | null {
  const linhas = (v.limites ?? []).map((item) => item.texto)
  if (v.proximo) linhas.push(`Próximo passo: ${v.proximo}`)
  return linhas.length ? { titulo: 'Limites conhecidos', linhas } : null
}

function marcosSecao(v: VisionarioWork): FaixaWorkSection | null {
  const marcos = v.marcos ?? []
  if (!marcos.length) return null
  const linhas = marcos.map((m) =>
    juntar([
      m.nome,
      ESTADO_DO_MARCO[m.estado],
      `Estimou ${encontros(m.estimativa)}`,
      m.real !== null && `Levou ${encontros(m.real)}`,
      m.recado && `Recado: ${m.recado}`,
    ]),
  )
  const folga = folgaDasEstimativas(marcos)
  if (folga !== null)
    linhas.push(
      folga === 0
        ? 'Os marcos feitos levaram o que foi estimado.'
        : `Os marcos feitos levaram, em média, ${String(Math.abs(folga)).replace('.', ',')} ${
            Math.abs(folga) === 1 ? 'encontro' : 'encontros'
          } ${folga > 0 ? 'a mais' : 'a menos'} que o estimado.`,
    )
  return { titulo: 'Marcos', linhas }
}

/**
 * As seções de leitura do trabalho da faixa num documento entregue (asset do Pinta ou documento do
 * Molda). Nunca lança; sem trabalho do Arquiteto nem do Visionário, `null`.
 */
export function faixaWorkSummary(doc: unknown): FaixaWorkSummary | null {
  try {
    if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) return null
    const raw = doc as Record<string, unknown>
    const arquiteto = sanitizeArquitetoWork(raw[ARQUITETO_WORK_KEY]) ?? null
    const visionario = sanitizeVisionarioWork(raw[VISIONARIO_WORK_KEY]) ?? null
    if (!arquiteto && !visionario) return null
    const a: ArquitetoWork = arquiteto ?? {}
    const secoes = [
      visionario && propostaSecao(visionario),
      criteriosSecao(a),
      visionario && testesSecao(visionario),
      decisoesSecao(a),
      creditosSecao(a, visionario),
      visionario && limitesSecao(visionario),
      visionario && marcosSecao(visionario),
    ].filter((secao): secao is FaixaWorkSection => Boolean(secao))
    if (!secoes.length) return null
    return { faixa: visionario ? 'visionario' : 'arquiteto', secoes }
  } catch {
    return null
  }
}
