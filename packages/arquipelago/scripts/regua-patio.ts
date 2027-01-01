// O jogo é publicado isoladamente. Extrair apenas os seletores usados no Shadow DOM.
const fonte = (path: string) => Bun.file(new URL('../../ui/src/' + path, import.meta.url)).text()
export async function reguaPatio() {
  const [regua, pecas, cores] = await Promise.all([
    fonte('kids/regua.css'),
    fonte('kids/pecas.css'),
    fonte('styles/palettes/community.css'),
  ])
  const regras: string[] = []
  // A aventura mantém o tamanho de toque de referência mesmo em paisagem curta.
  for (const [_, seletor, bloco] of regua.split('@media')[0]!.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const faixa = seletor!.match(/\[data-band="(\w+)"\]/)?.[1]
    const grande = seletor!.includes('data-sz-large-controls')
    const props = bloco!.match(
      /--(?:kz-(?:amarelo|azul|roxo|verde|noite)(?:-degrau)?|fx-(?:icone|raio|relevo|contorno|toque|toque-g|letra|letra-g|texto|cartao|apoio)): [^;]+;/g,
    )
    if (props)
      regras.push(
        '#patio' +
          (faixa ? '[data-band="' + faixa + '"]' : '') +
          (grande ? '[data-sz-large-controls="true"]' : '') +
          '{' +
          props.join('') +
          '}',
      )
  }
  const seletor = pecas.slice(
    pecas.indexOf('  .kz-botao {'),
    pecas.indexOf('  /* A segunda ação da trilha'),
  )
  if (!seletor.includes('.kz-botao--seguir')) throw Error('Botões não encontrados')
  const css = seletor.replace(/^ {2}\.kz-/gm, '#patio .kz-')
  const paleta = Object.fromEntries(
    [
      ...cores.matchAll(
        /--sz-(card|line|ground|ink|ink-muted|card-step|action|action-step): (#[0-9a-f]+);/g,
      ),
    ]
      .reverse()
      .map(([, k, v]) => [k, v]),
  )
  return (
    regras.join('\n') +
    '\n' +
    css.replace(/var\(--sz-([\w-]+)\)/g, (s, k) =>
      paleta[k] ? 'var(--sz-' + k + ',' + paleta[k] + ')' : s,
    )
  )
}
if (import.meta.main)
  await Bun.write(
    new URL('../src/aventura/patio/regua.json', import.meta.url),
    JSON.stringify({ css: await reguaPatio() }, null, 2) + '\n',
  )
