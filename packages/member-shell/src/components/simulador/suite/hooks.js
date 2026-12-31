import { useEffect, useRef, useState } from 'react'
import { usePC } from './ui'
export function useHistory() {
  const { doc, change, active, root } = usePC(),
    [past, save] = useState([]),
    [next, later] = useState([]),
    last = useRef(null)
  function update(data, key) {
    if (!key || last.current !== key) save((p) => [doc.data, ...p.slice(0, 49)])
    last.current = key
    later([])
    change(data)
  }
  function undo() {
    if (past.length) {
      last.current = null
      later([doc.data, ...next])
      change(past[0])
      save(past.slice(1))
    }
  }
  function redo() {
    if (next.length) {
      last.current = null
      save([doc.data, ...past])
      change(next[0])
      later(next.slice(1))
    }
  }
  useEffect(() => {
    const el = root.current
    if (!active || !el) return
    function key(e) {
      if (e.target.matches('input,textarea') || document.querySelector('dialog[open]')) return
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' || e.key === 'y') {
          e.preventDefault()
          e.key === 'y' || e.shiftKey ? redo() : undo()
        }
      }
    }
    el.addEventListener('keydown', key)
    return () => el.removeEventListener('keydown', key)
  })
  return [doc.data, update, past.length ? undo : null, next.length ? redo : null]
}
