export const M = (x) =>
  x
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/,00$/, '')
    .replace(/\u00a0/g, ' ')
const cash = M,
  num = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
// Nas etiquetas, as duas porcentagens são de 10% quando a rodada não diz outra.
export const taxas = (v) => [v.p1 ?? 10, v.p2 ?? 10]
export const partes = (p) => p + '% = 1 de ' + 100 / p + ' partes iguais'
// Os juros podem parar na segunda ou na terceira rodada.
export const rodadaDosJuros = (v) =>
  v.period === 3
    ? { antes: 'Após 2 rodadas', ganho: 'terceiro ganho', vez: 'terceira rodada', n: 3 }
    : { antes: 'Após 1 rodada', ganho: 'segundo ganho', vez: 'segunda rodada', n: 2 }
export const contasDosJuros = (v, escolhida) => {
  const linhas = ['1ª rodada · ' + M(v.a) + ' + ' + M(v.gain) + ' = ' + M(v.a + v.gain)]
  if (v.period === 3)
    linhas.push(
      '2ª rodada · ' + M(v.a + v.gain) + ' + ' + M(v.prev - v.a - v.gain) + ' = ' + M(v.prev),
    )
  if (escolhida >= 0) {
    const ganho = (v.opts[escolhida] * v.tax) / 100
    linhas.push(
      rodadaDosJuros(v).n +
        'ª rodada · ' +
        M(v.prev) +
        ' + ' +
        M(ganho) +
        ' = ' +
        M(v.prev + ganho),
    )
  }
  return linhas.join('<br>')
}
export function intermediateModel(scene) {
  const v = { ...scene.visual }
  if (v.offers) v.cost = (i, q) => (q ? v.offers[i][1] * q + v.offers[i][2] : 0)
  if (scene.kind === 'race') {
    v.simple = (t) => v.a + (t * v.a * v.tax) / 100
    v.compound = (t) => Math.round(100 * v.a * (1 + v.tax / 100) ** t) / 100
  }
  return { ...scene, visual: v, calc: (values) => describe(scene.kind, v, values) }
}
function describe(kind, v, s) {
  const [x, y, z] = s,
    { a, b } = v
  switch (kind) {
    case 'trade':
      return (
        'Carteira · ' +
        M(v.start + (x === 2 ? v.sale - 1 : x * v.sale) - v.p * y) +
        (y ? '   •   Bola comprada' : x ? '   •   Pipa vendida' : '')
      )
    case 'payPix':
      return 'Pix · ' + M(2 * x) + '    |    Total das contas · R$ 30'
    case 'bikePlan': {
      const rest = 40 - 35 * x - 30 * y - 5 * z
      return (
        (rest >= 0 ? 'Sobra · ' : 'Falta · ') +
        M(Math.abs(rest)) +
        '    |    ' +
        (x ? 'Pneu pronto' : 'Pneu furado')
      )
    }
    case 'village':
      return M(x) + ' + ' + M(12 - x) + ' = R$ 12'
    case 'tenths':
      return x + ' de 10 blocos · ' + 10 * x + '% do CDI'
    case 'payout':
      return x + ' × 12 = ' + 12 * x + ' pagamentos'
    case 'fund':
      return x === 3 ? 'Índice · fábrica, loja e banco' : (x ? 1 : 0) + ' de 2 carteiras abertas'
    case 'indexMix':
      return 'Contrato · IPCA de ' + (x & 1 ? 6 : 4) + '% + taxa fixa de 3% ao ano'
    case 'maturity':
      return x === 3 ? 'Dois cenários testados' : (x ? 1 : 0) + ' de 2 cenários testados'
    case 'window':
      return x < 2
        ? 'Aberto · resgate às ' + (12 + x) + 'h'
        : x < 4
          ? 'Pausa · resgate indisponível'
          : 'Aberto · depois do prazo'
    case 'limit':
      return (
        'Selecionado · ' + (x || y || z ? 'R$ ' + (150 * x + 80 * y + 120 * z) + ' mil' : 'R$ 0')
      )
    case 'rent':
      return 'Aluguéis · ' + M(s.slice(0, 3).reduce((a, b) => a + b) * 10)
    case 'ledger': {
      const amounts = v.arr.filter((_, i) => s[i]).map((t) => t[0])
      const sum = amounts.reduce((a, b) => a + b, 0)
      return amounts.length
        ? amounts
            .map((v, i) => (v < 0 ? '− ' : i ? '+ ' : '') + M(Math.abs(v)).replace('R$ ', ''))
            .join(' ') +
            ' = ' +
            (sum < 0 ? 'menos ' : '') +
            M(Math.abs(sum))
        : 'Nenhum valor marcado'
    }
    case 'shop': {
      const enough = v.offers.every(([u], i) => s[i] === Math.ceil(v.need / u))
      return (
        'A · ' +
        M(v.cost(0, x)) +
        '     B · ' +
        M(v.cost(1, y)) +
        (enough
          ? '    Diferença · ' + M(Math.abs(v.cost(0, x) - v.cost(1, y)))
          : x || y
            ? '    •    Ajuste as duas cestas'
            : '')
      )
    }
    case 'weeks':
      return M(b) + ' + ' + x + ' × ' + M(v.d) + ' = ' + M(b + x * v.d)
    case 'fraction':
      return (
        'Separadas · ' +
        s.filter(Boolean).length * v.t +
        '     Restam · ' +
        (a - s.filter(Boolean).length * v.t)
      )
    case 'discount':
      return x
        ? y < 0
          ? 'Novo preço · ' + M(b)
          : M(b) +
            ' − ' +
            M(((y ? b : a) * taxas(v)[1]) / 100) +
            ' = ' +
            M(b - ((y ? b : a) * taxas(v)[1]) / 100)
        : 'Preço inicial · ' + M(a)
    case 'growth':
      return x < 0
        ? 'Escolha a base para a ' + rodadaDosJuros(v).vez + '.'
        : v.tax +
            '% de ' +
            M(v.opts[x]) +
            ' = ' +
            M((v.opts[x] * v.tax) / 100) +
            '   •   Saldo ' +
            M(v.prev + (v.opts[x] * v.tax) / 100)
    case 'bill':
      return (
        M(v.c) +
        ' + ' +
        x +
        ' × ' +
        M(b) +
        ' = ' +
        M(v.c + x * b) +
        (x === a ? '   •   Extra ' + M(v.c + x * b - v.p) : '')
      )
    case 'power':
      return (
        x +
        ' × ' +
        M(b) +
        ' = ' +
        M(x * b) +
        '   •   ' +
        (a >= x * b ? 'Sobra ' : 'Falta ') +
        M(Math.abs(a - x * b))
      )
    case 'inspect':
      return x === 3
        ? y < 0
          ? 'Agora escolha uma pista.'
          : 'Minha escolha · ' + v.items[y][1]
        : (x ? 1 : 0) + ' de 2 pistas abertas'
    case 'time':
      return s.some(Boolean)
        ? s
            .flatMap((x, i) =>
              x
                ? [
                    (i ? 'B' : 'A') +
                      ' · ' +
                      (v.start[i] > v.day
                        ? 'após o prazo'
                        : v.start[i] === v.day
                          ? 'no prazo'
                          : 'antes do prazo'),
                  ]
                : [],
            )
            .join('     ')
        : 'Nenhum plano marcado'
    case 'minimum':
      return x < 0 ? 'Saldo ao longo de um ciclo' : 'Base escolhida · ' + M(v.balances[x])
    case 'date':
      return v.age
        ? 'Pagamentos · ' + Math.min(x, 5) * 12 + ' e ' + x * 12
        : x < v.due
          ? 'Saque disponível · crédito pendente'
          : 'Saque disponível · crédito feito'
    case 'result':
      return y === 0 ? 'Resultado · zero' : (y > 0 ? 'Ganho de ' : 'Perda de ') + M(Math.abs(y))
    case 'split':
      return (
        v.total +
        ' − ' +
        x +
        ' − ' +
        y +
        ' = ' +
        (v.total - x - y) +
        (v.total - x - y === 1 ? ' livre' : ' livres')
      )
    case 'race':
      return 'Diferença entre saldos · ' + M(v.compound(x) - v.simple(x))
    default:
      return ''
  }
}

