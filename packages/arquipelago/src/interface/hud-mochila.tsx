import { useEffect, useMemo, useRef } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { comLanterna, FALA_DE_ACENDER, FALA_DE_APAGAR, ID_DA_LANTERNA } from '../sistemas/borroes'
import { comAtalhos, teclaDoAtalho } from '../sistemas/hud'
import { ehIsca, falaDaIscaEscolhida, iscaValendo, NOME_NA_FALA } from '../sistemas/iscas'
import { ITENS, itensDaBarra, remover } from '../sistemas/itens'
import { comer, falaDeComer } from '../sistemas/necessidades'
import { comPatins, FALA_DE_CALCAR, FALA_DE_DESCALCAR, ID_DOS_PATINS } from '../sistemas/patins'
import { jogoPausado } from '../sistemas/pausa'
import { COMO_USAR_O_PLANADOR, ID_DO_PLANADOR } from '../sistemas/planador'
import { PAINEL_DO_ALBUM } from './album'
import { useIlhaAqui } from './mapa'

/** Um lugar da mochila: o que ele mostra e o que fazer ao tocar (ou pela tecla de atalho). */
interface LugarDaMochila {
  id: string
  emoji: string
  rotulo: string
  titulo: string
  qtd: number | null
  pressionado?: boolean
  agir: (() => void) | null
}

function useLugaresDaMochila(): LugarDaMochila[] {
  const { loja } = useJogo()
  const ilhaAqui = useIlhaAqui()
  const inv = useEstado((s) => s.salvamento.inventario)
  const patins = useEstado((s) => comPatins(s.patins, s.salvamento.inventario))
  const lanterna = useEstado((s) => comLanterna(s.lanterna, s.salvamento.inventario))
  const isca = useEstado((s) => iscaValendo(s.isca, s.salvamento.inventario))
  return useMemo(() => {
    const resumo = itensDaBarra(inv)
    const lugares = resumo.itens.map(({ item, qtd }): LugarDaMochila => {
      if (item.comida)
        return {
          id: item.id,
          emoji: item.emoji,
          rotulo: `Comer ${item.nome.toLowerCase()} (${qtd})`,
          titulo: `Comer ${item.nome.toLowerCase()}`,
          qtd,
          agir: () => {
            const s = loja.getState()
            s.mudar((sv) => {
              const resto = remover(sv.inventario, item.id)
              const comida = ITENS[item.id]
              return resto && comida
                ? {
                    ...sv,
                    inventario: resto,
                    necessidades: comer(sv.necessidades, comida, ilhaAqui),
                  }
                : sv
            })
            s.dizer(falaDeComer(item, ilhaAqui))
          },
        }
      if (item.id === ID_DOS_PATINS) {
        const nome = patins ? 'Tirar os patins' : 'Calçar os patins'
        return {
          id: item.id,
          emoji: item.emoji,
          rotulo: nome,
          titulo: nome,
          qtd: null,
          pressionado: patins,
          agir: () => {
            const s = loja.getState()
            s.calcarPatins(!patins)
            s.dizer(patins ? FALA_DE_DESCALCAR : FALA_DE_CALCAR)
          },
        }
      }
      if (ehIsca(item.id)) {
        const escolhida = isca === item.id
        const nome = escolhida
          ? `Tirar ${NOME_NA_FALA[item.id]} do anzol`
          : `Usar ${NOME_NA_FALA[item.id]} na pesca`
        const id = item.id
        return {
          id,
          emoji: item.emoji,
          rotulo: `${nome} (${qtd})`,
          titulo: nome,
          qtd,
          pressionado: escolhida,
          agir: () => {
            const s = loja.getState()
            const nova = escolhida ? null : id
            s.escolherIsca(nova)
            s.dizer(falaDaIscaEscolhida(nova))
          },
        }
      }
      if (item.id === ID_DA_LANTERNA) {
        const nome = lanterna ? 'Apagar a lanterna' : 'Acender a lanterna'
        return {
          id: item.id,
          emoji: item.emoji,
          rotulo: nome,
          titulo: nome,
          qtd: null,
          pressionado: lanterna,
          agir: () => {
            const s = loja.getState()
            s.acenderLanterna(!lanterna)
            s.dizer(lanterna ? FALA_DE_APAGAR : FALA_DE_ACENDER)
          },
        }
      }
      if (item.id === ID_DO_PLANADOR)
        return {
          id: item.id,
          emoji: item.emoji,
          rotulo: 'Como usar o planador',
          titulo: 'Como usar o planador',
          qtd: null,
          agir: () => loja.getState().dizer(COMO_USAR_O_PLANADOR),
        }
      return {
        id: item.id,
        emoji: item.emoji,
        rotulo: item.nome,
        titulo: item.nome,
        qtd,
        agir: null,
      }
    })
    if (resumo.descobertas > 0)
      lugares.push({
        id: 'colecoes',
        emoji: '🐚',
        rotulo: 'Abrir o álbum de coleções',
        titulo: `Coleções: ${resumo.descobertas} de ${resumo.totalDeDescobertas} descobertas`,
        qtd: null,
        agir: () => loja.getState().abrirPainel(PAINEL_DO_ALBUM),
      })
    return lugares
  }, [inv, patins, lanterna, isca, loja, ilhaAqui])
}

/**
 * A mochila na barra de baixo: o que faz alguma coisa vem primeiro, com as teclas de 1 a 5; o
 * resto (sementes, colheita) só mostra quanto tem.
 */
export function Mochila() {
  const { loja } = useJogo()
  const lugares = useLugaresDaMochila()
  const lista = comAtalhos(lugares, (l) => l.agir !== null)
  const atual = useRef(lista)
  atual.current = lista
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      const n = teclaDoAtalho(e.code)
      if (n === null) return
      const alvo = e.target as HTMLElement | null
      if (alvo?.closest?.('input, textarea, select, [contenteditable=true]')) return
      const s = loja.getState()
      if (jogoPausado(s) || s.corrida !== null || s.modo === 'balao') return
      const agir = atual.current.find((l) => l.tecla === n)?.item.agir
      if (!agir) return
      e.preventDefault()
      agir()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [loja])
  if (lista.length === 0) return null
  return (
    <section className="arq-inventario arq-vidro" aria-label="Mochila">
      {lista.map(({ item: l, tecla }) =>
        l.agir ? (
          <button
            key={l.id}
            type="button"
            className={`arq-item${l.qtd !== null ? ' comida' : ''}`}
            title={l.titulo}
            aria-label={l.rotulo}
            aria-pressed={l.pressionado}
            aria-keyshortcuts={tecla ? String(tecla) : undefined}
            onClick={(e) => {
              // Com o botão focado o teclado não anda nem usa (`controles/controle.ts`).
              e.currentTarget.blur()
              l.agir?.()
            }}
          >
            {tecla ? (
              <span className="arq-item-tecla" aria-hidden="true">
                {tecla}
              </span>
            ) : null}
            <span aria-hidden="true">{l.emoji}</span>
            {l.qtd !== null ? <b>{l.qtd}</b> : null}
          </button>
        ) : (
          <span key={l.id} className="arq-item" title={l.titulo}>
            <span aria-hidden="true">{l.emoji}</span>
            <span className="arq-sr">{l.rotulo}</span>
            {l.qtd !== null ? <b>{l.qtd}</b> : null}
          </span>
        ),
      )}
    </section>
  )
}
