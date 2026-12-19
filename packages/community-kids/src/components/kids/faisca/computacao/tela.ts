// Como nos mapas de Matemática, o pai lê os recursos locais. O iframe mantém
// origem opaca e recebe somente os dados dos jogos e uma porta privada.
export async function carregarTela(signal: AbortSignal) {
  async function resource(path: string) {
    const response = await fetch(path, { signal })
    if (!response.ok || response.redirected) throw Error('Recurso da biblioteca indisponível.')
    return response
  }
  const path = '/computacao-faisca/'
  const text = async (name: string) => (await resource(path + name)).text()
  async function url(path: string) {
    const blob = await (await resource(path)).blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  }
  const [style, baloo, nunito, images, roteiro, icons, clips, audio, jogos] = await Promise.all([
    text('style.css'),
    url(path + 'Baloo2.woff2'),
    url(path + 'Nunito.woff2'),
    Promise.all(
      ['happy', 'speaking', 'thinking', 'celebrating'].map(async (name) => [
        name,
        await url('/zappy/' + name + '.webp'),
      ]),
    ),
    text('roteiro.json'),
    text('icons.json'),
    text('falas.json'),
    resource(path + 'falas.bin').then((response) => response.arrayBuffer()),
    text('jogos.js'),
  ])
  const config = JSON.stringify({
    images: Object.fromEntries(images),
    roteiro: JSON.parse(roteiro),
    icons: JSON.parse(icons),
    clips: JSON.parse(clips),
  }).replaceAll('<', '\\u003c')
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <style>@font-face{font-family:Baloo;src:url(${baloo});font-weight:200 1000;font-display:swap}
 @font-face{font-family:Nunito;src:url(${nunito});font-weight:200 1000;font-display:swap}
 ${style}</style></head><body><main></main><dialog></dialog><script>
 window.addEventListener('message',event=>{
 if(event.source!==parent||!event.ports[0])return
 const port=event.ports[0],initial=event.data
 const {images,roteiro,icons,clips}=${config}
 const voices={}
 const speech=new Blob([initial.audio],{type:'audio/mpeg'})
 for(const [phrase,[from,to]] of Object.entries(clips)){
 voices[phrase]=URL.createObjectURL(speech.slice(from,to,'audio/mpeg'))
 }
 window.addEventListener('pagehide',()=>Object.values(voices).forEach(url=>URL.revokeObjectURL(url)))
 ${jogos}
 },{once:true})
 </script></body></html>`
  return { html, audio }
}
