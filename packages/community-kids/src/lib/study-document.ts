/** A entrada em outro perfil exige uma navegação completa. O relógio pode montar depois
 * da janela de sessão (Suspense), ou receber a saída antes de a navegação terminar.
 * Guardamos só o elemento desta página, sem copiar a identidade ou alterar a prova. */
const ended = new WeakSet<Element>()

export function endStudyDocument() {
  const proof = document.querySelector('meta[name="sz-session"]')
  if (proof) ended.add(proof)
}

export function studyDocumentEnded() {
  const proof = document.querySelector('meta[name="sz-session"]')
  return proof !== null && ended.has(proof)
}