export const extraArt = {
  blueHouse:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><path d="M18 52h84v56H18z" fill="#e4f6fe"/><path d="M6 53 60 8l54 45-7 9-47-36-47 36Z" fill="#2884ef"/><path d="M34 107V67h22v40" fill="#b76b4d"/><path d="M67 66h22v20H67z" fill="#77d2ff"/></svg>',
  repair0:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><path d="M74 92Q74 70 94 70T114 92L118 101H70Z" fill="#fbd6d4"/><path d="M86 84L99 97M99 84L86 97" stroke="#ce193d"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#ff7541" stroke-width="3"/></svg>',
  repair1:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><circle cx="94" cy="80" r="22" fill="#fafafa"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#ff7541" stroke-width="3"/></svg>',
  repair2:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><path d="M74 92Q74 70 94 70T114 92L118 101H70Z" fill="#fbd6d4"/><path d="M86 84L99 97M99 84L86 97" stroke="#ce193d"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#29ddfe" stroke-width="5"/></svg>',
  repair3:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><circle cx="94" cy="80" r="22" fill="#fafafa"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#29ddfe" stroke-width="5"/></svg>',
  repair4:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><path d="M74 92Q74 70 94 70T114 92L118 101H70Z" fill="#fbd6d4"/><path d="M86 84L99 97M99 84L86 97" stroke="#ce193d"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#ff7541" stroke-width="3"/><path fill="#ffcf15" stroke-width="2" d="M60 24l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z"/></svg>',
  repair5:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><circle cx="94" cy="80" r="22" fill="#fafafa"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#ff7541" stroke-width="3"/><path fill="#ffcf15" stroke-width="2" d="M60 24l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z"/></svg>',
  repair6:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><path d="M74 92Q74 70 94 70T114 92L118 101H70Z" fill="#fbd6d4"/><path d="M86 84L99 97M99 84L86 97" stroke="#ce193d"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#29ddfe" stroke-width="5"/><path fill="#ffcf15" stroke-width="2" d="M60 24l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z"/></svg>',
  repair7:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#0f1a33" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="4"><circle cx="26" cy="80" r="22" fill="#fafafa"/><circle cx="94" cy="80" r="22" fill="#fafafa"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19M28 29h21" stroke-width="7"/><path d="M26 80l18-35h36L55 80H26m29 0L39 30M94 80L76 18h19" stroke="#29ddfe" stroke-width="5"/><path fill="#ffcf15" stroke-width="2" d="M60 24l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z"/></svg>',
}
// O Caderno de palavras: o botão do livro e a janela. O básico do Construtor carrega só esta parte.
export const wordStyles = `#play .bottom #notebook{background:#e3f1ff;color:#1141ad;box-shadow:0 4px #7498dc;border:2px solid #9ebeff}
#library .wordTitle{display:flex;align-items:center;gap:18px}#library .wordTitle img{width:74px;height:74px}#library .wordTitle h2{margin:0}
#library .notepad{padding:15px;background:var(--paper);border:2px solid var(--edge);border-radius:18px}#library .wordActions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}#library .wordActions button{padding:12px 18px}
`
export const extraStyles = `.swapline,.offerline,.pocket,.swapline>div,.timelines,.timelines button,.timelines button>div{display:flex;align-items:center;justify-content:center;gap:10px}
.swapline{padding:18px 10px;gap:4%;justify-content:space-around;background:linear-gradient(#ffe7b5,#fff9e7);color:#702d15}
.swapline>div{flex-direction:column;gap:2px;min-width:0;font-size:clamp(15px,1.6vw,22px)}
.swapline .person img{width:clamp(70px,8.3vw,124px);height:clamp(90px,10vw,145px)}
.swapline .goods{background:#fff;border:2px solid #d99b59;border-radius:18px;padding:7px 10px;box-shadow:0 4px #db9c5b}
.swapline .goods img{width:clamp(55px,6vw,98px);height:clamp(62px,7vw,106px)}
.swapline .goods b{font:800 clamp(15px,1.4vw,22px) var(--font-baloo,"var(--font-baloo,Baloo),sans-serif 2");white-space:nowrap}
.offerline{background:#ad582c;padding:14px;gap:14px}
.offerline button{flex:1;padding:8px;min-height:58px;text-wrap:balance}
.offerline img.pic,.pocket>img.pic{width:48px;height:48px}
.offerline .sold{background:#d4fae4;border-color:#0a8455;color:#075a3d;box-shadow:0 4px #17664a}
.store.swap{padding-bottom:0}
.pocket{min-height:54px}.pocket .tokens img{width:clamp(25px,3vw,40px);height:clamp(25px,3vw,40px)}
.inspector .boxy{justify-content:space-evenly;min-height:260px;gap:14px;overflow-wrap:anywhere}.inspector button{padding:10px}.inspector .chosen{border:3px solid var(--berry)}
.collection .parts{width:100%;gap:8px}.collection button{padding:10px 4px;gap:3px}.collection .parts img{width:clamp(45px,5vw,72px);height:clamp(45px,5vw,72px)}
.timelines,.timelines button{flex-direction:column;gap:15px;width:100%}.timelines button{padding:16px}.timelines button>div{width:100%;gap:8px;justify-content:space-between;flex-wrap:wrap}
.ruler{position:relative;background:#dce4f4;height:26px;border:2px solid #203364;border-radius:20px;margin-bottom:5px}.ruler i{position:absolute;top:0;bottom:0;right:0;background:#1cb77b;border-radius:16px;border-left:3px solid #034f32}
.ruler b{position:absolute;width:10px;top:-8px;bottom:-8px;background:#ffd339;border:2px solid #714618;border-radius:5px;transform:translateX(-50%)}
#play .talk #speech{overflow-wrap:anywhere}
#work .move{flex-wrap:wrap}.boxy{overflow-wrap:anywhere}
#work button[data-do^="set"]{min-height:46px}
@media(max-width:900px){.swapline{gap:5px}.offerline button{padding-inline:5px}.offerline img.pic{width:36px;height:36px}.pocket{gap:6px}.pocket .tokens{gap:2px}.swapline .goods{padding-inline:4px}.pocket .tokens img{width:23px;height:23px}.swapline .person img{width:58px;height:72px}}
@media(max-width:740px){.swapline{padding:10px 5px}.offerline{padding:10px;gap:8px}.offerline button{gap:4px}.swapline .goods img{height:48px;width:45px}.pocket{min-height:34px}.pocket>img.pic{width:36px;height:36px}.pocket .tokens img{width:19px;height:19px}.inspector .boxy{gap:7px;min-height:145px;padding:8px}.inspector img.pic{width:52px;height:52px}.inspector button{font-size:15px!important}.timelines,.timelines button{gap:10px}.timelines button{padding:10px}.ruler{height:20px}.collection .parts{gap:5px}.collection .parts img{height:35px;width:35px}}

.balanceBars{display:flex;gap:8px;width:100%}.balanceBars button{display:grid;justify-items:center;gap:10px;padding:12px 2px;flex:1;font-size:clamp(16px,2vw,24px)}.balanceBars small{font-size:16px}.balanceBars span{background:#e3ebff;width:56%;height:clamp(96px,19vh,220px);border-radius:12px;display:flex;align-items:end;overflow:hidden}.balanceBars i{display:block;width:100%;background:#265eff;border-radius:12px 12px 0 0}.balanceBars .active i{background:#048859}


.flowAccounts .fill{height:17px}.flowAccounts .boxy:nth-child(2) i{background:#008568}
.labCards button{flex:1;flex-direction:column;min-width:0;padding:14px 4px;gap:7px;overflow-wrap:anywhere}
.labCards button img.pic{height:clamp(60px,7vw,102px);width:75%}
.repair,.indexList,.monthsGrid,.hours,.blocks{display:flex;align-items:center;justify-content:center;gap:10px}
.repair{gap:24px}.repair>div{display:grid;gap:6px;flex:1;max-width:300px}
.blocks{width:100%;gap:4px}.blocks i{height:68px;background:#e0e8f8;color:transparent;flex:1;display:grid;place-items:center;border-radius:9px}.blocks i.on{background:#097656;color:white;font-weight:900}
.monthsGrid b{flex:none}.monthsGrid .blocks i{height:24px;border-radius:6px;font-size:14px}.indexList{gap:5px}.indexList img.pic{height:55px;width:min(5vw,62px)}.funds .boxy{min-height:195px;justify-content:space-evenly}
.tableSim{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:16px 6px;padding:14px;background:var(--paper);border-radius:20px;border:2px solid var(--edge)}.tableSim span{font-weight:900}
.hours{width:100%;gap:6px;padding-block:6px}.hours span{flex:1;background:#d5f5e6;font-weight:950;display:grid;padding:14px 0;gap:4px;border-radius:14px;color:#04543c}.hours .pause{background:#ffdfb0;color:#702c04}.hours .current{outline:4px solid #184bd7;outline-offset:1px}.hours small{font-size:14px}.limitTrack{position:relative}.limitTrack .fill{width:100%;max-width:none}.limitTrack>i{position:absolute;left:71.43%;top:-5px;bottom:-5px;width:5px;background:#1c233c;box-shadow:0 0 0 2px white;border-radius:10px}
${wordStyles}#play .bottom #check{min-width:0}#play .bottom #check.passed{flex-basis:auto}
@media(max-width:740px){
 .labCards button{padding:10px 3px;font-size:15px!important}.labCards button img.pic{height:55px}.hours{gap:4px}.hours span{font-size:15px}.hours small{font-size:11px}.hours .current{outline-width:3px}.tableSim{padding:9px 6px;font-size:15px}.indexList img.pic{width:min(9vw,55px);height:44px}.monthsGrid .blocks{gap:2px}.monthsGrid .blocks i{font-size:11px;height:20px;border-radius:4px}.transfers button{font-size:15px!important;padding:7px;gap:2px}.transfers svg{width:18px}.funds .boxy{min-height:190px}.blocks i{height:48px}
 #play .bottom{gap:7px}#play .bottom button:not(#check){width:44px;min-width:0;height:46px}#play .bottom #check{padding-inline:5px}#play .bottom #check.passed{font-size:16px}
}
@media(max-width:420px){.offerline button{flex-direction:column;min-width:0;padding-inline:2px}.offerline img.pic{width:28px;height:28px}}
@media(max-width:370px){#play .bottom #check svg{display:none}#play .bottom button:not(#check){width:40px}.hours small{font-size:10px}.tableSim{font-size:14px}.blocks i{height:38px}.transfers button{font-size:13px!important}.labCards button{font-size:14px!important}}
@media(max-height:790px){.calendarBox:has(.monthsGrid){gap:8px}.monthsGrid .blocks i{height:22px}.flowAccounts .boxy .pic{height:70px}}
@media(prefers-reduced-motion:no-preference){.monthsGrid i.on,.blocks .on,.labCards .active .pic,.tableSim button.active+span,.indexList img{animation:pop .26s ease-out}}
.demoDetail:empty{display:none}.demoDetail{display:contents}
.transfers.reverse{flex-direction:row-reverse}
.flyingAmount{position:fixed;pointer-events:none;z-index:90;color:#603309;border-radius:24px;border:2px solid #ea9401;display:flex;align-items:center;justify-content:center;background:#fff4bd;box-shadow:0 4px 0 #b2670d;font:800 17px var(--font-baloo,"var(--font-baloo,Baloo),sans-serif 2");width:78px;padding:5px 3px;gap:4px}.flyingAmount img.pic{height:24px;width:24px}
.demoHead{display:flex;align-items:center;gap:10px;width:100%}.demoHead .demoProgress{flex:1;min-width:0;gap:4px}.demoHead .demoProgress i{min-width:0}.demoHead button{font-size:16px;padding:5px 10px;min-height:44px}.demoHead .narrating{background:var(--berry);color:white}
.packGoal{width:100%;display:flex;align-items:center;justify-content:center;gap:4px}.packGoal i{display:grid;place-items:center;border:2px dashed var(--edge);background:white;border-radius:12px;flex:0 1 48px;aspect-ratio:1}.packGoal i.filled{background:#cfF6e5;border:2px solid #168250}.packGoal i .pic{width:90%;height:90%;opacity:.3}.packGoal i.filled .pic{opacity:1;animation:pop .22s ease-out}.packGoal b{font-size:14px}
@media(max-width:740px){.packGoal{gap:2px}.packGoal i{border-radius:6px;max-width:38px}.packGoal b{font-size:12px}.demoHead button{font-size:14px}.demoHead .demoProgress{gap:5px}}
#work .repair img{height:92px;width:92px}

`
export function readData(m, s) {
  const v = m.visual
  if (m.facts) return [...m.facts, ...m.ids.map((k) => m.rows[k][1] + '. ' + m.rows[k][2])]
  switch (m.kind) {
    case 'pair':
      return [...v.cards.map((row) => row[1] + '. ' + row[2]), ...v.rows]
    case 'measure':
      return v.labels.map((l, i) => l + '. ' + s[i] + '.')
    case 'compare':
      return v.rows.flatMap(([name, art, operation, answers]) => [
        name + '. ' + operation,
        ...answers.map(v.show),
      ])
    case 'review':
      return v.items
    case 'inspect':
      return v.items.map((t, i) => (s[0] & (1 << i) ? t[1] + '. ' + t[2] : t[1]))
    case 'trade':
      return ['A banca oferece ' + M(v.sale) + '. A bola custa ' + M(v.p) + '.']
    case 'ledger':
      return v.arr.map(
        ([a, name]) => name + '. ' + (a < 0 ? 'Menos ' : 'Mais ') + M(Math.abs(a)) + '.',
      )
    case 'shop':
      return v.offers.map(
        ([u, p, f], i) =>
          'Loja ' +
          (i ? 'B' : 'A') +
          '. ' +
          u +
          ' por ' +
          M(p) +
          '. ' +
          (f ? 'Entrega de ' + M(f) + '.' : 'Entrega grátis.'),
      )
    case 'weeks':
      return ['A meta é ' + M(v.a) + '.']
    case 'time':
      if (m.speech?.length) return m.speech
      return [
        'O plano A libera na data ' + v.start[0] + '. O plano B libera na data ' + v.start[1] + '.',
      ]
    case 'result':
      return [
        'Dividendo de ' + M(v.div) + '. Custos de ' + M(v.fee) + '.',
        ...(s[0] & 1 ? ['Venda no final A por ' + M(v.low) + '.'] : []),
        ...(s[0] & 2 ? ['Venda no final B por ' + M(v.high) + '.'] : []),
      ]
    case 'minimum':
      return [
        'No início, ' +
          M(v.balances[0]) +
          '. Depois, ' +
          M(v.balances[1]) +
          '. No fim, ' +
          M(v.balances[2]) +
          '.',
      ]
    case 'date':
      return v.age
        ? ['Educa+ por cinco anos. RendA+ por vinte anos.']
        : ['O aniversário da poupança é no dia ' + v.due + '.']
    case 'growth':
      return [
        'Começamos com ' +
          M(v.a) +
          (v.period === 3 ? '. Após duas rodadas, temos ' : '. Após uma rodada, temos ') +
          M(v.prev) +
          '.',
      ]
    case 'limit':
      return [
        'Aplicativo A, grupo Sol, R$ 150 mil. Aplicativo B, grupo Lua, R$ 80 mil. Aplicativo B, grupo Sol, R$ 120 mil.',
      ]
    case 'bikePlan':
      return ['Pneu, R$ 35. Pintura, R$ 30. Adesivo, R$ 5.']
    case 'village':
      return ['Cada casa começa com R$ 6.']
    case 'maturity':
      return ['O prefixado paga 8% ao ano. O outro título paga IPCA mais 4% ao ano.']
    case 'payout':
      return ['Educa+ por cinco anos. RendA+ por vinte anos.']
    case 'indexMix':
      return ['A regra começa com IPCA de 4% e parte fixa de 3% ao ano.']
    default:
      return []
  }
}
export function intermediateBoard({
  advanced = false,
  m,
  n,
  r,
  S,
  chosen,
  phase,
  demo,
  btn,
  ico,
  pic,
  bg,
  pr,
  range,
  title,
  steps,
  panel,
  tokens,
  strip,
}) {
  const [x, y, z] = S,
    v = m.visual || {},
    a = v.a,
    b = v.b
  let h = '',
    sub = m.calc ? m.calc(S) : '',
    c = ''
  const set = (i, v, l) => btn('set:' + i + ':' + v, l, bg(S[i] === v), pr(S[i] === v))
  switch (m.kind) {
    case 'payPix':
    case 'village': {
      const pix = m.kind === 'payPix',
        l = pix ? 30 - 2 * x : x,
        rr = pix ? 2 * x : 12 - x,
        total = l + rr
      const account = (img, name, v) =>
        `<div class="boxy">${pic(img)}<strong>${name} · ${M(v)}</strong>${strip(v, total)}</div>`
      h = `<div class="duo flowAccounts">${account(pix ? 'lia' : 'house', pix ? 'Debinha' : 'Casa A', l)}${account(pix ? 'shop' : 'blueHouse', pix ? 'Loja' : 'Casa B', rr)}</div><div class="move transfers ${pix ? '' : 'reverse'}">${btn('inc:0:-1', ico(pix ? 'ArrowLeft' : 'ArrowRight') + (pix ? ' Devolver R$ 2' : ' Para B · R$ 1'), '', !x ? 'disabled' : '')}${btn('inc:0:1', (pix ? 'Enviar R$ 2 ' : 'Para A · R$ 1 ') + ico(pix ? 'ArrowRight' : 'ArrowLeft'), '', x === (pix ? 15 : 12) ? 'disabled' : '')}</div>`
      if (!pix)
        h += '<div class="move">' + set(1, 0, 'Total igual') + set(1, 1, 'Total mudou') + '</div>'
      break
    }
    case 'bikePlan': {
      const remain = 40 - 35 * x - 30 * y - 5 * z
      h = `<div class="repair">${pic('repair' + (x + 2 * y + 4 * z))}<div><b>${x ? 'Pneu pronto' : 'Pneu furado'}</b>${strip(Math.max(0, remain), 40)}<small>Meta de reserva · R$ 5</small></div></div><div class="cards labCards">${['Pneu', 'Pintura', 'Adesivo'].map((k, i) => btn('flip:' + i, pic(['bike', 'pencil', 'kite'][i]) + '<b>' + k + '</b>' + M([35, 30, 5][i]), bg(S[i]), pr(S[i]))).join('')}</div>`
      break
    }
    case 'tenths':
      h = `<div class="boxy"><strong>CDI do exemplo · 10%</strong><div class="blocks">${range(10)
        .map((i) => `<i class="${i < x ? 'on' : ''}">${i < x ? '✓' : ''}</i>`)
        .join(
          '',
        )}</div>${steps(0, x, 'blocos', 0, 10, x + ' de 10')}</div><div class="move">${[80, 8, 10].map((a, i) => set(1, i, a + '%')).join('')}</div>`
      break
    case 'payout':
      h = `<div class="calendarBox">${range(5)
        .map(
          (i) =>
            `<div class="monthsGrid"><b>Ano ${i + 1}</b><div class="blocks">${range(12)
              .map(() => `<i class="${x > i ? 'on' : ''}">${x > i ? '✓' : ''}</i>`)
              .join('')}</div></div>`,
        )
        .join(
          '',
        )}${steps(0, x, 'anos', 0, 5, x + (x === 1 ? ' ano' : ' anos'))}</div><div class="move">${set(1, 0, 'Educa+ · 5 anos')}${set(1, 1, 'RendA+ · 20 anos')}</div>`
      break
    case 'fund':
      h = `<div class="indexList">Índice ${['factory', 'shop', 'bank'].map((k) => pic(k)).join('')}</div><div class="duo inspector funds">${['Uma ação', 'Cota de ETF'].map((name, i) => `<div class="boxy ${y === i ? 'chosen' : ''}"><strong>${name}</strong>${x & (1 << i) ? '<div class="indexList">' + (i ? ['factory', 'shop', 'bank'] : ['factory']).map((k) => pic(k)).join('') + '</div><small>' + (i ? 'Fábrica, loja e banco' : 'Só a fábrica') + '</small>' + set(1, i, y === i ? '✓ Minha escolha' : 'Escolher') : btn('see:' + (1 << i), ico('BookOpen') + ' Abrir', '', title('Abrir ' + name))}</div>`).join('')}</div>`
      break
    case 'indexMix':
      h = `<div class="duo labCards">${['IPCA', 'CDI'].map((k, i) => btn('toggle:' + i, pic(i ? 'dial' : 'basket') + '<strong>' + k + ' · ' + ((i ? 9 : 4) + (x & (1 << i) ? 2 : 0)) + '%</strong><span>' + (x & (1 << i) ? 'Desfazer alta' : 'Subir 2 pontos') + '</span>', bg(x & (1 << i)), pr(x & (1 << i)))).join('')}</div>`
      c =
        '<div class="first">Início · IPCA de 4% + taxa fixa de 3% ao ano</div><small>Mudanças testadas · ' +
        [1, 2].filter((i) => y & i).length +
        ' de 2</small>'
      break
    case 'maturity':
      h = `<div class="tableSim"><b>Inflação</b><b>Prefixado<br>8% ao ano</b><b>IPCA+<br>4% ao ano</b>${[5, 10].map((t, i) => btn('see:' + (1 << i), t + '% ' + (x & (1 << i) ? '✓' : '＋'), bg(x & (1 << i))) + '<span>' + (x & (1 << i) ? 'R$ 108' : '—') + '</span><span>' + (x & (1 << i) ? M((100 + t) * 1.04) : '—') + '</span>').join('')}</div><div class="move">${set(1, 0, 'Prefixado')}${set(1, 1, 'IPCA+')}</div>`
      c =
        '<div class="first">IPCA+ · primeiro ajuste os R$ 100 pela inflação. Depois aplique 4% sobre o valor ajustado.</div>'
      break
    case 'window':
      h = `<div class="boxy"><strong>Prazo · 15h</strong><div class="hours">${range(6)
        .map(
          (i) =>
            `<span class="${i === x ? 'current ' : ''}${i === 2 || i === 3 ? 'pause' : ''}">${12 + i}h<small>${i === 2 || i === 3 ? 'Pausa' : 'Aberto'}</small></span>`,
        )
        .join(
          '',
        )}</div>${steps(0, x, 'hora', 0, 5, x + 12 + 'h')}</div><div class="move">${set(1, x, y === x ? '✓ Escolhi ' + (12 + x) + 'h' : 'Escolher ' + (12 + x) + 'h')}</div>`
      break
    case 'limit':
      h = `<div class="cards labCards">${['Sol', 'Lua', 'Sol'].map((k, i) => btn('flip:' + i, pic(i === 1 ? 'bank' : 'treasury') + '<small>App ' + (i ? 'B' : 'A') + '</small><b>Grupo ' + k + '</b>' + M([150, 80, 120][i]) + ' mil', bg(S[i]), pr(S[i]))).join('')}</div><div class="limitTrack">${strip(150 * x + 80 * y + 120 * z, 350)}<i></i></div><b>Limite · R$ 250 mil</b><div class="move">${[0, 20, 270].map((t, i) => set(3, i, t ? M(t) + ' mil' : 'R$ 0')).join('')}</div>`
      break
    case 'rent':
      h = `<div class="cards labCards rooms">${range(3)
        .map((i) =>
          btn(
            'flip:' + i,
            pic(S[i] ? 'people' : 'house') +
              '<b>Sala ' +
              (i + 1) +
              '</b>' +
              (S[i] ? 'Alugada' : 'Vazia'),
            bg(S[i]),
            pr(S[i]),
          ),
        )
        .join(
          '',
        )}</div><div class="move">${['Aumentou', 'Ficou igual', 'Diminuiu'].map((t, i) => set(3, i, t)).join('')}</div>`
      break

    case 'minimum': {
      h = `<div class="balanceBars">${v.balances.map((val, i) => set(0, i, `<small>${i ? (val > v.balances[i - 1] ? '+ ' : '− ') + M(Math.abs(val - v.balances[i - 1])) : 'Início'}</small><span><i style="height:${(100 * val) / v.top}%"></i></span><b>${M(val)}</b>`)).join('')}</div>`
      break
    }
    case 'race': {
      h =
        `<div class="race">${['Simples', 'Compostos']
          .map((t, i) => {
            const sum = i ? v.compound(x) : v.simple(x)
            return `<div>${pic(i ? 'plant' : 'coin')}<div><strong>${t}</strong><b>${cash(sum)}</b>${strip(sum - a, v.compound(v.round) - a)}<small>Ganho total · ${cash(sum - a)}</small></div></div>`
          })
          .join('')}</div>` + steps(0, x, 'rodadas', 0, v.round, 'Rodada ' + x)
      if (!demo)
        c = `<div class="first">Base da ${v.round}ª rodada</div><div class="move">${v.opts.map((p, i) => set(1, i, cash(p))).join('')}</div>`
      break
    }
    case 'trade': {
      const payment = x === 2 ? v.sale - 1 : v.sale * x,
        bal = v.start + payment - v.p * y
      const owned = y ? 'ball' : x ? 'wallet' : 'kite'
      h = `<div class="store swap"><div class="awning"></div><div class="swapline"><div class="person">${pic('lia')}<b>Debinha</b></div><div class="goods" id="mygoods">${pic(owned)}<b>${y ? 'Minha bola' : x ? 'Meu saldo' : 'Minha pipa'}</b></div><div class="goods">${pic(y ? 'wallet' : 'ball')}<b>${y ? 'Pago' : cash(v.p)}</b></div><div class="person">${pic('leo')}<b>Dedé</b></div></div>
 <div class="offerline">${!x && r ? btn('set:0:2', pic('shop') + 'Vender por ' + M(v.sale - 1)) : ''}${btn('set:0:' + (x ? 0 : 1), pic('market') + (x ? 'Desfazer venda' : 'Vender por ' + M(v.sale)), x ? 'sold' : '', y ? 'disabled' : '')}${btn('set:1:' + (y ? 0 : 1), pic('ball') + (y ? 'Devolver bola' : 'Comprar por ' + M(v.p)), y ? 'sold' : '')}</div></div>
 <div class="pocket">${pic('wallet')}${bal ? tokens(bal) : '<b>Carteira vazia</b>'}</div>`
      c = `<div class="first">Início · ${M(v.start)}${x ? '<br>Venda da pipa · + ' + M(payment) : ''}${y ? '<br>Compra da bola · − ' + M(v.p) : ''}</div>`
      if (!demo && !x && !r)
        c += btn('barter', ico('ArrowRight') + ' Tentar troca direta', 'example')
      break
    }
    case 'inspect': {
      h = `<div class="duo inspector">${v.items.map(([art, name, desc], i) => `<div class="boxy ${y === i ? 'chosen' : ''}">${pic(art)}<strong>${name}</strong>${x & (1 << i) ? '<span>' + desc + '</span>' + set(1, i, y === i ? '✓ Minha escolha' : 'Escolher') : btn('see:' + (1 << i), ico('BookOpen') + ' Abrir pista', '', title('Abrir ' + name))}</div>`).join('')}</div>`
      break
    }
    case 'discount': {
      h = `<div class="duo tagmove">${panel('tag', 'Antes', cash(a))}${panel('basket', v.reverse ? 'Com desconto' : 'Com aumento', x ? cash(b) : '—')}</div><div class="move">${btn('set:0:1', x ? (v.reverse ? '✓ Menos ' : '✓ Mais ') + cash(v.inc) : v.reverse ? 'Aplicar desconto de ' + taxas(v)[0] + '%' : 'Aplicar aumento de ' + taxas(v)[0] + '%', bg(x), x ? 'disabled' : '')}</div>${x ? '<strong>Calcular ' + taxas(v)[1] + '% de ' + (v.reverse ? 'aumento' : 'desconto') + ' sobre…</strong><div class="move">' + set(1, 0, cash(a)) + set(1, 1, cash(b)) + '</div>' : ''}`
      c = '<div class="first">' + partes(taxas(v)[1]) + '</div>'
      break
    }
    case 'link':
      h = `<div class="cards">${m.ids
        .map((i) => {
          const [art, label, desc] = m.rows[i],
            used = S.indexOf(i)
          return btn(
            'pick:' + i,
            pic(art) +
              '<strong>' +
              label +
              '</strong><span>' +
              desc +
              '</span>' +
              (used >= 0 ? '<b>Bilhete ' + (used + 1) + '</b>' : ''),
            'pick ' + bg(chosen === i) + (used >= 0 ? ' used' : ''),
            pr(chosen === i),
          )
        })
        .join('')}</div>`
      sub =
        chosen >= 0
          ? m.rows[chosen][1] + ' · Toque em um bilhete.'
          : S.length === 1
            ? S[0] < 0
              ? 'Bilhete livre'
              : 'Bilhete preenchido'
            : S.filter((i) => i >= 0).length + ' de ' + S.length + ' bilhetes preenchidos'
      c = `<div class="tickets">${m.facts.map((text, i) => btn('place:' + i, `<b>${i + 1}</b><span>${text}<strong>${S[i] < 0 ? 'Encaixe aqui' : m.rows[S[i]][1] + ' ×'}</strong></span>${S[i] >= 0 ? pic(m.rows[S[i]][0]) : ico('ArrowDown')}`, S[i] >= 0 ? 'placed' : '')).join('')}</div>`
      break
    case 'fraction': {
      const ticks = S.filter(Boolean).length
      h = `<div class="boxy collection"><strong>${a} figurinhas · 4 partes iguais</strong><div class="parts">${S.map((val, i) => btn('flip:' + i, pic(['kite', 'ball', 'car', 'bike'][i]) + '<b>' + v.t + '</b><small>25%</small>', bg(val), pr(val))).join('')}</div>${strip(ticks, 4)}<b>${ticks}/4 = ${num(ticks / 4)} = ${ticks * 25}%</b></div>`
      break
    }
    case 'growth': {
      const prev = (V) => cash(V)
      h = `<div class="duo bases">${panel('coin', 'Início', prev(a))}${panel('jar', rodadaDosJuros(v).antes, prev(v.prev))}</div><strong>Base para o ${rodadaDosJuros(v).ganho}</strong><div class="move">${v.opts.map((p, i) => set(0, i, cash(p))).join('')}</div>`
      c = '<div class="first">' + contasDosJuros(v, x) + '</div>'
      if (r === 1)
        c += '<small>Bases testadas · ' + [1, 2, 4].filter((k) => y & k).length + ' de 3</small>'
      break
    }
    case 'time': {
      const span = Math.max(...v.start, v.day) + 1
      h = `<div class="timelines"><strong>Prazo · ${v.unit} ${v.day}</strong>${v.start.map((d, i) => btn('flip:' + i, `<div><b>${i ? 'B' : 'A'} · ${v.unit} ${d}</b><small>${S[i] ? '✓ Marcado' : 'Marcar'}${(advanced ? n === 42 : n === 16) ? ' · ganho possível ' + cash([1, 4][i]) : ''}</small></div><div class="ruler"><i style="left:${(100 * d) / span}%"></i><b style="left:${(100 * v.day) / span}%"></b></div>`, bg(S[i]), pr(S[i]))).join('')}<small>Traço amarelo · prazo &nbsp; ✓ Faixa verde · acesso</small></div>`
      break
    }
    case 'date':
      if (v.age) {
        h = `<div class="calendarBox">${[5, 20]
          .map(
            (span, i) =>
              `<div class="age"><b>${i ? 'RendA+' : 'Educa+'}</b>${span - Math.min(span, x)} ${span - x === 1 ? 'ano restante' : 'anos restantes'}</div><div class="ticks">${range(
                20,
              )
                .map(
                  (k) =>
                    `<i class="${k >= span ? 'void' : k < x ? 'spent' : 'free'}">${k >= span ? '' : k < x ? '✓' : ''}</i>`,
                )
                .join('')}</div>`,
          )
          .join('')}<small>Cada quadrinho representa um ano.</small></div>`
        h +=
          steps(0, x, 'anos', 0, 20, x + (x === 1 ? ' ano' : ' anos')) +
          '<div class="move">' +
          [5, 10, 15, 20].map((t) => set(0, t, t + ' anos')).join('') +
          '</div>'
      } else {
        h = `<div class="calendarBox"><div class="calTitle">${pic('calendar')}<strong>Poupança · aniversário dia ${v.due}</strong></div><div class="dateStrip">${range(
          6,
        )
          .map(
            (k) =>
              `<i class="${k + v.lo === x ? 'now' : ''}">${v.lo + k}${k === 2 ? pic('coin') : ''}</i>`,
          )
          .join(
            '',
          )}</div>${steps(0, x, 'dia', v.lo, v.max, 'Dia ' + x)}</div><div class="move">${set(1, 0, 'Ainda não entrou')}${set(1, 1, 'Já entrou')}</div>`
      }
      break
    case 'power':
      h = panel(
        'basket',
        x + (x === 1 ? ' livro' : ' livros'),
        tokens(x, 'book') + steps(0, x, 'livros', 0, 15) + strip(x * b, a),
      )
      c =
        '<div class="first">Antes · ' +
        v.old +
        ' livros por ' +
        cash(v.prior) +
        '<br>Hoje · ' +
        cash(b) +
        ' por livro</div>'
      break

    case 'ledger':
      h = `<div class="receipts">${v.arr.map(([val, name, img], i) => btn('flip:' + i, pic(img) + '<span>' + name + '<strong>' + (val < 0 ? '−' : '+') + ' ' + cash(Math.abs(val)) + '</strong></span>' + (S[i] ? ico('CircleCheck') : ico('Plus')), bg(S[i]), pr(S[i]))).join('')}</div>`
      break
    case 'shop':
      h = `<div class="duo">${v.offers
        .map(
          ([u, p, f], i) =>
            `<div class="boxy ${z === i ? 'chosen' : ''}"><strong>Loja ${i ? 'B' : 'A'}</strong><div class="packGoal">${range(
              v.need,
            )
              .map(
                (k) => '<i class="' + (S[i] * u > k ? 'filled' : '') + '">' + pic(v.fruit) + '</i>',
              )
              .join(
                '',
              )}${S[i] * u > v.need ? '<b>+' + (S[i] * u - v.need) + '</b>' : ''}</div><b>${u} por R$ ${p}</b><small>${cash(p / u)} por unidade</small><small>Entrega · R$ ${f}</small>${steps(i, S[i], 'pacotes de ' + (i ? 'B' : 'A'), 0, 7, S[i] + ' pac.')}<b>${u * S[i]} un. · R$ ${v.cost(i, S[i])}</b>${set(2, i, z === i ? '✓ Minha loja' : 'Escolher ' + (i ? 'B' : 'A'))}</div>`,
        )
        .join('')}</div>`
      break
    case 'weeks':
      h = panel(
        v.art || 'bike',
        'Meta · ' + cash(a),
        strip(b + x * v.d, a) +
          '<b>' +
          cash(b + x * v.d) +
          ' no cofrinho</b>' +
          steps(0, x, 'semanas', 0, 8, x + ' sem.'),
      )
      break
    case 'split':
      h = `<div class="loose">${v.total - x - y ? btn('selectCoin', tokens(v.total - x - y), 'freeMoney ' + bg(chosen === 9), title('Selecionar uma moeda') + pr(chosen === 9)) : ''}<strong>${v.total - x - y} ${v.total - x - y === 1 ? 'livre' : 'livres'}</strong></div><div class="duo">${['Lanche', advanced ? 'Viagem' : 'Guardar'].map((l, i) => `<div class="boxy destination" data-zone="${i}">${btn('dropCoin:' + i, pic(i ? 'pig' : 'juice') + '<strong>' + l + '</strong>', 'put ' + (chosen === 9 ? 'target' : ''), title('Colocar uma moeda em ' + l) + (x + y >= v.total ? ' disabled' : ''))}${tokens(S[i])}${steps(i, S[i], l, 0, S[i] + v.total - x - y)}</div>`).join('')}</div>`
      if (chosen === 9)
        sub = advanced ? 'Escolha o lanche ou a viagem.' : 'Escolha o lanche ou o cofrinho.'
      break
    case 'bill':
      c =
        '<div class="first">À vista · ' +
        cash(v.p) +
        '<br>Com ' +
        x +
        (x === 1 ? ' parcela' : ' parcelas') +
        ' · ' +
        cash(v.c + x * b) +
        '</div>'
      h = panel(
        'calendar',
        'Entrada · ' + cash(v.c),
        `<div class="months">${range(Math.max(5, x))
          .map((i) => `<b class="${i < x ? 'checked' : ''}">${i < x ? cash(b) : '—'}</b>`)
          .join('')}</div>` + steps(0, x, 'parcelas', 0, 6, x + ' parcelas'),
      )
      break
    case 'result':
      h = `<div class="duo">${[v.low, v.high].map((p, i) => btn('see:' + (1 << i), pic(i ? 'plant' : 'graph') + '<strong>Final ' + (i ? 'B' : 'A') + '</strong><span>' + (x & (1 << i) ? 'Venda · ' + cash(p) : 'Ver preço') + '</span>', 'boxy ' + (x & (1 << i) ? 'chosen' : ''))).join('')}</div>${steps(1, y, 'resultado', -12, 12, y === 0 ? 'R$ 0' : (y > 0 ? 'Ganho ' : 'Perda ') + cash(Math.abs(y)))}`
      c =
        '<div class="first">Dividendo · ' +
        cash(v.div) +
        '<br>Custos · ' +
        cash(v.fee) +
        '</div>' +
        (x === 3 ? '<small>Venda + dividendo − compra − custos</small>' : '')
      break
  }
  if (m.kind === 'link' && phase !== 'work')
    sub = m.facts
      .map((t, i) => '<span class="summaryPair">' + t + ' <b>→ ' + m.rows[S[i]][1] + '</b></span>')
      .join('')
  return [h + '<div class="sumline">' + sub + '</div>', c]
}
