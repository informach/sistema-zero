'use client'
import { ArrowDown, ArrowUp, Download, Mountain, RotateCcw, Star } from 'lucide-react'
import { useState } from 'react'
import { nome, type PainelAurora, pista, pontuar } from './aurora-simulador'

export function Robo() {
  return (
    <svg viewBox="0 0 116 92" aria-hidden="true" className="au-robo">
      <ellipse cx="55" cy="82" rx="48" ry="6" fill="#131333" opacity=".45" />
      <path
        d="M35 26V9m0 0h13M86 40V13"
        stroke="#faf7ff"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="86" cy="11" r="6" fill="#fdb952" />
      <path d="M15 49H8V31h12m77 18h10V31H97" fill="#9b86e8" stroke="#322d65" strokeWidth="3" />
      <rect
        x="17"
        y="21"
        width="80"
        height="48"
        rx="19"
        fill="#b8baf8"
        stroke="#252252"
        strokeWidth="3"
      />
      <rect x="18" y="22" width="78" height="37" rx="17" fill="#fcfcff" />
      <rect x="25" y="28" width="64" height="28" rx="13" fill="#232755" />
      <path d="M45 39v6m24-6v6" stroke="#5ef8df" strokeWidth="7" strokeLinecap="round" />
      <rect
        x="13"
        y="60"
        width="88"
        height="13"
        rx="6"
        fill="#ffbd54"
        stroke="#252252"
        strokeWidth="3"
      />
      {[26, 57, 88].map((x) => (
        <g key={x}>
          <circle cx={x} cy="72" r="12" fill="#292655" stroke="#a2a8de" strokeWidth="2" />
          <circle cx={x} cy="72" r="5" fill="#d6ddf6" />
        </g>
      ))}
    </svg>
  )
}

