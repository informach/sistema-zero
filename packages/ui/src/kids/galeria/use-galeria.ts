import type { AgeBand } from '@sistemazero/core/age-bands'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { diasNaCaixa } from '../../components/ui/creator-gallery-band-caixa'
import {
  type FerramentaDeCriar,
  frasesDaGaleria,
  type OrdemDaGaleria,
  regrasDaGaleria,
} from './assunto'
import type { DadosDaGaleria, ItemDaGaleria, OpcaoDaCriacao } from './tipos'

/** Quanto tempo o aviso com volta fica na tela depois do "Tirar daqui". */
export const DESFAZER_MS = 6000
const AVISO_MS = 5000
const COLLATOR = new Intl.Collator('pt-BR')
const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')

export interface AvisoDaGaleria {
  texto: string
  /** O que o Ouvir lê: sem o nome da criação. */
  fala: string
  falha?: boolean
  acao?: { nome: string; aoTocar: () => void }
}
export type JanelaDaGaleria = { tipo: 'opcoes' | 'nome' | 'presa' | 'apagar'; id: string }

const sem = (ids: ReadonlySet<string>, fora: string) => new Set([...ids].filter((i) => i !== fora))

/**
 * O que acontece na galeria, igual nas quatro ferramentas e nas sete faixas: procurar, pôr em ordem,
 * abrir, mudar o nome, copiar, tirar com o tempo de desfazer e trazer de volta da caixa.
 */
