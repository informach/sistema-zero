import type { AgeBand } from '@sistemazero/core/age-bands'
import { catalogo } from './catalogo'
import type { Arquivo, Disco } from './modelo'

export const vazio: Disco = { arquivos: [], pastas: [] }
export function iguais(a: unknown, b: unknown) {
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

export function equivalentes(a: Disco, b: Disco) {
  if (
    !iguais(a.diretorios, b.diretorios) ||
    !iguais(a.pastas, b.pastas) ||
    a.arquivos.length !== b.arquivos.length
  )
    return false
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
      arquivos.push({ ...f, id, nome: `${f.nome || f.tipo} • cópia em conflito` }, remoto)
    }
    remotos.delete(f.id)
  }
  arquivos.unshift(...remotos.values())
  const pastas = [...new Set([...conta.pastas, ...local.pastas])]
  const pastasAntes = new Map(base.diretorios?.map((p) => [p.id, p]))
  const metadados = new Map(conta.diretorios?.map((p) => [p.id, p]))
  for (const p of local.diretorios ?? []) {
    const remota = metadados.get(p.id)
    if (
      !remota ||
      iguais(remota, pastasAntes.get(p.id)) ||
      (!iguais(p, pastasAntes.get(p.id)) && p.time > remota.time)
    )
      metadados.set(p.id, p)
  }
  const diretorios = Array.from(metadados.values())
  return { disco: { arquivos, pastas, ...(diretorios.length ? { diretorios } : {}) }, conflitos }
}

/** O perfil tem um só disco. Um ajuste de idade pode retirar temporariamente um
 * editor da mesa, mas nunca deve retirar seus documentos do armazenamento. */
export function disponivel(disco: Disco, faixa: AgeBand): Disco {
  const apps = catalogo(faixa)
  return {
    ...(disco.diretorios ? { diretorios: disco.diretorios } : {}),
    pastas: disco.pastas,
    arquivos: disco.arquivos.filter((f) => apps.includes(f.tipo)),
  }
}

export function preservarOcultos(anterior: Disco, visivel: Disco, faixa: AgeBand): Disco {
  const apps = catalogo(faixa)
  if (anterior.diretorios && !visivel.diretorios)
    visivel = { ...visivel, diretorios: anterior.diretorios }
  const ocultos = anterior.arquivos.filter((f) => !apps.includes(f.tipo))
  return ocultos.length ? { ...visivel, arquivos: [...visivel.arquivos, ...ocultos] } : visivel
}

/** As faixas antigas são independentes. Nunca mesclar por nome ou descartar a lixeira. */
export function reunir(discos: Disco[]): Disco {
  return discos.reduce((todos, d) => conciliar(vazio, d, todos).disco, vazio)
}
