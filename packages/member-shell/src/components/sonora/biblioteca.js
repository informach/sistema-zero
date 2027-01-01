// A grade usa índices. A biblioteca usa identificadores que não mudam ao reordenar as linhas.
import { iniciais, listaDeSons, nomeLivre } from './efeitos'
import { id } from './musica'

export function identificar(p) {
  const projeto = { ...p, id: typeof p.id === 'string' && p.id ? p.id : id() }
  const vistos = new Set()
  if (p.laboratorio)
    projeto.laboratorio = p.laboratorio.map((s, i) => {
      if (i < iniciais) return s
      const uid = s.uid && !vistos.has(s.uid) ? s.uid : id()
      vistos.add(uid)
      return { ...s, uid, dono: s.dono || projeto.id }
    })
  return projeto
}
function usados(p) {
  return new Set(p.partes.flatMap((b) => b.notes.filter((n) => n.track === 2).map((n) => n.pitch)))
}
function remapear(p, bank, mapa) {
  return {
    ...p,
    laboratorio: bank,
    partes: p.partes.map((b) => ({
      ...b,
      notes: b.notes.flatMap((n) => {
        if (n.track !== 2 || n.pitch < iniciais) return n
        const pitch = mapa.get(n.pitch)
        return pitch === undefined ? [] : { ...n, pitch }
      }),
    })),
  }
}
function filtrar(p, manter) {
  const lista = listaDeSons(p),
    bank = lista.slice(0, iniciais),
    mapa = new Map()
  lista.forEach((s, i) => {
    if (i >= iniciais && manter(s, i)) {
      mapa.set(i, bank.length)
      bank.push(s)
    }
  })
  return remapear(p, bank, mapa)
}
export function duplicarEfeito(p, indice) {
  const sons = listaDeSons(p)
  const original = sons[indice]
  const base = `${original.nome.slice(0, 14).trim()} · cópia`
  const nome = sons.some((s) => s?.nome === base) ? nomeLivre(sons, base.slice(0, 19)) : base
  const copia = { ...structuredClone(original), uid: id(), dono: p.id, local: false, nome }
  // “Do zero” não identifica um modelo. Guarde o vínculo mesmo se o nome ou a linha mudar.
  if (original.origem === -1) copia.fonteUid = original.uid
  return { ...p, laboratorio: [...sons, copia] }
}
export function excluirSom(p, i) {
  if (i < iniciais) return p
  return filtrar(p, (_, j) => j !== i)
}
// As demais músicas guardam cópias de áudio independentes. O JSON leva só os sons
// criados nesta música ou usados na grade, sem o restante da biblioteca pessoal.
export function retrato(p, exportar = false) {
  const uso = usados(p)
  return filtrar(p, (s, i) => uso.has(i) || (exportar && s.dono === p.id))
}
export function abrirComBiblioteca(atual, destino, importando = false) {
  const lista = listaDeSons(destino),
    bank = lista.slice(0, iniciais),
    mapa = new Map()
  const pessoais = listaDeSons(atual)
    .slice(iniciais)
    .filter((s) => !s.local)
  const iguais = (a, b) =>
    a.origem === b.origem &&
    JSON.stringify(a.legado) === JSON.stringify(b.legado) &&
    JSON.stringify(a.camadas) === JSON.stringify(b.camadas)
  const incluidos = new Set()
  lista.forEach((s, i) => {
    if (i < iniciais) return
    const existente = pessoais.find((t) => t.uid === s.uid)
    mapa.set(i, bank.length)
    if (existente && iguais(s, existente)) {
      bank.push(existente)
      incluidos.add(existente.uid)
    } else if (importando) {
      const nome = pessoais.some((t) => t.nome === s.nome)
        ? nomeLivre(pessoais, s.nome.slice(0, 19))
        : s.nome
      bank.push({ ...s, uid: existente ? id() : s.uid, dono: destino.id, nome, local: false })
    } else {
      // A versão que já toca aqui não muda quando a biblioteca é editada em outra música.
      const nome = pessoais.some((t) => t.nome === s.nome)
        ? `${s.nome.slice(0, 17)} · aqui`
        : s.nome
      bank.push({ ...s, nome, uid: s.local ? s.uid : id(), local: true })
    }
  })
  bank.push(...pessoais.filter((s) => !incluidos.has(s.uid)))
  return remapear(destino, bank, mapa)
}
