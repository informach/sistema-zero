'use client'
import { Download, RotateCcw } from 'lucide-react'
import { useState } from 'react'

type Local = 'Estação' | 'Solar' | 'Oficina' | 'Palco'
interface Estado {
  local: Local
  saldo: number
  bateria: boolean
  aviso: string
}
function caminhos(e: Estado, bonus: number) {
  const { saldo, bateria } = e
  const oficina = (custo: number): Estado => ({
    local: 'Oficina',
    saldo: saldo - custo,
    bateria: false,
    aviso: 'Escolha se vai retirar a bateria.',
  })
  if (e.local === 'Estação')
    return [
      { nome: 'Ir direto • −3', destino: oficina(3) },
      {
        nome: 'Via Solar • −1',
        destino: {
          local: 'Solar',
          saldo: saldo - 1 + bonus,
          bateria: false,
          aviso: 'Recarga automática • +' + bonus,
        } satisfies Estado,
      },
    ]
  if (e.local === 'Solar') return [{ nome: 'Ir à Oficina • −2', destino: oficina(2) }]
  if (e.local === 'Oficina')
    return [
      ...(!bateria
        ? [{ nome: 'Retirar bateria', destino: { ...e, bateria: true, aviso: 'Bateria a bordo.' } }]
        : []),
      {
        nome: 'Ir ao Palco • −2',
        destino: {
          local: 'Palco',
          saldo: saldo - 2,
          bateria,
          aviso:
            saldo < 2
              ? 'Sem energia para o último trecho.'
              : !bateria
                ? 'Portão fechado. Faltou a bateria.'
                : 'Entrega concluída!',
        } satisfies Estado,
      },
    ]
  return []
}
// O navegador recebe somente a árvore finita da partida. Mesmas transições da versão nativa.
export function roteiroResgate(inicio: number, bonus: number) {
  type No = { texto: string; etapa: Local; opcoes: { nome: string; proximo: No }[] }
  function visitar(e: Estado): No {
    const semEnergia = e.local === 'Oficina' && e.saldo < 2
    return {
      texto:
        'Energia • ' +
        e.saldo +
        '   |   ' +
        (semEnergia ? 'Energia insuficiente para o Palco.' : e.aviso),
      etapa: e.local,
      opcoes: semEnergia
        ? []
        : caminhos(e, bonus).map((v) => ({ nome: v.nome, proximo: visitar(v.destino) })),
    }
  }
  return visitar({ local: 'Estação', saldo: inicio, bateria: false, aviso: 'Escolha sua rota.' })
}
function baixar(inicio: number, bonus: number, registros: string[]) {
  const arvore = roteiroResgate(inicio, bonus)
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Resgate na Estação</title>
<style>*{box-sizing:border-box}body{margin:0;padding:4vw;background:#eef4fb;color:#122748;font:17px/1.5 system-ui}main{max-width:700px;margin:auto;background:white;border-radius:26px;padding:clamp(15px,4vw,34px);box-shadow:0 5px #c0cee3}h1{font-size:clamp(26px,6vw,36px);line-height:1.1}small{font-weight:bold;color:#1951b9}article{padding:18px;background:#11294e;color:white;border-radius:20px}button{min-height:46px;font:inherit;font-weight:bold;background:#ffe076;color:#102346;cursor:pointer;border:0;border-radius:14px;margin:5px 5px 5px 0;padding:10px 15px}button:focus-visible{outline:3px solid #55ecd5}#novo{color:white;background:#325379}li{margin:6px}nav{display:flex;flex-wrap:wrap;gap:7px}nav b{padding:5px 9px;border:1px solid #91a4c5;border-radius:10px}nav .atual{color:#142a51;background:#72f2ce}p{white-space:pre-wrap}</style>
<main><small>ESTAÇÃO ABERTA　 /　 PROJETO DA TURMA</small><h1>Resgate na Estação</h1><p>Leve uma bateria da Oficina ao Palco. O portão recusa entregas vazias.</p><article><nav></nav><p role="status" id="saldo"></p><div id="opcoes"></div><button id="novo">Recomeçar</button></article>
<h2>Manual da fase</h2><ul><li>Saída com ${inicio} de energia. A rota direta à Oficina custa 3.</li><li>Via Solar, gaste 1, receba ${bonus} de recarga e gaste 2 até a Oficina.</li><li>Retire a bateria antes de gastar 2 para chegar ao Palco.</li></ul><h2>Testes da dupla</h2><ol id="testes"></ol><small>Regras escolhidas pela turma • Base do Sistema Zero. Inclui os testes da aula. Novos testes ficam apenas nesta página.</small></main>
<script>const raiz=${JSON.stringify(arvore)},pegar=id=>document.getElementById(id)
for(const teste of ${JSON.stringify(registros)}){
 const linha=document.createElement('li')
 linha.textContent=teste
 pegar('testes').append(linha)
}
let rastro=[]
function mostrar(no){
 const nav=document.querySelector('nav')
 nav.replaceChildren()
 for(const nome of ['Estação','Solar','Oficina','Palco']){
 const ponto=document.createElement('b')
 ponto.textContent=nome
 if(nome===no.etapa)ponto.className='atual'
 nav.append(ponto)}
 pegar('saldo').textContent=no.etapa+' • '+no.texto
 pegar('opcoes').replaceChildren()
 for(const o of no.opcoes){const b=document.createElement('button')
 b.textContent=o.nome
 b.onclick=()=>{rastro.push(o.nome);mostrar(o.proximo)}
 pegar('opcoes').append(b)}
 if(!no.opcoes.length){const item=document.createElement('li');item.textContent=rastro.join(' → ')+' • '+no.texto;pegar('testes').prepend(item)}
 if(rastro.length)(pegar('opcoes').firstChild||pegar('novo')).focus()
 }
 pegar('novo').onclick=()=>{rastro=[];mostrar(raiz);pegar('opcoes').firstChild.focus()}
 mostrar(raiz)</script></html>`
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'resgate-na-estacao.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function MapaResgate({ atual, bonus }: { atual: string; bonus: number }) {
  return (
    <svg
      viewBox="0 0 360 146"
      className="ea-mapa"
      role="img"
      aria-label={
        'Posição • ' +
        atual +
        '. Estação à Oficina custa 3. Pelo Solar, 1, recarga de ' +
        bonus +
        ' e depois 2. Oficina ao Palco custa 2.'
      }
    >
      <path d="M43 99L117 30L206 99" stroke="#62e6ce" strokeWidth="6" fill="none" />
      <path d="M43 99H319" stroke="#699bff" strokeWidth="6" />
      {[
        [60, 49, '−1'],
        [178, 49, '−2'],
        [119, 92, '−3'],
        [263, 92, '−2'],
      ].map(([x, y, t]) => (
        <text key={x} x={x} y={y} textAnchor="middle" fill="#ffdb6b">
          {t}
        </text>
      ))}
      {(['Estação', 'Solar', 'Oficina', 'Palco'] as const).map((nome, i) => (
        <g
          key={nome}
          transform={'translate(' + [43, 117, 206, 319][i] + ' ' + (i === 1 ? 30 : 99) + ')'}
        >
          <circle
            r="14"
            fill={nome === atual ? '#ffdc7a' : '#173c71'}
            stroke="white"
            strokeWidth="3"
          />
          <circle r="5" fill={nome === atual ? '#15305d' : '#cbe0ff'} />
          <text y="36" textAnchor="middle" fill="white">
            {nome}
            {i === 1 ? ' +' + bonus : ''}
          </text>
        </g>
      ))}
    </svg>
  )
}
export function Resgate({
  inicio,
  bonus,
  exportar,
}: {
  inicio: number
  bonus: number
  exportar: boolean
}) {
  const [no, ir] = useState(() => roteiroResgate(inicio, bonus))
  const [registros, guardar] = useState<string[]>([])
  const [rota, passar] = useState<string[]>([])
  function escolher(o: (typeof no.opcoes)[number]) {
    const trilha = [...rota, o.nome]
    passar(trilha)
    if (!o.proximo.opcoes.length)
      guardar((h) => [trilha.join(' → ') + ' • ' + o.proximo.texto, ...h].slice(0, 12))
    ir(o.proximo)
  }
  return (
    <div className="ea-jogo">
      <MapaResgate atual={no.etapa} bonus={bonus} />
      <p role="status">
        {no.etapa} • {no.texto}
      </p>
      <div className="ea-jogar">
        {no.opcoes.map((o) => (
          <button type="button" key={o.nome} onClick={() => escolher(o)}>
            {o.nome}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            passar([])
            ir(roteiroResgate(inicio, bonus))
          }}
        >
          <RotateCcw />
          Recomeçar fase
        </button>
      </div>
      {!!registros.length && (
        <details className="ea-manual">
          <summary>Comparar partidas • {registros.length}</summary>
          <p>Até 12 testes desta sessão, do mais recente ao mais antigo.</p>
          <ol>
            {registros.map((r, i) => (
              <li key={String(registros.length - i) + r}>{r}</li>
            ))}
          </ol>
        </details>
      )}
      {exportar && (
        <button type="button" onClick={() => baixar(inicio, bonus, registros)}>
          <Download />
          Baixar jogo e ficha de testes
        </button>
      )}
    </div>
  )
}
