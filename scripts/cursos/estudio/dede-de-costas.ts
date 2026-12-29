/**
 * O Dedé de costas, com as partes do acervo: saem a estrela da camiseta e o cadarço, a gola
 * vira a de trás e a cabeça fica só com as orelhas, a nuca e o cabelo.
 */
export function deCostas(svg: string): string {
  const cabeca = svg.indexOf('<g data-part="cabeca"')
  const gola = /<g transform="translate\(240 267\.0\)">.*?<\/g>/
  const estrela = /<polygon points="240\.0,312\.0[^>]*\/>/
  if (cabeca < 0 || !gola.test(svg) || !estrela.test(svg))
    throw new Error('O desenho do Dedé mudou: confira as partes que saem de costas.')
  const corpo = svg
    .slice(0, cabeca)
    .replace(estrela, '')
    .replace(/<path d="M-10-3H10M-11 4H11M-12 11H12"[^>]*\/>/g, '')
    .replace(
      gola,
      '<path d="M208 247Q240 238 272 247L276 268H204Z" fill="#213c61"/><path d="M214 243Q240 234 266 243L268 251Q240 242 212 251Z" fill="#35557e"/>',
    )
  return `${corpo}<g transform="translate(240 147)"><ellipse cx="-76" cy="10" rx="12" ry="20" fill="#edb38b"/><ellipse cx="76" cy="10" rx="12" ry="20" fill="#edb38b"/><path d="M-70 10C-68 58-34 84 0 84C34 84 68 58 70 10Z" fill="#d69872"/><path d="M-79-12C-92-40-88-76-72-94C-65-109-44-114-31-111C-21-128 1-120 12-113C31-125 57-116 67-103C88-103 101-81 91-63C96-42 84-24 79-9C80 26 66 54 47 66L38 60L28 71L15 64L2 73L-11 64L-24 71L-35 60L-47 65C-66 52-80 26-79-12Z" fill="#1f1814"/><path d="M-52-72C-60-44-58-8-46 22M-20-88C-26-54-24-10-16 30M16-90C22-56 22-12 16 30M50-76C60-46 58-8 47 24" fill="none" stroke="#4a382e" stroke-width="3" stroke-linecap="round"/></g></g></svg>`
}
