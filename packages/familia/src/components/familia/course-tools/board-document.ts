import engine from './engine.generated.json'

const policy =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'"
export function documentFor(instance: string) {
  const bridge = `(function(){
var id=${JSON.stringify(instance)},api=window.SZTreino,started=false;
function post(event,data){parent.postMessage({instance:id,protocol:'sz.training/1',event:event,data:data},'*');}
window.addEventListener('error',function(){post('falha');});
window.addEventListener('message',function(e){
var m=e.data;if(e.source!==parent||!m||m.instance!==id||m.protocol!=='sz.training/1')return;
if(m.event==='iniciar'&&!started){started=api.familia(m.data,post);post(started?'pronto':'falha');}
if(started&&m.event==='pausa')api.segurar();
if(started&&m.event==='voltar')api.voltar();
});
window.addEventListener('keydown',function(e){if(e.key==='Escape')post('saiu');});
post('carregado');})();`
  return (
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    engine.css +
    '</style></head><body><script>' +
    engine.code +
    ';' +
    bridge +
    '</script></body></html>'
  )
}
