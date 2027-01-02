'use client'

import { watchCreationGallery } from '@sistemazero/ui/kids/galeria/caixa'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { CopyNotice } from '../creator/copy-notice'
import { EmbeddedAppLoadingBody } from '../creator/embedded-app-loading'
import { ContaSonora, chaveDaConta } from './conta'
import { faixaDaMusica, lerGaleria, trocarMusica } from './galeria'
import { useMarcasDasMusicas } from './marcas'
import { criar } from './motor.js'
import { useControleDeTempo, useSom, VOLUME } from './tempo'

// As aulas usam a Mesa diretamente. Na galeria livre só precisamos dela ao abrir uma música.
const Mesa = lazy(() => import('./mesa').then(({ Mesa }) => ({ default: Mesa })))

const SEM_MUSICAS = { lista: [], versoes: {} }
function inicial(conta, b) {
  if (typeof window === 'undefined') return SEM_MUSICAS
  try {
    return lerGaleria(chaveDaConta(conta, b), b) ?? { lista: [], versoes: {} }
  } catch {
    // A gravação é bloqueada para preservar o original.
    return { lista: [], versoes: {}, bloqueada: true }
  }
}
/** A música `id` no começo da lista: é ela que o editor abre. */
function naFrente(base, id) {
  const musica = base.lista.find((m) => m.id === id)
  return musica ? { ...base, lista: [musica, ...base.lista.filter((m) => m !== musica)] } : base
}

/**
 * A música como a faixa de agora a edita. Ela continua guardada como foi feita, e a faixa nova só vai
 * junto quando a criança mudar algo.
 */
function naFaixa(musica, faixa) {
  const band = faixaDaMusica(musica.band, faixa)
  return musica.band === band ? musica : { ...musica, band }
}

/**
 * O Sonora livre por dentro: guarda as músicas (neste aparelho e na conta), mostra a galeria e abre
 * uma de cada vez na mesa. `Galeria` vem de fora para a aula não carregar "Minhas músicas".
 */
