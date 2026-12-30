import { gunzipSync, gzipSync } from 'node:zlib'
import { modosGeo, operadores } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { z } from 'zod'
import { catalogo } from '../components/simulador/pessoal/catalogo'
import type { Disco } from '../components/simulador/pessoal/modelo'
import { isReadonlyImpersonation } from '../lib/act'
import { learnerIdentity } from '../lib/learner-identity'
import type { SessionUser } from '../lib/types'
import { bufferFromStream, gravarDiscoUgc, lerDiscoUgc } from './r2'

const maxZip = 8 * 1024 * 1024,
  maxJson = 32 * 1024 * 1024
const texto = z.string(),
  numero = z.number().finite(),
  id = z.string().uuid()
const vinculo = z.union([id, z.literal('')])
const ponto = z.tuple([numero, numero]),
  pontos = z.array(ponto).min(3).max(8)
const grade = z.array(z.array(texto).min(1).max(26)).min(1).max(201)
const cor = z.string().regex(/^#[0-9a-f]{6}$/i)
const arquivoDados = z
  .object({
    titulo: texto,
    texto,
    negrito: z.boolean(),
    estilo: texto,
    imagem: vinculo,
    legenda: texto,
    fonte: texto,
    comentario: texto,
    cabecalho: texto,
    tabela: texto,
    paginas: z
      .array(
        z
          .object({
            titulo: texto,
            texto,
            notas: texto,
            imagem: vinculo.optional(),
            grafico: vinculo.optional(),
          })
          .strict(),
      )
      .min(1),
    tema: numero,
    acento: cor,
    grade,
    cenario: grade,
    coluna: numero.int().min(0).max(25),
    marcas: z.array(
      z
        .object({
          tipo: texto,
          cor,
          pontos: z.array(numero).min(2),
          espessura: numero,
          camada: numero,
          texto: texto.optional(),
          angulo: numero.optional(),
          fonte: texto.optional(),
          preencher: z.boolean().optional(),
        })
        .strict(),
    ),
    largura: numero.positive().max(8192),
    altura: numero.positive().max(8192),
    transparente: z.boolean(),
    rede: z
      .array(
        z.tuple([
          z.enum(operadores),
          numero,
          numero.int().min(0).max(10),
          numero.int().min(0).max(10),
        ]),
      )
      .max(10),
    entrada: numero,
    lista: texto,
    casos: z.array(z.object({ entrada: numero, lista: texto, esperado: texto }).strict()),
    geo: z.tuple([pontos, numero.int().min(1).max(100), z.enum(modosGeo)]),
    base: pontos,
    escala: numero.positive(),
    unidade: texto,
    medidas: texto,
  })
  .partial()
  .strict()
const versaoArquivo = z.object({ data: numero, dados: arquivoDados }).strict()
const discoSchema = z
  .object({
    pastas: z.array(texto),
    arquivos: z.array(
      versaoArquivo.extend({
        id,
        nome: texto,
        pasta: texto,
        lixo: z.boolean().optional(),
        tipo: z.enum(['Desenho', 'Texto', 'Slides', 'Geometria', 'Fluxograma', 'Planilha']),
        versoes: z.array(versaoArquivo).max(12),
      }),
    ),
  })
  .strict()

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const resposta = (status: number) => new Response(null, { status, headers })
function decodificar(b: Buffer) {
  return gunzipSync(b, { maxOutputLength: maxJson })
}
export function rotaDoDisco(
  publico: 'kids' | 'adult',
  sessao: () => Promise<SessionUser | null>,
  faixa: (s: SessionUser) => Promise<AgeBand | null>,
  storage = { ler: lerDiscoUgc, gravar: gravarDiscoUgc },
) {
  async function atender(req: Request) {
    const s = await sessao()
    // O Família também admite uma sessão vencida para exibição. O disco exige a sessão válida.
    if (!s?.sessionExpiresAt || !(Date.parse(s.sessionExpiresAt) > Date.now())) return resposta(401)
    const aluno = learnerIdentity(s, publico)
    if (!aluno || isReadonlyImpersonation(s) || req.headers.get('x-sz-viewer') !== aluno.learnerId)
      return resposta(403)
    const banda = await faixa(s)
    if (!banda || banda !== req.headers.get('x-sz-faixa')) return resposta(403)
    const key = [
      'meu-computador',
      'v1',
      process.env.RAILWAY_ENVIRONMENT_ID ?? 'local',
      publico,
      encodeURIComponent(aluno.learnerId),
      banda + '.json.gz',
    ].join('/')
    const tag = req.headers.get('x-sz-revisao')
    if (tag !== null && tag !== 'novo' && !/^"[a-f0-9-]{1,80}"$/i.test(tag)) return resposta(400)
    const gravar = req.method === 'PUT'
    try {
      const atual = await storage.ler(key, gravar ? null : tag, maxZip)
      if (!atual) return resposta(204)
      if (!gravar) {
        const body = atual.bytes
          ? decodificar(atual.bytes).toString('utf8')
          : '{"arquivos":[],"pastas":[]}'
        return new Response(body, {
          headers: { ...headers, 'Content-Type': 'application/json', 'x-sz-revisao': atual.versao },
        })
      }
      if (!tag || tag !== atual.versao) return resposta(409)
      if (!req.body) return resposta(400)
      let disco: Disco
      try {
        const zip = req.headers.get('content-type') === 'application/gzip'
        const bytes = await bufferFromStream(req.body, zip ? maxZip : maxJson)
        const valor = JSON.parse((zip ? decodificar(bytes) : bytes).toString('utf8'))
        // Validar sem reordenar as chaves usadas na comparação com a cópia local.
        discoSchema.parse(valor)
        disco = valor
      } catch {
        return resposta(422)
      }
      const ids = new Map(disco.arquivos.map((f) => [f.id, f.tipo]))
      if (
        ids.size !== disco.arquivos.length ||
        disco.arquivos.some((f) => !catalogo(banda).includes(f.tipo))
      )
        return resposta(422)
      // Uma exclusão é sempre uma ida à Lixeira. Nunca aceite um disco truncado.
      if (atual.bytes) {
        const antes: Disco = JSON.parse(decodificar(atual.bytes).toString('utf8'))
        if (
          antes.arquivos.some((f) => ids.get(f.id) !== f.tipo) ||
          antes.pastas.some((p) => !disco.pastas.includes(p))
        )
          return resposta(422)
      }
      const body = gzipSync(JSON.stringify(disco))
      if (body.length > maxZip) return resposta(413)
      const confirmacao = new Headers(headers)
      const ok = await storage.gravar(
        { key, body, contentType: 'application/gzip' },
        atual.versao,
        (tag) => confirmacao.set('x-sz-revisao', tag),
      )
      return ok ? new Response(null, { status: 204, headers: confirmacao }) : resposta(409)
    } catch {
      return resposta(503)
    }
  }
  return { GET: atender, PUT: atender }
}
