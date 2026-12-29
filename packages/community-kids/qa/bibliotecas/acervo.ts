import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
} from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'

/** O id que a importação dá à atividade ainda não publicada (`stableUuid` do members). */
function idDaImportacao(biblioteca: string, chave: string) {
  const espaco = 'sistemazero.matematica.olimpica'
  const estavel = (valor: string) => {
    const h = createHash('sha256').update(`activity-manifest-v1:${valor}`).digest('hex')
    const variante = ((Number.parseInt(h[16]!, 16) & 3) | 8).toString(16)
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variante}${h.slice(17, 20)}-${h.slice(20, 32)}`
  }
  return estavel(`activity:${estavel(`library:${espaco}:${biblioteca}`)}:${espaco}:${chave}`)
}

/** O acervo vigente das bibliotecas e dos desafios, lido dos manifestos de importação do repositório. */
export const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
export type Faixa = (typeof FAIXAS)[number]
const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
const AULAS = resolve(import.meta.dir, '../../../../docs/aulas-interativas')

export type Atividade = {
  activityId: string
  revisionId: string
  chave: string
  title: string
  publicacao: ActivityPublicationContent
}
export type Biblioteca = {
  /** `construtor/matematica/basico`, `faisca/computacao/desafio`, `inventor/matematica/prova-canguru-e`. */
  nome: string
  faixa: Faixa
  libraryId: string
  licenseId: string
  title: string
  arquivos: string[]
  atividades: Atividade[]
}

export function uuid(texto: string) {
  const h = createHash('sha256').update(texto).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}

function fontes(faixa: Faixa) {
  const base = join(AULAS, faixa)
  const lista: { nome: string; arquivos: string[] }[] = []
  const pasta = (caminho: string) => (existsSync(caminho) ? readdirSync(caminho).sort() : [])
  const mat = join(base, 'bibliotecas/matematica-olimpica/importacao')
  const fin = join(base, 'bibliotecas/educacao-financeira/importacao')
  for (const nivel of NIVEIS) {
    const partes = pasta(mat).filter((f) => f.startsWith(`matematica-${faixa}-${nivel}-`))
    // Faísca e Explorador: a última parte é a edição de jogos; as anteriores ficaram como histórico.
    const vigentes = faixa === 'faisca' || faixa === 'explorador' ? partes.slice(-1) : partes
    lista.push({
      nome: `${faixa}/matematica/${nivel}`,
      arquivos: vigentes.map((f) => join(mat, f)),
    })
    lista.push({
      nome: `${faixa}/financeira/${nivel}`,
      arquivos: pasta(fin)
        .filter((f) => f.includes(`-${nivel}-jogos-`))
        .map((f) => join(fin, f)),
    })
    lista.push({
      nome: `${faixa}/computacao/${nivel}`,
      arquivos: [join(base, `bibliotecas/computacao/${nivel}.json`)],
    })
  }
  const desafio = (nome: string, arquivo: string) => {
    if (existsSync(arquivo)) lista.push({ nome: `${faixa}/${nome}`, arquivos: [arquivo] })
  }
  for (const f of pasta(join(base, 'computacao/avaliacoes')))
    desafio('computacao/desafio', join(base, 'computacao/avaliacoes', f))
  for (const f of pasta(fin).filter((f) => /-(desafio|avaliacao)-/.test(f)))
    desafio('financeira/desafio', join(fin, f))
  desafio(
    'matematica/desafio',
    join(base, 'matematica-olimpica/desafios/importacao/matematica-faisca-desafio-final.json'),
  )
  const provas = join(base, 'matematica-olimpica/simulados')
  if (existsSync(join(provas, 'composicao.json')))
    for (const prova of JSON.parse(readFileSync(join(provas, 'composicao.json'), 'utf8')) as {
      id: string
      arquivos: string[]
    }[])
      if (Array.isArray(prova.arquivos))
        lista.push({
          nome: `${faixa}/matematica/${prova.id.replace(/^avaliacao-/, 'prova-')}`,
          arquivos: prova.arquivos.map((f) => join(provas, 'importacao', f)),
        })
  for (const f of pasta(join(base, 'bibliotecas/missao-saber/avaliacoes-reservadas')))
    desafio(
      `missao-saber/${f.replace('.json', '')}`,
      join(base, 'bibliotecas/missao-saber/avaliacoes-reservadas', f),
    )
  return lista
}

/** As identidades publicadas: o mapa de Matemática do Construtor em diante só abre com elas. */
function identidades(faixa: Faixa) {
  const arquivo = join(AULAS, faixa, 'bibliotecas/matematica-olimpica/cadastro-staging.json')
  const mapa = new Map<string, { activityId: string; revisionId: string }>()
  if (!existsSync(arquivo)) return mapa
  const cadastro = JSON.parse(readFileSync(arquivo, 'utf8')) as {
    libraries: {
      slug: string
      items?: { key: string; activityId: string; revisionId: string }[]
    }[]
  }
  for (const biblioteca of cadastro.libraries)
    for (const item of biblioteca.items ?? []) mapa.set(`${biblioteca.slug}:${item.key}`, item)
  return mapa
}

export function carregarAcervo() {
  const bibliotecas: Biblioteca[] = []
  const avisos: string[] = []
  for (const faixa of FAIXAS) {
    const ids = identidades(faixa)
    for (const { nome, arquivos } of fontes(faixa)) {
      const atividades: Atividade[] = []
      let title = nome
      for (const arquivo of arquivos) {
        try {
          const manifesto = parseActivityManifestJson(readFileSync(arquivo, 'utf8'))
          if (manifesto.kind === 'library') title = manifesto.library.title
          const lista =
            manifesto.kind === 'library'
              ? manifesto.activities
              : 'activities' in manifesto
                ? (manifesto.activities as never[])
                : []
          for (const atividade of lista as unknown as {
            key: string
            content: Parameters<typeof materializeActivityManifestContent>[0]
          }[]) {
            const slug = `matematica-${faixa}-${nome.split('/')[2]}`
            const id = ids.get(`${slug}:${atividade.key}`)
            let n = 0
            const publicacao = ActivityPublicationContentSchema.parse(
              materializeActivityManifestContent(atividade.content, () =>
                uuid(`${nome}:${atividade.key}:${n++}`),
              ),
            )
            atividades.push({
              activityId: id?.activityId ?? idDaImportacao(slug, atividade.key),
              revisionId: id?.revisionId ?? uuid(`revisao:${nome}:${atividade.key}`),
              chave: atividade.key,
              title: publicacao.title,
              publicacao,
            })
          }
        } catch (causa) {
          avisos.push(`${nome}: ${arquivo.split(/[\\/]/).at(-1)}: ${String(causa).slice(0, 200)}`)
        }
      }
      if (atividades.length)
        bibliotecas.push({
          nome,
          faixa,
          libraryId: uuid(`biblioteca:${nome}`),
          licenseId: uuid(`licenca:${nome}`),
          title,
          arquivos,
          atividades,
        })
      else avisos.push(`${nome}: sem atividades`)
    }
  }
  return { bibliotecas, avisos }
}

if (import.meta.main) {
  const { bibliotecas, avisos } = carregarAcervo()
  for (const b of bibliotecas) {
    const etapas = b.atividades.reduce(
      (n, a) => n + (a.publicacao.variants[0]?.steps.length ?? 0),
      0,
    )
    console.log(b.nome, '|', b.title, '|', b.atividades.length, 'atividades |', etapas, 'rodadas')
  }
  console.log(avisos.join('\n'))
}
