import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { editable } from './editavel'
import { isSpark, margemDeEdicao, reviewPoses } from './faisca'
import { art, read, sha, work } from './kit'
import { receive, request } from './mcp'
import { register } from './medidas'
import { template, templates } from './modelos'
import { kitFor } from './pacote'
import {
  build,
  film,
  matchesBuild,
  model,
  paths,
  published,
  refresh,
  report,
  root,
} from './producao'
import { type Entry, inspect, pathSVG, recipe } from './receita'
import { render } from './render'
import { adjust, mixedAudio, previewFrame, timeline } from './revisao'
import { assemble, batch, diagnosis, group } from './unidade'

const port = process.argv.includes('--porta-alternativa') ? 48727 : 48726
const origin = 'http://127.0.0.1:' + port
const session = crypto.randomUUID()
const sources = join(art, '../estudio')
const scenes = () =>
  [...readdirSync(sources), ...readdirSync(join(art, 'ilustracoes'))]
    .filter((f) => /^[a-z0-9-]+\.svg$/.test(f))
    .map((f) => f.slice(0, -4))
let entries = refresh()
const working = new Set<string>()
function guest(e: Entry, index: number) {
  const line = recipe.parse(JSON.parse(read(e.file))).dialogos[index]
  if (!line || !e.c.elenco.includes(line.ator) || !/^fala-[a-z0-9-]+$/.test(line.tomada))
    throw Error('Salve uma intervenção com uma tomada nova iniciada por fala-')
  return {
    ...e,
    id: e.id + '/' + line.tomada,
    c: { ...e.c, locutor: line.ator },
    texto: line.fala,
    hash: sha(line.fala),
    take: line.tomada,
  }
}
export function deliver(e: Entry) {
  const film = published(e)
  const dir = film || paths(e, false).folder || paths(e, true).folder
  if (!dir) throw Error('Monte a cena antes de entregar.')
  const entry = report(e)
  if (entry.erro) throw Error(entry.erro)
  const parent = join(
    homedir(),
    'Videos',
    'Sistema Zero - Estudio SVG',
    'Projetos',
    e.curso,
    e.c.clipe,
  )
  const name =
    (film ? 'filme-' : entry.projeto ? 'projeto-' : 'ensaio-') +
    new Date().toISOString().replace(/[:.]/g, '-')
  mkdirSync(parent, { recursive: true })
  const dest = join(parent, name)
  mkdirSync(dest)
  for (const f of [
    e.c.clipe + '.edisvg',
    'aula.mp4',
    'voz.mp3',
    'sons.json',
    'gestos.json',
    'legendas.vtt',
    'origem.json',
    'ensaio.json',
    'narracao.mp3',
    'quadros.png',
    'pausas.json',
    'verificado.json',
    'producao.json',
  ]) {
    if (existsSync(join(dir, f))) copyFileSync(join(dir, f), join(dest, f))
  }
  copyFileSync(e.file, join(dest, 'direcao.json'))
  for (const d of recipe.parse(JSON.parse(read(e.file))).dialogos) {
    for (const ext of ['.txt', '.mp3', '.json', '.origem.json']) {
      const name = d.tomada + ext
      if (existsSync(join(work, name))) copyFileSync(join(work, name), join(dest, name))
    }
  }
  return dest
}
function detail(e: Entry, draft = false) {
  const stats = report(e)
  const preset = existsSync(e.file) ? read(e.file) : ''
  const source = !preset && isSpark(e) ? { ...e, file: model(e) } : e
  const fresh = (path: string | undefined, silent: boolean) => {
    if (!path) return
    try {
      if (matchesBuild(source, silent, path)) return path
    } catch {
      return
    }
  }
  const file = (!draft && fresh(stats.projeto, false)) || fresh(stats.ensaio, true)
  if (file && file === stats.ensaio) draft = true
  let movie: string | undefined
  try {
    if (!draft) movie = published(e)
  } catch {}
  const status = file ? JSON.parse(read(join(file, 'producao.json'))) : null
  return {
    ...stats,
    folder: file,
    margem: margemDeEdicao(e),
    edicao: preset ? sha(preset) : '',
    spec: JSON.parse(preset || read(model(e))),
    adaptar: isSpark(e) ? reviewPoses(e) : [],
    objetos: e.c.objetos ?? [],
    gravacoes: preset
      ? recipe.parse(JSON.parse(preset)).dialogos.map((d) => ({
          tomada: d.tomada,
          pronta:
            existsSync(join(work, d.tomada + '.mp3')) && existsSync(join(work, d.tomada + '.json')),
        }))
      : [],
    fala: e.texto,
    control: e.c.eventos,
    planos: e.c.planos,
    artes: scenes(),
    modelos: templates,
    filme: movie,
    avisos: status?.avisos || [],
    rascunho: status?.rascunho,
  }
}
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
}
const json = (body: unknown, status = 200) => Response.json(body, { headers, status })
function media(path: string, req: Request, mime: string) {
  const file = Bun.file(path)
  const range = req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
  const h = { ...headers, 'Content-Type': mime, 'Accept-Ranges': 'bytes' }
  if (!range) return new Response(file, { headers: h })
  const start = Number(range[1]),
    end = Math.min(file.size - 1, range[2] ? Number(range[2]) : file.size - 1)
  if (start > end) return new Response(null, { status: 416 })
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: { ...h, 'Content-Range': 'bytes ' + start + '-' + end + '/' + file.size },
  })
}
const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  idleTimeout: 240,
  maxRequestBodySize: 25000000,
  async fetch(req, server) {
    try {
      const u = new URL(req.url)
      if (
        req.headers.get('host') !== '127.0.0.1:' + port ||
        (req.headers.has('origin') && req.headers.get('origin') !== origin)
      )
        return json('Acesso local apenas', 403)
      if (req.method === 'GET' && u.pathname === '/versao') return json({ camera: 2 })
      if (req.method === 'GET' && u.pathname === '/')
        return new Response(
          read(join(import.meta.dir, 'painel.html'))
            .replace('/*OFICINA*/', () => read(join(import.meta.dir, 'oficina.js')))
            .replaceAll('__TOKEN__', session),
          { headers: { ...headers, 'Content-Type': 'text/html;charset=utf-8' } },
        )
      if (req.method === 'GET' && u.pathname === '/fila') return json(entries.map(report))
      if (req.method === 'GET' && u.pathname === '/arte') {
        const name = u.searchParams.get('nome') || ''
        if (!scenes().includes(name)) return json('Arte ausente', 404)
        return new Response(Bun.file(pathSVG(name)), {
          headers: {
            ...headers,
            'Content-Type': 'image/svg+xml',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
          },
        })
      }
      const e = entries.find((row) => row.id === u.searchParams.get('id'))
      if (!e) return json('Escolha um clipe', 404)
      if (req.method === 'GET') {
        if (u.pathname === '/unidade') return json(group(entries, e).map(diagnosis))
        if (u.pathname === '/trilhas') return json(timeline(e))
        if (u.pathname === '/mix') return media(mixedAudio(e), req, 'audio/mpeg')
        if (u.pathname === '/historico') {
          const dir = join(root, 'historico', e.curso, e.c.clipe)
          if (!existsSync(dir)) return json([])
          return json(
            readdirSync(dir)
              .filter((f) => /^[a-f0-9]{64}\.json$/.test(f))
              .map((f) => {
                const text = read(join(dir, f))
                if (sha(text) + '.json' !== f) throw Error('Versão alterada fora do histórico')
                return { versao: f.slice(0, 10), pecas: JSON.parse(text).pecas }
              }),
          )
        }
        if (u.pathname === '/detalhe') return json(detail(e))
        if (u.pathname === '/quadros') {
          const dir =
            u.searchParams.get('previa') === '1'
              ? paths(e, true).folder
              : paths(e, false).folder || paths(e, true).folder
          if (dir) return media(join(dir, 'quadros.png'), req, 'image/png')
        }
        if (u.pathname === '/trecho') {
          const dir = paths(e, false).folder
          if (dir && existsSync(join(dir, 'trecho.mp4')))
            return media(join(dir, 'trecho.mp4'), req, 'video/mp4')
        }
        if (u.pathname === '/filme') {
          const dir = published(e)
          if (dir) return media(join(dir, 'aula.mp4'), req, 'video/mp4')
        }
        if (u.pathname === '/voz' && report(e).voz)
          return media(join(work, e.take + '.mp3'), req, 'audio/mpeg')
        if (u.pathname === '/pedido-fala')
          return json(request(guest(e, Number(u.searchParams.get('i')))))
        if (u.pathname === '/ouvir-fala') {
          const line = recipe.parse(JSON.parse(read(e.file))).dialogos[
            Number(u.searchParams.get('i'))
          ]
          if (!line || !existsSync(join(work, line.tomada + '.mp3')))
            return json('Tomada ausente', 404)
          return media(join(work, line.tomada + '.mp3'), req, 'audio/mpeg')
        }
        if (u.pathname === '/pedido' && !report(e).voz && !report(e).piloto) return json(request(e))
        return json('Arquivo indisponível', 404)
      }
      if (
        req.method !== 'POST' ||
        req.headers.get('x-sessao') !== session ||
        req.headers.get('origin') !== origin
      )
        return json('Reabra o painel', 403)
      if (working.size) return json('Já existe uma tarefa em curso. Aguarde a conclusão.', 409)
      working.add(e.id)
      server.timeout(req, 0)
      try {
        if (u.pathname === '/modelo') return json(template(await req.json()))
        if (u.pathname === '/kit') return json({ ...detail(e), kit: true, entrega: kitFor(e) })
        if (u.pathname === '/tempo') {
          register(e, await req.json())
          return json(detail(e))
        }
        if (
          u.pathname === '/editavel' ||
          u.pathname === '/editavel-aula' ||
          u.pathname === '/editavel-ensaio'
        ) {
          const rows = u.pathname === '/editavel' ? [e] : group(entries, e)
          const entrega = await editable(rows, u.pathname === '/editavel-ensaio')
          return json({ ...detail(e, u.pathname === '/editavel-ensaio'), entrega, editavel: true })
        }
        if (u.pathname === '/unir')
          return json({ ...detail(e), entrega: (await assemble(entries, e)).pasta })
        if (u.pathname === '/lote-aula' || u.pathname === '/ensaio-aula') {
          const lote = await batch(entries, e, u.pathname === '/lote-aula' ? 'lote' : 'ensaio')
          return json({ ...detail(e, u.pathname === '/ensaio-aula'), lote })
        }
        if (u.pathname === '/boca') {
          await adjust(e, await req.json())
          return json(detail(e))
        }
        if (u.pathname === '/quadro') {
          const { frame, version } = await req.json()
          return media(await previewFrame(e, frame, version), req, 'image/png')
        }
        if (u.pathname === '/trecho') {
          const { start, end } = await req.json()
          const dir = await build(e, false)
          await render(e.key, true, dir, false, { start, end })
          return json({ ...detail(e), trecho: true })
        }
        if (u.pathname === '/entregar') {
          const zip = await editable([e], !report(e).projeto)
          const folder = deliver(e)
          copyFileSync(zip, join(folder, e.c.clipe + '.zip'))
          return json({ ...detail(e), entrega: folder })
        }
        if (u.pathname === '/salvar') {
          const data = await req.json()
          const current = existsSync(e.file) ? read(e.file) : ''
          if ((current ? sha(current) : '') !== data.edicao)
            throw Error('A direção mudou em outra sessão. Reabra o clipe.')
          const spec = recipe.parse(data.spec)
          inspect(e, spec)
          const backup = join(root, 'historico', e.curso, e.c.clipe)
          mkdirSync(backup, { recursive: true })
          if (current && !existsSync(join(backup, sha(current) + '.json')))
            writeFileSync(join(backup, sha(current) + '.json'), current, { flag: 'wx' })
          mkdirSync(dirname(e.file), { recursive: true })
          const tmp = e.file + '.' + crypto.randomUUID()
          writeFileSync(tmp, JSON.stringify(spec, null, 2) + '\n', { flag: 'wx' })
          renameSync(tmp, e.file)
        } else if (u.pathname === '/importar-fala') {
          const form = await req.formData(),
            file = form.get('voz')
          if (!(file instanceof File) || form.get('edicao') !== sha(read(e.file)))
            throw Error('Verifique a gravação e a revisão da receita.')
          const entry = guest(e, Number(form.get('i')))
          receive(entry, Buffer.from(await file.arrayBuffer()), String(form.get('geracao') ?? ''))
        } else if (u.pathname === '/importar') {
          if (report(e).piloto || report(e).voz)
            throw Error('Tomada existente. Use a revisão já registrada.')
          const form = await req.formData(),
            f = form.get('voz')
          if (!(f instanceof File)) throw Error('Selecione a voz do clipe')
          receive(e, Buffer.from(await f.arrayBuffer()), String(form.get('geracao') || ''))
        } else if (['/ensaio', '/montar', '/render'].includes(u.pathname)) {
          const silent = u.pathname === '/ensaio'
          const source = silent && isSpark(e) && !existsSync(e.file) ? { ...e, file: model(e) } : e
          const dir = await build(source, silent)
          if (u.pathname === '/render') await film(e)
          else if (u.pathname === '/montar') await render(e.key, false, dir)
        } else if (u.pathname === '/atualizar') entries = refresh()
        else throw Error('Operação desconhecida')
        return json(detail(entries.find((row) => row.id === e.id) ?? e, u.pathname === '/ensaio'))
      } finally {
        working.delete(e.id)
      }
    } catch (error) {
      return json(error instanceof Error ? error.message : String(error), 400)
    }
  },
})
console.log('Estúdio de aulas em ' + server.url)
