'use client'
import { BookmarkPlus, Download, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { calcular, cenarios } from './oficina-simulador'
export function relatorio(manha: number, pedidos: readonly [number, number], nome: string) {
  const r = calcular(manha, 10, pedidos)
  return (
    nome +
    ' • ' +
    pedidos.join(' + ') +
    ' pedidos. ' +
    r.turnos
      .map(
        (t, i) =>
          (i ? 'Tarde' : 'Manhã') +
          ' • ' +
          t.inscritos +
          ' de ' +
          t.oferta +
          ' vagas, espera ' +
          t.espera +
          '.',
      )
      .join(' ') +
    ' Total em espera • ' +
    r.espera +
    '. Vagas livres • ' +
    r.livres +
    '.'
  )
}
const opcoes = Array.from({ length: 11 }, (_, i) => i)
export function resumo(m: number) {
  return cenarios.map((pedidos, i) => relatorio(m, pedidos, i ? 'B' : 'A'))
}
export function exportar(inicio: number, atual: number, historico: readonly number[]) {
  const todos = opcoes.map(resumo)
  // A tabela mantém o mesmo cálculo quando a agenda é aberta sem o aplicativo.
  const porTurno = opcoes.map((vagas) =>
    opcoes.map((pedidos) => {
      const turno = calcular(vagas, 10, [pedidos, 0]).turnos[0]!
      return [turno.inscritos, turno.espera, turno.livres]
    }),
  )
  const seguro = (n: number) => (opcoes.includes(n) ? n : 5)
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>Agenda de atendimento · Oficina do Bairro</title><style>
 *{box-sizing:border-box}body{max-width:760px;margin:0 auto;padding:clamp(14px,4vw,36px);font:1.1rem/1.5 system-ui;background:#f1f3ff;color:#202556}h1{line-height:1.16} small{font-weight:800;letter-spacing:.08em}input{width:100%;accent-color:#3b43a6;min-height:44px}button{font:inherit;min-height:46px;border:none;border-radius:12px;font-weight:700;margin:5px;padding:10px;background:#303c86;color:white}button:first-of-type{background:#ffd765;color:#151d4a}button:disabled{background:#e1e4ef;color:#414565}article,li{border-radius:16px;background:white;padding:14px 18px;margin:12px 0;box-shadow:0 3px 0 #dce2f6}ol{padding-left:24px}output{font-weight:bold}p{margin:6px 0} @media print{button,input{display:none}li,article{break-inside:avoid}}</style>
 <main><small>OFICINA DO BAIRRO</small><h1>Agenda de atendimento</h1>
 <p>Divida dez vagas entre os dois turnos. Cada pessoa só pode vir no horário pedido. Tente manter no máximo uma pessoa em espera em cada cenário.</p>
 <article><label for="m">Vagas de manhã</label> <output for="m" id="n"></output><input id="m" type="range" min="0" max="10" value="${seguro(atual)}"><div id="resultado" role="status"></div></article>
 <button id="salvar">Guardar divisão</button><button id="inicial">Voltar ao plano da aula</button><button id="print">Imprimir ou salvar PDF</button>
 <article>
 <h2>Experimente outra procura</h2>
 <p>Preveja o efeito de mudar os pedidos. A divisão de vagas continua a mesma da agenda acima. Imprima para guardar este teste.</p>
 <label for="pm">Pedidos de manhã</label> <output id="nm" for="pm"></output>
 <input id="pm" type="range" min="0" max="10" value="5">
 <label for="pt">Pedidos à tarde</label> <output id="nt" for="pt"></output>
 <input id="pt" type="range" min="0" max="10" value="5">
 <div role="status" id="personalizado"></div>
 </article>
 <h2>Divisões guardadas · A e B</h2><p>As alterações duram até fechar o arquivo. Imprima para conservar uma cópia.</p><ol id="historico"></ol>
 <p>Dados simulados • Sistema Zero · Computação</p></main>
 <script>
 const el=id=>document.getElementById(id),dados=${JSON.stringify(todos)},planos=${JSON.stringify(historico.map(seguro))},m=el('m')
 const turnos=${JSON.stringify(porTurno)}
 function simular(){
 const vagas=+m.value
 const manha=+el('pm').value,tarde=+el('pt').value
 el('nm').textContent=manha
 el('nt').textContent=tarde
 const a=turnos[vagas][manha],b=turnos[10-vagas][tarde]
 el('personalizado').textContent='Atendidos • '+(a[0]+b[0])+'. Em espera de manhã • '+a[1]+'. Em espera à tarde • '+b[1]+'. Vagas livres • '+(a[2]+b[2])+'.'
 }
 el('pm').oninput=el('pt').oninput=simular
 function mostrar(){
 simular()
 el('salvar').disabled=planos.includes(+m.value)
 el('salvar').textContent=planos.includes(+m.value)?'Divisão guardada':'Guardar divisão'
 el('n').textContent=m.value+' • à tarde '+(10-m.value)
 el('resultado').replaceChildren(...dados[+m.value].map(t=>{const p=document.createElement('p');p.textContent=t;return p}))
 el('historico').replaceChildren(...planos.map(x=>{const li=document.createElement('li');li.textContent=dados[x].join(' ');return li}))
 }
 m.oninput=mostrar
 el('salvar').onclick=()=>{if(!planos.includes(+m.value))planos.push(+m.value);mostrar()}
 el('inicial').onclick=()=>{m.value=${seguro(inicio)};mostrar()}
 el('print').onclick=()=>window.print()
 mostrar()
 </script></html>`
}
export function Agenda({ inicio }: { inicio: number }) {
  const [manha, mudar] = useState(inicio)
  const [planos, guardar] = useState([inicio])
  const [erro, falhou] = useState(false)
  function baixar() {
    try {
      const link = document.createElement('a')
      const url = URL.createObjectURL(
        new Blob([exportar(inicio, manha, planos)], { type: 'text/html;charset=utf-8' }),
      )
      link.href = url
      link.download = 'agenda-oficina.html'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      falhou(false)
    } catch {
      falhou(true)
    }
  }
  return (
    <div className="of-agenda">
      <label>
        Vagas de manhã • {manha}　/　À tarde • {10 - manha}
        <input
          type="range"
          min="0"
          max="10"
          value={manha}
          aria-label="Vagas de manhã"
          aria-valuetext={manha + ' de manhã e ' + (10 - manha) + ' à tarde'}
          onChange={(e) => mudar(Number(e.target.value))}
        />
      </label>
      <div role="status">
        {resumo(manha).map((linha) => (
          <p key={linha}>{linha}</p>
        ))}
      </div>
      <p>
        {cenarios.every((p) => calcular(manha, 10, p).espera <= 1)
          ? 'Nos dois cenários, no máximo uma pessoa espera.'
          : 'Em pelo menos um cenário, duas ou mais pessoas esperam.'}{' '}
        Seu resultado da aula está preservado.
      </p>
      <div className="ea-acoes">
        <button type="button" onClick={() => mudar(inicio)}>
          <RotateCcw />
          Plano da aula
        </button>
        <button
          type="button"
          disabled={planos.includes(manha)}
          onClick={() => guardar([...planos, manha])}
        >
          <BookmarkPlus />
          {planos.includes(manha) ? 'Divisão guardada' : 'Guardar divisão'}
        </button>
      </div>
      <div className="ea-acoes">
        {planos.map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={n === manha}
            aria-label={n + ' de manhã e ' + (10 - n) + ' à tarde'}
            onClick={() => mudar(n)}
          >
            {n} + {10 - n}
          </button>
        ))}
      </div>
      <button className="ea-testar" type="button" onClick={baixar}>
        <Download />
        Baixar agenda
      </button>
      <small>
        As divisões extras duram até sair da aula. Baixe para conservá-las. No arquivo, você pode
        mudar também a procura de cada turno e imprimir as divisões guardadas, mesmo sem internet.
      </small>
      {erro && (
        <p role="alert">Não foi possível gerar o arquivo. Tente baixar em outro navegador.</p>
      )}
    </div>
  )
}
