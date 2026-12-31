import type { Resultado } from '../../sistemas/construcao/obra'
import type { Lote } from './casa'
import type { Casa } from './catalogo'

type Entrada = Casa['decor'][number]

import * as A from '../motor'
import { furniture } from './catalogo'

type Validacao = ReturnType<typeof import('./validar').validacaoDoLote>
type Plano = ReturnType<typeof A.planta>
export type Alteracao = { ok: true; casa: Casa } | { ok: false; mensagem: string }

export function avaliarAlteracao(
  temp: Casa,
  next: Casa | Resultado,
  lote: Lote,
  atual: Plano,
  conflict: Validacao['conflict'],
): Alteracao {
  if ('ok' in next && !next.ok) {
    return { ok: false, mensagem: A.falaDaRecusa(next) || 'Escolha outro lugar.' }
  }
  const candidate = 'ok' in next ? { ...temp, obra: next.obra } : next
  if (candidate.obra !== temp.obra) {
    const plan = A.planta(candidate.obra, lote)
    for (const entry of candidate.decor) {
      const msg = conflict(entry, candidate, plan, -1, true)
      if (msg && msg !== conflict(entry, temp, atual, -1, true)) {
        return { ok: false, mensagem: 'Mova primeiro o objeto ' + furniture[entry[0]][1] + '.' }
      }
    }
  }

  return { ok: true, casa: candidate }
}
export function projetarMovel(
  temp: Casa,
  item: Entrada,
  picked: number,
  plan: Plano,
  conflict: Validacao['conflict'],
): Alteracao {
  const msg = conflict(item, temp, plan, picked)
  if (msg) return { ok: false, mensagem: msg }
  if (picked < 0 && temp.decor.length >= 120)
    return { ok: false, mensagem: 'O lote atingiu o limite de objetos.' }
  const decor = temp.decor.slice()
  if (picked < 0) decor.push(item)
  else decor[picked] = item
  return { ok: true, casa: { ...temp, decor } }
}
