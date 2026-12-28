/**
 * Trilha por faixa sem navegador: as marcações de cada curso (painel "Faixa e marcações") e a
 * trilha da área × faixa com as etapas na ordem (Admin › Faixas e trilhas), a partir do arquivo da
 * trilha no repositório. Passo a passo: docs/operations/cursos-passo-a-passo.md ("Trilha por faixa").
 *
 *   bun scripts/cursos/trilha-por-faixa.ts <passo> --trilha <arquivo> --ambiente staging --ator <uuid>
 *
 * `--ator` é obrigatório: o id da pessoa da equipe que roda (fica como autor das mudanças).
 *
 *   inspecionar  só leitura: os cursos do arquivo no ambiente (status e marcações), a trilha em uso
 *                da área e da faixa (itens) e o que os passos abaixo mudariam
 *   marcar       grava faixa, área, BNCC e competências de cada curso (só os que mudam)
 *   trilha       cria a trilha em rascunho ou põe os cursos nela, na ordem (só se mudar). Uma
 *                trilha já publicada não muda: as crianças veriam na hora. Para mudar mesmo
 *                assim, passe --trilha-publicada (o script mostra os itens de antes e de depois)
 *
 * Os cursos precisam estar importados no ambiente (o slug do manifesto). A trilha não é publicada
 * aqui: publicar a trilha (e os cursos) é no Admin. As marcações e a trilha são dados de cada
 * ambiente: a cópia para o adulto e a promoção não as levam. Produção exige --confirmo-producao.
 * Rodar de novo com tudo igual não muda nada.
 */
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { AMBIENTES, type Ambiente, noServico } from './lib/railway'
import {
  atorDaEquipe,
  avisoDaTrilhaPublicada,
  type CursoNoAmbiente,
  escolherTrilha,
  lerTrilha,
  type PlanoDaTrilha,
  planoDasMarcacoes,
  planoDaTrilha,
  type TrilhaNoAmbiente,
} from './lib/trilha-por-faixa'

const RAIZ = resolve(import.meta.dir, '../..')
const PASSOS = ['inspecionar', 'marcar', 'trilha'] as const
type Passo = (typeof PASSOS)[number]

const { values: op, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    trilha: { type: 'string' },
    ambiente: { type: 'string' },
    'id-da-trilha': { type: 'string' },
    ator: { type: 'string' },
    'confirmo-producao': { type: 'boolean', default: false },
    'trilha-publicada': { type: 'boolean', default: false },
  },
})
const passo = positionals[0] as Passo
if (!PASSOS.includes(passo)) throw new Error(`Passo: ${PASSOS.join(' | ')}`)
const ambiente = op.ambiente as Ambiente
if (typeof ambiente !== 'string' || !Object.hasOwn(AMBIENTES, ambiente))
  throw new Error('--ambiente staging | production')
if (ambiente === 'production' && !op['confirmo-producao'])
  throw new Error('Produção: confira em staging antes e passe --confirmo-producao')
if (!op.trilha) throw new Error('--trilha docs/aulas-interativas/<app>/trilha.json')
const ator = atorDaEquipe(op.ator)
const trilha = lerTrilha(JSON.parse(readFileSync(resolve(RAIZ, op.trilha), 'utf8')))

function membros<T>(pedido: Record<string, unknown>): Promise<T> {
  const codigo = readFileSync(join(import.meta.dir, 'remoto/trilha-por-faixa.mjs'), 'utf8')
  return noServico<T>(ambiente, 'members', codigo, {
    ...pedido,
    ambienteId: AMBIENTES[ambiente],
    publico: trilha.publico,
    ator,
  })
}

interface Leitura {
  bibliotecas: { slug: string; id: string; state: string }[]
  cursos: CursoNoAmbiente[]
  trilhas: (TrilhaNoAmbiente & {
    items: (TrilhaNoAmbiente['items'][number] & { title: string; state: string })[]
  })[]
}

