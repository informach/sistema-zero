'use client'
import { gameSchema } from '@sistemazero/core/course-tools'
import { useEffect, useMemo, useRef, useState } from 'react'
import engine from './engine.generated.json'

const policy =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'"
function documentFor(instance: string) {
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
export interface BoardDefinition {
  game: string
  title: string
  rounds: number
  preview?: boolean
}
export function TrainingFrame({
  definition,
  paused = false,
  onEvent,
}: {
  definition: BoardDefinition
  paused?: boolean
  onEvent?: (event: string, data?: number | number[]) => void
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [attempt, retry] = useState(0)
  const [source, show] = useState<{ instance: string; html: string }>()
  const [error, fail] = useState(false)
  const suspended = useRef(paused)
  suspended.current = paused
  const callback = useRef(onEvent)
  callback.current = onEvent
  const token = useMemo(() => ({ definition, attempt }), [definition, attempt])
  const channel = useRef('')
  function post(event: string, data?: unknown) {
    frame.current?.contentWindow?.postMessage(
      { protocol: 'sz.training/1', instance: channel.current, event, data },
      '*',
    )
  }
  useEffect(() => {
    const instance = crypto.randomUUID()
    channel.current = instance
    fail(false)
    const timer = setTimeout(() => fail(true), 8000)
    function receive(e: MessageEvent) {
      const m = e.data
      if (
        e.source !== frame.current?.contentWindow ||
        m?.protocol !== 'sz.training/1' ||
        m.instance !== instance
      )
        return
      switch (m.event) {
        case 'carregado':
          post('iniciar', token.definition)
          return
        case 'falha':
          fail(true)
          return
        case 'pronto':
          clearTimeout(timer)
          if (suspended.current) post('pausa')
          break
        case 'rodada':
          if (!Number.isInteger(m.data) || m.data < 1 || m.data > token.definition.rounds) return
          break
        case 'mudou':
          if (!gameSchema.shape.custom.unwrap().safeParse(m.data).success) return
          break
        case 'acabou':
        case 'saiu':
          if (m.data !== undefined) return
          break
        default:
          return
      }
      callback.current?.(m.event, m.data)
    }
    window.addEventListener('message', receive)
    show({ instance, html: documentFor(instance) })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('message', receive)
    }
  }, [token])
  useEffect(() => {
    post(paused ? 'pausa' : 'voltar')
  }, [paused])
  if (error)
    return (
      <div role="alert">
        O jogo não abriu.{' '}
        <button className="sz-btn-outline" type="button" onClick={() => retry((x) => x + 1)}>
          Tentar de novo
        </button>
      </div>
    )
  // O primeiro documento já deve ser o jogo. Navegar de um srcDoc vazio cria uma entrada no histórico do aparelho.
  if (!source) return null
  return (
    <iframe
      key={source.instance}
      title={definition.title}
      ref={frame}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className="block size-full border-none"
      tabIndex={definition.preview ? -1 : 0}
      srcDoc={source.html}
    />
  )
}
