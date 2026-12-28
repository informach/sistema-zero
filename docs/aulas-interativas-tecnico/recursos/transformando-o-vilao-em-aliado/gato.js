// O gato do vídeo dorme numa caixa. A dupla grava com um brinquedo, no sofá.
function gato(modo) {
  const caixa = modo === 0
  const desenho = (
    x,
    y,
    pelucia,
  ) => `<g transform="translate(${x} ${y})" stroke="#643543" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
  <ellipse rx="61" ry="39" fill="#fca55b"/>
  <path d="M36-16Q71 3 41 22Q22 33 5 24" stroke-width="20" fill="none" stroke="#d57144"/>
  <path d="M-78 4Q-83-7-76-43L-54-29Q-42-34-23-28L-7-45L-4-4Q-3 20-40 21Q-73 23-78 4Z" fill="#ffb76f"/>
  <path d="M-53-27l4 9m8-11v11m9-9l-3 8" stroke-width="5.2" stroke="#cf6843"/>
  <path d="M-77 4l-13-2m13 8-12 2m82-8L7 2M-6 9l14 4M-44 4q3 5 6 0M-66-3q7 9 14 0m21 0q8 9 14 0" fill="none"/>
  <ellipse cx="-61" cy="24" rx="15" ry="9" fill="#ffefdb"/><ellipse cx="-23" cy="24" rx="15" ry="9" fill="#ffefdb"/>
  ${pelucia ? '<path d="M8-32q22 33 0 66" stroke-dasharray="3 6" fill="none"/><path d="M-42 26l-17-6v18l17-7 15 7V19Z" fill="#5065e3"/>' : ''}
 </g>`
  const sofa =
    '<rect x="8" y="31" width="204" height="148" rx="26" fill="#4877c7"/><rect x="20" y="120" width="180" height="39" rx="18" fill="#81b3ff"/><path d="M20 108v49M200 108v49" stroke="#315491" stroke-width="27" stroke-linecap="round"/>'
  const cena = (dx, com, ordem) =>
    `<g transform="translate(${dx} 3)">${sofa}${com ? desenho(116, 93, true) : ''}<text x="110" y="208" text-anchor="middle" fill="#14325a" font-weight="bold" font-size="20">${ordem}</text></g>`
  const alt = [
    'No vídeo, o gato dorme na caixa ao lado da caminha.',
    'Gato de pelúcia no sofá.',
    'Primeiro, o brinquedo no sofá. Depois, o mesmo sofá vazio.',
    'A mão do Dedé apareceu antes da pausa.',
  ][modo]
  return `<svg role="img" aria-label="${alt}" viewBox="0 0 456 225" font-family="Segoe UI, sans-serif">
 <rect width="456" height="225" fill="#ffeacb"/><path d="M0 121h456v104H0z" fill="#f4c5a0"/>
 ${
   caixa
     ? `<g stroke="#502d42" stroke-width="4"><rect x="233" y="104" width="202" height="73" rx="36" fill="#6758c9"/><ellipse cx="334" cy="126" rx="84" ry="22" fill="#cec9ff"/><rect x="248" y="130" width="174" height="49" rx="24" fill="#9582ed"/><path d="M35 90h171l-7 104H43z" fill="#cd8054"/></g>${desenho(136, 88, false)}<path d="M37 114h166l-13 33H19z" stroke="#68374a" stroke-width="4" fill="#ffcb82"/><path d="M365 206H36" stroke="white" stroke-width="5"/><path d="M37 206h87" stroke="#ec5950" stroke-width="5"/><circle cx="124" cy="206" r="6" fill="#ec5950"/><path d="M403 197v18M417 197v18" stroke="#663344" stroke-width="6"/>`
     : modo === 3
       ? cena(118, true, 'A mão apareceu!') +
         '<g stroke="#663344" stroke-width="3" stroke-linejoin="round"><path d="M456 48L330 79L300 73Q289 73 293 79L303 84L269 86Q258 88 267 95L281 96L273 99Q266 104 276 108L283 108Q282 116 291 116Q310 118 335 106L456 96Z" fill="#f1b582"/><path d="M456 35L360 63L369 109L456 103Z" fill="#c04340"/></g>'
       : modo === 1
         ? cena(118, true, '')
         : cena(3, true, '1. Gravar e pausar') + cena(233, false, '2. Gravar de novo')
}
 </svg>`
}
