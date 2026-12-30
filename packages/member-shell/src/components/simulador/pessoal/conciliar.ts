import type { Arquivo, Disco } from './modelo'

export const vazio: Disco = { arquivos: [], pastas: [] }
export function iguais(a: unknown, b: unknown) {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

export function equivalentes(a: Disco, b: Disco) {
  if (!iguais(a.pastas, b.pastas) || a.arquivos.length !== b.arquivos.length) return false
  const atuais = new Map(a.arquivos.map((f) => [f.id, f]))
  return b.arquivos.every((f) => iguais(atuais.get(f.id), f))
}

/** Três vias, sem depender do relógio do aparelho. Uma ausência nunca é exclusão.
 * O id que os outros projetos conhecem continua apontando para a versão da conta.
 * Se as duas pontas editaram o arquivo, quem editava aqui segue na cópia. */
export function conciliar(base: Disco, local: Disco, conta: Disco) {
  const antes = new Map(base.arquivos.map((f) => [f.id, f]))
  const remotos = new Map(conta.arquivos.map((f) => [f.id, f]))
  const arquivos: Arquivo[] = []
  const conflitos = new Map<string, string>()
  for (const f of local.arquivos) {
    const remoto = remotos.get(f.id)
    const comum = antes.get(f.id)
    if (!remoto) {
      arquivos.push(f)
      continue
    }
    if (iguais(f, remoto) || iguais(remoto, comum)) arquivos.push(f)
    else if (iguais(f, comum)) arquivos.push(remoto)
    else {
      const id = crypto.randomUUID()
      conflitos.set(f.id, id)
      arquivos.push({ ...f, id, nome: (f.nome || f.tipo) + ' • cópia em conflito' }, remoto)
    }
    remotos.delete(f.id)
  }
  arquivos.unshift(...remotos.values())
  const pastas = [...new Set([...conta.pastas, ...local.pastas])]
  return { disco: { arquivos, pastas }, conflitos }
}
