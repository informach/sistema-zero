import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EDISVG_APP } from '../lib/edisvg'
import { refresh } from './catalogo'
import { conferirPausas, conferirRecortes, conferirRetomadas } from './conferir-pausas'
import { isSpark, sparkModel } from './faisca'
import { read, save, sha, work } from './kit'
import { remote, request, reuse } from './mcp'
import { montar } from './montar'
import { available, type Entry, inspect, prepare, recipe } from './receita'
import { render } from './render'
export const root = join(work, 'producao')
const hash = (path: string) => sha(readFileSync(path))
const revisions = [
  'montar.ts',
  'camera.ts',
  'receita.ts',
  'voz.ts',
  'som.ts',
  'expressoes.ts',
  'kit.ts',
  'reconciliar.ts',
  '../lib/edisvg.ts',
].map((p) => hash(join(import.meta.dir, p)))
for (const p of [
  '../../packages/edi-motion/src/acting.ts',
  '../../packages/edi-speech/src/phones.ts',
  'src/shared/production.ts',
])
  revisions.push(hash(join(EDISVG_APP, p)))
const archive = new Map([
  ['computacao-faisca-a01-p01', 'faisca-1'],
  ['computacao-faisca-a01-p02', 'faisca-2'],
  ['video-a1-abertura', 'pais'],
  ['olitef-arquiteto-fundamentos-a01-p01', 'arquiteto-1'],
])
export function paths(e: Entry, draft: boolean) {
  const dir = join(root, e.curso, e.c.clipe, draft ? 'ensaio' : 'gravado')
  const record = join(dir, 'atual.json')
  const state = existsSync(record) ? JSON.parse(read(record)) : null
  const folder = state ? join(dir, state.revisao) : undefined
  return { dir, record, state, folder }
}
function current(e: Entry, draft: boolean) {
  const r = recipe.parse(JSON.parse(read(e.file)))
  const { dependencies } = inspect(e, r)
  const deps = {
    ...dependencies,
    voz: draft ? 'estimada' : hash(join(work, e.take + '.mp3')),
    alinhamento: draft ? 'estimado' : hash(join(work, e.take + '.json')),
    dialogos: draft
      ? []
      : r.dialogos.map((d) =>
          ['.mp3', '.json', '.txt'].map((ext) => hash(join(work, d.tomada + ext))),
        ),
    motor: revisions,
  }
  return { r, deps, key: sha(JSON.stringify(deps)) }
}
export function matchesBuild(e: Entry, draft: boolean, folder: string) {
  const saved = paths(e, draft)
  return saved.folder === folder && saved.state.hash === current(e, draft).key
}
export function report(e: Entry) {
  const preset = existsSync(e.file)
  const legacy = archive.get(e.c.clipe)
  const prior = !!legacy && available(e) && existsSync(join(work, legacy, 'filme', 'aula.mp4'))
  let erro = ''
  const { folder, state } = paths(e, false)
  const draft = paths(e, true)
  if (preset && draft.state && !state)
    try {
      if (current(e, true).key !== draft.state.hash) erro = 'Ensaio desatualizado'
    } catch (error) {
      erro = String(error)
    }
  if (preset)
    try {
      const spec = recipe.parse(JSON.parse(read(e.file)))
      inspect(e, spec)
      if (state && available(e) && current(e, false).key !== state.hash)
        erro = 'Projeto desatualizado'
    } catch (error) {
      erro = String(error)
    }
  return {
    id: e.id,
    aula: e.c.aula,
    titulo: e.c.titulo,
    perfil: e.faixa,
    locutor: e.c.locutor,
    elenco: e.c.elenco,
    orientacao: e.c.direcao,
    origem: e.arquivo,
    clipe: e.c.clipe,
    receita: preset,
    voz: available(e),
    piloto: prior,
    projeto: available(e) ? folder : undefined,
    ensaio: draft.folder,
    erro,
  }
}
function writeRecord(path: string, value: unknown) {
  const tmp = path + '.' + crypto.randomUUID()
  save(tmp, value)
  renameSync(tmp, path)
}
export async function build(e: Entry, draft: boolean) {
  if (!existsSync(e.file)) throw Error('Defina as artes em ' + e.file)
  if (!draft && !available(e) && !reuse(e))
    throw Error('Sem tomada alinhada. Use ensaio para revisar antes de gravar.')
  const { dir, record, state, folder } = paths(e, draft)
  const { r, deps, key } = current(e, draft)
  const filename = e.c.clipe + '.edisvg'
  if (folder && state.hash === key && existsSync(join(folder, filename))) return folder
  const revision = key.slice(0, 12) + '-' + crypto.randomUUID().slice(0, 8)
  const out = join(dir, revision)
  mkdirSync(out, { recursive: true })
  const existing = folder ? hash(join(folder, filename)) : null
  const plan = prepare(e, r, out, draft)
  if (!draft) {
    const { falhas, avisos } = conferirRecortes(plan.voice.pcm, plan.pauses)
    for (const aviso of [
      ...falhas,
      ...avisos,
      ...conferirPausas(plan.voice.pcm, plan.pauses),
      ...conferirRetomadas(plan.voice.pcm, plan.pauses),
    ])
      console.warn(e.id, aviso)
  }
  await montar(e.key, plan, folder)

  const summary = {
    revisao: revision,
    hash: key,
    entrada: deps,
    anterior: state?.revisao,
    edicaoAnterior: existing,
    avisos: plan.warnings,
    rascunho: draft,
  }
  save(join(out, 'producao.json'), summary)
  if (draft) renameSync(join(out, 'origem.json'), join(out, 'ensaio.json'))
  await render(e.key, false, out, draft)
  if (
    folder &&
    (hash(join(folder, filename)) !== existing ||
      JSON.parse(read(record)).revisao !== state.revisao)
  )
    throw Error('A edição mudou durante a montagem. Repita a comparação.')
  writeRecord(record, summary)
  return out
}
function filmKey(folder: string, e: Entry) {
  return sha(
    [
      hash(join(folder, e.c.clipe + '.edisvg')),
      hash(join(folder, 'origem.json')),
      hash(join(folder, 'legendas.vtt')),
      hash(join(import.meta.dir, 'render.ts')),
      hash(join(EDISVG_APP, '../ediaula/scripts/aula-automatica/importar-vetorial.ts')),
    ].join('/'),
  )
}
export function published(e: Entry) {
  const { folder, dir, state } = paths(e, false)
  if (!folder || !existsSync(e.file) || !available(e) || state.hash !== current(e, false).key)
    return
  const key = filmKey(folder, e)
  const path = join(dir, 'filmes', key.slice(0, 18))
  if (
    existsSync(join(path, 'verificado.json')) &&
    JSON.parse(read(join(path, 'verificado.json'))).hash === key
  )
    return path
}
// A união também verifica projetos já renderizados, inclusive de outra sessão.
// Refaça só a voz em pasta temporária, sem mexer no editável nem chamar o TTS.
export function validarPausas(e: Entry, folder: string) {
  if (!e.c.eventos.some((v: any) => v.pausaS)) return
  const tmp = mkdtempSync(join(tmpdir(), 'estudio-voz-'))
  try {
    const r = recipe.parse(JSON.parse(read(e.file)))
    const { voice, pauses } = prepare(e, r, tmp, false)
    for (const file of ['voz.mp3', 'pausas.json']) {
      if (hash(join(folder, file)) !== hash(join(tmp, file)))
        throw Error(
          e.id + ' · ' + file + ' difere da montagem. Confira a versão da voz e as pausas.',
        )
    }
    const { falhas, avisos } = conferirRecortes(voice.pcm, pauses)
    avisos.push(...conferirPausas(voice.pcm, pauses))
    if (falhas.length) throw Error([e.id, ...falhas].join('\n'))
    if (!avisos.length) return
    const assinatura = sha(JSON.stringify([e.id, sha(voice.pcm), pauses, avisos]))
    const escutas: Record<string, string> = JSON.parse(
      read(join(import.meta.dir, 'escutas-pausas.json')),
    )
    if (!escutas[assinatura]?.trim())
      throw Error(
        [
          e.id,
          ...avisos,
          'Ouça ' +
            join(folder, 'voz.mp3') +
            ' e confira o original. Corrija o alinhamento se necessário. Para uma pausa confirmada como natural, documente a escuta em escutas-pausas.json. Assinatura ' +
            assinatura,
        ].join('\n'),
      )
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

export async function film(e: Entry) {
  const { folder, state, dir } = paths(e, false)
  if (!folder || !available(e) || current(e, false).key !== state.hash)
    throw Error('Monte a revisão com a voz final antes de renderizar')
  if (state.avisos.length) throw Error(state.avisos.join(', '))
  validarPausas(e, folder)
  const file = e.c.clipe + '.edisvg'
  const projectHash = hash(join(folder, file))
  const key = filmKey(folder, e)
  const dest = join(dir, 'filmes', key.slice(0, 18))
  if (existsSync(join(dest, 'verificado.json'))) {
    const record = JSON.parse(read(join(dest, 'verificado.json')))
    if (record.hash !== key || record.video !== hash(join(dest, 'aula.mp4')))
      throw Error('A mídia já foi modificada. Verifique a edição existente.')
    return dest
  }
  const temp = dest + '-' + crypto.randomUUID()
  mkdirSync(temp, { recursive: true })
  for (const name of [
    file,
    'origem.json',
    'legendas.vtt',
    'producao.json',
    'pausas.json',
    'voz.mp3',
    'sons.json',
    'camera.json',
    'gestos.json',
  ])
    copyFileSync(join(folder, name), join(temp, name), constants.COPYFILE_EXCL)
  if (hash(join(temp, file)) !== projectHash) throw Error('Projeto alterado durante a cópia')
  await render(e.key, true, temp)
  const video = hash(join(temp, 'aula.mp4'))
  if (hash(join(folder, file)) !== projectHash)
    throw Error('Projeto alterado durante o render. Mídia preservada na pasta temporária.')
  save(join(temp, 'verificado.json'), { hash: key, video, projeto: projectHash })
  renameSync(temp, dest)
  return dest
}
export function model(e: Entry) {
  const actors = e.c.elenco.map((id: string, i: number) => ({
    id,
    x: i === 0 ? 220 : 1700 - (i - 1) * 360,
    y: i === 0 ? 135 : 274,
    escala: i === 0 ? 1.14 : 0.97,
  }))
  const template = isSpark(e)
    ? sparkModel(e)
    : {
        versao: 1,
        som: { palma: 1, abelha: 1, ambiente: 'nenhum', volume: 0.8 },
        cenario: e.papel === 'pais' ? 'sala' : e.faixa === 'faisca' ? 'tapete' : 'bancada',
        atores: actors,
        pecas: (e.c.objetos ?? ['exemplo']).map((name: string, i: number) => ({
          id: 'objeto-' + i,
          arte: name,
          x: 500 + (i % 4) * 250,
          y: 265 + Math.floor(i / 4) * 200,
        })),
        situacoes: [],
        dialogos: [],
        gestos: e.c.eventos
          .filter((v: any) => v.pose && e.c.elenco.includes(v.alvo))
          .map((v: any) => ({
            ator: v.alvo,
            em: { fala: v.ancora, vez: v.ocorrencia },
            pose: v.pose,
          })),
        camera: [],
      }
  const dir = join(root, 'modelos', e.curso)
  mkdirSync(dir, { recursive: true })
  const version = isSpark(e) ? '-' + sha(JSON.stringify([e.hash, template])).slice(0, 12) : ''
  const file = join(dir, e.c.clipe + version + '.json')
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(template, null, 2), { flag: 'wx' })
  return file
}
export { refresh }

if (import.meta.main) {
  const [cmd = 'fila', filter = '', lesson = '', ...rest] = process.argv.slice(2)
  const entries = refresh().filter(
    (e) =>
      (!filter || e.id === filter || e.curso === filter) &&
      (!lesson || e.c.aula === Number(lesson)),
  )
  if (!entries.length) throw Error('Curso, aula ou clipe não encontrado')
  mkdirSync(root, { recursive: true })
  if (cmd === 'fila') {
    const rows = entries.map(report)
    save(join(root, 'fila.json'), rows)
    console.log({
      trechos: rows.length,
      receitas: rows.filter((r) => r.receita).length,
      gravados: rows.filter((r) => r.voz || r.piloto).length,
      semReceita: rows.filter((r) => !r.receita).length,
      erros: rows.filter((r) => r.erro).length,
    })
  } else {
    if (['estimar', 'voz', 'pedido'].includes(cmd) && entries.length !== 1)
      throw Error('Selecione um clipe por operação de voz')
    if (
      ![
        'modelo',
        'pedido',
        'estimar',
        'voz',
        'ensaio',
        'filme-mudo',
        'montar',
        'filme',
        'lote',
        'quadros',
        'conferir-pausas',
      ].includes(cmd)
    )
      throw Error('Operação desconhecida')
    const result = []
    for (const e of entries) {
      try {
        let target: unknown
        if (cmd === 'modelo') target = model(e)
        else if (cmd === 'pedido') target = available(e) ? 'Já existe tomada' : request(e)
        else if (cmd === 'estimar' || cmd === 'voz') {
          if (available(e)) throw Error('Já existe narração para este texto')
          if (
            cmd === 'voz' &&
            (!lesson || !Number.isFinite(Number(rest[0])) || Number(rest[0]) <= 0)
          )
            throw Error('Informe aula e limite de créditos')
          if (cmd === 'voz') await build(e, true)
          target = await remote(e, cmd === 'voz' ? Number(rest[0]) : undefined)
        } else if (cmd === 'conferir-pausas') {
          const { folder } = paths(e, false)
          if (!folder) throw Error('Monte o projeto com a voz final antes de conferir')
          validarPausas(e, folder)
          target = 'Verificação automática concluída. Ouça as pausas em ' + join(folder, 'voz.mp3')
        } else if (cmd === 'filme') target = await film(e)
        else if (cmd === 'filme-mudo') {
          const { folder } = paths(e, true)
          if (!folder) throw Error('Rode o ensaio antes do filme mudo')
          target = await render(e.key, true, folder, true)
        } else if (cmd === 'quadros') {
          const folder = paths(e, false).folder
          if (!folder) throw Error('Monte o projeto antes de gerar quadros')
          await render(e.key, false, folder)
          target = folder
        } else {
          target = await build(e, cmd === 'ensaio')
          if (cmd === 'lote') target = await film(e)
        }
        console.log(e.id, target)
        result.push({ id: e.id, resultado: target })
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(e.id, msg)
        result.push({ id: e.id, erro: msg })
        process.exitCode = 1
      }
    }
    save(join(root, 'execucao-' + Date.now() + '.json'), result)
  }
}