// Apenas escolhas fechadas. O arquivo não recebe HTML digitado ou carregado da rede.
function baixar(p: readonly number[]) {
  const titulo = p[0] === 0 ? 'Salto lunar' : 'Rota das estrelas'
  const cor = p[2] === 0 ? '#4f319c' : '#a93534'
  const meta = p[1] === 0 ? 2 : 3
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><style>*{box-sizing:border-box}body{font:18px/1.5 system-ui;background:#161939;color:white;text-align:center;padding:4vw}main{max-width:640px;margin:auto;padding:5%;border-radius:24px;background:${cor}}button{padding:12px 16px;color:#1d1940;background:white;border:none;border-radius:16px;font:inherit;font-weight:bold;cursor:pointer;margin:5px}button:focus-visible{outline:4px solid #ffdb64}button:disabled{opacity:.6}#mapa{display:grid;gap:8px;grid-template-columns:repeat(5,1fr)}#mapa b{font-size:clamp(12px,4vw,21px);padding:12px 0;background:#151737;border-radius:10px}b.atual{outline:4px solid #ffdb64}b.feita{opacity:.5}#placar{font-weight:bold;background:#191844;padding:12px;border-radius:16px}small{display:block;margin-top:22px}</style><main><small>MISSÃO AURORA • MINIJOGO</small><h1>${titulo}</h1><p>A cada turno, escolha a pista de cima ou de baixo na coluna marcada. Estrela ★ vale 1 ponto. Rocha ▲ vale zero. Faça ${meta} pontos em até cinco turnos.</p><div aria-hidden="true" id="mapa"></div><p id="placar" role="status"></p><button id="cima">↑ Cima</button><button id="baixo">↓ Baixo</button><button id="novo">Recomeçar</button><small>Título, meta e tema escolhidos pela equipe. Programação de base e ilustrações do Sistema Zero. Jogo local, sem coleta de dados.</small></main><script>
 const pistas=${JSON.stringify(pista)},meta=${meta},get=id=>document.getElementById(id)
 let n=0,pontos=0,percurso=[]
 function mostrar(){
 const fim=n===5||pontos>=meta
 get('mapa').replaceChildren()
 for(let y=0;y<2;y++)pistas.forEach((v,i)=>{let item=document.createElement('b')
 item.textContent=(percurso[i]===y?'✓':'')+(y===v?'★':'▲')
 item.className=i<n?'feita':i===n&&!fim?'atual':''
 get('mapa').append(item)})
 get('placar').textContent=pontos+' de '+meta+' pontos. '+(fim?pontos>=meta?'Você conseguiu!':'Fim da pista. Experimente outra rota.':'Coluna '+(n+1)+'. Estrela '+(pistas[n]?'embaixo.':'em cima.'))
 get('cima').disabled=get('baixo').disabled=fim}
 function jogar(v){if(n>=5||pontos>=meta)return
 percurso.push(v)
 if(v===pistas[n])pontos++
 n++
 mostrar()}
 get('cima').onclick=()=>jogar(0)
 get('baixo').onclick=()=>jogar(1)
 get('novo').onclick=()=>{n=pontos=0;percurso=[]
 mostrar()}
 mostrar()
 </script></html>`
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  a.href = url
  a.download = 'missao-aurora.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function Corrida({ config: c, p, passo, fim }: PainelAurora) {
  const pagina = c.cena === 'pagina'
  const [jogadas, jogar] = useState<number[]>([])
  const plano = pagina ? [0, 0, p[1]! + 1] : p
  const pronto = !p.includes(-1)
  const previa = !fim && passo > 0
  const pos = pronto ? pontuar(plano, previa ? pista.map(() => 0).slice(0, passo) : jogadas) : null
  const atual = pos?.turno ?? 0
  const proxima = pista[atual] === 0 ? 'em cima' : 'embaixo'
  return (
    <div className="au-corrida" data-tema={pagina && p[2] === 1 ? 'sol' : 'ceu'}>
      {pagina && <strong>{nome(c, p, 0)}</strong>}
      <div className="au-pistas" role="group" aria-label="Pista de cinco colunas">
        {[0, 1].map((y) => (
          <div key={y}>
            {pista.map((v, i) => (
              <span
                key={'c' + String(i)}
                data-ativa={i === atual && !pos?.terminou}
                data-feita={i < atual}
                role="img"
                aria-label={
                  (y ? 'Baixo' : 'Cima') +
                  ', coluna ' +
                  (i + 1) +
                  (v === y ? ', estrela' : ', rocha')
                }
              >
                {v === y ? <Star fill="#ffd55a" color="#ffd55a" /> : <Mountain color="#c0cee3" />}
                {i < atual && (previa ? 0 : jogadas[i]) === y && <b>✓</b>}
              </span>
            ))}
          </div>
        ))}
      </div>
      {pagina && (
        <p>
          Escolha cima ou baixo na coluna marcada. Estrela vale 1. Rocha vale zero. Meta •{' '}
          {p[1] === -1 ? '…' : p[1]! + 2} pontos.
        </p>
      )}
      {fim && pos ? (
        <>
          <p role="status">
            {pos.texto}
            {!pos.terminou && ' • Coluna ' + (atual + 1) + ', estrela ' + proxima}
          </p>
          <div className="au-jogar">
            {[0, 1].map((y) => (
              <button
                key={y}
                type="button"
                disabled={pos.terminou}
                onClick={() => jogar([...jogadas, y])}
              >
                {y ? <ArrowDown /> : <ArrowUp />}
                {y ? 'Baixo' : 'Cima'}
              </button>
            ))}
            <button type="button" onClick={() => jogar([])}>
              <RotateCcw /> Nova partida
            </button>
          </div>
          {pagina && (
            <button type="button" className="au-baixar" onClick={() => baixar(p)}>
              <Download /> Baixar jogo com manual
            </button>
          )}
        </>
      ) : (
        !pagina && <p>Teste automático • pista de cima</p>
      )}
    </div>
  )
}
