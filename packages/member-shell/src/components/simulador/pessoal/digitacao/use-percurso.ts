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
  const atual = useRef(percurso)
  const agendar = useRef<(() => void) | null>(null)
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
    (novo: Percurso, enviar = true) => {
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
      if (enviar) agendar.current?.()
    },
    [chave],
  )
  useEffect(() => {
    if (fechou.current) return
    const dados = importar(chave, chaveAtual, perfil, faixa)
    atual.current = dados
    exibir(dados)
    avisar(salvarPercurso(chave, dados) ? 'local' : 'sem-copia')
    const daOutraAba = (e: StorageEvent) => {
      if (e.key === chave) atualizar(unirPercursos(atual.current, lerPercurso(chave)))
    }
    window.addEventListener('storage', daOutraAba)
    return () => {
      window.removeEventListener('storage', daOutraAba)
    }
  }, [chave, chaveAtual, faixa, perfil, atualizar])

  useEffect(() => {
    if (invalida || !pageSessionId()) return
    const controller = new AbortController()
    const vigente = captura()
    let timer: ReturnType<typeof setTimeout> | undefined
    let confirmado: string | null = null
    let ocupada = false
    let leituraPendente = true
    let falhas = 0

    function programar(prazo = 350) {
      if (ocupada || controller.signal.aborted || !navigator.onLine) return
      clearTimeout(timer)
      timer = setTimeout(() => void sincronizar(), prazo)
    }

    async function sincronizar() {
      if (ocupada || controller.signal.aborted || fechou.current || !vigente() || !navigator.onLine)
        return
      const original = atual.current
      const json = JSON.stringify(original)
      const enviar = Object.keys(original.faixas).length > 0 && json !== confirmado
      if (!enviar && !leituraPendente) return
      ocupada = true
      leituraPendente = false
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
        confirmado = JSON.stringify(remoto)
        atualizar(reunido, false)
        const faltaEnviar = JSON.stringify(reunido) !== confirmado
        avisar(faltaEnviar ? 'local' : 'sincronizado')
        falhas = 0
        ocupada = false
        // Completa o envio atual antes de ler ou escrever o agregado mais novo.
        if (faltaEnviar || leituraPendente) programar()
      } catch {
        if (controller.signal.aborted || fechou.current || !vigente()) return
        ocupada = false
        leituraPendente = true
        avisar('local')
        if (++falhas <= 2) programar(falhas * 5000)
      }
    }

    const reconferir = () => {
      leituraPendente = true
      falhas = 0
      programar(0)
    }
    agendar.current = () => {
      falhas = 0
      programar()
    }
    window.addEventListener('focus', reconferir)
    window.addEventListener('online', reconferir)
    programar()
    return () => {
      agendar.current = null
      window.removeEventListener('focus', reconferir)
      window.removeEventListener('online', reconferir)
      clearTimeout(timer)
      controller.abort()
    }
  }, [atualizar, captura, invalida, perfil])

  function registrar(h: Historico, inicio?: string) {
    const local = unirPercursos(atual.current, lerPercurso(chave))
    atualizar(guardarFaixa(local, faixa, h, inicio))
  }
  return { percurso, registrar, situacao, invalida }
}
