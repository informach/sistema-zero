/**
 * O desenho do Zappy na Cena Viva (16/12/2026): o desenho oficial do ediSVG
 * (`art/edisvg/exports/happy.d095c3b2f601.edi-animation.json`, o quadro de 0 s e o de 0,6 s), com
 * uma casa decimal. Módulo puro, sem import: a janela de nova criação desenha a figura com ele sem
 * carregar o resto. O material do projeto (`zappy.ts`) usa a folha.
 */
const VIEW = 'viewBox="45 34 410 410"'
// As duas poses do ediSVG compartilham os contornos. Só mudam as matrizes,
// os três traços finais e o prefixo dos identificadores dentro da folha.
function desenharPose(quadro: 1 | 2) {
  const primeiro = quadro === 1
  const id = primeiro ? 'za' : 'zb'
  const body = [
    '<defs>',
    `<radialGradient id="${id}0" gradientUnits="userSpaceOnUse" cx="0.4" cy="0" r="47.3" fx="0.4" fy="0">`,
    '<stop offset="0" stop-color="#ffffff"/>',
    '<stop offset="1" stop-color="#ffba24"/>',
    '</radialGradient>',
    `<clipPath id="${id}1" clipPathUnits="userSpaceOnUse">`,
    '<path d="M269.3 237.1C269.3 256.7 283.4 271.9 299.1 272.1C311.3 272.2 325.7 267.6 325.8 248C325.9 225.7 310.9 200.6 295.2 200.6C279.5 200.6 269.3 217.4 269.3 237.1Z"/>',
    '</clipPath>',
    `<clipPath id="${id}2" clipPathUnits="userSpaceOnUse">`,
    '<path d="M230.8 237.2C230.8 256.8 216.7 272 201 272.2C188.8 272.3 174.4 267.7 174.3 248.1C174.2 225.8 189.2 200.7 204.9 200.7C220.6 200.7 230.8 217.5 230.8 237.2Z"/>',
    '</clipPath>',
    '</defs>',
    `<path d="M61.6 18.4C56.8 11.2 29.2-5.6 10.7-15C-3-21.9-50.4-38.9-57.3-16.8C-61.6-3.1-53.7 17.9-38.7 25.8C-35 28.3-17.2 39 6.8 36.6C27.2 34.6 58.1 22.4 61.6 18.4C61.6 18.4 61.6 18.4 61.6 18.4Z" fill="#e7cfac" transform="matrix(${primeiro ? '0.9744 -0.225 0.225 0.9744 177.8 327.3' : '0.9327 0.3605 -0.3605 0.9327 190 273.5'})"/>`,
    `<path d="M41.5-16.6C36.4-19.2 15.2-20.2 1.5-19.8C-8.6-19.5-41.5-14.4-38.5 0.7C-36.6 9.9-25.4 19.6-14.2 19.4C-11.3 19.7 2.4 20.2 15.5 11.3C26.7 3.7 40.7-13.1 41.5-16.6C41.5-16.6 41.5-16.6 41.5-16.6Z" fill="#fce5b4" transform="matrix(${primeiro ? '0.9744 -0.225 0.225 0.9744 206 357.8' : '0.9327 0.3605 -0.3605 0.9327 196.3 314.6'})"/>`,
    `<path d="M-61.6 18.4C-56.8 11.2-29.2-5.6-10.7-15C3-21.9 50.4-38.9 57.3-16.8C61.6-3.1 53.7 17.9 38.7 25.8C35 28.3 17.2 39-6.8 36.6C-27.2 34.6-58.1 22.4-61.6 18.4C-61.6 18.4-61.6 18.4-61.6 18.4Z" fill="#e7cfac" transform="matrix(${primeiro ? '0.9925 0.1219 -0.1219 0.9925 324.7 319.6' : '0.9195 -0.3931 0.3931 0.9195 309.7 271.4'})"/>`,
    `<path d="M-41.5-16.6C-36.4-19.2-15.1-20.2-1.5-19.8C8.6-19.5 41.5-14.4 38.5 0.7C36.6 9.9 25.4 19.6 14.2 19.4C11.3 19.7-2.4 20.2-15.5 11.3C-26.7 3.7-40.7-13.1-41.5-16.6C-41.5-16.6-41.5-16.6-41.5-16.6Z" fill="#fce5b4" transform="matrix(${primeiro ? '0.9925 0.1219 -0.1219 0.9925 299.8 352.8' : '0.9195 -0.3931 0.3931 0.9195 304.8 312.6'})"/>`,
    `<path d="M0.4-48.6C26.5-48.6 47.7-26.8 47.7 0C47.7 26.8 26.5 48.6 0.4 48.6C0.4 48.6-0.4 48.6-0.4 48.6C-26.5 48.6-47.7 26.9-47.7 0C-47.7-26.8-26.5-48.6-0.4-48.6C-0.4-48.6 0.4-48.6 0.4-48.6Z" fill="#fde77b" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 253.5 371.2' : '0.9998 -0.0176 0.0176 0.9998 251.1 352.9'})"/>`,
    `<path d="M0.4-48.6C26.5-48.6 47.7-26.8 47.7 0C47.7 26.8 26.5 48.6 0.4 48.6C0.4 48.6-0.4 48.6-0.4 48.6C-26.5 48.6-47.7 26.9-47.7 0C-47.7-26.8-26.5-48.6-0.4-48.6C-0.4-48.6 0.4-48.6 0.4-48.6Z" fill="#ff8337" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 253.5 371.2' : '0.9998 -0.0176 0.0176 0.9998 251.1 352.9'})"/>`,
    `<path d="M0.4-48.6C26.5-48.6 47.7-26.8 47.7 0C47.7 26.8 26.5 48.6 0.4 48.6C0.4 48.6-0.4 48.6-0.4 48.6C-26.5 48.6-47.7 26.9-47.7 0C-47.7-26.8-26.5-48.6-0.4-48.6C-0.4-48.6 0.4-48.6 0.4-48.6Z" fill="url(#${id}0)" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 253.5 371.2' : '0.9998 -0.0176 0.0176 0.9998 251.1 352.9'})"/>`,
    `<path d="M25.1-17.9C25.1-17.9 2-6-16.3-15.9C-16.3-15.9 3.6 3.5 33.2-5.9C33.2-5.9 1.7 15-25.6-6" fill="none" stroke="#ffffff" stroke-width="4" transform="matrix(${primeiro ? '-0.802 0.042 0.0523 0.9986 258.6 403.8' : '-0.803 0.0141 0.0176 0.9998 255 385.7'})"/>`,
    `<path d="M-31.7-28.7C4-23 23 0.5 31.7 28.7" fill="none" stroke="#373d4c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 311.6 348.3' : '0.9998 -0.0176 0.0176 0.9998 309.9 332.1'})"/>`,
    `<path d="M-31.7-28.7C-25.3-27.7-19.5-26.1-14.1-24" fill="none" stroke="#2c303a" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 311.6 348.3' : '0.9998 -0.0176 0.0176 0.9998 309.9 332.1'})"/>`,
    `<path d="M29.7 22.7C30.2 24.1 30.7 25.6 31.2 27" fill="none" stroke="#373d4c" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 311.6 348.3' : '0.9998 -0.0176 0.0176 0.9998 309.9 332.1'})"/>`,
    `<path d="M-9.5-39.9C4.8-15.4 8.9 12.9 1.8 43.6" fill="none" stroke="#373d4c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 296 381.1' : '0.9998 -0.0176 0.0176 0.9998 293.2 364.3'})"/>`,
    `<path d="M-9.5-39.9C0.7-22.4 5.7-3 5.2 17.9" fill="none" stroke="#2c303a" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 296 381.1' : '0.9998 -0.0176 0.0176 0.9998 293.2 364.3'})"/>`,
    `<path d="M2 42.8C1.9 43 1.9 43.3 1.8 43.6" fill="none" stroke="#373d4c" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 296 381.1' : '0.9998 -0.0176 0.0176 0.9998 293.2 364.3'})"/>`,
    `<path d="M9.5-39.9C-4.4-21.9-8.9 2.6-4.7 39.9" fill="none" stroke="#373d4c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 212.8 385.5' : '0.9998 -0.0176 0.0176 0.9998 209.9 365.8'})"/>`,
    `<path d="M9.5-39.9C-1-26.3-6.2-8.9-6.2 14.8" fill="none" stroke="#2b3039" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 212.8 385.5' : '0.9998 -0.0176 0.0176 0.9998 209.9 365.8'})"/>`,
    `<path d="M-4.8 39C-4.8 39.3-4.7 39.6-4.7 39.9" fill="none" stroke="#373d4c" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 212.8 385.5' : '0.9998 -0.0176 0.0176 0.9998 209.9 365.8'})"/>`,
    `<path d="M-0.6 36C19.7 36 36.1 19.9 36.1 0C36.1-19.9 19.7-36-0.6-36C-0.6-36 0.6-36 0.6-36C-19.7-36-36.1-19.9-36.1 0C-36.1 19.9-19.7 36 0.6 36" fill="#2c303a" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 251.7 336.8' : '0.9998 -0.0176 0.0176 0.9998 250.4 318.4'})"/>`,
    `<path d="M-0.2-85.3C64.9-86 97-26.7 97 20.6C97 67.9 54.2 86 0.2 86C0.2 86-0.2 86-0.2 86C-54.2 86-97 68-97 20.7C-97-26.6-64.9-86 0.2-85.3" fill="#373d4c" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 246.4 232' : '0.9998 -0.0176 0.0176 0.9998 248.8 213.5'})"/>`,
  ].join('')
  const eyes = [
    `<path d="M14-1C11.4-1.6 6.7-2.4 1.1-1C-6.3 0.9-10.9 5.4-13.2 8.2C-13.5 8.5-14 8.2-13.9 7.8C-13.3 6-12 3.4-10.8 1.7C-6.2-4.7-1.6-6.8 1.6-7.6C3.2-8 8.2-8.5 11.3-6.1C13.6-4.4 13.9-1.8 14-1C14-1 14-1 14-1Z" fill="#111215" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 200.5 185.1' : '0.9998 -0.0176 0.0176 0.9998 204.5 165.1'})"/>`,
    `<path d="M-28.3 0.7C-28.3 20.3-14.2 35.5 1.5 35.7C13.7 35.8 28.1 31.2 28.2 11.6C28.3-10.7 13.3-35.8-2.4-35.8C-18.1-35.8-28.3-19-28.3 0.7Z" fill="#fff2db" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 294.2 234' : '0.9998 -0.0176 0.0176 0.9998 296.5 217.2'})"/>`,
    `<path d="M-0.1 4.9C6.1 4.9 11.1 2.7 11.1 0C11.1-2.7 6.1-4.9-0.1-4.9C-0.1-4.9 0.1-4.9 0.1-4.9C-6.1-4.9-11.1-2.7-11.1 0C-11.1 2.7-6.1 4.9 0.1 4.9" fill="#fba418" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 247.6 254.2' : '0.9998 -0.0176 0.0176 0.9998 249.2 235.7'})"/>`,
    `<path d="M-14-1C-11.4-1.6-6.7-2.4-1.1-1C6.3 0.9 11 5.4 13.2 8.2C13.5 8.5 14 8.2 13.9 7.8C13.3 6 12 3.4 10.8 1.7C6.2-4.7 1.6-6.8-1.6-7.6C-3.2-8-8.2-8.5-11.3-6.1C-13.6-4.4-13.9-1.8-14-1C-14-1-14-1-14-1Z" fill="#111215" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 287.2 180.6' : '0.9998 -0.0176 0.0176 0.9998 291.3 163.6'})"/>`,
    `<g transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 -15.4 13.5' : '0.9998 -0.0176 0.0176 0.9998 -5.2 -13.9'})" clip-path="url(#${id}1)">`,
    '<path d="M-17.2-0.6C-17.1 13.1-9.5 24.3 0 24.3C9.4 24.3 17.2 13.4 15.9-0.3C14.3-16 8.4-24.3-1-24.3C-10.4-24.3-17.2-11.1-17.2-0.6Z" fill="#111215" transform="matrix(1 0 0 1 306.3 237.5)"/>',
    '</g>',
    `<g transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 -15.4 13.5' : '0.9998 -0.0176 0.0176 0.9998 -5.2 -13.9'})" clip-path="url(#${id}1)">`,
    '<path d="M0-4.8C2.6-4.8 4.8-2.6 4.8 0C4.8 2.6 2.6 4.8 0 4.8C-2.6 4.8-4.8 2.6-4.8 0C-4.8-2.6-2.6-4.8 0-4.8Z" fill="#f4f5f3" transform="matrix(1 0 0 1 314.5 229.8)"/>',
    '</g>',
    `<path d="M28.3 0.7C28.3 20.3 14.2 35.5-1.5 35.7C-13.7 35.8-28.1 31.2-28.2 11.6C-28.3-10.7-13.3-35.8 2.4-35.8C18.1-35.8 28.3-19 28.3 0.7Z" fill="#fff2db" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 199.2 239.1' : '0.9998 -0.0176 0.0176 0.9998 201.4 219'})"/>`,
    `<g transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 -15.4 13.5' : '0.9998 -0.0176 0.0176 0.9998 -5.2 -13.9'})" clip-path="url(#${id}2)">`,
    '<path d="M17.2-0.6C17.1 13.1 9.5 24.3 0 24.3C-9.4 24.3-17.2 13.4-15.9-0.3C-14.3-16-8.4-24.3 1-24.3C10.5-24.3 17.2-11.1 17.2-0.6Z" fill="#111215" transform="matrix(1 0 0 1 212.4 237.6)"/>',
    '</g>',
    `<g transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 -15.4 13.5' : '0.9998 -0.0176 0.0176 0.9998 -5.2 -13.9'})" clip-path="url(#${id}2)">`,
    '<path d="M0-4.8C2.6-4.8 4.8-2.6 4.8 0C4.8 2.6 2.6 4.8 0 4.8C-2.6 4.8-4.8 2.6-4.8 0C-4.8-2.6-2.6-4.8 0-4.8Z" fill="#f4f5f3" transform="matrix(1 0 0 1 220.6 229.8)"/>',
    '</g>',
  ].join('')
  const antennae = [
    `<path d="M-23.4 36.6C-22-0.2 15-31 23.4-36.6" fill="none" stroke="#000000" stroke-width="8" stroke-linecap="round" stroke-linejoin="bevel" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 281.7 112.3' : '0.9998 -0.0176 0.0176 0.9998 288.2 95.1'})"/>`,
    `<path d="M22.9-36.2C23.1-36.3 23.2-36.5 23.4-36.6" fill="none" stroke="#fcec61" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 281.7 112.3' : '0.9998 -0.0176 0.0176 0.9998 288.2 95.1'})"/>`,
    `<path d="M23.4 36.6C22 5.8-15-31-23.4-36.6" fill="none" stroke="#000000" stroke-width="8" stroke-linecap="round" stroke-linejoin="bevel" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 198.8 116.6' : '0.9998 -0.0176 0.0176 0.9998 205.2 96.6'})"/>`,
    `<path d="M-22.9-36.2C-23.1-36.4-23.2-36.5-23.4-36.6" fill="none" stroke="#fcec61" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 198.8 116.6' : '0.9998 -0.0176 0.0176 0.9998 205.2 96.6'})"/>`,
  ].join('')
  const mouth = [
    `<path d="M18.1-2.2C16.1 2.3 13.5 6.9 9.3 9.9C9.5 9.3 9.7 8.7 9.7 8C9.7 4.2 5 1.1-0.7 1.1C-6.4 1.1-11 4.2-11 8C-11 8.8-10.8 9.5-10.4 10.2C-17.9 5.6-20.1-3.5-20.1-3.5C-20.1-3.5-21.4-10.2-15-10.2C-15-10.2-14.3-10.2-14.3-10.2C-13.9-5.6-7.9-2-0.7-2C6.6-2 12.5-5.6 13-10.2C13-10.2 13.2-10.2 13.2-10.2C13.2-10.2 21.4-9.5 18.1-2.2Z" fill="#7d2b35" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 249.3 276.8' : '0.9998 -0.0176 0.0176 0.9998 250.1 258.4'})"/>`,
    `<path d="M13.6-4.1C13.2 0.5 7.3 4.1 0 4.1C-7.2 4.1-13.2 0.5-13.6-4.1C-13.6-4.1 13.6-4.1 13.6-4.1Z" fill="#fbfaf5" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 248.3 270.8' : '0.9998 -0.0176 0.0176 0.9998 249.3 252.3'})"/>`,
    `<path d="M10.3 1C10.3 1.6 10.2 2.3 10 2.8C7.3 4.7 4 5.9-0.1 5.9C-4 5.9-7.2 4.8-9.8 3.2C-10.1 2.5-10.3 1.8-10.3 1C-10.3-2.8-5.7-5.9 0-5.9C5.7-5.9 10.3-2.8 10.3 1Z" fill="#e95d5b" transform="matrix(${primeiro ? '0.9986 -0.0523 0.0523 0.9986 249 283.8' : '0.9998 -0.0176 0.0176 0.9998 249.5 265.4'})"/>`,
  ].join('')
  const arms = [
    primeiro
      ? '<path d="M218.5 322.7C218.5 322.7 174.7 331.9 162.3 381.9" fill="none" stroke="#373d4c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="matrix(1 0 0 1 1.2 4.4)"/>'
      : '<path d="M217.6 303.5C217.6 303.5 175.3 318.2 134.1 287.7" fill="none" stroke="#373d4c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" transform="matrix(1 0 0 1 1.2 4.4)"/>',
    primeiro
      ? '<path d="M164.2 375.3C163.5 377.4 162.9 379.6 162.3 381.9" fill="none" stroke="#373d4c" stroke-width="20" stroke-linecap="round" transform="matrix(1 0 0 1 1.2 4.4)"/>'
      : '<path d="M139.9 291.7C137.9 290.5 136 289.1 134.1 287.7" fill="none" stroke="#373d4c" stroke-width="20" stroke-linecap="round" transform="matrix(1 0 0 1 1.2 4.4)"/>',
    primeiro
      ? '<path d="M216.1 323.4C213.7 324.1 209.7 325.5 204.9 327.8" fill="none" stroke="#2c303a" stroke-width="22" stroke-linecap="round" transform="matrix(1 0 0 1 1.2 4.4)"/>'
      : '<path d="M215.1 304.2C212.6 304.9 208.4 305.8 203 306.4" fill="none" stroke="#2c303a" stroke-width="22" stroke-linecap="round" transform="matrix(1 0 0 1 1.2 4.4)"/>',
  ].join('')
  return { svg: body + eyes + antennae + mouth + arms, eyes, mouth }
}