async function ler(): Promise<Leitura> {
  return membros<Leitura>({
    acao: 'ler',
    bibliotecas: trilha.bibliotecas,
    slugs: trilha.cursos.map((curso) => curso.slug),
    area: trilha.area,
    faixa: trilha.faixa,
  })
}

/** O plano do passo `trilha` e a trilha lida (a que ele mudaria). */
function planejarTrilha(leitura: Leitura) {
  const atual = escolherTrilha(trilha, leitura.trilhas, op['id-da-trilha'])
  const plano = planoDaTrilha(trilha, leitura.cursos, atual, {
    bibliotecas: leitura.bibliotecas,
    trilhaPublicada: op['trilha-publicada'],
  })
  return { atual, plano }
}

/** O que o passo `trilha` faria, ou o motivo de ainda não dar. */
function previaDaTrilha(leitura: Leitura): PlanoDaTrilha | { erro: string } {
  try {
    return planejarTrilha(leitura).plano
  } catch (erro) {
    return { erro: (erro as Error).message }
  }
}

async function inspecionar() {
  const leitura = await ler()
  const porSlug = new Map(leitura.cursos.map((curso) => [curso.slug, curso]))
  let marcacoes: unknown
  try {
    marcacoes = planoDasMarcacoes(trilha, leitura.cursos).map((m) => ({
      curso: m.slug,
      muda: m.muda.length ? m.muda : 'nada',
    }))
  } catch (erro) {
    marcacoes = { erro: (erro as Error).message }
  }
  const plano = previaDaTrilha(leitura)
  console.log(
    JSON.stringify(
      {
        ambiente,
        trilha: `${trilha.nome} (${trilha.publico}, ${trilha.area}, ${trilha.faixa})`,
        cursos: trilha.cursos.map(({ slug }) => {
          const curso = porSlug.get(slug)
          return curso
            ? { slug, status: curso.status, ...curso.marcacoes }
            : { slug, falta: 'curso não importado' }
        }),
        bibliotecas: leitura.bibliotecas,
        trilhasEmUso: leitura.trilhas.map((t) => ({
          id: t.id,
          nome: t.name,
          status: t.status,
          itens: [...t.items]
            .sort((a, b) => a.position - b.position)
            .map((i) => `${i.title} (${i.state})`),
        })),
        passoMarcar: marcacoes,
        passoTrilha:
          'erro' in plano
            ? plano
            : plano.acao === 'criar'
              ? { acao: 'criar em rascunho', itens: plano.corpo.items.length }
              : plano.acao === 'mudar'
                ? {
                    acao: plano.publicada
                      ? 'pôr as etapas na ordem na trilha PUBLICADA (vai ao ar na hora)'
                      : 'pôr as etapas na ordem',
                    id: plano.id,
                  }
                : { acao: 'nada', id: plano.id },
      },
      null,
      2,
    ),
  )
}

async function marcar() {
  const plano = planoDasMarcacoes(trilha, (await ler()).cursos)
  const mudam = plano.filter((m) => m.muda.length > 0)
  if (mudam.length === 0) {
    console.log('As marcações dos cursos já estão como o arquivo da trilha.')
    return
  }
  const gravados = await membros<unknown>({ acao: 'marcar', marcacoes: mudam })
  console.log(JSON.stringify({ gravados }, null, 2))
}

async function porNaTrilha() {
  const { atual, plano } = planejarTrilha(await ler())
  if (plano.acao === 'nada') {
    console.log(`A trilha ${plano.id} já tem as etapas na ordem.`)
    return
  }
  if (plano.acao === 'mudar' && plano.publicada && atual)
    console.warn(`Atenção: ${avisoDaTrilhaPublicada(atual, plano.corpo.items)}`)
  const gravada = await membros<unknown>({ acao: 'trilha', plano })
  console.log(JSON.stringify({ acao: plano.acao, trilha: gravada }, null, 2))
  console.log(
    'Publique a trilha no Admin (Faixas e trilhas) depois de publicar os cursos e as bibliotecas.',
  )
}

if (passo === 'inspecionar') await inspecionar()
else if (passo === 'marcar') await marcar()
else await porNaTrilha()
