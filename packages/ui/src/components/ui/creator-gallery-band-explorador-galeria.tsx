'use client'

import {
  Archive,
  Copy,
  Ellipsis,
  Layers,
  type LucideIcon,
  Play,
  Plus,
  RefreshCw,
  Search,
  Type,
  Undo2,
  X,
} from 'lucide-react'
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { diasNaCaixa, type MarcaTirada } from './creator-gallery-band-caixa'
import {
  Aviso,
  Botao,
  type ComecoDaGaleria,
  Comecos,
  type CorDoExplorador,
  corDoExplorador,
  type ExploradorChrome,
  FalaDoZappy,
  GALERIA_DO_EXPLORADOR,
  Janela,
  Ladrilho,
  Ouvir,
  PrimeirosComecos,
  quandoMexeu,
  Recado,
  Secao,
  Seguimento,
  TelaCheia,
  Topo,
} from './creator-gallery-band-explorador'
import { JanelaDoNome } from './creator-gallery-band-explorador-nome'
import type { FerramentaDoExplorador, TemaDeNome } from './creator-gallery-band-nomes'

/** Quanto tempo o aviso com volta fica na tela depois do "Tirar daqui". */
export const DESFAZER_MS = 6000
const AVISO_MS = 5000
/** A busca só aparece com mais criações do que cabe olhar. */
export const BUSCA_A_PARTIR_DE = 13
const PRIMEIRAS = 24

export interface ItemDaGaleria {
  id: string
  nome: string
  updatedAt: number
  figura: ReactNode
  /** A história em quadros no cartão, no lugar da figura (o Pensa). */
  tira?: ReactNode
  /** "Falta desenhar o final": só onde o próximo passo sai da própria criação (o Pensa). */
  passo?: ReactNode
  /** O tema das sugestões de nome e as que saem da própria criação. */
  tema: TemaDeNome
  sugestoes?: readonly string[]
  /** O cartão inteiro de outro jeito (o jogo antigo que precisa de ajuda). */
  cartao?: ReactNode
  /** O dedo encostou: hora de começar a baixar o editor. */
  aoPreparar?: () => void
}

export interface OpcaoDoItem {
  id: string
  icone: LucideIcon
  cor: CorDoExplorador
  titulo: string
  frase?: string
  aoEscolher: () => void
}

export interface ExploradorGaleriaProps {
  ferramenta: FerramentaDoExplorador
  chrome: ExploradorChrome | null
  apoios?: ReactNode
  /** `null` enquanto a lista carrega. */
  itens: readonly ItemDaGaleria[] | null
  falhou: boolean
  aoTentar: () => void
  comecos: readonly ComecoDaGaleria[]
  /** O que o "Fazer um novo" da falha abre. */
  aoFazerNovo: () => void
  primeiraVez: {
    fala: string
    itens?: readonly (ComecoDaGaleria & { botao: string; principal?: boolean })[]
    /** Uma apresentação própria no lugar dos dois começos (os três quadros do Pensa). */
    miolo?: ReactNode
  }
  heroi?: (item: ItemDaGaleria) => {
    fala?: string
    extra?: ReactNode
    /** O herói inteiro de outro jeito, com o botão de continuar pronto. */
    miolo?: (continuar: ReactNode) => ReactNode
  }
  /** O que esta ferramenta põe no "⋯", em volta de "Mudar o nome" e "Fazer uma cópia". */
  opcoes?: (item: ItemDaGaleria) => {
    antes?: readonly OpcaoDoItem[]
    depois?: readonly OpcaoDoItem[]
  }
  aoAbrir: (id: string) => unknown
  aoRenomear: (id: string, nome: string) => Promise<void>
  /** Devolve o id da cópia. Lança (ou devolve `null`) quando não deu. */
  aoCopiar: (id: string) => Promise<string | null>
  /** Tira de verdade, depois do prazo de desfazer. Lança quando não deu. */
  aoTirar: (id: string, nome: string) => Promise<void>
  /** A criação não pode sair agora (o desenho está numa fase): a janela que explica. */
  presa?: (item: ItemDaGaleria, acoes: { fechar: () => void; copiar: () => void }) => ReactNode
  /** A caixa "Tirei daqui": as marcas abertas e as criações escondidas deste aparelho. */
  caixa?: {
    marcas: readonly MarcaTirada[]
    itens: readonly ItemDaGaleria[]
    aoTrazer: (id: string) => Promise<void>
  } | null
  nomesEmUso: ReadonlySet<string>
  /** O tamanho do maior nome (o Pinta guarda menos letras). */
  nomeMax?: number
  colunas?: 2 | 3
  /** Avisos próprios da ferramenta, logo abaixo do alto. */
  avisos?: ReactNode
  /** Cartões no fim da página. */
  fim?: ReactNode
  /** Outra tela no lugar da galeria (os passos de criar). */
  pagina?: ReactNode
  /** O endereço pedia uma criação que não está mais aqui. */
  sumiu?: { aoEsquecer: () => void } | null
}

