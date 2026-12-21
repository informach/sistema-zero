import { resolverVozesDaPlataforma } from '@sistemazero/member-shell/components/voz-zappy-plataforma'
import {
  alts,
  articles,
  themes,
} from '../../../../public/computacao-inventor/avancado/roteiro.json'

// A moldura só escolhe a pauta. Página, imagem e áudio vêm do catálogo local.
type Edicao = { topic: number; number: number; head: string; caption: string }
const escapar = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
async function recurso(url: string, signal: AbortSignal, tipo: string) {
  const response = await fetch(url, { signal, credentials: 'omit' })
  if (!response.ok || response.redirected) throw Error('Recurso do boletim indisponível')
  const blob = await response.blob()
  if (!blob.size || blob.type.split(';')[0] !== tipo) throw Error('Formato inesperado')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob.slice(0, blob.size, tipo))
  })
}

type Voz = 'desativada' | 'zappy' | 'com-fallback'

// O arquivo pode ser aberto sem o Kids. Só o script fixo com o hash da CSP pode
// executar, e só o artigo editorial é lido, mesmo que o aluno escreva no boletim.
const leitura = `const botao = document.getElementById('ouvir')
const aviso = document.getElementById('aviso')
if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
  botao.hidden = false
  aviso.textContent = ''
  let atual
  botao.onclick = () => {
    if (atual) {
      atual = null
      speechSynthesis.cancel()
      botao.textContent = 'Ouvir o texto do simulador'
      return
    }
    const fala = new SpeechSynthesisUtterance(document.getElementById('artigo').textContent)
    fala.lang = 'pt-BR'
    fala.onend = fala.onerror = (evento) => {
      if (atual !== fala) return
      atual = null
      botao.textContent = 'Ouvir o texto do simulador'
      if (evento.type === 'error') aviso.textContent = 'Voz indisponível neste navegador.'
    }
    atual = fala
    aviso.textContent = ''
    botao.textContent = 'Parar a leitura'
    speechSynthesis.speak(fala)
  }
}`

async function vozDoBoletim(topic: 0 | 1, voz: Voz, signal: AbortSignal) {
  const semVoz = { script: '', html: '<p>Consulte o texto do simulador acima.</p>' }
  if (voz === 'desativada' || signal.aborted) return semVoz
  const [url] = (await resolverVozesDaPlataforma([articles[topic]!], signal)) ?? []
  if (url && !signal.aborted) {
    try {
      const audio = await recurso(url, signal, 'audio/mpeg')
      return {
        script: '',
        html: `<audio aria-label="Ouvir o texto do simulador" controls src="${audio}"></audio>`,
      }
    } catch {
      // Se o arquivo falhar, respeitar a mesma contingência do mapa.
    }
  }
  if (voz !== 'com-fallback' || signal.aborted) return semVoz
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(leitura))
  return {
    script: `script-src 'sha256-${btoa(String.fromCharCode(...new Uint8Array(hash)))}';`,
    html: `<button id="ouvir" hidden>Ouvir o texto do simulador</button><span id="aviso" role="status">Voz indisponível neste navegador.</span><script>${leitura}</script>`,
  }
}

export async function prepararBoletim(
  { topic, number, head, caption }: Edicao,
  signal: AbortSignal,
  voz: Voz = 'desativada',
) {
  if (
    (topic !== 0 && topic !== 1) ||
    !Number.isSafeInteger(number) ||
    number < 1 ||
    typeof head !== 'string' ||
    !head.trim() ||
    head.length > 48 ||
    typeof caption !== 'string' ||
    caption.length > 180
  )
    return
  const [image, audio] = await Promise.all([
    recurso(`/computacao-inventor/avancado/capa-${topic}.svg`, signal, 'image/svg+xml'),
    vozDoBoletim(topic, voz, signal),
  ])
  const title = escapar(head)
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; ${audio.script}">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{background:#f3efff;font:18px/1.55 system-ui;color:#16183b;margin:0;padding:4vw}article{overflow-wrap:anywhere;margin:auto;max-width:650px;background:white;padding:5%;border-radius:25px;box-shadow:0 6px #cec3fa}small,h1{color:#492798;font-weight:800}h1{font-size:1.8em;line-height:1.1;margin:.5em 0}img,audio{width:100%;border-radius:15px}footer{text-align:center;margin:1em}</style>
<article><small>HORTA EM REDE · ${themes[topic]}</small><h1>${title}</h1>
<img src="${image}" alt="${alts[topic]}"><p id="artigo">${escapar(articles[topic]!)}</p>
<p><b>Fonte</b> · Simulador Horta em Rede · dados fictícios</p><p><b>Descrição</b> · ${alts[topic]}</p>
${caption ? '<p><b>Minha observação</b> · ' + escapar(caption) + '</p>' : ''}
${audio.html}</article>
<footer>Edição ${number} · Autoria da turma da horta · Circulação interna</footer></html>`
}
export async function baixarBoletim(data: Edicao, signal: AbortSignal, voz: Voz) {
  const html = await prepararBoletim(data, signal, voz)
  if (!html || signal.aborted) return
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  link.href = url
  link.download = 'Boletim-da-horta-' + data.number + '.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
