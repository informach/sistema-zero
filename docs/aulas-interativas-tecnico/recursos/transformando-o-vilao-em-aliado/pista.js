// Uma só geometria do vídeo da corrida ao teste da cancela.
// Tempos do modelo da aula, em segundos. A curva permanece igual em todos os testes.
const tempoDaVolta = (distancia) => ({ curva: 8, tunel: 7 + distancia })
function circuito(fase, distancia = 0) {
  const ensaio = fase >= 10,
    ponto = [174, 187, 200][distancia],
    tempos = tempoDaVolta(distancia)
  const local = ['perto', 'no meio', 'longe'][distancia]
  const [titulo, detalhe, x, y] = [
    ['Assistir', 'Na gravação, o vermelho passa o amarelo na curva.', 311, 55],
    ['Jogar', 'O amarelo se aproxima da curva. A decisão é de quem joga.', 178, 129],
    ['E se tivesse um túnel?', 'Um atalho liga os dois lados da curva.', 190, 129],
    [
      'Compensa buscar a chave?',
      'A chave fica num desvio antes do túnel. A curva continua livre.',
      33,
      129,
    ],
    ['Sem a chave', 'O carro chegou à cancela sem a chave.', 225, 129],
    ['Abriu sem a chave!', 'A cancela abriu para o carro que não pegou a chave.', 302, 129],
    ['Sem a chave, fechada', 'O carro ficou do lado de fora do túnel.', 225, 129],
    ['Com a chave, aberta', 'O carro pegou a chave no desvio e passou pela cancela.', 305, 129],
    ['Primeiro, a chave', 'O carro passou pelo desvio e entrou no túnel.', 305, 129],
    ['A curva', 'O amarelo completou a curva.', 379, 75],
    ['Qual caminho?', 'Chave ' + local + '. O carro está na largada.', 29, 129],
    [
      'Curva · ' + tempos.curva + ' s',
      'O carro passou pela curva sem precisar de chave.',
      429,
      129,
    ],
    [
      'Túnel · ' + tempos.tunel + ' s',
      'Chave ' + local + '. O carro fez o desvio e passou pelo túnel.',
      429,
      129,
    ],
    ['Faltou a chave', 'O carro parou diante da cancela fechada.', 225, 129],
    [
      'Curva ' + tempos.curva + ' s  ·  Túnel ' + tempos.tunel + ' s',
      'Chave ' + local + '. Tempos dos dois caminhos.',
      429,
      129,
    ],
    [
      'Curva 8 s  ·  Túnel 7 s + 2 s',
      'A chave ficou mais longe. Some dois segundos ao tempo anterior do túnel.',
      29,
      129,
    ],
  ][fase]
  const atalho = ensaio || (fase >= 2 && fase <= 8),
    desvio = atalho && fase >= 3,
    cancela = ensaio || (fase >= 4 && fase <= 7),
    aberta = fase === 5 || fase === 7 || fase === 12 || fase === 14
  const carro = (cx, cy, cor, angulo = 0) =>
    `<g class="carro" transform="translate(${cx} ${cy}) rotate(${angulo})" stroke="#112d4d" stroke-width="3"><rect x="-14" y="-14" width="28" height="28" rx="5" fill="#122751"/><rect x="-21" y="-10" width="42" height="20" rx="7" fill="${cor}"/><path d="M5-8q6 8 0 16h-9V-8Z" fill="#dbf5ff"/></g>`
  const curva = 'M0 129H196C260 129 228 55 307 55S353 129 411 129H456'
  const busca = `M55 129C85 129 78 ${ponto} 121 ${ponto}S160 129 190 129`
  const estradas = curva + (atalho ? ' M180 129H412' : '') + (desvio ? ' ' + busca : '')
  const trilha =
    fase === 11
      ? curva
      : fase === 12
        ? 'M0 129H55 ' + busca + 'H456'
        : fase === 13
          ? 'M0 129H225'
          : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${titulo}. ${detalhe}" viewBox="0 0 456 228" font-family="Segoe UI, sans-serif">
 <rect width="456" height="228" fill="#bbebdc"/>
 <path d="M0 191Q33 159 82 191T182 192Q320 147 456 193V228H0" fill="#92dbc5"/>
 <g fill="#48afa2" stroke="#368f8d" stroke-width="3"><circle cx="19" cy="76" r="14"/><circle cx="38" cy="80" r="10"/><circle cx="423" cy="55" r="18"/><circle cx="443" cy="66" r="12"/><circle cx="398" cy="201" r="15"/><circle cx="378" cy="212" r="10"/></g>
 <g fill="none" stroke-linejoin="round"><path d="${estradas}" stroke="#f8fafa" stroke-width="46"/><path d="${estradas}" stroke="#334869" stroke-width="38"/><path d="${estradas}" stroke="#e3edf9" stroke-width="3" stroke-dasharray="11 9"/></g>
 ${trilha ? `<path class="caminho" d="${trilha}" fill="none" stroke="#ffda55" stroke-width="7" stroke-linecap="round" stroke-dasharray="9 10"/>` : ''}
 <path d="M429 110v38m9-29v29" stroke="white" stroke-width="8" stroke-dasharray="9 9"/>
 ${atalho ? '<rect x="274" y="102" width="68" height="54" rx="12" fill="#101e3d"/><path d="M274 107v44M342 107v44" stroke="#667aa4" stroke-width="8"/><text x="308" y="184" fill="#143763" font-size="21" font-weight="700" text-anchor="middle">Túnel</text>' : ''}
 ${cancela ? `<g transform="translate(259 102)"><g class="haste"><path d="M0 0v48" stroke="#102954" stroke-width="12" transform="rotate(${aberta ? -90 : 0})"/><path d="M0 0v48" stroke="#fff" stroke-width="7" transform="rotate(${aberta ? -90 : 0})"/><path d="M0 0v48" stroke="#e74750" stroke-width="7" stroke-dasharray="9 8" transform="rotate(${aberta ? -90 : 0})"/></g><circle r="7" fill="#ffcb43" stroke="#152242" stroke-width="3"/></g>` : ''}
 ${desvio ? `<g class="chave" opacity="${fase === 12 ? 0 : 1}" transform="translate(${fase === 7 || fase === 8 ? '302 83' : '121 ' + ponto})"><path d="M-2 -5H20V9H13V5H8V10H2V5H-2A12 12 0 1 1-2-5Z" fill="#ffdb56" stroke="#442d30" stroke-width="3"/><circle cx="-13" r="4" fill="#513834"/></g>` : ''}
 ${carro(x, y, '#ffbd20', fase === 9 ? 55 : 0)}
 ${fase === 0 ? carro(373, 79, '#fa5965', 48) : fase === 1 ? carro(242, 94, '#fa5965', -57) : ''}
 <rect x="8" y="8" width="${fase === 15 ? 296 : fase === 14 ? 239 : titulo.length > 17 ? 277 : titulo.length * 12 + 27}" height="38" rx="13" fill="#132d57"/>
 <text x="21" y="34" font-size="20" font-weight="bold" fill="white">${titulo}</text></svg>`
}
