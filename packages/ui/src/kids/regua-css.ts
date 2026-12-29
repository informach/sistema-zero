import {
  ACABAMENTOS,
  ALTURA_DA_ARTE,
  CAPA_CRIAR,
  CORES,
  DESTAQUES,
  ESTADOS,
  FAISCA_MAIOR,
  FAIXAS,
  MARGEM_NO_TABLET,
  NO_CELULAR,
  NO_CELULAR_DEITADO,
  type NomeDaMedida,
  REGUA,
} from './regua'

const MEDIDAS = Object.entries(REGUA) as [NomeDaMedida, (typeof REGUA)[NomeDaMedida]][]

function valor(nome: NomeDaMedida, px: number): string {
  if ('px' in REGUA[nome]) return `${px}px`
  return `${Number((px / 16).toFixed(4))}rem`
}

/** "Botões maiores": a medida da primeira faixa para trás que tenha o botão maior que o desta. */
function degrauAcima(indice: number): number {
  const toque = REGUA.toque.valores
  for (let i = indice - 1; i >= 0; i--) if ((toque[i] ?? 0) > (toque[indice] ?? 0)) return i
  return indice
}

function bloco(seletor: string, linhas: string[], recuo = ''): string {
  return `${recuo}${seletor.replaceAll('\n', `\n${recuo}`)} {\n${linhas.map((l) => `${recuo}  ${l}`).join('\n')}\n${recuo}}`
}

/** A entrada vem antes de a plataforma saber a faixa: sem `data-band`, valem as medidas da Faísca. */
function daFaixa(faixa: (typeof FAIXAS)[number]): string {
  return faixa === 'faisca' ? `:root,\n[data-band="${faixa}"]` : `[data-band="${faixa}"]`
}

/** As medidas que mudam de valor num tamanho de tela, nas sete faixas. */
function noTamanho(tela: string, medidas: typeof NO_CELULAR): string {
  const blocos = FAIXAS.map((faixa, i) =>
    bloco(
      daFaixa(faixa),
      (Object.entries(medidas) as [NomeDaMedida, readonly number[]][]).map(
        ([nome, v]) => `${REGUA[nome].variavel}: ${valor(nome, v[i] ?? 0)};`,
      ),
      '  ',
    ),
  )
  return `@media ${tela} {\n${blocos.join('\n')}\n}`
}

/** O `regua.css` inteiro. Só propriedades personalizadas, sem camada: vale em qualquer `data-band`. */
export function reguaCss(): string {
  const partes = [
    `/*
 * A RÉGUA DAS SETE FAIXAS. ARQUIVO GERADO, NÃO EDITE À MÃO.
 *
 * Fonte: \`packages/ui/src/kids/regua.ts\`. Mudou lá, rode \`bun run regua:gen\` no \`packages/ui\`.
 * O \`PlatformSupports\` põe a faixa em \`data-band\` no <html>; o menu e a janela também a carregam. Sem
 * faixa (a entrada), valem as medidas da Faísca.
 */`,
    bloco(':root', [
      ...Object.entries(CORES).flatMap(([nome, [base, degrau]]) => [
        `--kz-${nome}: ${base};`,
        `--kz-${nome}-degrau: ${degrau};`,
      ]),
      ...Object.entries({ ...ESTADOS, ...ACABAMENTOS }).map(
        ([nome, cor]) => `--kz-${nome}: ${cor};`,
      ),
    ]),
  ]
  FAIXAS.forEach((faixa, i) => {
    const criar = CAPA_CRIAR[faixa]
    partes.push(
      bloco(daFaixa(faixa), [
        ...(criar
          ? [`--kz-altura-criar: ${criar[0] / 16}rem;`, `--kz-arte-criar: ${criar[1] / 16}rem;`]
          : []),
        ...MEDIDAS.map(([nome, m]) => `${m.variavel}: ${valor(nome, m.valores[i] ?? 0)};`),
        ...Object.entries(ALTURA_DA_ARTE[faixa]).map(
          ([lugar, altura]) => `--kz-arte-celular-${lugar}: ${altura / 16}rem;`,
        ),
        ...Object.entries(DESTAQUES[faixa]).flatMap(([lugar, [altura, texto, arte]]) => [
          `--kz-altura-${lugar}: ${altura / 16}rem;`,
          `--kz-colunas-${lugar}: minmax(0, ${texto}fr) minmax(0, ${arte}fr);`,
        ]),
      ]),
    )
  })
  partes.push(
    '/* "Botões maiores" (Apoios): o que se toca passa ao tamanho da faixa anterior. O atributo pode\n   estar no mesmo elemento da faixa ou acima dela (o menu e as janelas). */',
  )
  FAIXAS.forEach((faixa, i) => {
    const acima = degrauAcima(i)
    const linhas = MEDIDAS.filter(([, m]) => 'sobe' in m).flatMap(([nome, m]) => {
      const px = i === 0 ? FAISCA_MAIOR[nome] : m.valores[acima]
      return px === undefined || px === m.valores[i] ? [] : [`${m.variavel}: ${valor(nome, px)};`]
    })
    partes.push(
      bloco(
        `:is(\n  [data-sz-large-controls="true"][data-band="${faixa}"],\n  [data-sz-large-controls="true"] [data-band="${faixa}"]\n)`,
        linhas,
      ),
    )
  })
  partes.push(
    `@media (width < 64rem) {\n${bloco('[data-band]', [`--fx-margem: ${valor('margem', MARGEM_NO_TABLET)};`], '  ')}\n}`,
  )
  partes.push(noTamanho('(width < 40rem)', NO_CELULAR))
  partes.push(noTamanho('(height < 30rem) and (orientation: landscape)', NO_CELULAR_DEITADO))
  return `${partes.join('\n')}\n`
}
