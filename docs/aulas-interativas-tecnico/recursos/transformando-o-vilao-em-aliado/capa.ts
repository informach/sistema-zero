// Os três retratos vêm do mesmo elenco usado nas tiras e nos quadrinhos.
export function cenaDaCapa(retratos: Record<string, string>) {
  const pessoa = (nome: string, x: number, y: number, largura: number, giro: number) =>
    `<image href="${retratos[nome]}" x="${x - largura / 2}" y="${y}" width="${largura}" height="${(largura * 760) / 480}" transform="rotate(${giro} ${x} ${y + largura * 0.76})"/>`
  const usos = [
    ['assistir', 12, 12, 161],
    ['jogar', 181, 12, 137],
    ['comunicar', 326, 12, 194],
    ['pesquisar', 12, 116, 274],
    ['criar', 294, 116, 226],
  ] as const
  const cena = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 690" role="img" aria-label="Dedé mostra a Júlio e Helena cinco possibilidades na tela.">
    <defs>
      <path id="brilho" d="M0 -21Q3 -3 17 0Q3 3 0 21Q-3 3 -17 0Q-3 -3 0 -21Z"/>
      <path id="pista" d="M-8 120H205C280 120 229 44 329 44S369 120 462 120H540M205 120H462M39 120C88 120 76 184 137 184S169 120 205 120"/>
      <clipPath id="visor"><rect width="532" height="223" rx="19"/></clipPath>
    </defs>
    <path fill="#ffda7e" d="M0 0H800V690H0Z"/>
    <path fill="#ffedba" d="M400 0L0 255V0M400 0L800 216V0Z"/>
    <circle cx="401" cy="323" r="305" fill="#fff6d6"/>
    <path fill="#ffbe55" d="M0 268Q90 235 184 393L45 585H0ZM800 251Q705 246 619 414L782 560H800Z"/>
    <g fill="#fff"><use href="#brilho" x="46" y="160"/><use href="#brilho" x="631" y="47"/><use href="#brilho" x="750" y="239"/></g>
    <g fill="#df792b"><use href="#brilho" x="271" y="73"/><use href="#brilho" x="544" y="103"/></g>
    <g transform="translate(79 76) rotate(-14)">
      <path d="M42 20L54 58L19 41" fill="white"/><rect x="-51" y="-40" width="118" height="82" rx="35" fill="white"/>
      <g transform="rotate(-16)" stroke="#162d57" stroke-width="5" fill="#ffc627" stroke-linejoin="round"><path d="M0 -8H45V11H34V4H24V13H14V7H0A21 21 0 1 1 0-8Z"/><circle cx="-22" r="6" fill="#fff"/></g>
    </g>
    <g transform="translate(712 101) rotate(13)">
      <path d="M-25 23L-45 60L2 39" fill="white"/><rect x="-55" y="-40" width="110" height="82" rx="35" fill="white"/>
      <path d="M-22 -6H-5V-23L25 0L-5 23V7H-22Z" fill="#46b8a4" stroke="#142d54" stroke-width="5" stroke-linejoin="round"/>
    </g>
    ${pessoa('pai', 148, 85, 560, 6)}
    ${pessoa('mae', 648, 95, 524, -6)}
    ${pessoa('filho', 400, 42, 645, 0)}
    <path d="M0 446Q388 563 800 446V690H0Z" fill="#173e80"/>
    <path d="M0 471Q400 580 800 471V690H0Z" fill="#10254c"/>
    <g transform="translate(134 424)">
      <rect x="-21" y="-21" width="574" height="265" rx="39" fill="#10254c" stroke="#4169ac" stroke-width="5"/>
      <circle cx="266" cy="-11" r="4" fill="#98b7e7"/>
      <g clip-path="url(#visor)">
        <rect width="532" height="223" fill="#dcf0ff"/>
        ${usos
          .map(
            ([nome, x, y, largura]) => `<g transform="translate(${x} ${y})">
         <rect width="${largura}" height="95" rx="19" fill="#fffeff"/>
         <g transform="translate(${y === 12 ? 6 : 20} ${y === 12 ? 18 : 12}) scale(${y === 12 ? 0.62 : 0.81})" stroke="#142d53" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${retratos[nome]}</g>
         <text x="${y === 12 ? 74 : 120}" y="55" text-anchor="start" font-family="Nunito,sans-serif" font-weight="800" font-size="${y === 12 ? 21 : 24}" fill="#10254c">${nome}</text></g>`,
          )
          .join('')}
      </g>
    </g>
    <g fill="#ffcf45"><use href="#brilho" x="65" y="520"/><use href="#brilho" x="748" y="546"/></g>
  </svg>`
  return cena
}

export const capaCss = `
.page.capa-familia{padding:0;background:#10254c;color:white;text-align:center;display:flex;flex-direction:column;align-items:center;overflow:hidden}
.cena-familia{width:100%;display:block;flex:none}
.capa-familia .cena-familia{background:#10254c}
.capa-familia .edicao{font:800 14pt/1 Nunito,sans-serif;letter-spacing:.14em;text-transform:uppercase;display:flex;align-items:center;gap:16px;color:#ffe395;margin-top:30px}
.capa-familia .edicao:before,.capa-familia .edicao:after{content:'';width:46px;height:2px;background:#5474ab}
.capa-familia h1{font:800 78px/.99 'Baloo 2',sans-serif;letter-spacing:-.028em;color:white;margin:33px 0 15px}
.capa-familia h1 span{display:block;color:#ffcb34}
.capa-familia p{font:600 26px/1.29 Nunito,sans-serif;max-width:610px;color:#eef5ff;margin:0}
.capa-familia .marca{width:288px;margin-top:41px}
`
