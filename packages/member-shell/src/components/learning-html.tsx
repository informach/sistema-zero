'use client'

import {
  answersSchema,
  currentChild,
  type Info,
  type ToolState,
} from '@sistemazero/core/course-tools'
import {
  confirmedFamilyInterests,
  type FamilyInterestMap,
  isLearningFrameMessage,
  LEARNING_PROTOCOL,
  type LearningAnswers,
} from '@sistemazero/core/learning'
import { useEffect, useMemo, useRef, useState } from 'react'
import { apiSend } from '../lib/api'

// An opaque origin, no network, no navigation, and no access to cookies or the parent DOM.
const POLICY =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'"
export function LearningHtml({
  courseSlug,
  lessonId,
  blockId,
  collects,
  html,
  title,
  answers,
  familyInterests,
  onChange,
}: {
  courseSlug?: string
  lessonId?: string
  blockId?: string
  collects?: Info[]
  html: string
  title: string
  answers: LearningAnswers
  familyInterests?: FamilyInterestMap
  onChange: (value: LearningAnswers) => void
}) {
  const planner = title === 'Plano Telas Aliadas' && html.includes('<main data-plano-telas="1"')
  const frame = useRef<HTMLIFrameElement>(null)
  const [instance] = useState(() => crypto.randomUUID())
  const [height, setHeight] = useState(420)
  const current = useRef({ answers, familyInterests, onChange })
  current.current = { answers, familyInterests, onChange }
  const mapKey =
    planner && familyInterests?.topics.length
      ? [familyInterests.uses, ...familyInterests.topics].join(',')
      : ''
  useEffect(() => {
    if (!mapKey) return
    frame.current?.contentWindow?.postMessage(
      {
        protocol: LEARNING_PROTOCOL,
        instance,
        event: 'map',
        familyInterests: current.current.familyInterests,
      },
      '*',
    )
  }, [mapKey, instance])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!ready || !courseSlug || !lessonId || !blockId || !collects?.length) return
    const path = '/api/members/courses/' + encodeURIComponent(courseSlug) + '/tools'
    const abort = new AbortController()
    let child: string | undefined,
      last = ''
    function receiveState(state: ToolState) {
      if (abort.signal.aborted) return
      const active = currentChild(state)
      child = active?.id
      frame.current?.contentWindow?.postMessage(
        {
          protocol: LEARNING_PROTOCOL,
          instance,
          event: 'course',
          answers: active?.answers ?? { assunto: state.legacy },
        },
        '*',
      )
    }
    void fetch(path, { cache: 'no-store', signal: abort.signal })
      .then(async (r) => {
        if (r.ok) receiveState(await r.json())
      })
      .catch(() => {})
    function save(event: MessageEvent) {
      const m = event.data
      if (
        event.source !== frame.current?.contentWindow ||
        !child ||
        m?.protocol !== LEARNING_PROTOCOL ||
        m?.instance !== instance ||
        !lessonId ||
        !blockId
      )
        return
      const legacy =
        m.event === 'state' || m.event === 'participated'
          ? confirmedFamilyInterests(m.state ?? {})
          : undefined
      const result = answersSchema
        .partial()
        .safeParse(legacy ? { assunto: legacy.topics } : m.event === 'answer' ? m.data : null)
      if (
        !result.success ||
        !Object.keys(result.data).length ||
        !Object.keys(result.data).every((k) => collects?.includes(k as Info))
      )
        return
      const key = JSON.stringify(result.data)
      if (key === last) return
      last = key
      void apiSend<ToolState>(path, 'PUT', {
        action: 'activity',
        lessonId,
        blockId,
        child,
        data: result.data,
      })
        .then((state) => {
          if (key === last) receiveState(state)
        })
        .catch(() => {
          if (key === last) last = ''
        })
    }
    window.addEventListener('message', save)
    return () => {
      abort.abort()
      window.removeEventListener('message', save)
    }
  }, [ready, courseSlug, lessonId, blockId, instance, collects])
  const source = useMemo(() => {
    const config = JSON.stringify({ protocol: LEARNING_PROTOCOL, instance }).replaceAll(
      '<',
      '\\u003c',
    )
    const bridge = `(()=>{const config=${config};let state={};const send=(event,extra={})=>parent.postMessage({...config,event,...extra},'*');window.learning={get state(){return state},answer(data){send('answer',{data})},save(value){state=value;send('state',{state})},participated(){send('participated',{state})},resize(height){send('resize',{height})}};addEventListener('message',event=>{if(event.source!==parent||event.data?.protocol!==config.protocol||event.data?.instance!==config.instance )return;if(event.data.event==='course'){dispatchEvent(new CustomEvent('learning:course-answers',{detail:event.data.answers}));return}if(event.data.event==='map'){dispatchEvent(new CustomEvent('learning:family-interests',{detail:event.data.familyInterests}));return}if(event.data.event!=='restore')return;state=event.data.state||{};dispatchEvent(new CustomEvent('learning:restore',{detail:state}));if(event.data.familyInterests)dispatchEvent(new CustomEvent('learning:family-interests',{detail:event.data.familyInterests}))});addEventListener('DOMContentLoaded',()=>send('ready'))})();`
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;margin:0;padding:16px;color:#152746;background:#f3f8ff}button,input,select{font:inherit}button{cursor:pointer;min-height:44px}*:focus-visible{outline:3px solid #1762bc;outline-offset:3px}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}</style><script>${bridge}</script></head><body>${html}</body></html>`
  }, [html, instance])
  useEffect(() => {
    const receive = (event: MessageEvent<unknown>) => {
      if (
        event.source !== frame.current?.contentWindow ||
        !isLearningFrameMessage(event.data, instance)
      )
        return
      const message = event.data
      if (message.event === 'ready') setReady(true)
      if (message.event === 'ready')
        frame.current?.contentWindow?.postMessage(
          {
            protocol: LEARNING_PROTOCOL,
            instance,
            event: 'restore',
            state: current.current.answers,
            ...(current.current.familyInterests
              ? { familyInterests: current.current.familyInterests }
              : {}),
          },
          '*',
        )
      if (message.event === 'resize' && message.height) setHeight(message.height)
      // The frame owns only its exploration state. Checkpoint answers are native controls.
      if ((message.event === 'state' || message.event === 'participated') && message.state) {
        const { checkpoint: _checkpoint, ...state } = message.state
        current.current.onChange({
          ...state,
          ...(current.current.answers.checkpoint === undefined
            ? {}
            : { checkpoint: current.current.answers.checkpoint }),
          ...(message.event === 'participated' || current.current.answers.participated === true
            ? { participated: true }
            : {}),
        })
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [instance])
  return (
    <iframe
      ref={frame}
      title={title}
      sandbox={planner ? 'allow-scripts allow-modals allow-downloads' : 'allow-scripts'}
      referrerPolicy="no-referrer"
      srcDoc={source}
      style={{ height }}
      className="w-full rounded-xl border border-border bg-card"
    />
  )
}