export function Editor({
  faixa,
  conta,
  musica,
  ajuda,
  semVoltar,
  aoAbrirMesa,
  Galeria,
  inicializando = false,
}) {
  const som = useSom()
  const { audio, volume, ajustar } = som
  const [db, guardar] = useState(() => naFrente(inicial(conta, faixa), musica))
  // Sem nenhuma música ainda, e enquanto a galeria está aberta, a mesa não aparece: é só um lugar.
  const [lugar] = useState(() => criar(faixa, ''))
  /** A música nova da Faísca e do Explorador, com o nome dado por nós: só fica se a criança mexer. */
  const [rascunho, rascunhar] = useState(null)
  const guardada = rascunho ?? db.lista[0] ?? lugar
  const p = useMemo(() => naFaixa(guardada, faixa), [guardada, faixa])
  const atual = useRef(p)
  // No link direto, aguarde a conciliação antes de proteger a música como aberta.
  const aguardarRevisao = faixa === 'realizador' && Boolean(musica) && !db.bloqueada
  const [naMesa, irParaMesa] = useState(
    () => !aguardarRevisao && Boolean(musica) && p.id === musica,
  )
  /** Cada visita à mesa começa do zero: a pista, a parte e o Desfazer. */
  const [efeito, selecionarEfeito] = useState(null)
  const [visita, setVisita] = useState(0)

  const [local, setLocal] = useState('guardado')
  const [estadoConta, situacao] = useState('guardando')
  const estado = local === 'falhou' ? local : estadoConta
  const [pronta, setPronta] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [conflito, informarCopia] = useState(null)
  const [ausente, setAusente] = useState(null)
  const sincronizador = useRef(null)
  const editando = useRef(false)
  const falhaLocal = useRef(false)
  const reler = useRef(null)
  // O `?musica=` vale uma vez: se ela não estiver aqui nem na conta, fica a galeria.
  const pedida = useRef(faixa !== 'realizador' && p.id === musica ? undefined : musica)
  // A galeria é imutável. Reabrir a música atual não exige serializar o histórico dela.
  const persistida = useRef(db)

  const [ouvida, setOuvida] = useState(null)
  const previa = useControleDeTempo(audio, ouvida ?? p, false)
  const ouvindo = previa.tocando ? ouvida : null
  function ouvir(obj) {
    if (ouvindo === obj) return previa.parar()
    if (!volume) ajustar(VOLUME)
    setOuvida(obj)
    previa.comecar(0, obj)
  }

  useLayoutEffect(() => {
    aoAbrirMesa(naMesa)
    editando.current = naMesa
    if (!naMesa) reler.current?.()
  }, [naMesa, aoAbrirMesa])

  useLayoutEffect(() => {
    if (persistida.current.bloqueada) return
    function receber(base, duplicada) {
      if (falhaLocal.current) return
      if (duplicada) informarCopia(base.lista.find((m) => m.id === duplicada.nova)?.nome ?? 'cópia')
      const id = atual.current.id
      const mudouId = duplicada?.original === id
      // Não trocar a música aberta por uma atualização de outra aba ou de outra música.
      if (editando.current && !mudouId) return
      const chegou = base.lista.some((m) => m.id === pedida.current)
      const nova = naFrente(base, chegou ? pedida.current : mudouId ? duplicada.nova : id)
      if (chegou && faixa !== 'realizador') {
        pedida.current = undefined
        irParaMesa(true)
      }
      persistida.current = nova
      if (nova.lista[0]) atual.current = naFaixa(nova.lista[0], faixa)
      guardar(nova)
    }
    const sync = new ContaSonora(faixa, conta, receber, situacao, () =>
      editando.current ? atual.current.id : undefined,
    )
    sincronizador.current = sync
    const atualizar = (background = false) => {
      return sync.atualizar(background).then((ok) => {
        if (sincronizador.current !== sync) return
        setPronta(true)
        setFalhou(!ok)
        // A primeira lista pode chegar antes do envio de outro aparelho. Só a
        // primeira leitura abre a mesa. Depois disso, quem decide é a criança.
        // Uma notificação de outra música pode chegar antes da revisão pedida.
        // Se a conta estiver indisponível, a cópia local continua acessível.
        if (
          pedida.current &&
          faixa === 'realizador' &&
          !editando.current &&
          persistida.current.lista.some((m) => m.id === pedida.current)
        ) {
          receber(persistida.current)
          irParaMesa(true)
        } else if (ok && pedida.current) setAusente(pedida.current)
        pedida.current = undefined
      })
    }
    const relerTudo = (background = false) => {
      if (!editando.current) {
        try {
          const dados = sync.ler()
          if (dados) receber(dados)
        } catch {
          situacao('aqui')
        }
      }
      return atualizar(background)
    }
    reler.current = relerTudo
    const reconectar = () => {
      if (editando.current) void atualizar()
    }
    window.addEventListener('online', reconectar)
    void atualizar()
    return () => {
      window.removeEventListener('online', reconectar)
      reler.current = null
      sincronizador.current = null
      sync.fechar()
    }
  }, [faixa, conta])

  useEffect(() => {
    if (naMesa || !pronta || db.bloqueada) return
    return watchCreationGallery(async () => {
      if (!editando.current) await reler.current?.(true)
    })
  }, [naMesa, pronta, db.bloqueada])

  const gravar = useCallback((base) => {
    if (base.bloqueada) return false
    if (persistida.current === base) return true
    try {
      if (!sincronizador.current) return false
      sincronizador.current.guardar(base, persistida.current)
      persistida.current = base
      return true
    } catch {
      return false
    }
  }, [])
  useLayoutEffect(() => {
    falhaLocal.current = !db.bloqueada && !gravar(db)
    setLocal(falhaLocal.current ? 'falhou' : 'guardado')
  }, [db, gravar])
  useEffect(() => {
    if (local !== 'falhou') return
    const avisar = (e) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [local])

  const marcas = useMarcasDasMusicas(conta, pronta && !falhou, {
    musicas: () => db.lista,
    atualizar: () => sincronizador.current.atualizar(),
    confirmada: (id, nome) => sincronizador.current.nomeConfirmado(id, nome),
    apagar: (id) => sincronizador.current.apagar(id),
    renomear: (id, nome) => sincronizador.current.renomearPelaFamilia(id, nome),
  })

  function entrar(base, nova = null, uid = null) {
    pedida.current = undefined
    setAusente(null)
    selecionarEfeito(uid)
    informarCopia(null)
    previa.parar()
    rascunhar(nova)
    guardar(base)
    atual.current = naFaixa(nova ?? base.lista[0], faixa)
    setVisita((n) => n + 1)
    irParaMesa(true)
  }
  function tentar() {
    if (!gravar(db)) return false
    falhaLocal.current = false
    setLocal('guardado')
    return true
  }
  function sair() {
    // Sem lugar para guardar, a música continua aberta, com o aviso embaixo da barra.
    if (falhaLocal.current && !tentar()) return
    previa.parar()
    rascunhar(null)
    irParaMesa(false)
  }

  if (!naMesa)
    return (
      <Galeria
        faixa={faixa}
        db={inicializando ? SEM_MUSICAS : db}
        pronta={pronta}
        aguardandoMusica={Boolean(pedida.current)}
        falhou={falhou}
        situacao={!inicializando && db.bloqueada ? 'aqui' : estado}
        conflito={!!conflito}
        sumiu={ausente ? { id: ausente, aoEsquecer: () => setAusente(null) } : null}
        semVoltar={semVoltar}
        marcas={marcas}
        ouvida={ouvindo}
        aoOuvir={ouvir}
        aoTentar={() => reler.current?.()}
        aoAbrir={(id) => entrar(naFrente(db, id))}
        aoCriar={(nova, comNome) =>
          comNome ? entrar({ ...db, lista: [nova, ...db.lista] }) : entrar(db, nova)
        }
        aoRenomear={(id, nome) => sincronizador.current.renomear(id, nome)}
        aoCopiar={(id, nome) => sincronizador.current.copiar(id, nome)}
        aoApagar={(id) => sincronizador.current.apagar(id)}
      />
    )
  return (
    <>
      {conflito && <CopyNotice tool="sonora" name={conflito} close={() => informarCopia(null)} />}
      <Suspense
        fallback={<EmbeddedAppLoadingBody label="Carregando o Sonora…" ferramenta="sonora" />}
      >
        <Mesa
          key={`${visita}:${p.id}`}
          {...som}
          p={p}
          atual={atual}
          faixa={faixa}
          bloqueado={false}
          aoMudar={(obj) => {
            atual.current = obj
            rascunhar(null)
            guardar((antes) => trocarMusica(antes, obj))
          }}
          livre={{
            chave: chaveDaConta(conta, faixa),
            familia: conta.audience === 'adult',
            musicas: db.lista.map((m) => naFaixa(m, faixa)).filter((m) => m.band === faixa),
            efeito,
            abrirMusica: (obj, uid) => {
              if (falhaLocal.current && !tentar()) return false
              entrar(trocarMusica(db, obj), null, uid)
              return true
            },
            ajuda,
            estado,
            sair,
            tentar,
            ouvir,
            ouvindo,
            pararDeOuvir: () => previa.parar(),
            versoes: db.versoes[p.id] ?? [],
            nomesEmUso: db.lista.map((m) => m.nome),
            guardarVersao: () => {
              const base = trocarMusica(db, p)
              const proxima = {
                ...base,
                versoes: {
                  ...base.versoes,
                  [p.id]: [{ data: Date.now(), p }, ...(base.versoes[p.id] ?? [])].slice(0, 12),
                },
              }
              if (!gravar(proxima)) return false
              guardar(proxima)
              return true
            },
          }}
        />
      </Suspense>
    </>
  )
}
