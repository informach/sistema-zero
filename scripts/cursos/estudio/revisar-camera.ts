/** Folha de revisão por fala. Não sintetiza voz, não escreve nas receitas nem nos projetos. */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { EDISVG_APP } from '../lib/edisvg'
import { partesDaRevisao } from './entregar-cena-viva'
import type { Shot } from './camera'
import { read, work } from './kit'
import { matchesBuild, paths, refresh } from './producao'
import { render } from './render'

const { anchor } = await import(
  pathToFileURL(join(EDISVG_APP, '../../packages/edi-speech/src/phones.ts')).href
)
type Plan = { ancora: string; ocorrencia?: number; plano: string; alvo?: string }
const html = (v: string) =>
  v
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const clock = (n: number) => new Date(n * 1000).toISOString().slice(14, 19)
const labels: Record<string, string> = {
  'medio-da-professora': 'Médio da professora',
  medio: 'Médio',
  proximo: 'Próximo',
  detalhe: 'Detalhe',
  comparacao: 'Comparação',
  superior: 'Superior',
  conjunto: 'Conjunto',
}
const label = (s: string) => labels[s] ?? s
const [course, lesson, ...args] = process.argv.slice(2)
const option = (name: string) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3)
const draft = args.includes('--ensaio')
const notes = option('notas')
const directions: Record<string, Record<string, string>> = notes ? JSON.parse(read(notes)) : {}
const rows = partesDaRevisao(refresh(), course, Number(lesson))
if (!rows.length) throw Error('Informe curso e número da aula')
const video = option('video'),
  old = option('anterior')
const target = resolve(
  option('saida') ?? join(work, 'revisoes', course + '-' + lesson + '-' + Date.now() + '.html'),
)
mkdirSync(dirname(target), { recursive: true })
const sections: string[] = []
let offset = 0,
  total = 0
for (const [i, e] of rows.entries()) {
  const folder = paths(e, draft).folder
  if (!folder || !matchesBuild(e, draft, folder)) throw Error('Monte a revisão atual de ' + e.id)
  const project = JSON.parse(read(join(folder, e.c.clipe + '.edisvg')))
  const prod = project.artboards[0].production
  const shots: Shot[] = JSON.parse(read(join(folder, 'camera.json')))
  const plans: Plan[] = e.c.planos ?? []
  const pauses: { start: number; end: number }[] = JSON.parse(read(join(folder, 'pausas.json')))
  const frames = Math.round(prod.duration * 30)
  const moments = plans.map((p) => ({
    ...p,
    t: anchor(prod.words, p.ancora, p.ocorrencia).start as number,
  }))
  const points = moments.map((m, n) => {
    const end = moments[n + 1]?.t ?? prod.duration
    const sample = Math.min(m.t + (end - m.t) * 0.53, m.t + 2.15)
    return {
      t: m.t,
      frame: Math.min(frames - 1, Math.round(sample * 30)),
      expected: label(m.plano),
      title: m.ancora,
    }
  })
  for (const p of pauses)
    points.push({
      t: p.start,
      frame: Math.round((p.start + p.end) * 15),
      expected: 'Espera',
      title: 'Tempo para responder · ' + (p.end - p.start).toFixed(1).replace('.', ',') + ' s',
    })
  for (const g of JSON.parse(read(join(folder, 'gestos.json')))) {
    if (!['palma', 'maos-ao-alto', 'aceno'].includes(g.pose) || g.actor !== e.c.locutor) continue
    points.push({
      t: g.quadro / 30,
      frame: g.quadro,
      expected: 'Gesto',
      title:
        g.pose === 'palma' ? 'Contato das mãos' : g.pose === 'aceno' ? 'Aceno' : 'Mãos ao alto',
    })
  }
  if (!points.length)
    for (const s of shots)
      points.push({
        t: s.de,
        frame: Math.round((s.de + s.ate) * 15),
        title: s.alvo,
        expected: label(s.plano),
      })
  if (!points.length) throw Error('Sem planos e sem gestos em ' + e.id)
  const scratch = video ? '' : mkdtempSync(join(work, 'quadros-revisao-'))
  try {
    const stills = Array.from(new Set(points.map((p) => p.frame)))
    if (!video) {
      const { copyFileSync } = await import('node:fs')
      for (const f of [
        e.c.clipe + '.edisvg',
        draft ? 'ensaio.json' : 'origem.json',
        'gestos.json',
        'sons.json',
      ])
        copyFileSync(join(folder, f), join(scratch, f))
      await render(e.key, false, scratch, draft, undefined, stills)
    }
    sections.push(`<h2 id="p${i}">Parte ${i + 1} · ${html(e.c.titulo)}</h2><div class="grid">`)
    for (const m of points.sort((a, b) => a.t - b.t)) {
      const shot = shots.find(
        (s) => Math.round(s.de * 30) <= m.frame && m.frame < Math.round(s.ate * 30),
      )
      const media = (path: string) =>
        execFileSync(
          'ffmpeg',
          [
            '-nostdin',
            '-v',
            'error',
            '-ss',
            ((offset + m.frame) / 30).toFixed(6),
            '-i',
            path,
            '-frames:v',
            '1',
            '-vf',
            'scale=640:360',
            '-c:v',
            'mjpeg',
            '-q:v',
            '3',
            '-f',
            'image2pipe',
            '-',
          ],
          { windowsHide: true },
        )
      const preview = video
        ? media(video)
        : await sharp(join(scratch, 'quadro-' + m.frame + '.png'))
            .resize(640)
            .jpeg({ quality: 90 })
            .toBuffer()
      if (!preview.length) throw Error('Sem quadro em ' + m.frame)
      const image = (b: Buffer, name: string) =>
        `<figure><img alt="${name}" loading="lazy" src="data:image/jpeg;base64,${b.toString('base64')}"><figcaption>${name}</figcaption></figure>`
      const kind = label(shot?.plano ?? 'conjunto')
      const inspect = kind !== m.expected && !['Gesto', 'Espera'].includes(m.expected)
      const time = offset / 30 + m.t
      const note = directions[e.c.clipe]?.[m.title]
      sections.push(
        `<article><header><button type="button" data-time="${time.toFixed(3)}">${clock(time)}${video ? ' ▶' : ''}</button><b>${html(m.title)}</b></header><div class="pics">${old ? image(media(old), 'Anterior') : ''}${image(preview, video ? 'Atual' : 'EdiSVG')}</div><p>${html(m.expected)} no roteiro · ${html(kind)} na receita${inspect ? '<strong>' + (note ? 'Escolha de direção' : 'Conferir intenção') + '</strong>' : ''}</p>${note ? '<p class="nota">' + html(note) + '</p>' : ''}</article>`,
      )
    }
    sections.push('</div>')
  } finally {
    if (scratch) {
      for (const file of readdirSync(scratch)) unlinkSync(join(scratch, file))
      rmdirSync(scratch)
    }
  }
  offset += frames
  total += plans.length
}
for (const f of [old, video])
  if (f) {
    const duration = Number(
      execFileSync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f],
        { encoding: 'utf8', windowsHide: true },
      ),
    )
    if (!Number.isFinite(duration) || Math.abs(duration - offset / 30) > 1 / 30)
      throw Error('A duração do MP4 difere da revisão. Confira a montagem.')
  }