const frames = [desenharPose(1), desenharPose(2)] as const
const POSE_1 = frames[0].svg
const POSE_2 = frames[1].svg

const pose = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" ${VIEW}>${body}</svg>`

/** As duas poses soltas (a figura da janela de nova criação). */
export const CENA_ZAPPY_POSES = [pose(POSE_1), pose(POSE_2)] as const

/** O lado de cada quadro da folha, em px. */
export const CENA_ZAPPY_FRAME = 256

/** A folha do palco 2D: as duas poses lado a lado. */
export const CENA_ZAPPY_SHEET = `<svg xmlns="http://www.w3.org/2000/svg" width="${CENA_ZAPPY_FRAME * 2}" height="${CENA_ZAPPY_FRAME}" viewBox="0 0 ${CENA_ZAPPY_FRAME * 2} ${CENA_ZAPPY_FRAME}"><svg width="${CENA_ZAPPY_FRAME}" height="${CENA_ZAPPY_FRAME}" ${VIEW}>${POSE_1}</svg><svg x="${CENA_ZAPPY_FRAME}" width="${CENA_ZAPPY_FRAME}" height="${CENA_ZAPPY_FRAME}" ${VIEW}>${POSE_2}</svg></svg>`

/** O sha256 do modelo do Zappy na biblioteca dos cursos (o `zappy.glb` do Arquipélago). */
export const CENA_ZAPPY_MODEL_SHA =
  'ed0fdf9e67a270603b1a890f389f2ab79231a02f65ebc504a4adeab6f58aedd0'

/**
 * O material é o modelo do Zappy (a referência `modelo-curso:<sha>`, ver `core/courseModels.ts`)?
 * As miniaturas e as pílulas mostram a figura dele no lugar da peça genérica do Molda.
 */
export function isCenaZappyModel(asset: { kind: string; libId?: string }): boolean {
  return asset.kind === 'model3d' && asset.libId === `modelo-curso:${CENA_ZAPPY_MODEL_SHA}`
}

/** Faixas substituíveis na folha oficial. Preserva a folha original dos projetos já salvos. */
export const zappyFaceLayers = frames.map(({ eyes, mouth }) =>
  [eyes, mouth].map((layer) => {
    const start = CENA_ZAPPY_SHEET.indexOf(layer)
    return [start, start + layer.length]
  }),
)