const COLLATOR = new Intl.Collator('pt-BR')
const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')

interface AvisoAberto {
  texto: string
  fala: string
  acao?: { texto: string; icone: LucideIcon; aoTocar: () => void }
}

/**
 * A galeria do Explorador, igual nas quatro ferramentas: continuar de onde parou, um começo novo e
 * a lista; o "⋯" abre as opções; tirar manda para uma caixa de 30 dias de onde a própria criança
 * traz de volta. Cada ferramenta só diz de onde vêm os dados e o que cada toque faz.
 */
export function ExploradorGaleria({
  ferramenta,
  chrome,
  apoios,
  itens,
  falhou,
  aoTentar,
  comecos,
  aoFazerNovo,
  primeiraVez,
  heroi,
  opcoes,
  aoAbrir,
  aoRenomear,
  aoCopiar,
  aoTirar,
  presa,
  caixa = null,
  nomesEmUso,
  nomeMax,
  colunas = 3,
  avisos,
  fim,
  pagina = null,
  sumiu = null,
}: ExploradorGaleriaProps) {
  const t = GALERIA_DO_EXPLORADOR[ferramenta]
  const feminino = ferramenta === 'pensa'
  const [ordem, setOrdem] = useState<'recentes' | 'nome'>('recentes')
  const [busca, setBusca] = useState('')
  const termo = useDeferredValue(busca).trim()
  const [todas, setTodas] = useState(false)
  const [naCaixa, setNaCaixa] = useState(false)
  const [voltou, setVoltou] = useState(false)
  const [janela, setJanela] = useState<{ tipo: 'opcoes' | 'nome' | 'presa'; id: string } | null>(
    null,
  )
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [copiando, setCopiando] = useState<string | null>(null)
  const [trazendo, setTrazendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<AvisoAberto | null>(null)
  const relogioDoAviso = useRef<ReturnType<typeof setTimeout> | null>(null)
  // "Tirar daqui": some na hora; só sai de verdade quando o prazo de desfazer acaba.
  const [saindo, setSaindo] = useState<ReadonlySet<string>>(new Set())
  const esperando = useRef<{ id: string; nome: string } | null>(null)
  const relogioDaSaida = useRef<ReturnType<typeof setTimeout> | null>(null)
  const montada = useRef(true)
  const tirarRef = useRef(aoTirar)
  tirarRef.current = aoTirar

  const avisar = useCallback((novo: AvisoAberto, ms = AVISO_MS) => {
    if (relogioDoAviso.current) clearTimeout(relogioDoAviso.current)
    setAviso(novo)
    relogioDoAviso.current = setTimeout(() => setAviso(null), ms)
  }, [])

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
        setSaindo((ids) => new Set([...ids].filter((id) => id !== vai.id)))
        avisar({
          texto: t.naoTirou,
          fala: t.naoTirou,
          acao: {
            texto: 'Tentar de novo',
            icone: RefreshCw,
            aoTocar: () => {
              setAviso(null)
              setSaindo((ids) => new Set(ids).add(vai.id))
              void tentar()
            },
          },
        })
      }
    }
    void tentar()
  }, [avisar, t.naoTirou])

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
  const comBusca = (visiveis?.length ?? 0) >= BUSCA_A_PARTIR_DE
  const procurando = comBusca && termo.length > 0
  const lista = useMemo(() => {
    if (!visiveis) return []
    const palavras = semAcento(termo).split(/\s+/).filter(Boolean)
    const achadas =
      comBusca && palavras.length
        ? visiveis.filter((item) => palavras.every((p) => semAcento(item.nome).includes(p)))
        : visiveis
    return ordem === 'nome'
      ? [...achadas].sort((a, b) => COLLATOR.compare(a.nome, b.nome))
      : achadas
  }, [visiveis, termo, comBusca, ordem])

  const daJanela = janela ? (visiveis?.find((item) => item.id === janela.id) ?? null) : null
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
          texto: 'Abrir a cópia',
          icone: Play,
          aoTocar: () => {
            setAviso(null)
            abrir({ ...item, id: copia })
          },
        },
      })
    } catch {
      if (montada.current)
        avisar({
          texto: 'Não deu para copiar agora.',
          fala: 'Não deu para copiar agora.',
          acao: { texto: 'Tentar de novo', icone: RefreshCw, aoTocar: () => void copiar(item) },
        })
    } finally {
      if (montada.current) setCopiando(null)
    }
  }
  const renomear = async (item: ItemDaGaleria, nome: string) => {
    setJanela(null)
    if (nome === item.nome) return
    try {
      await aoRenomear(item.id, nome)
      if (montada.current) avisar({ texto: 'Mudei o nome.', fala: 'Mudei o nome.' })
    } catch {
      if (montada.current)
        avisar({
          texto: 'O nome não mudou agora.',
          fala: 'O nome não mudou agora.',
          acao: {
            texto: 'Tentar de novo',
            icone: RefreshCw,
            aoTocar: () => void renomear(item, nome),
          },
        })
    }
  }
  const desfazer = () => {
    const vai = esperando.current
    esperando.current = null
    if (relogioDaSaida.current) clearTimeout(relogioDaSaida.current)
    relogioDaSaida.current = null
    if (vai) setSaindo((ids) => new Set([...ids].filter((id) => id !== vai.id)))
    avisar({ texto: t.voltou, fala: t.voltou })
  }
  const tirar = (item: ItemDaGaleria) => {
    if (presa?.(item, { fechar: () => {}, copiar: () => {} })) {
      setJanela({ tipo: 'presa', id: item.id })
      return
    }
    setJanela(null)
    confirmarSaida()
    esperando.current = { id: item.id, nome: item.nome }
    setSaindo((ids) => new Set(ids).add(item.id))
    relogioDaSaida.current = setTimeout(confirmarSaida, DESFAZER_MS)
    avisar(
      {
        texto: `Tirei “${item.nome}” daqui.`,
        fala: t.tirou,
        acao: { texto: 'Trazer de volta', icone: Undo2, aoTocar: desfazer },
      },
      DESFAZER_MS,
    )
  }
  const trazer = async (id: string) => {
    if (!caixa) return
    setTrazendo(id)
    try {
      await caixa.aoTrazer(id)
      if (montada.current) avisar({ texto: t.voltou, fala: t.voltou })
    } catch {
      if (montada.current)
        avisar({
          texto: 'Não deu para trazer agora.',
          fala: 'Não deu para trazer agora.',
          acao: { texto: 'Tentar de novo', icone: RefreshCw, aoTocar: () => void trazer(id) },
        })
    } finally {
      if (montada.current) setTrazendo(null)
    }
  }
  const verCaixa = (ver: boolean) => {
    // O que ainda esperava o desfazer entra na caixa antes de ela abrir.
    if (ver) {
      confirmarSaida()
      setAviso(null)
    }
    setVoltou(!ver)
    setNaCaixa(ver)
  }

  const guardadas = useMemo(() => {
    if (!caixa) return []
    const porId = new Map(caixa.itens.map((item) => [item.id, item]))
    return caixa.marcas.flatMap((marca) => {
      const item = porId.get(marca.itemId)
      return item ? [{ item, dias: diasNaCaixa(marca.expiresAt) }] : []
    })
  }, [caixa])

  const fechaAviso = () => {
    if (relogioDoAviso.current) clearTimeout(relogioDoAviso.current)
    if (esperando.current) confirmarSaida()
    setAviso(null)
  }
  const presoEmbaixo = aviso ? (
    <Aviso texto={aviso.texto} fala={aviso.fala} acao={aviso.acao ?? null} aoFechar={fechaAviso} />
  ) : null
  const back = chrome?.back ?? null
  const voltarParaCriar = back
    ? { rotulo: back.label, href: back.href, aoVoltar: back.onNavigate }
    : null
  const atributos = { 'data-xg-galeria': ferramenta, style: corDoExplorador(t.cor) }

  if (pagina)
    return (
      <div className="xg" {...atributos}>
        {pagina}
        {presoEmbaixo}
      </div>
    )

  if (naCaixa) {
    const fala = 'O que você tirou espera aqui por 30 dias. Dá para trazer de volta!'
    const vazia = 'Não tem nada aqui. O que você tirar aparece nesta caixa.'
    return (
      <div className="xg" {...atributos}>
        <Topo
          titulo="Tirei daqui"
          fala={['Tirei daqui', guardadas.length ? fala : vazia]}
          voltar={{ rotulo: `Voltar para ${t.titulo}`, aoVoltar: () => verCaixa(false) }}
          focar
        />
        <FalaDoZappy texto={guardadas.length ? fala : vazia} pose="happy" />
        {guardadas.length ? (
          <ul className="xg-grade" data-colunas={3}>
            {guardadas.map(({ item, dias }) => (
              <li key={item.id} className="fx-carta xg-tirado">
                <span className="xg-figura" aria-hidden>
                  {item.figura}
                </span>
                <h2 className="sz-display">{item.nome}</h2>
                <p className="xg-mudo">
                  Fica aqui por mais {dias} {dias === 1 ? 'dia' : 'dias'}
                </p>
                <Botao
                  cor={t.cor}
                  icone={Undo2}
                  cheio
                  disabled={trazendo !== null}
                  aria-label={`Trazer de volta ${item.nome}`}
                  onClick={() => void trazer(item.id)}
                >
                  Trazer de volta
                </Botao>
              </li>
            ))}
          </ul>
        ) : null}
        {presoEmbaixo}
      </div>
    )
  }

  if (sumiu)
    return (
      <div className="xg" {...atributos}>
        <Topo
          titulo={t.titulo}
          fala={[t.titulo, t.sumiu]}
          voltar={voltarParaCriar}
          apoios={apoios}
        />
        <Recado
          titulo={t.sumiu}
          frase={`${feminino ? 'Ela' : 'Ele'} pode estar na caixa “Tirei daqui”.`}
          pose="thinking"
        >
          <Botao
            cor={t.cor}
            grande
            icone={Archive}
            onClick={() => {
              sumiu.aoEsquecer()
              verCaixa(true)
            }}
          >
            Olhar na caixa
          </Botao>
          <Botao cor="branco" grande icone={Layers} onClick={sumiu.aoEsquecer}>
            Ver {t.titulo.toLocaleLowerCase('pt-BR')}
          </Botao>
        </Recado>
      </div>
    )

  // A leitura que falhou sem nada para mostrar não é "a primeira vez".
  if (!visiveis || (falhou && !itens?.length)) {
    if (!falhou) return <EsperaDaGaleria ferramenta={ferramenta} />
    return (
      <div className="xg" {...atributos}>
        <Topo
          titulo={t.titulo}
          fala={[t.titulo, t.naoVieram, t.guardados]}
          voltar={voltarParaCriar}
          apoios={apoios}
        />
        <Recado titulo={t.naoVieram} frase={t.guardados} pose="thinking" alerta>
          <Botao cor={t.cor} grande icone={RefreshCw} onClick={aoTentar}>
            Tentar de novo
          </Botao>
          <Botao cor="branco" grande icone={Plus} onClick={aoFazerNovo}>
            {t.fazerNovo}
          </Botao>
        </Recado>
      </div>
    )
  }

  const ultimo = visiveis.find((item) => !item.cartao) ?? null
  const doHeroi = ultimo ? (heroi?.(ultimo) ?? {}) : {}
  const continuar = ultimo ? (
    <Botao
      cor="amarelo"
      grande
      icone={Play}
      disabled={abrindo !== null}
      aria-label={`Continuar ${ultimo.nome}`}
      onPointerEnter={ultimo.aoPreparar}
      onClick={() => abrir(ultimo)}
    >
      Continuar
    </Botao>
  ) : null
  const mostradas = todas || procurando ? lista : lista.slice(0, PRIMEIRAS)
  const cabecalho = (fala: readonly (string | null | undefined)[]) => (
    <Topo
      titulo={t.titulo}
      fala={fala}
      voltar={voltarParaCriar}
      apoios={apoios}
      chrome={visiveis.length ? chrome : null}
      focar={voltou}
    />
  )
  const daCaixa =
    guardadas.length > 0 ? (
      <section className="xg-da-caixa" aria-label="Tirei daqui">
        <Ladrilho icone={Archive} cor="cinza" />
        <div>
          <h2 className="sz-display">Tirei daqui</h2>
          <p className="xg-mudo">
            {guardadas.length} {feminino ? 'guardada' : 'guardado'}
            {guardadas.length === 1 ? '' : 's'} por até 30 dias
          </p>
        </div>
        <button type="button" className="xg-link" onClick={() => verCaixa(true)}>
          Ver e trazer de volta
        </button>
      </section>
    ) : null

  return (
    <div className="xg" {...atributos}>
      {visiveis.length === 0 ? (
        <>
          {cabecalho([
            t.titulo,
            primeiraVez.fala,
            ...(primeiraVez.itens ?? []).map((i) => i.titulo),
          ])}
          {avisos}
          <FalaDoZappy texto={primeiraVez.fala} />
          {primeiraVez.miolo ??
            (primeiraVez.itens ? <PrimeirosComecos itens={primeiraVez.itens} /> : null)}
        </>
      ) : (
        <>
          {cabecalho([
            t.titulo,
            ...(procurando ? [] : [doHeroi.fala, t.novo, ...comecos.map((c) => c.titulo), t.todos]),
          ])}
          {avisos}
          {comBusca ? (
            <div className="fx-carta xg-busca">
              <label>
                <Search className="size-7" strokeWidth={2.8} aria-hidden />
                <input
                  type="search"
                  name="procurar"
                  aria-label={`Procurar ${t.varios}`}
                  placeholder={`Procurar ${t.varios}`}
                  autoComplete="off"
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                />
              </label>
              {busca ? (
                <Botao cor="branco" icone={X} onClick={() => setBusca('')}>
                  Limpar
                </Botao>
              ) : null}
            </div>
          ) : null}
          {ultimo && !procurando ? (
            doHeroi.miolo ? (
              doHeroi.miolo(continuar)
            ) : (
              <section className="fx-hero xg-heroi" aria-labelledby="xg-continuar">
                <div className="xg-heroi__texto">
                  <div className="xg-heroi__selo">
                    <span className="xg-selo">
                      <t.icone className="size-5" strokeWidth={2.6} aria-hidden />
                      {t.selo}
                    </span>
                    <Ouvir
                      textos={[ultimo.nome]}
                      rotulo={`Ouvir ${ultimo.nome}`}
                      textoLivre
                      redondo
                    />
                  </div>
                  <h2 id="xg-continuar" className="sz-display">
                    {ultimo.nome}
                  </h2>
                  <p>
                    {t.mexeu} {quandoMexeu(ultimo.updatedAt)}.
                  </p>
                  <div className="xg-linha">
                    {continuar}
                    {doHeroi.extra}
                  </div>
                </div>
                <div className="xg-heroi__arte">
                  <span aria-hidden>{ultimo.figura}</span>
                  {doHeroi.fala ? (
                    <div className="xg-heroi__fala">
                      <img src="/zappy/happy.webp" alt="" width={96} height={96} />
                      <p className="fx-balao">{doHeroi.fala}</p>
                    </div>
                  ) : null}
                </div>
              </section>
            )
          ) : null}
          {procurando ? null : (
            <Secao titulo={t.novo} fala={[t.novo, ...comecos.flatMap((c) => [c.titulo, c.frase])]}>
              <Comecos itens={comecos} />
            </Secao>
          )}
          {procurando && lista.length === 0 ? (
            <Recado
              titulo={`${feminino ? 'Nenhuma' : 'Nenhum'} ${t.um} com “${termo}”.`}
              frase="Tente uma palavra menor, ou veja todos."
              pose="thinking"
            >
              <Botao cor={t.cor} grande icone={Layers} onClick={() => setBusca('')}>
                {feminino ? 'Ver todas' : 'Ver todos'}
              </Botao>
            </Recado>
          ) : (
            <Secao
              titulo={
                procurando
                  ? `${lista.length} ${lista.length === 1 ? t.um : t.varios} com ${termo}`
                  : t.todos
              }
              direita={
                <Seguimento
                  rotulo="Mostrar"
                  opcoes={[
                    ['recentes', feminino ? 'Últimas' : 'Últimos'],
                    ['nome', 'Por nome'],
                  ]}
                  valor={ordem}
                  aoMudar={setOrdem}
                />
              }
            >
              <ul className="xg-grade" data-colunas={colunas}>
                {mostradas.map((item) =>
                  item.cartao ? (
                    <li key={item.id} className="fx-carta xg-cartao">
                      {item.cartao}
                    </li>
                  ) : (
                    <li key={item.id} className="fx-carta xg-cartao" data-xg-item={item.id}>
                      <button
                        type="button"
                        className="xg-cartao__abrir"
                        aria-label={`Abrir ${item.nome}`}
                        disabled={abrindo !== null}
                        onPointerEnter={item.aoPreparar}
                        onPointerDown={item.aoPreparar}
                        onClick={() => abrir(item)}
                      >
                        {item.tira ?? (
                          <span className="xg-figura" aria-hidden>
                            {item.figura}
                            <span className="xg-selo xg-selo--cartao">
                              <t.icone className="size-4" strokeWidth={2.6} />
                              {t.selo.split(' ')[0]}
                            </span>
                          </span>
                        )}
                      </button>
                      <div className="xg-cartao__linha">
                        <h3 className="sz-display">{item.nome}</h3>
                        <button
                          type="button"
                          className="xg-mais"
                          aria-label={`Opções de ${item.nome}`}
                          aria-haspopup="dialog"
                          onClick={() => setJanela({ tipo: 'opcoes', id: item.id })}
                        >
                          <Ellipsis className="size-7" strokeWidth={3} aria-hidden />
                        </button>
                      </div>
                      {item.passo ? <div className="xg-cartao__passo">{item.passo}</div> : null}
                    </li>
                  ),
                )}
              </ul>
              {mostradas.length < lista.length ? (
                <Botao cor="branco" className="self-center" onClick={() => setTodas(true)}>
                  Ver mais {t.varios}
                </Botao>
              ) : null}
            </Secao>
          )}
        </>
      )}
      {daCaixa}
      {fim}
      {presoEmbaixo}
      {daJanela && janela?.tipo === 'opcoes' ? (
        <JanelaDeOpcoes
          item={daJanela}
          extras={opcoes?.(daJanela) ?? {}}
          aoFechar={() => setJanela(null)}
          aoMudarNome={() => setJanela({ tipo: 'nome', id: daJanela.id })}
          aoCopiar={() => void copiar(daJanela)}
          aoTirar={() => tirar(daJanela)}
          comCaixa={caixa !== null}
        />
      ) : null}
      {daJanela && janela?.tipo === 'nome' ? (
        <JanelaDoNome
          ferramenta={ferramenta}
          titulo="Qual é o nome?"
          figura={daJanela.figura}
          tema={daJanela.tema}
          atual={daJanela.nome}
          primeiros={daJanela.sugestoes}
          usados={nomesEmUso}
          max={nomeMax}
          botao="Guardar o nome"
          aoFechar={() => setJanela(null)}
          aoGuardar={(nome) => void renomear(daJanela, nome)}
        />
      ) : null}
      {daJanela && janela?.tipo === 'presa'
        ? presa?.(daJanela, {
            fechar: () => setJanela(null),
            copiar: () => void copiar(daJanela),
          })
        : null}
      {copiando ? (
        <TelaCheia
          titulo="Fazendo a cópia"
          cor={t.cor}
          figura={visiveis.find((item) => item.id === copiando)?.figura}
        />
      ) : null}
      {abrindo ? (
        <TelaCheia
          titulo={`Abrindo o ${t.nome}`}
          cor={t.cor}
          figura={visiveis.find((item) => item.id === abrindo)?.figura}
          aoTentar={() => aoAbrir(abrindo)}
          aoVoltar={() => setAbrindo(null)}
        />
      ) : null}
    </div>
  )
}