const src = video
  ? relative(dirname(target), resolve(video)).split(/[\\/]/).map(encodeURIComponent).join('/')
  : ''
const page = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Direção de câmera · Aula ${lesson}</title>
<style>*{box-sizing:border-box}body{margin:auto;background:#f4f8f9;color:#14284b;font:16px/1.5 system-ui;max-width:1360px;padding:4vw}h1{font-size:clamp(26px,4vw,50px);letter-spacing:-.04em;line-height:1.1;margin:15px 0}h2{margin-top:2em}small{font-weight:750;letter-spacing:.1em;color:#157662}video{display:block;width:min(100%,900px);border-radius:18px;margin:28px auto;background:#14284b}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,510px),1fr));gap:18px}article{background:white;box-shadow:0 2px 10px #14284b10;border-radius:18px;padding:16px}header,.pics{display:flex;align-items:center;gap:10px}header{min-height:55px}button{border:none;border-radius:9px;padding:9px 11px;font:bold 14px system-ui;color:white;background:#12634e;cursor:pointer;white-space:nowrap}figure{margin:0;flex:1;min-width:0}img{width:100%;border-radius:8px;display:block}figcaption{font-size:13px;margin:5px 0;color:#415578}article p{margin:8px 0 0;font-size:14px}strong{color:#915318;display:block}a{color:#135f66;font-weight:650;margin-right:1em}@media(max-width:600px){.pics{display:block}}</style>
<small>${html(course.toUpperCase())} · AULA ${lesson}</small><h1>Revisão de câmera</h1><p>${total} momentos do roteiro, além dos gestos e das pausas. ${video ? 'Clique no horário para assistir ao trecho.' : ''} Os nomes dos planos vêm da receita. Confira a ação nas imagens, especialmente quando o plano previsto difere do usado.</p>
${rows.map((_, i) => '<a href="#p' + i + '">Parte ' + (i + 1) + '</a>').join('')}
${video ? '<video controls preload="metadata" src="' + html(src) + '"></video>' : ''}${sections.join('')}<script>const v=document.querySelector('video');for(const b of document.querySelectorAll('button')){b.disabled=!v;if(v)b.onclick=()=>{v.currentTime=Number(b.dataset.time);v.scrollIntoView({block:'center'});v.play()}}</script></html>`
writeFileSync(target, page, { flag: 'wx' })
console.log(target, total, 'planos', offset, 'quadros')
