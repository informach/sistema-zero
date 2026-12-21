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
async function recurso(nome: string, signal: AbortSignal) {
  const response = await fetch('/computacao-inventor/avancado/' + nome, { signal })
  if (!response.ok || response.redirected) throw Error('Recurso do boletim indisponível')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
}

export async function prepararBoletim(
  { topic, number, head, caption }: Edicao,
  signal: AbortSignal,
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
    recurso(`capa-${topic}.svg`, signal),
    recurso(`boletim-${topic}.mp3`, signal),
  ])
  const title = escapar(head)
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{background:#f3efff;font:18px/1.55 system-ui;color:#16183b;margin:0;padding:4vw}article{overflow-wrap:anywhere;margin:auto;max-width:650px;background:white;padding:5%;border-radius:25px;box-shadow:0 6px #cec3fa}small,h1{color:#492798;font-weight:800}h1{font-size:1.8em;line-height:1.1;margin:.5em 0}img,audio{width:100%;border-radius:15px}footer{text-align:center;margin:1em}</style>
<article><small>HORTA EM REDE · ${themes[topic]}</small><h1>${title}</h1>
<img src="${image}" alt="${alts[topic]}"><p>${articles[topic]}</p>
<p><b>Fonte</b> · Simulador Horta em Rede · dados fictícios</p><p><b>Descrição</b> · ${alts[topic]}</p>
${caption ? '<p><b>Minha observação</b> · ' + escapar(caption) + '</p>' : ''}
<audio aria-label="Ouvir o texto do simulador" controls src="${audio}"></audio></article>
<footer>Edição ${number} · Autoria da turma da horta · Circulação interna</footer></html>`
}
export async function baixarBoletim(data: Edicao, signal: AbortSignal) {
  const html = await prepararBoletim(data, signal)
  if (!html || signal.aborted) return
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  link.href = url
  link.download = 'Boletim-da-horta-' + data.number + '.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
