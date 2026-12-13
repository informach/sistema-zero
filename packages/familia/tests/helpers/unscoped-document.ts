import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'

/** Isola testes de estado local que substituem HTTP e não qualificam autoridade Auth. */
export function unscopedDocument() {
  const metas = [
    ...document.querySelectorAll('meta[name="sz-session"], meta[name="sz-lesson-api"]'),
  ]
  for (const meta of metas) meta.remove()
  resetPageSessionIdForTests()
  return () => {
    document.head.append(...metas)
    resetPageSessionIdForTests()
  }
}
