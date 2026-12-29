/** O que as conferências da Digitação e da Oficina de Ideias têm em comum: as rodadas e como tocar nelas. */
export const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]

/** As rodadas de um programa só que a página conhece. `escolha`: a resposta que o acervo guarda. */
export const rodadasDa = async (cx, base, pratica) => {
  const p = await cx.newPage()
  await p.goto(base)
  const lista = await p.evaluate(
    (oficina) =>
      window.MISSOES.filter(
        ({ config: c }) =>
          c.apps.length === 1 && (oficina ? typeof c.workshop === 'object' : !!c.typing),
      ).map((m) => ({
        faixa: m.config.band,
        nivel: m.config.typing?.level,
        m: m.arquivo,
        a: m.chave,
        r: m.rodada,
        cena: m.config.workshop?.scenario ?? 0,
        volta: m.config.workshop?.round,
        escolha: m.solution.example.at(-1)[1],
      })),
    pratica === 'oficina',
  )
  await p.close()
  return lista
}
/** As aulas que a página conhece (`--inteiras`). */
export const aulasDa = async (cx, base) => {
  const p = await cx.newPage()
  await p.goto(base)
  const lista = await p.evaluate(() => window.AULAS.map((a) => a.aula))
  await p.close()
  return lista
}
export const endereco = (base, { m, a, r }, mais = {}) =>
  `${base}?${new URLSearchParams({ m, a, r, ...mais })}`

/** O quadro da Oficina que está na tela: feira, limonada, laboratorio, fabrica, copos ou proposta. */
export const quadro = (pg) =>
  pg.evaluate(() => document.querySelector('.kz-ofi-mesa')?.dataset.quadro)

/** Põe na tela uma escolha da Oficina, só com toques nos controles. */
export const escolher = async (pg, valor) =>
  pg.evaluate(
    async ([q, valor]) => {
      const r = document.querySelector('.kz-ofi')
      const espera = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0)))
      const tocar = async (b) => {
        if (!b || b.disabled) throw new Error(`botão ${b ? 'desligado' : 'ausente'} em ${valor}`)
        b.click()
        await espera()
      }
      if (q === 'feira') {
        const naCesta = () => r.querySelector('.kz-ofi-na-cesta > ul button')
        for (let n = 0; n < 5 && naCesta(); n++) await tocar(naCesta())
        for (const fruta of valor.split(',').filter(Boolean))
          await tocar(
            [...r.querySelectorAll('.kz-ofi-fruta')].find((b) =>
              b.getAttribute('aria-label').startsWith(`Pôr ${fruta} `),
            ),
          )
      } else if (q === 'limonada' || q === 'copos') {
        const [quantos, preco, divulgar] = valor.split(',').map(Number)
        const chave = r.querySelector('[role="switch"]')
        if (chave && (chave.getAttribute('aria-checked') === 'true') !== !!divulgar)
          await tocar(chave)
        for (const [i, alvo] of [quantos, preco].entries())
          for (let v = 0; v < 40; v++) {
            const g = r.querySelectorAll('.kz-ofi-contador[role="group"]')[i]
            const agora = Number(g.querySelector('output').innerText.replace(/\D/g, ''))
            if (agora === alvo) break
            await tocar(g.querySelectorAll('button')[agora < alvo ? 1 : 0])
          }
      } else
        for (const [g, i] of valor.split(',').entries()) {
          if (i === '') continue
          const b = r.querySelectorAll('.kz-ofi-grupo')[g].querySelectorAll('button')[Number(i)]
          if (b.getAttribute('aria-pressed') !== 'true') await tocar(b)
        }
    },
    [await quadro(pg), valor],
  )

/** Uma escolha que não resolve. `null` quando o quadro já abre com um plano, que nunca é o certo. */
export const outraEscolha = (q, certa) => {
  if (q === 'feira') return certa.split(',').every((x) => x === 'uva') ? 'maçã' : 'uva'
  if (q === 'limonada' || q === 'copos') return null
  if (q === 'proposta') return certa === '2,0' ? '0,2' : '2,0'
  if (q === 'fabrica') return certa === '0,0' ? '2,2' : '0,0'
  const [a, b] = certa.split(',').map(Number)
  return `${(a + 1) % 3},${b}`
}

/** Toca no botão da atividade que tem este nome, se ele estiver ligado. */
export const apertar = (pg, nome) =>
  pg.evaluate((nome) => {
    const b = [...document.querySelectorAll('button')].find(
      (b) => b.innerText.trim() === nome && !b.disabled,
    )
    b?.click()
    return !!b
  }, nome)
export const tecla = (pg, key) =>
  pg.evaluate(
    (key) =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
    key,
  )