function JanelaDeOpcoes({
  item,
  extras,
  aoFechar,
  aoMudarNome,
  aoCopiar,
  aoTirar,
  comCaixa,
}: {
  item: ItemDaGaleria
  extras: { antes?: readonly OpcaoDoItem[]; depois?: readonly OpcaoDoItem[] }
  aoFechar: () => void
  aoMudarNome: () => void
  aoCopiar: () => void
  aoTirar: () => void
  comCaixa: boolean
}) {
  const itens: (OpcaoDoItem & { quieto?: boolean })[] = [
    ...(extras.antes ?? []),
    { id: 'nome', icone: Type, cor: 'roxo', titulo: 'Mudar o nome', aoEscolher: aoMudarNome },
    {
      id: 'copia',
      icone: Copy,
      cor: 'verde',
      titulo: 'Fazer uma cópia',
      frase: 'Mude sem medo',
      aoEscolher: aoCopiar,
    },
    ...(extras.depois ?? []),
    {
      id: 'tirar',
      icone: Archive,
      cor: 'cinza',
      titulo: 'Tirar daqui',
      ...(comCaixa ? { frase: 'Dá para trazer de volta' } : {}),
      quieto: true,
      aoEscolher: aoTirar,
    },
  ]
  return (
    <Janela
      titulo={item.nome}
      figura={item.figura}
      aoFechar={aoFechar}
      // O nome é da criança: o Ouvir lê só as opções.
      fala={itens.flatMap((opcao) => [`${opcao.titulo}.`, opcao.frase])}
      largura="g"
    >
      <ul className="xg-opcoes">
        {itens.map((opcao) => (
          <li key={opcao.id}>
            <button
              type="button"
              className="xg-item"
              data-quieto={opcao.quieto || undefined}
              onClick={opcao.aoEscolher}
            >
              <Ladrilho icone={opcao.icone} cor={opcao.cor} />
              <span className="xg-item__texto">
                <span className="sz-display">{opcao.titulo}</span>
                {opcao.frase ? <span className="xg-mudo">{opcao.frase}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Janela>
  )
}

/** A lista ainda vem: o desenho da página, sem texto de espera piscando. */
export function EsperaDaGaleria({ ferramenta }: { ferramenta: FerramentaDoExplorador }) {
  const t = GALERIA_DO_EXPLORADOR[ferramenta]
  return (
    <div className="xg xg-espera" style={corDoExplorador(t.cor)}>
      <p role="status" className="sr-only">
        Abrindo {feminino(ferramenta) ? 'as suas ideias' : `os seus ${t.varios}`}
      </p>
      <div className="xg-topo" aria-hidden>
        <span className="xg-titulo sz-display">{t.titulo}</span>
      </div>
      <span className="xg-vulto xg-vulto--heroi" aria-hidden />
      <div className="xg-grade" data-colunas={3} aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="xg-vulto xg-vulto--cartao" />
        ))}
      </div>
    </div>
  )
}

const feminino = (ferramenta: FerramentaDoExplorador) => ferramenta === 'pensa'
