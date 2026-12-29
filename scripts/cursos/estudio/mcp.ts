/** Apenas o transporte MCP. O editor e o render nunca iniciam uma geração paga. */

import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { EDISVG_APP } from '../lib/edisvg'
import { art, read, save, sha, work } from './kit'
import type { Entry } from './receita'

const voices: Record<string, string> = {
  vivi: 'njR7TXxWdxcL9pKkglqe', // ViviPro · Vivianne Lima
  helena: '6tccl7D626XYWbqgioHT',
  julio: 'dYm9Sfsu1WRNPaU2AomQ',
  zappy: 'uj19ZrP8mFHr1twXk7aq',
  andre: '0zTjt1MBEwfzcDnBGtaL',
  debora: '3VcYHx77aEAFdSP2vZrV',
}
export function request(e: Entry) {
  const role = e.c.locutor.startsWith('dede-')
    ? 'andre'
    : e.c.locutor.startsWith('debinha-')
      ? 'debora'
      : e.c.locutor
  const voice_id = voices[role]
  if (!voice_id) throw Error('Defina uma voz aprovada para ' + e.c.locutor)
  return {
    model_id: 'eleven_v4',
    voice_id,
    prompt: e.texto,
    generations_count: 1,
    estimate_only: true,
  }
}
const base = (e: Entry) => join(work, e.take)
function align(e: Entry) {
  const app = join(work, 'Library/bin/micromamba.exe')
  const script = join(import.meta.dir, 'alinha.py')
  const env = {
    ...process.env,
    MAMBA_ROOT_PREFIX: process.env.MAMBA_ROOT_PREFIX || join(homedir(), 'mfa-edi'),
    PYTHONUTF8: '1',
  }
  if (existsSync(app))
    execFileSync(app, ['run', '-n', 'pt', 'python', script, e.take], {
      env,
      stdio: 'inherit',
      windowsHide: true,
    })
  else execFileSync('python', [script, e.take], { env, stdio: 'inherit', windowsHide: true })
}
export function receive(e: Entry, audio: Buffer, geracao: string) {
  if (!/^[a-zA-Z0-9_-]{6,100}$/.test(geracao))
    throw Error('Informe o identificador da geração no MCP')
  const path = base(e)
  if (existsSync(path + '.mp3')) {
    const record = JSON.parse(read(path + '.origem.json'))
    if (
      record.geracao !== geracao ||
      sha(audio) !== record.sha256Audio ||
      sha(audio) !== sha(readFileSync(path + '.mp3'))
    )
      throw Error('Outra gravação está registrada para este texto.')
  } else {
    const codec = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-protocol_whitelist',
        'pipe',
        '-f',
        'mp3',
        '-select_streams',
        'a:0',
        '-show_entries',
        'stream=codec_name',
        '-of',
        'csv=p=0',
        'pipe:0',
      ],
      { input: audio, encoding: 'utf8', windowsHide: true },
    )
    if (codec.trim() !== 'mp3') throw Error('Envie a tomada MP3 do ElevenLabs.')
    writeFileSync(path + '.txt', e.texto)
    save(path + '.origem.json', {
      geracao,
      voz: request(e).voice_id,
      sha256Audio: sha(audio),
      sha256Texto: e.hash,
    })
    writeFileSync(path + '.mp3', audio, { flag: 'wx' })
  }
  align(e)
}
export function reuse(e: Entry) {
  const reg = JSON.parse(read(join(art, '../estudio/tomadas.json')))
  if (e.id === 'pensar-tambem-se-treina/video-a1-abertura') {
    const parts = reg.aberturaPais as { arquivo: string; inicio?: number; fim?: number }[]
    const inputs: string[] = [],
      filters: string[] = [],
      ids: string[] = []
    for (const [i, t] of parts.entries()) {
      const src = join(work, t.arquivo)
      const v = reg.tomadas.find((x: any) => x.arquivo === t.arquivo)
      if (
        !v ||
        v.voz !== 'HelenaPro' ||
        sha(readFileSync(src + '.mp3')) !== v.sha256Audio ||
        sha(read(src + '.txt').trim()) !== v.sha256Texto
      )
        throw Error('Tomada divergente ' + t.arquivo)
      ids.push(v.geracao)
      inputs.push('-i', src + '.mp3')
      filters.push(
        '[' +
          i +
          ':a]atrim=start=' +
          (t.inicio ?? 0) +
          (t.fim ? ':end=' + t.fim : '') +
          ',asetpts=PTS-STARTPTS[a' +
          i +
          ']',
      )
    }
    const first = read(join(work, 'helena-abertura.txt')).trim().split('\n\n')[0]
    const family = read(join(work, 'pais-familia.txt')).trim().split('\n\n')
    family[0] = read(join(work, 'helena-dede-doze.txt')).trim()
    if (e.texto !== [first, ...family].join('\n\n')) return false
    const file = base(e)
    if (!existsSync(file + '.mp3')) {
      filters.push(
        parts.map((_, i) => '[a' + i + ']').join('') + 'concat=n=' + parts.length + ':v=0:a=1[a]',
      )
      execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-n',
          ...inputs,
          '-filter_complex',
          filters.join(';'),
          '-map',
          '[a]',
          '-ac',
          '1',
          '-ar',
          '48000',
          '-b:a',
          '192k',
          file + '.mp3',
        ],
        { windowsHide: true },
      )
      writeFileSync(file + '.txt', e.texto)
      save(file + '.origem.json', {
        geracoes: ids,
        cortes: parts,
        sha256Texto: e.hash,
        sha256Audio: sha(readFileSync(file + '.mp3')),
      })
    }
    align(e)
    return true
  }
  const old = reg.tomadas.find(
    (t: any) =>
      t.sha256Texto === e.hash &&
      voices[e.c.locutor] ===
        (
          { HelenaPro: voices.helena, JulioPlus: voices.julio, ViviPro: voices.vivi } as Record<
            string,
            string
          >
        )[t.voz],
  )
  if (!old) return false
  const src = join(work, old.arquivo)
  if (!existsSync(src + '.mp3')) throw Error('Recupere a tomada existente ' + old.geracao)
  if (
    sha(readFileSync(src + '.mp3')) !== old.sha256Audio ||
    sha(read(src + '.txt').trim()) !== e.hash
  )
    throw Error('Divergência na tomada arquivada')
  for (const ext of ['.txt', '.mp3', '.json']) {
    if (existsSync(base(e) + ext)) {
      if (sha(readFileSync(base(e) + ext)) !== sha(readFileSync(src + ext)))
        throw Error('Outra versão de ' + e.take)
    } else copyFileSync(src + ext, base(e) + ext, constants.COPYFILE_EXCL)
  }
  save(base(e) + '.origem.json', old)
  return true
}
export type Call = (tool: string, args: any) => Promise<any>
export async function speech(e: Entry, call: Call, limit?: number) {
  const path = base(e)
  if (existsSync(path + '.mp3')) {
    if (!existsSync(path + '.origem.json'))
      throw Error('Áudio sem registro. Confira a tomada antes de seguir.')
    if (!existsSync(path + '.json')) align(e)
    return 'já gravado'
  }
  if (reuse(e)) return 'reutilizado'
  const req = request(e)
  const run = path + '.sessao.json',
    lock = path + '.pedido.json'
  if (!existsSync(run)) {
    if (existsSync(lock))
      throw Error(
        'Pedido sem retorno. Recupere a sessão no MCP antes de continuar. Não repetir cobrança.',
      )
    const quote = await call('creative_generate_speech', req)
    const cost = quote.estimate?.credits
    if (!Number.isFinite(cost) || cost < 0 || quote.estimate.generations_count !== 1)
      throw Error('Estimativa inválida')
    if (limit === undefined) return { id: e.id, creditos: cost }
    if (!Number.isFinite(limit) || limit <= 0 || cost > limit || quote.estimate.needs_confirmation)
      throw Error('Verifique o orçamento antes de gerar')
    if (!quote.flow_id) throw Error('Estimativa sem fluxo MCP')
    writeFileSync(lock, JSON.stringify({ hash: e.hash, flow_id: quote.flow_id, cost }), {
      flag: 'wx',
    })
    const start = await call('creative_generate_speech', {
      ...req,
      flow_id: quote.flow_id,
      estimate_only: false,
    })
    if (!start.flow_id || start.session_ids?.length !== 1) throw Error('Verifique a sessão no MCP')
    writeFileSync(run, JSON.stringify({ flow_id: start.flow_id, session_ids: start.session_ids }), {
      flag: 'wx',
    })
  }
  const session = JSON.parse(read(run))
  for (let i = 0; i < 90; i++) {
    const result = await call('creative_get_flow_run_status', session)
    if (result.has_failures)
      throw Error('Falha no fluxo. Consulte o MCP. O pedido não será repetido.')
    if (!result.all_completed) {
      await Bun.sleep(2000)
      continue
    }
    const take = result.generations?.[0]
    const media = result.media?.find((m: any) => m.generation_id === take?.id)
    const link = result.generation_links?.find((m: any) => m.generation_id === take?.id)
    if (
      result.generations?.length !== 1 ||
      take.status !== 'completed' ||
      take.model_id !== req.model_id ||
      take.prompt.trim() !== e.texto ||
      media?.voice?.voice_id !== req.voice_id ||
      !link?.download_url
    )
      throw Error('A geração não corresponde à voz e ao texto aprovados')
    const url = new URL(link.download_url)
    if (url.protocol !== 'https:') throw Error('Endereço de áudio inválido')
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw Error('Download indisponível. Retome a mesma sessão.')
    const raw = Buffer.from(await response.arrayBuffer())
    if (!raw.length || raw.length > 24e6) throw Error('Arquivo de voz inválido')
    writeFileSync(path + '.txt', e.texto)
    save(path + '.origem.json', {
      geracao: take.id,
      creditos: take.price?.credits,
      voz: req.voice_id,
      sha256Audio: sha(raw),
      sha256Texto: e.hash,
    })
    writeFileSync(path + '.mp3', raw, { flag: 'wx' })
    align(e)
    return take.id
  }
  throw Error('A geração continua no MCP. Retome a sessão registrada.')
}
export async function remote(e: Entry, limit?: number) {
  const token = process.env.ELEVENLABS_MCP_TOKEN
  if (!token)
    throw Error(
      'Use o conector MCP autenticado do Codex ou um token OAuth do MCP em ELEVENLABS_MCP_TOKEN.',
    )
  const require = createRequire(join(EDISVG_APP, 'package.json'))
  const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
  const {
    StreamableHTTPClientTransport,
  } = require('@modelcontextprotocol/sdk/client/streamableHttp.js')
  const client = new Client({ name: 'estudio-aulas', version: '1.0.0' })
  const transport = new StreamableHTTPClientTransport(
    new URL('https://api.us.elevenlabs.io/v1/mcp'),
    { requestInit: { headers: { Authorization: 'Bearer ' + token } } },
  )
  await client.connect(transport)
  try {
    return await speech(
      e,
      async (name, args) => {
        const r = await client.callTool({ name, arguments: args })
        if (r.isError) throw Error('O MCP recusou ' + name)
        return r.structuredContent ?? JSON.parse(r.content[0].text)
      },
      limit,
    )
  } finally {
    await client.close()
  }
}
