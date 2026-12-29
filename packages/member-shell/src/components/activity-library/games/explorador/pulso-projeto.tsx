'use client'
import { CloudRain, Download, Droplets, RotateCcw, Sun } from 'lucide-react'
import { useState } from 'react'
import { quente, rega, umido } from './pulso-simulador'

export function boletim(inicio: number, dose: number, dados: readonly number[]) {
  const resultados = rega(inicio, dose, dados)
  const saldo = resultados.at(-1)!.saldo
  const falhou = resultados.some((r) => r.precisa && !r.abriu)
  return {
    resumo:
      'Reserva • ' +
      saldo +
      ' L. ' +
      (falhou ? 'Rega incompleta.' : saldo < 2 ? 'Reserva abaixo de 2 L.' : 'Plano atendido.'),
    linhas: resultados.map(
      (r, i) =>
        'ABC'[i] +
        ' · ' +
        dados[i] +
        '% · ' +
        (r.abriu ? dose + ' L' : r.precisa ? 'Sem água' : 'Sem rega'),
    ),
  }
}
// Os registros são produzidos pelo simulador. O texto autoral é opcional e fica no arquivo offline.
export function exportarHorta(
  inicio: number,
  dose: number,
  dados: readonly number[],
  registros: readonly string[] = [],
) {
  const tabelas = Array.from({ length: 8 }, (_, i) => {
    const r = rega(
      inicio,
      dose,
      [1, 2, 4].map((x) => (i & x ? 10 : 50)),
    )
    return {
      resumo: boletim(
        inicio,
        dose,
        [1, 2, 4].map((x) => (i & x ? 10 : 50)),
      ).resumo,
      acoes: r.map((x) => (x.abriu ? dose + ' L' : x.precisa ? 'Sem água' : 'Sem rega')),
    }
  })
  const relatorio = registros
    .slice(0, 8)
    .map(
      (t) =>
        '<li>' +
        t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') +
        '</li>',
    )
    .join('')
  return `<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pulso Verde • Painel da dupla</title>
<style>*{box-sizing:border-box}body{margin:0;color:#0e3f3a;background:#e6f2eb;font:17px/1.5 system-ui}main{max-width:760px;padding:clamp(14px,4vw,34px);margin:auto}h1{font-size:clamp(28px,6vw,50px);letter-spacing:-1px;margin:.2em 0}h2{font-size:21px}article{padding:clamp(14px,4vw,28px);background:#083f40;color:white;border-radius:26px}small,b,output{font-weight:700}button,input{font:inherit;min-height:44px;cursor:pointer}button{font-weight:bold;color:#003d37;background:#bbf49d;border:0;border-radius:12px;padding:10px 14px;margin:4px}button:focus-visible,input:focus-visible{outline:3px solid #fcd358;outline-offset:3px}input{display:block;width:100%;accent-color:#ffda75}label{display:block;margin:20px 0}#resultado{background:#effedf;color:#143c28;padding:14px;border-radius:12px;font-weight:bold}nav{display:flex;flex-wrap:wrap}li{margin:9px 0}footer{font-size:15px}textarea{display:block;margin:8px 0;width:100%;font:inherit;padding:12px;border:2px solid #6b948b;border-radius:14px;resize:vertical}textarea:focus-visible,section button:focus-visible{outline:3px solid #0f6454;outline-offset:2px}section button{color:white;background:#006556}section{background:white;padding:18px;border-radius:20px}meter{width:100%;height:22px}#reserva{display:block;color:#bffa92}#impressao{white-space:pre-wrap;display:none;overflow-wrap:anywhere}#historico:empty:before{content:'Use Registrar teste para guardar uma comparação.'}li{overflow-wrap:anywhere}@media print{button,nav,textarea,input,section label,#instrucoes{display:none}#impressao{display:block}article,#reserva{color:black;background:white}section,article{break-inside:avoid}h1{font-size:26px}}</style>
<main><small>HORTA ESCOLAR　/　PULSO VERDE</small><h1>Painel de rega</h1><p>Teste o plano da dupla. Há ${inicio} L disponíveis. Cada canteiro abaixo de 30% recebe ${dose} L em ordem, de A a C, enquanto houver água para a dose inteira. Preserve 2 L no fim.</p>
<article><nav><button id="quente">Dia quente</button><button id="umido">Dia úmido</button><button id="inicial">Original</button></nav>
${dados.map((_, i) => '<label>Canteiro ' + 'ABC'[i] + ' <output></output><input type="range" min="0" max="100" aria-label="Umidade de ' + 'ABC'[i] + '"></label>').join('')}
<meter aria-label="Litros restantes" min="0" max="${inicio}" low="2" high="${inicio}" optimum="${inicio}" id="nivel" value="0"></meter><small id="reserva"></small><p role="status" id="resultado"></p><button id="salvar">Registrar teste</button></article>${relatorio ? '<h2>Registros da aula</h2><ol id="aula">' + relatorio + '</ol>' : ''}<h2>Testes desta sessão</h2><ol id="historico"></ol>
<section><h2>Proposta ao conselho</h2><p id="instrucoes">Se quiser, prepare uma defesa do plano. Não inclua nomes ou dados pessoais. O texto e os novos testes ficam nesta aba até você fechar. Para guardar, imprima ou salve em PDF.</p>
<label>O que a dupla adaptou e por quê?<textarea rows="3" maxlength="480" id="decisao"></textarea></label>
<label>Que teste sustenta a proposta?<textarea rows="3" maxlength="480" id="prova"></textarea></label>
<label>Que limitação ou sugestão mudaria o plano?<textarea rows="3" maxlength="480" id="revisao"></textarea></label>
<div id="impressao"></div><button id="imprimir">Imprimir proposta ou salvar em PDF</button></section><footer><b>Fonte e autoria</b><p>Simulação escolar com dados fictícios. A dupla escolheu dose e reserva no modelo do Sistema Zero. Esta comparação de um dia não inclui chuva ou diferenças entre espécies. Não use o resultado para comandar equipamentos reais.</p></footer></main>
<script>
const tabela=${JSON.stringify(tabelas)},inicial=${JSON.stringify(dados)},campos=Array.from(document.querySelectorAll('input')),saidas=document.querySelectorAll('output'),el=id=>document.getElementById(id)
function calcular(){
 const n=campos.reduce((s,x,i)=>s+(Number(x.value)<30?2**i:0),0)
 const r=tabela[n]
 saidas.forEach((v,i)=>{v.textContent=campos[i].value+'% • '+r.acoes[i]})
 const saldo=${inicio}-r.acoes.filter(a=>a==='${dose} L').length*${dose}
 el('nivel').value=saldo
 el('reserva').textContent=saldo+' de ${inicio} litros no tanque'
 el('resultado').textContent=r.resumo
}
function definir(v){campos.forEach((x,i)=>{x.value=v[i]});calcular()}
el('quente').onclick=()=>definir(${JSON.stringify(quente)})
el('umido').onclick=()=>definir(${JSON.stringify(umido)})
el('inicial').onclick=()=>definir(inicial)
el('salvar').onclick=()=>{const li=document.createElement('li');li.textContent=campos.map((x,i)=>'ABC'[i]+' '+x.value+'%').join(' • ')+' • '+el('resultado').textContent;el('historico').prepend(li)}
function imprimir(){
 const corpo=el('impressao')
 corpo.replaceChildren()
 for(const [id,rotulo] of [['decisao','Adaptação'],['prova','Evidência'],['revisao','Revisão']]){
  const p=document.createElement('p')
  p.textContent=rotulo+' • '+(el(id).value.trim()||'Para discutir com a dupla.')
  corpo.append(p)
 }
}
addEventListener('beforeprint',imprimir)
el('imprimir').onclick=()=>{imprimir();window.print()}
campos.forEach(x=>x.oninput=calcular)
definir(inicial)
</script></html>`
}
function baixar(html: string) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'pulso-verde-painel.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function PainelFinal({ inicio, dose }: { inicio: number; dose: number }) {
  const [dados, alterar] = useState(quente)
  const [testes, registrar] = useState<string[]>([])
  const r = boletim(inicio, dose, dados)
  return (
    <div className="ea-jogo pv-final">
      <strong>
        Seu painel • {inicio} L no início · dose de {dose} L
      </strong>
      <small>
        Se a umidade ficar abaixo de 30%, aplique a dose inteira enquanto houver água. Teste a
        fronteira e preserve 2 L.
      </small>
      <div className="ea-jogar">
        <button type="button" onClick={() => alterar(quente)}>
          <Sun />
          Dia quente
        </button>
        <button type="button" onClick={() => alterar(umido)}>
          <CloudRain />
          Dia úmido
        </button>
      </div>
      {dados.map((v, i) => (
        <label key={'ABC'[i]}>
          <span>{r.linhas[i]}</span>
          <input
            aria-label={'Umidade de ' + 'ABC'[i]}
            type="range"
            min="0"
            max="100"
            value={v}
            onChange={(e) => alterar(dados.map((x, k) => (k === i ? Number(e.target.value) : x)))}
          />
        </label>
      ))}
      <p role="status">{r.resumo}</p>
      <div className="ea-jogar">
        <button
          type="button"
          onClick={() =>
            registrar((t) => [r.linhas.join(' / ') + ' • ' + r.resumo, ...t].slice(0, 8))
          }
        >
          <Droplets />
          Registrar teste
        </button>
        <button type="button" onClick={() => alterar(quente)}>
          <RotateCcw />
          Restaurar
        </button>
      </div>
      {!!testes.length && (
        <details className="ea-manual">
          <summary>Comparar testes • {testes.length}</summary>
          <ol>
            {testes.map((v, i) => (
              <li key={String(testes.length - i) + v}>{v}</li>
            ))}
          </ol>
        </details>
      )}
      <button type="button" onClick={() => baixar(exportarHorta(inicio, dose, dados, testes))}>
        <Download />
        Baixar meu painel
      </button>
      <small>
        O arquivo leva as leituras atuais, até oito testes e uma ficha para defender a proposta.
        Dados simulados de um dia, sem chuva ou diferenças entre espécies.
      </small>
    </div>
  )
}
