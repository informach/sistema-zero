import { useLabels, uses } from '@sistemazero/core/course-tools/plan'
import { copiar } from '@sistemazero/member-shell/lib/copiar'
import { FileDown, Send } from 'lucide-react'
import { useState } from 'react'
import { dayName } from './first-days'
import { storyText } from './reflection'
import type { Content } from './screen-plan'
export function SendMessage({ text }: { text: string }) {
  const [status, show] = useState('')
  async function send() {
    show('')
    if (!window.matchMedia('(min-width:1024px)').matches && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    show((await copiar(text)) ? 'Copiado' : 'Selecione a mensagem e copie do seu jeito.')
  }
  return (
    <>
      <button type="button" onClick={send} className="sz-btn">
        <Send />
        <span className="pl-mobile">Mandar a mensagem</span>
        <span className="pl-desktop">Copiar a mensagem</span>
      </button>
      {status && <span role="status">{status}</span>}
    </>
  )
}
export function ExportPlan({
  view,
  child,
  past = false,
}: Pick<Content, 'view' | 'child'> & { past?: boolean }) {
  const [busy, wait] = useState(false)
  const [notice, say] = useState('')
  const [link, setLink] = useState('')
  const { nome } = child.answers
  async function download() {
    if (busy) return
    wait(true)
    say('Preparando o PDF…')
    const apple =
      /iPhone|iPod|iPad/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const win = apple ? window.open('about:blank', '_blank') : null
    try {
      const { buildSheet } = await import('./plan-pdf')
      const days = [
        ...view.days.filter((d) => d.date <= view.today).reverse(),
        ...(view.archive ?? []),
      ]
      const rows = past
        ? uses.map((u) => {
            const matches = days.filter((d) => d.use === u)
            const recent =
              matches.find(
                (d) => d.result?.answer === 'yes' && (d.result.note || d.result.observed.length),
              ) ?? matches[0]
            return {
              heading: useLabels[u],
              text: recent
                ? storyText(recent, nome?.pronoun === 'ela')
                : 'Ainda não entrou no plano',
            }
          })
        : view.days.map((d) => ({
            heading: dayName(d.date) + ' · ' + useLabels[d.use] + ' · ' + view.names[d.topic],
            text: d.kind === 'parar' ? d.frase + ' · ' + (d.pergunta ?? '') : d.frase,
            hint: d.kind === 'parar' ? undefined : 'Repare se ' + d.sinal,
          }))
      const data = await buildSheet({
        first: nome?.first ?? '',
        title: past ? 'O que já fizeram' : 'A semana',
        rows,
      })
      const url = URL.createObjectURL(
        new Blob([Uint8Array.from(data)], { type: 'application/pdf' }),
      )
      setLink(url)
      if (win) {
        win.opener = null
        win.location.replace(url)
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = past ? 'o-que-ja-fizeram.pdf' : 'a-semana.pdf'
        document.body.append(a)
        a.click()
        a.remove()
      }
      say(apple ? 'Abra Compartilhar e escolha Salvar em Arquivos.' : 'PDF pronto.')
      setTimeout(() => {
        URL.revokeObjectURL(url)
        setLink((old) => (old === url ? '' : old))
      }, 300000)
    } catch {
      win?.close()
      say('Não deu pra baixar. Tente de novo.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="pl-actions">
      <button type="button" className="sz-btn-outline" disabled={busy} onClick={download}>
        <FileDown />
        Baixar em PDF
      </button>
      <span role="status">{notice}</span>
      {link && (
        <a className="pl-link" href={link} target="_blank" rel="noreferrer">
          Abrir PDF
        </a>
      )}
    </div>
  )
}