export function useGaleria(
  ferramenta: FerramentaDeCriar,
  faixa: AgeBand,
  {
    itens,
    aoAbrir,
    aoRenomear,
    aoCopiar,
    aoTirar,
    presa,
    caixa,
    filtros = [],
    ordem: guardada,
  }: DadosDaGaleria,
) {
  const frases = useMemo(() => frasesDaGaleria(ferramenta), [ferramenta])
  const regras = useMemo(() => regrasDaGaleria(ferramenta, faixa), [ferramenta, faixa])
  const [daVez, setDaVez] = useState<OrdemDaGaleria>('recentes')
  const ordem = guardada?.atual ?? daVez
  const setOrdem = guardada?.aoMudar ?? setDaVez
  const [busca, setBusca] = useState('')
  const termo = useDeferredValue(busca).trim()
  const [escolhas, setEscolhas] = useState<Readonly<Record<string, string>>>({})
  const [todas, setTodas] = useState(false)
  const [naCaixa, setNaCaixa] = useState(false)
  const [voltou, setVoltou] = useState(false)
  const [janela, setJanela] = useState<JanelaDaGaleria | null>(null)
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [copiando, setCopiando] = useState<string | null>(null)
  const [trazendo, setTrazendo] = useState<string | null>(null)
  const [marcadas, setMarcadas] = useState<ReadonlySet<string> | null>(null)
  const [aviso, setAviso] = useState<AvisoDaGaleria | null>(null)
  const relogioDoAviso = useRef<ReturnType<typeof setTimeout> | null>(null)
  // "Tirar daqui": some na hora; só sai de verdade quando o prazo de desfazer acaba.
  const [saindo, setSaindo] = useState<ReadonlySet<string>>(new Set())
  const esperando = useRef<{ id: string; nome: string } | null>(null)
  const relogioDaSaida = useRef<ReturnType<typeof setTimeout> | null>(null)
  const montada = useRef(true)
  const tirarRef = useRef(aoTirar)
  tirarRef.current = aoTirar

  const avisar = useCallback((novo: AvisoDaGaleria, ms = AVISO_MS) => {
    if (relogioDoAviso.current) clearTimeout(relogioDoAviso.current)
    setAviso(novo)
    // O que não deu certo espera a pessoa ler e tentar de novo.
    relogioDoAviso.current = novo.falha ? null : setTimeout(() => setAviso(null), ms)
  }, [])
  const deuCerto = (texto: string) => avisar({ texto, fala: texto })
  const naoDeu = useCallback(
    (texto: string, tentar: () => void) =>
      avisar({
        texto,
        fala: texto,
        falha: true,
        acao: {
          nome: 'Tentar de novo',
          aoTocar: () => {
            setAviso(null)
            tentar()
          },
        },
      }),
    [avisar],
  )

  const confirmarSaida = useCallback(() => {
    if (relogioDaSaida.current) clearTimeout(relogioDaSaida.current)
    relogioDaSaida.current = null
    const vai = esperando.current
    esperando.current = null
    if (!vai) return
    const tentar = async () => {
      try {
        await tirarRef.current(vai.id, vai.nome)
      } catch {
        if (!montada.current) return
        setSaindo((ids) => sem(ids, vai.id))
        naoDeu(frases.naoTirou, () => {
          setSaindo((ids) => new Set(ids).add(vai.id))
          void tentar()
        })
      }
    }
    void tentar()
  }, [naoDeu, frases.naoTirou])

  // Sair da galeria (abrir uma criação, trocar de perfil) confirma o que esperava o desfazer.
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
      if (relogioDoAviso.current) clearTimeout(relogioDoAviso.current)
      confirmarSaida()
    }
  }, [confirmarSaida])

  // A lista releu sem a criação tirada: ela sai dos escondidos daqui.
  useEffect(() => {
    if (!itens || saindo.size === 0) return
    const aqui = new Set(itens.map((item) => item.id))
    if ([...saindo].some((id) => !aqui.has(id)))
      setSaindo((ids) => new Set([...ids].filter((id) => aqui.has(id))))
  }, [itens, saindo])

  const visiveis = useMemo(
    () =>
      itens
        ? itens.filter((item) => !saindo.has(item.id)).sort((a, b) => b.updatedAt - a.updatedAt)
        : null,
    [itens, saindo],
  )
  const comBusca = regras.busca !== null && (visiveis?.length ?? 0) >= regras.busca
  const ligados = filtros.flatMap(({ id, opcoes }) => {
    const mostra = opcoes.find((opcao) => opcao.id === escolhas[id])?.mostra
    return mostra ? [mostra] : []
  })
  const procurando = (comBusca && termo.length > 0) || ligados.length > 0
  const lista = (() => {
    if (!visiveis) return []
    const palavras = comBusca ? semAcento(termo).split(/\s+/).filter(Boolean) : []
    const achadas = visiveis.filter((item) => {
      const texto = palavras.length ? semAcento(`${item.nome} ${item.palavras ?? ''}`) : ''
      return palavras.every((p) => texto.includes(p)) && ligados.every((mostra) => mostra(item.id))
    })
    return ordem === 'nome'
      ? achadas.sort((a, b) => COLLATOR.compare(a.nome, b.nome))
      : ordem === 'antigos'
        ? achadas.reverse()
        : achadas
  })()

  const abrir = (item: ItemDaGaleria) => {
    setJanela(null)
    confirmarSaida()
    setAbrindo(item.id)
    const volta = aoAbrir(item.id)
    if (volta instanceof Promise)
      void volta
        .catch(() => undefined)
        .finally(() => {
          if (montada.current) setAbrindo(null)
        })
  }
  const copiar = async (item: ItemDaGaleria) => {
    setJanela(null)
    setCopiando(item.id)
    try {
      const copia = await aoCopiar(item.id)
      if (!montada.current) return
      if (!copia) throw new Error('A cópia não foi feita.')
      avisar({
        texto: 'Pronto! Fiz uma cópia.',
        fala: 'Pronto! Fiz uma cópia.',
        acao: {
          nome: 'Abrir a cópia',
          aoTocar: () => {
            setAviso(null)
            abrir({ ...item, id: copia })
          },
        },
      })
    } catch {
      if (montada.current) naoDeu('Não deu para copiar agora.', () => void copiar(item))
    } finally {
      if (montada.current) setCopiando(null)
    }
  }
  const escolher = async (opcao: OpcaoDaCriacao) => {
    setJanela(null)
    try {
      const texto = await opcao.aoEscolher()
      if (montada.current && typeof texto === 'string') deuCerto(texto)
    } catch (erro) {
      console.error('[galeria]', opcao.id, erro)
      if (montada.current)
        naoDeu('Não deu certo agora. Nada foi apagado.', () => void escolher(opcao))
    }
  }
  const renomear = async (item: ItemDaGaleria, nome: string) => {
    setJanela(null)
    if (nome === item.nome) return
    try {
      await aoRenomear(item.id, nome)
      if (montada.current) deuCerto('Mudei o nome.')
    } catch {
      if (montada.current) naoDeu('O nome não mudou agora.', () => void renomear(item, nome))
    }
  }
  const apagar = async (item: ItemDaGaleria) => {
    setJanela(null)
    setSaindo((ids) => new Set(ids).add(item.id))
    try {
      await aoTirar(item.id, item.nome)
      if (montada.current) deuCerto(frases.apagou)
    } catch {
      if (!montada.current) return
      setSaindo((ids) => sem(ids, item.id))
      naoDeu(frases.naoTirou, () => void apagar(item))
    }
  }
  const desfazer = () => {
    const vai = esperando.current
    esperando.current = null
    if (relogioDaSaida.current) clearTimeout(relogioDaSaida.current)
    relogioDaSaida.current = null
    if (vai) setSaindo((ids) => sem(ids, vai.id))
    deuCerto(frases.voltou)
  }
  const tirar = (item: ItemDaGaleria) => {
    if (presa?.(item)) {
      setJanela({ tipo: 'presa', id: item.id })
      return
    }
    if (!caixa) {
      setJanela({ tipo: 'apagar', id: item.id })
      return
    }
    setJanela(null)
    confirmarSaida()
    esperando.current = { id: item.id, nome: item.nome }
    setSaindo((ids) => new Set(ids).add(item.id))
    relogioDaSaida.current = setTimeout(confirmarSaida, DESFAZER_MS)
    avisar(
      {
        texto: faixa === 'faisca' ? frases.tirou : `Tirei “${item.nome}” daqui.`,
        fala: frases.tirou,
        acao: {
          nome: faixa === 'faisca' ? 'Desfazer' : 'Trazer de volta',
          aoTocar: desfazer,
        },
      },
      DESFAZER_MS,
    )
  }
  const trazer = async (id: string) => {
    if (!caixa) return
    setTrazendo(id)
    try {
      await caixa.aoTrazer(id)
      if (montada.current) deuCerto(frases.voltou)
    } catch {
      if (montada.current) naoDeu('Não deu para trazer agora.', () => void trazer(id))
    } finally {
      if (montada.current) setTrazendo(null)
    }
  }

  const guardadas = useMemo(() => {
    if (!caixa) return []
    const porId = new Map(caixa.itens.map((item) => [item.id, item]))
    return caixa.marcas.flatMap((marca) => {
      const item = porId.get(marca.itemId)
      return item ? [{ item, dias: diasNaCaixa(marca.expiresAt) }] : []
    })
  }, [caixa])

  return {
    frases,
    regras,
    visiveis,
    lista,
    procurar: {
      aparece: comBusca,
      procurando,
      busca,
      termo,
      setBusca,
      escolhas,
      escolher: (filtro: string, opcao: string) =>
        setEscolhas((antes) => ({ ...antes, [filtro]: opcao })),
      limpar: () => {
        setBusca('')
        setEscolhas({})
      },
      ordem,
      setOrdem,
    },
    todas,
    verTodas: () => setTodas(true),
    abrir,
    abrindo,
    pararDeAbrir: () => setAbrindo(null),
    copiar,
    copiando,
    escolher,
    renomear,
    tirar,
    apagar,
    janela,
    setJanela,
    daJanela: janela ? (visiveis?.find((item) => item.id === janela.id) ?? null) : null,
    marcadas,
    selecionar: setMarcadas,
    marcar: (id: string) =>
      setMarcadas((ids) => (ids?.has(id) ? sem(ids, id) : new Set(ids).add(id))),
    caixa: {
      existe: caixa != null && regras.caixa,
      guardadas,
      aberta: naCaixa,
      voltou,
      trazer,
      trazendo,
      ver: (ver: boolean) => {
        // O que ainda esperava o desfazer entra na caixa antes de ela abrir.
        if (ver) {
          confirmarSaida()
          setAviso(null)
        }
        setVoltou(!ver)
        setNaCaixa(ver)
      },
    },
    aviso,
    fecharAviso: () => {
      if (relogioDoAviso.current) clearTimeout(relogioDoAviso.current)
      if (esperando.current) confirmarSaida()
      setAviso(null)
    },
  }
}

export type Galeria = ReturnType<typeof useGaleria>
