"""Propriedades das sugestões em todas as combinações principais, sem depender do navegador."""
import json
from pathlib import Path
import subprocess
from mapa_artes import recursos

root = Path(__file__).resolve().parent
_, temas, _ = recursos()
source = 'const temas=' + json.dumps(temas, ensure_ascii=False) + ';\n'
source += '\n'.join((root / arquivo).read_text(encoding='utf8')
                    for arquivo in ('plano-dados.js', 'plano-motor.js'))
source += """
const assert = require('node:assert/strict')
let total=0
for (let tema=0;tema<temas.length;tema++) {
  if ([7,8].includes(tema)) continue
  for (let u=0;u<5;u++) for(let foco=0;foco<8;foco++) for(let apoio=0;apoio<3;apoio++) {
    const f={a:tema,usos:1<<u,idade:2,tempo:0,apoio,foco:1<<foco,hora:0,cuidar:3,inicio:5}
    const ideias=combinar(f)
    assert.equal(ideias.length,3)
    const planos=ideias.map(x=>proposta(f,x))
    assert.equal(new Set(planos.map(x=>x.fala)).size,3)
    for (const c of planos) {
      assert.equal(c.t,tema)
      assert.equal(c.a,foco)
      assert.equal(c.u,u)
      assert.equal(c.modo,apoio)
      assert.equal(c.tempo,'1 min')
      for (const key of ['interesse','tarefa','nome','sinal','fala','facil','porque','ocasiao'])
        assert.ok(c[key]?.length && !c[key].includes('undefined'),key)
    }
    assert.equal(proposta({...f,idade:1},ideias[0]).modo,0)
    assert.deepEqual(combinar({...f,[campos[u]]:6}),[])
    assert.deepEqual(combinar({...f,[campos[u]]:6},u),[])
    const recusa=proposta(f,ideias[0],['20001:'+u+':2:'+foco+':'+apoio+':'+tema])
    assert.ok(recusa.fala.includes('quiser'))
    total++
  }
}
const casa={a:6,b:1,c:14,idade:2,usos:3,ver:2,jogar:2,apoio:1,tempo:0,foco:18,inicio:0}
const amostra=combinar(casa)
assert.ok(amostra.some(c=>c.u===1&&c.t===14))
assert.ok(amostra.every(c=>c.u===1?c.t===14:c.t===6||c.t===1))
assert.equal(new Set(amostra.map(c=>c.t)).size,3)
const f={a:6,b:1,c:2,idade:4,usos:31,apoio:2,tempo:2,foco:18,hora:3,cuidar:2}
for(let u=0;u<5;u++){
  assert.equal(combinar({...f,inicio:u})[0].u,u)
  assert.ok(combinar({...f,inicio:u,[campos[u]]:6}).every(c=>c.u!==u))
}
assert.ok(combinar({...f,a:8,b:undefined,c:undefined}).every(c=>c.t===7))
assert.deepEqual(combinar({...f,usos:256}),[])
assert.deepEqual(limpar({telas:1,seq:1,ativo:0,f0:{a:-1,idade:2,documento:1,foco:7},h0:['nome','21234:1:0:3:0:92']}),{telas:1,seq:1,ativo:0,f0:{idade:2},h0:[]})
console.log(total+' combinações de interesse, uso, habilidade e participação. Três alternativas por caso.')
"""
subprocess.run(['node','-'], input=source, text=True, encoding='utf8', check=True)
