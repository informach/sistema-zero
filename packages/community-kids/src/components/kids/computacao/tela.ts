import type { Nivel } from './catalogo'

// Como nos mapas de Matemática, o pai lê os recursos locais. O iframe mantém
// origem opaca e recebe somente os dados dos jogos e uma porta privada.
export async function carregarTela(signal: AbortSignal, nivel: Nivel = 'basico') {
  async function resource(path: string) {
    const response = await fetch(path, { signal })
    if (!response.ok || response.redirected) throw Error('Recurso da biblioteca indisponível.')
    return response
  }
  const path = '/computacao-faisca/'
  const explorador = nivel.startsWith('explorador-')
  const pasta =
    nivel === 'explorador-avancado'
      ? '/computacao-explorador/avancado/'
      : nivel === 'explorador-intermediario'
        ? '/computacao-explorador/intermediario/'
        : explorador
          ? '/computacao-explorador/'
          : nivel === 'basico'
            ? path
            : path + nivel + '/'
  const text = async (name: string) => (await resource(pasta + name)).text()
  async function url(path: string) {
    const blob = await (await resource(path)).blob()
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  }
  const [style, extra, baloo, nunito, images, roteiro, icons, ilhas, jogos] = await Promise.all([
    explorador ? '' : resource(path + 'style.css').then((r) => r.text()),
    nivel !== 'basico' ? text('style.css') : '',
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
    explorador ? '' : resource(path + 'ilhas.js').then((r) => r.text()),
    text(explorador ? 'jogos.js' : 'jogos.js?v=ilhas'),
  ])
  // Somente textos do roteiro editorial e controles do jogo podem ir à rota de voz.
  const falas = new Set([
    'Vamos!',
    'Continuar o jogo',
    'Jogar de novo',
    'Próxima parada',
    'O jogo mudou. Vamos refazer esta rodada?',
    'Não consegui guardar a estrela. Vamos tentar de novo?',
  ])
  // As três falas do tucano são arquivos da atividade. Funcionam inclusive sem a narração do Zappy.
  const sons =
    nivel === 'explorador-avancado'
      ? Object.fromEntries(
          await Promise.all(
            ['apple', 'grape', 'banana'].map(async (fruit) => [
              fruit,
              await url(pasta + fruit + '.mp3'),
            ]),
          ),
        )
      : {}
  const config = JSON.stringify({
    sons,
    images: Object.fromEntries(images),
    roteiro: JSON.parse(roteiro, (_, value) => {
      if (typeof value === 'string') falas.add(value)
      return value
    }),
    icons: JSON.parse(icons),
  }).replaceAll('<', '\\u003c')
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <style id="fontes">@font-face{font-family:Baloo;src:url(${baloo});font-weight:200 1000;font-display:swap}
 @font-face{font-family:Nunito;src:url(${nunito});font-weight:200 1000;font-display:swap}
 </style><style>${style}
${extra}</style></head><body><main></main><dialog></dialog><script>
 window.addEventListener('message',event=>{
 if(event.source!==parent||!event.ports[0])return
 const port=event.ports[0],initial=event.data
 const {images,roteiro,icons,sons}=${config}
 ${ilhas}
 ${jogos}
 },{once:true})
 </script></body></html>`
  return { html, falas }
}
