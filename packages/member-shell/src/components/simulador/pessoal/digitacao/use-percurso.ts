import { treinos } from '@sistemazero/core/activity-games/simulador'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { lerHistoricoDaDigitacao } from '@sistemazero/ui/kids/computador'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLearningRequestInstance } from '../../../../lib/learning-request-instance'
import { pageSessionId, sessionFetch } from '../../../../lib/session-fetch'
import { chaveLivre } from '../../livre'
import { type Historico, ler, vazio } from './historico'
import {
  guardarFaixa,
  lerPercurso,
  type Percurso,
  percursoSchema,
  percursoVazio,
  salvarPercurso,
  unirPercursos,
} from './percurso'

const rota = '/api/meu-computador/digitacao'
type Situacao = 'carregando' | 'local' | 'sincronizando' | 'sincronizado' | 'sem-copia'

function importar(chave: string, chaveAtual: string, perfil: string, faixa: AgeBand) {
  let dados = lerPercurso(chave)
  const faixas = perfil.startsWith('adult:') ? [faixa] : AGE_BANDS
  for (const anterior of faixas) {
    const legado = ler(
      anterior === faixa ? chaveAtual : `${chaveLivre(perfil, anterior)}:digitacao:2`,
    )
    const estrelas = Object.keys(
      lerHistoricoDaDigitacao(`sz:digitacao:1:${anterior}:${perfil}`, treinos[anterior]) ?? {},
    )
    if (legado || estrelas.length)
      dados = guardarFaixa(dados, anterior, {
        ...(legado ?? vazio),
        classicas: [...new Set([...(legado?.classicas ?? []), ...estrelas])],
      })
  }
  return dados
}

/** A fila guarda agregados por perfil. A rodada pausada continua no dispositivo onde começou. */
export function usePercurso(perfil: string, faixa: AgeBand, chaveAtual: string) {
  const chave = `sz:digitacao:3:${perfil}`
  const [percurso, exibir] = useState(percursoVazio)
  const [situacao, avisar] = useState<Situacao>('carregando')
  const [invalida, fechar] = useState(false)
  const [pulso, acordar] = useState(0)
  const atual = useRef(percurso)
  const confirmado = useRef<string | null>(null)
  const ultimoPulso = useRef(0)
  const fechou = useRef(false)
  const captura = useLearningRequestInstance(
    chave,
    () => {
      fechou.current = true
      fechar(true)
      atual.current = percursoVazio
      exibir(percursoVazio)
    },
    perfil.startsWith('adult:') ? 'sz:familia:session-change' : 'sz:kids:session-change',
  )
  const atualizar = useCallback(
    (novo: Percurso) => {
      if (fechou.current) return
      const limpo = percursoSchema.safeParse(novo)
      if (!limpo.success) {
        avisar('sem-copia')
        return
      }
      if (JSON.stringify(limpo.data) === JSON.stringify(atual.current)) return
      atual.current = limpo.data
      exibir(limpo.data)
      avisar(salvarPercurso(chave, limpo.data) ? 'local' : 'sem-copia')
    },
    [chave],
  )
  useEffect(() => {
    if (fechou.current) return
    const dados = importar(chave, chaveAtual, perfil, faixa)
    atual.current = dados
    exibir(dados)
    avisar(salvarPercurso(chave, dados) ? 'local' : 'sem-copia')
    const despertar = () => acordar((n) => n + 1)
    const daOutraAba = (e: StorageEvent) => {
      if (e.key === chave) atualizar(unirPercursos(atual.current, lerPercurso(chave)))
    }
    window.addEventListener('focus', despertar)
    window.addEventListener('online', despertar)
    window.addEventListener('storage', daOutraAba)
    return () => {
      window.removeEventListener('focus', despertar)
      window.removeEventListener('online', despertar)
      window.removeEventListener('storage', daOutraAba)
    }
  }, [chave, chaveAtual, faixa, perfil, atualizar])

  useEffect(() => {
    if (invalida || !pageSessionId() || !navigator.onLine) return
    const reconferir = pulso !== ultimoPulso.current
    const snapshot = JSON.stringify(percurso)
    // Aplicar a resposta remota muda o estado da tela, mas já confirmou este histórico.
    if (!reconferir && snapshot === confirmado.current) return
    const prazo = reconferir ? 0 : 350
    ultimoPulso.current = pulso
    const controller = new AbortController()
    const vigente = captura()
    let timer: ReturnType<typeof setTimeout>
    async function sincronizar(tentativas = 0) {
      if (controller.signal.aborted || fechou.current || !vigente()) return
      const original = tentativas ? atual.current : percurso
      const json = tentativas ? JSON.stringify(original) : snapshot
      const enviar = Object.keys(original.faixas).length > 0 && json !== confirmado.current
      avisar('sincronizando')
      try {
        const r = await sessionFetch(rota, {
          method: enviar ? 'PUT' : 'GET',
          headers: {
            'x-sz-viewer': perfil.replace(/^adult:/, ''),
            'content-type': 'application/json',
          },
          ...(enviar ? { body: json } : {}),
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!r.ok) throw Error('Histórico temporariamente indisponível')
        const remoto = percursoSchema.parse(await r.json())
        if (controller.signal.aborted || fechou.current || !vigente()) return
        const reunido = percursoSchema.parse(unirPercursos(remoto, atual.current))
        confirmado.current = JSON.stringify(remoto)
        atualizar(reunido)
        avisar(JSON.stringify(reunido) === confirmado.current ? 'sincronizado' : 'local')
      } catch {
        if (controller.signal.aborted || fechou.current || !vigente()) return
        avisar('local')
        if (tentativas < 2)
          timer = setTimeout(() => void sincronizar(tentativas + 1), (tentativas + 1) * 5000)
      }
    }
    // A primeira sincronização também busca o histórico de outro aparelho.
    timer = setTimeout(() => void sincronizar(), prazo)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [atualizar, captura, invalida, perfil, percurso, pulso])

  function registrar(h: Historico, inicio?: string) {
    const local = unirPercursos(atual.current, lerPercurso(chave))
    atualizar(guardarFaixa(local, faixa, h, inicio))
  }
  return { percurso, registrar, situacao, invalida }
}
