import {
  Calculator,
  Check,
  ChevronDown,
  FileText,
  Folder,
  Minus,
  Plus,
  Presentation,
  Table2,
  X,
} from 'lucide-react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ladrilho } from '../../kids'
import { programaDe } from '../programas'
import { tipos } from './modelo'
export const apps = tipos
export const colors = ['roxo', 'verde', 'laranja', 'azul', 'noite'].map((c) => `var(--kz-${c})`)
export const icons = [FileText, Table2, Presentation, Folder, Calculator]
export const Ctx = createContext(null),
  usePC = () => useContext(Ctx)
export const uid = () => crypto.randomUUID?.() || String(Date.now() + Math.random())
export const stamp = (t) =>
  new Date(t).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
export const palette = [
  '#0f1a33',
  '#46536e',
  '#6d3bf5',
  '#1b5cf3',
  '#0b7a54',
  '#b55a00',
  '#cf3f36',
  '#c8246f',
  '#ffe485',
  '#cef5e5',
  '#e9dcff',
  '#ffffff',
]
export function Tile({ type, size = 42 }) {
  const { icone, cor } = programaDe('realizador', apps[type])
  return (
    <span className="kz-suite-tile" style={{ '--kz-lado': `${size}px` }}>
      <Ladrilho icone={icone} cor={cor} />
    </span>
  )
}
export function B({ i: I, t, children, active, className = '', size = 19, ...props }) {
  return (
    <button
      type="button"
      title={t}
      aria-label={t}
      className={`kz-suite-btn ${className}${active ? ' kz-suite-active' : ''}`}
      {...props}
    >
      {I && <I size={size} />}
      {children}
    </button>
  )
}
export function Menu({ items, children, arrow = true, wide = false, ...props }) {
  const [pos, set] = useState(),
    ref = useRef()
  useLayoutEffect(() => {
    if (!pos) return
    const el = ref.current,
      r = el.getBoundingClientRect()
    el.style.left = `${Math.max(6, Math.min(pos.left, innerWidth - r.width - 8))}px`
    el.style.top = `${Math.max(6, Math.min(innerHeight - r.height - 8, pos.bottom + 5))}px`
    function close(e) {
      if (!el.contains(e.target) && !pos.button.contains(e.target)) set(null)
    }
    function key(e) {
      if (e.key === 'Escape') set(null)
    }
    document.addEventListener('pointerdown', close, true)
    document.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', close, true)
      document.removeEventListener('keydown', key, true)
    }
  }, [pos])
  return (
    <>
      <B
        {...props}
        aria-expanded={!!pos}
        onClick={(e) => {
          const button = e.currentTarget,
            { left, bottom } = button.getBoundingClientRect()
          set(pos ? null : { left, bottom, button })
        }}
      >
        {children}
        {arrow && <ChevronDown size={14} />}
      </B>
      {pos &&
        createPortal(
          <div className="kz-suite" data-band="realizador">
            <div
              role="toolbar"
              ref={ref}
              className={`kz-suite-popup ${wide ? 'kz-suite-wide' : ''}`}
              style={{ '--a': props.color }}
              onMouseDown={(e) => {
                if (e.target.tagName !== 'INPUT') e.preventDefault()
              }}
            >
              {typeof items === 'function'
                ? items(() => set(null))
                : items.filter(Boolean).map(([label, fn, I, checked], n) =>
                    label === '-' ? (
                      <hr key={String(n + 1)} />
                    ) : (
                      <B
                        key={label}
                        i={I}
                        disabled={!fn}
                        onClick={() => {
                          set(null)
                          fn()
                        }}
                      >
                        {label}
                        {checked && <Check size={16} />}
                      </B>
                    ),
                  )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
export function Modal({ title, close, children, cls = '' }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    d.querySelector('input')?.focus()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={cls}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="kz-suite-inside">
        <div className="kz-suite-row">
          <h2>{title}</h2>
          <span className="kz-suite-flex" />
          <B i={X} t="Fechar janela" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Ask({ title, label, initial, onOK, ok = 'Confirmar', close, desc }) {
  const [v, set] = useState(initial || '')
  return (
    <Modal title={title} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          close()
          onOK(v.trim())
        }}
      >
        {desc && <p>{desc}</p>}
        {label && (
          <label>
            {label}
            <input
              onFocus={(e) => e.target.select()}
              value={v}
              maxLength={200}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        )}
        <div className="kz-suite-actions">
          <B onClick={close}>Cancelar</B>
          <button
            type="submit"
            className="kz-suite-btn kz-suite-primary"
            disabled={label && !v.trim()}
          >
            {ok}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function Swatches({ pick, clear }) {
  return (
    <div className="kz-suite-palette">
      {palette.map((c) => (
        <button
          type="button"
          key={c}
          aria-label={c}
          style={{ background: c }}
          onClick={() => pick(c)}
        />
      ))}
      <B onClick={clear}>Restaurar</B>
    </div>
  )
}
export function Zoom({ z, set }) {
  return (
    <div className="kz-suite-row kz-suite-zoom">
      <B i={Minus} size={16} t="Diminuir zoom" disabled={z <= 50} onClick={() => set(z - 10)} />
      <B onClick={() => set(100)} t="Restaurar zoom">
        {z}%
      </B>
      <B i={Plus} size={16} t="Aumentar zoom" disabled={z >= 180} onClick={() => set(z + 10)} />
    </div>
  )
}
export function pickFile(accept, callback, notify) {
  const el = document.createElement('input')
  el.type = 'file'
  el.accept = accept
  el.onchange = async () => {
    const f = el.files[0]
    if (!f) return
    try {
      if (f.size > 6000000) throw Error('Escolha um arquivo de até 6 MB.')
      if (accept.includes('image')) {
        if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(f.type))
          throw Error('Escolha uma imagem PNG, JPG, GIF ou WebP.')
        const reader = new FileReader()
        reader.onload = () => callback(reader.result, f.name)
        reader.readAsDataURL(f)
      } else callback(await f.text(), f.name.replace(/\.[^.]+$/, ''))
    } catch (e) {
      notify(e.message)
    }
  }
  el.click()
}
export function download(name, data, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([data], { type: `${type};charset=utf-8` })),
    a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export function printable(html) {
  const f = document.createElement('iframe')
  f.setAttribute('sandbox', 'allow-same-origin allow-modals')
  f.className = 'kz-impressao'
  f.onload = () => {
    f.contentWindow.focus()
    f.contentWindow.print()
    setTimeout(() => f.remove(), 60000)
  }
  f.srcdoc = html
  document.body.appendChild(f)
}
export function escapar(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
