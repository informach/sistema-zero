import { SONORA } from '@sistemazero/core/activity-games/sonora'
import {
  Abas,
  ApoiosDaGaleriaContexto,
  BarraDaFerramenta,
  Botao,
  BotaoDeDesenho,
  desde,
  LARGURA_DO_CELULAR,
  LugarDoFim,
  useLargura,
} from '@sistemazero/ui/kids'
import { Dizer, JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import {
  CircleHelp,
  Download,
  Headphones,
  History,
  Minus,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat2,
  Shuffle,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useContext, useEffect, useRef, useState } from 'react'
import { Capa } from './capa-guardada'
import { estaSoAqui, temSom } from './galeria'
import {
  ComoUsar,
  JanelaDeBaixar,
  JanelaDeVersoes,
  MusicaPronta,
  PedirUmAdulto,
  TirarParte,
} from './janelas'
import { CenaDoZappy, DicaDoZappy, dicaDoCanal, Partes, Sons } from './lateral'
import {
  canais,
  copiarPista,
  duracao,
  efeitos,
  emPistas,
  mudarDuracao,
  novoCompasso,
  preparar,
  segundos,
  tempos,
  tipos,
  wav,
} from './motor.js'
import {
  Brinquedo,
  Detalhe,
  Grade,
  ICONES,
  iconeDoSom,
  Mixagem,
  sonsDoCanal,
  TECLAS,
  Trilho,
} from './pistas'
import { Ponte } from './ponte'
import { useControleDeTempo, VOLUME } from './tempo'

/** Abaixo disto, dezesseis passos não cabem com casas do tamanho do dedo: vão de oito em oito. */
const OITO_PASSOS = 820
/** Abaixo disto, os sons ficam em cima do trabalho, e não ao lado (os 62.5rem do `editor.css`). */
const AO_LADO = 1000
const MIN_BPM = 48
const MAX_BPM = 200
const NAO_GUARDOU = ['A música não foi guardada.', 'Não feche esta tela. Tente de novo.']
const entre = (v, a, b) => Math.max(a, Math.min(b, v))

function baixarArquivo(p, n, pista) {
  const bytes = wav(p, n === undefined ? null : [2, n], false, pista)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${(n === undefined ? p.nome + (pista === undefined ? '' : ` - ${canais[pista]}`) : efeitos[n]).replace(/[\\/:*?"<>|]/g, '-')}.wav`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

/** Uma escolha entre poucas, em linha: o andamento e a metade da grade que aparece no celular. */
function EmLinha({ nome, opcoes, escolhida, aoEscolher }) {
  return (
    <fieldset className="kz-abas kz-abas--naturais" aria-label={nome}>
      {opcoes.map(([valor, texto]) => (
        <button
          type="button"
          key={valor}
          aria-pressed={valor === escolhida}
          onClick={() => aoEscolher(valor)}
        >
          {texto}
        </button>
      ))}
    </fieldset>
  )
}

function Volume({ volume, ajustar }) {
  const antes = useRef(VOLUME)
  return (
    <div className="son-volume">
      <BotaoDeDesenho
        icone={volume ? Volume2 : VolumeX}
        rotulo={volume ? 'Tirar o som' : 'Ligar o som'}
        onClick={() => {
          if (volume) antes.current = volume
          ajustar(volume ? 0 : antes.current)
        }}
      />
      <Trilho
        rotulo="Volume"
        valor={Math.round(volume * 100)}
        diz={`${Math.round(volume * 100)}%`}
        onMudar={(v) => ajustar(v / 100)}
      />
    </div>
  )
}

function Andamento({ p, editar }) {
  if (SONORA[p.band].sequencia)
    return (
      <EmLinha
        nome="Velocidade"
        opcoes={['Devagar', 'Normal', 'Rápido'].map((nome, i) => [tempos[i], nome])}
        escolhida={p.bpm}
        aoEscolher={(bpm) => editar((q) => (q.bpm = bpm))}
      />
    )
  const mudar = (bpm) => editar((q) => (q.bpm = entre(bpm, MIN_BPM, MAX_BPM)))
  return (
    <div className="son-andamento">
      <span className="kz-apoio">Andamento</span>
      <BotaoDeDesenho
        icone={Minus}
        rotulo="Mais devagar"
        disabled={p.bpm <= MIN_BPM}
        onClick={() => mudar(p.bpm - 4)}
      />
      <label>
        <input
          type="number"
          aria-label="Batidas por minuto"
          min={MIN_BPM}
          max={MAX_BPM}
          key={p.bpm}
          defaultValue={p.bpm}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.target.blur()
          }}
          onBlur={(e) => {
            const novo = entre(Math.round(+e.target.value || p.bpm), MIN_BPM, MAX_BPM)
            e.target.value = novo
            mudar(novo)
          }}
        />
        <span className="kz-apoio">BPM</span>
      </label>
      <BotaoDeDesenho
        icone={Plus}
        rotulo="Mais rápido"
        disabled={p.bpm >= MAX_BPM}
        onClick={() => mudar(p.bpm + 4)}
      />
    </div>
  )
}

/** Uma ideia para começar, na pista aberta. */
function surpresa(q, canal, parte) {
  const rand = (n) => Math.floor(Math.random() * n)
  const { sequencia } = SONORA[q.band]
  const b = sequencia ? preparar(q) : q.partes[parte]
  copiarPista(novoCompasso(), b, canal)
  if (sequencia) {
    b[tipos[canal]] = Array.from({ length: sequencia }, (_, t) => 8 * t + rand(canal ? 6 : 8))
    if (!canal) b.duracoes = b.mel.map((x) => [0, x, 1])
    return
  }
  const base = [0, 2, 3, 4, 5, 7]
  q.partes[parte][tipos[canal]] = Array.from({ length: 16 }, (_, i) => {
    const k = i * 8
    if (canal === 1) return i % 4 === 0 ? [k + (i % 8 === 0 ? 0 : 1), k + 2] : [k + 2 + rand(4)]
    if (canal === 2) return i % 4 === 2 ? [k + rand(6)] : []
    if (canal === 3) return i % 2 === 0 ? [k + base[rand(5)]] : []
    return i === 0 || i === 15 ? [k] : [k + base[rand(6)]]
  }).flat()
}

/**
 * Uma música aberta: a barra, os sons à esquerda, o trabalho no meio e tocar embaixo. Vale na galeria
 * livre e dentro da aula (`livre` é `null`), nas sete faixas. Quem guarda é quem chama: `aoMudar`
 * recebe a música inteira e `atual` traz a de agora, mesmo entre dois toques seguidos.
 */
import { Estudio } from './avancado'

export function Mesa(props) {
  return SONORA[props.p.band].partes > 1 ? <Estudio {...props} /> : <MesaInicial {...props} />
}

function MesaInicial({ p, atual, faixa, audio, volume, ajustar, bloqueado, aoMudar, livre }) {
  const [caixa, largura] = useLargura()
  const apoios = useContext(ApoiosDaGaleriaContexto)
  const [canal, escolher] = useState(0)
  const [escolha, selecionar] = useState(null)
  const [solo, setSolo] = useState(-1)
  const [fx, setFx] = useState(0)
  const [aberta, setParte] = useState(0)
  const [pagina, pag] = useState(0)
  const [repetir, loop] = useState(false)
  const [janela, abrir] = useState('')
  const [recado, avisar] = useState('')
  const sumir = useRef(undefined)
  const passado = useRef([])
  const futuro = useRef([])
  const { sequencia, partes, baixo, mixagem } = SONORA[p.band]
  const parte = Math.min(aberta, p.partes.length - 1)
  const celular = largura < LARGURA_DO_CELULAR
  const compacto = largura < OITO_PASSOS
  const jovem = desde(faixa, 'construtor')
  const ativo = temSom(p)
  const tocandoParte = useRef(0)
  const play = useControleDeTempo(audio, solo < 0 ? p : { ...p, solo }, repetir, (i) => {
    if (sequencia) {
      pag(i)
      return
    }
    if (Math.floor(i / 16) !== tocandoParte.current) selecionar(null)
    tocandoParte.current = Math.floor(i / 16)
    setParte(Math.floor(i / 16))
    pag(Math.floor((i % 16) / 8))
  })
  useEffect(() => () => clearTimeout(sumir.current), [])

  function contar(frase) {
    avisar(frase)
    clearTimeout(sumir.current)
    sumir.current = setTimeout(() => avisar(''), 3500)
  }
  function mostrar(nome) {
    comparar(null)
    play.parar()
    avisar('')
    abrir(nome)
  }
  function fechar() {
    livre?.pararDeOuvir()
    abrir('')
  }
  function projetar(obj) {
    if (!bloqueado) aoMudar(obj)
  }
  function editar(fn, junto = false) {
    const antes = atual.current
    const q = structuredClone(antes)
    fn(q)
    if (JSON.stringify(antes) === JSON.stringify(q)) return
    if (!junto) passado.current = [...passado.current.slice(-64), antes]
    futuro.current = []
    projetar(q)
  }
  function voltar(refazer = false) {
    const [de, para] = refazer
      ? [futuro.current, passado.current]
      : [passado.current, futuro.current]
    if (!de.length) return
    play.parar()
    selecionar(null)
    para.push(atual.current)
    projetar({ ...de.pop(), id: atual.current.id, band: atual.current.band })
  }
  const ouvir = (c, n) => audio.nota(atual.current, c, n)
  const b = sequencia ? emPistas(p) : p.partes[parte]
  const livres = sequencia
    ? Array.from({ length: sequencia }, (_, t) => t).filter(
        (t) => !b[tipos[canal]].some((x) => x >> 3 === t),
      )
    : []
  const alvo = escolha ?? livres[0]
  const casa =
    escolha === null || canal === 4
      ? undefined
      : sequencia
        ? b[tipos[canal]].find((x) => x >> 3 === escolha)
        : b[tipos[canal]].find((x) => x === escolha)
  function trocar(c) {
    selecionar(null)
    escolher(c)
    if (!mixagem) setSolo(-1)
    if (sequencia) {
      play.parar()
      pag(0)
    }
  }
  function visitar(c, t) {
    play.parar()
    if (c !== canal) trocar(c)
    const soltar = c === canal && t === escolha
    selecionar(soltar ? null : t)
    const x = b[tipos[c]].find((y) => y >> 3 === t)
    if (!soltar && x !== undefined) audio.nota(p, c, x % 8, undefined, segundos(p, b, c, x))
    if (!soltar && largura < AO_LADO)
      requestAnimationFrame(() => {
        const palco = caixa.current?.querySelector('.son-barras')
        if (palco && palco.getBoundingClientRect().top < 0) palco.scrollIntoView({ block: 'start' })
      })
    pag(t)
  }
  const [teste, comparar] = useState(null)
  const [flash, acender] = useState(null)
  const instante = useRef()
  // biome-ignore lint/correctness/useExhaustiveDependencies: ao trocar de casa, música ou canal, descartar a prévia.
  useEffect(() => {
    comparar(null)
  }, [p, escolha, canal])
  useEffect(() => () => clearTimeout(instante.current), [])
  function destacar(n) {
    acender(n)
    clearTimeout(instante.current)
    instante.current = setTimeout(() => acender(null), 900)
  }
  function compararTrecho(obj) {
    play.parar()
    const ctx = audio.iniciar(),
      inicio = Math.max(0, alvo - 1)
    audio.mix(obj)
    const a = emPistas(obj)
    for (let i = 0; i < 3; i++)
      for (const x of a[tipos[i]]) {
        const t = x >> 3
        if (t >= inicio && t <= alvo + 1)
          audio.nota(
            obj,
            i,
            x % 8,
            ctx.currentTime + 0.05 + ((t - inicio) * 60) / p.bpm,
            segundos(obj, a, i, x),
          )
      }
  }
  function adicionar(c, n, confirmado = false) {
    play.parar()
    if (alvo === undefined) {
      ouvir(c, n)
      contar('Escolha uma casa para trocar o som.')
      return
    }
    const x = alvo * 8 + n
    const d = casa === undefined ? 1 : duracao(b, c, casa)
    const inserir = (q) => {
      const parte = preparar(q)
      const k = tipos[c]
      parte[k] = parte[k].filter((y) => y >> 3 !== alvo)
      parte[k].push(x)
      if (c === 0) {
        if (casa !== undefined) mudarDuracao(parte, c, casa)
        mudarDuracao(parte, c, x, d)
      }
    }
    if (p.band === 'explorador' && !confirmado && casa !== undefined && casa !== x) {
      const q = structuredClone(p)
      inserir(q)
      comparar({ n, q })
      destacar(n)
      compararTrecho(q)
      return
    }
    comparar(null)
    editar((q) => {
      inserir(q)
      audio.nota(q, c, n, undefined, segundos(q, q.partes[0], c, x))
    })
    if (faixa === 'faisca' && casa !== undefined && casa !== x)
      contar('Para voltar ao som de antes, toque em Desfazer.')
    destacar(n)
    pag(escolha ?? livres[1] ?? alvo)
  }
  function limpar() {
    play.parar()
    if (!b[tipos[canal]].length) return
    selecionar(null)
    pag(0)
    setSolo(-1)
    editar((q) => copiarPista(novoCompasso(), sequencia ? preparar(q) : q.partes[parte], canal))
    contar('Pista limpa. Para trazer de volta, toque em Desfazer.')
  }
  function ajustarNota(d) {
    play.parar()
    editar((q) => {
      const compasso = sequencia ? preparar(q) : q.partes[parte]
      mudarDuracao(compasso, canal, casa, d)
      if (!d) {
        const k = tipos[canal]
        compasso[k] = compasso[k].filter((x) => x !== casa)
      } else audio.nota(q, canal, casa % 8, undefined, segundos(q, compasso, canal, casa))
    })
    if (!d && !sequencia) selecionar(null)
  }
  const [demo, destacarPasso] = useState(null)
  const detalhe =
    teste && casa !== undefined ? (
      <section className="kz-carta son-cartao comparar" aria-label="Comparar sons">
        <h2 className="kz-nome">Casa {alvo + 1} · Qual fica?</h2>
        <Botao icone={Play} papel="outro" onClick={() => compararTrecho(p)}>
          Antes · {sonsDoCanal(canal)[casa % 8]}
        </Botao>
        <Botao icone={Play} papel="outro" onClick={() => compararTrecho(teste.q)}>
          Depois · {sonsDoCanal(canal)[teste.n]}
        </Botao>
        <Botao
          icone={iconeDoSom(canal, teste.n)}
          papel="seguir"
          onClick={() => adicionar(canal, teste.n, true)}
        >
          Usar {sonsDoCanal(canal)[teste.n]}
          {canal === 0 && teste.n === 7 ? ' agudo' : ''}
        </Botao>
        <Botao
          papel="outro"
          onClick={() => {
            play.parar()
            comparar(null)
          }}
        >
          Voltar
        </Botao>
      </section>
    ) : casa === undefined ? null : (
      <Detalhe
        {...{ p, canal, b, casa, ajustarNota }}
        ouvir={() => audio.nota(p, canal, casa % 8, undefined, segundos(p, b, canal, casa))}
      />
    )
  function baixar(n, pista) {
    try {
      baixarArquivo(p, n, pista)
      contar(
        pista !== undefined
          ? 'Pista baixada.'
          : n === undefined
            ? 'A música foi baixada.'
            : `O efeito ${efeitos[n]} foi baixado.`,
      )
    } catch (erro) {
      contar(erro.message)
    }
  }
  function tocar() {
    if (!ativo) return contar('Escolha um som para começar.')
    if (!volume && !play.tocando)
      contar(
        celular && livre
          ? 'O som está desligado. Ligue em Mais opções.'
          : 'O som está desligado. Toque no alto-falante para ligar.',
      )
    play.alternar()
  }
  function irParte(i) {
    play.parar()
    selecionar(null)
    tocandoParte.current = i
    setParte(i)
    pag(0)
  }
  function duplicar(copiar) {
    if (p.partes.length >= partes) return
    editar((q) => q.partes.push(copiar ? structuredClone(q.partes[parte]) : novoCompasso()))
    irParte(p.partes.length)
  }
  // Até o Explorador, antes do arquivo vem a pergunta para o adulto.
  const pedirParaBaixar = () => mostrar(jovem ? 'baixar' : 'adulto')

  useEffect(() => {
    const tecla = (e) => {
      if (
        bloqueado ||
        document.querySelector('dialog[open]') ||
        janela ||
        e.repeat ||
        !caixa.current?.contains(e.target) ||
        e.target.closest('input,textarea,select,dialog,[contenteditable]')
      )
        return
      if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyZ' || e.code === 'KeyY') {
          e.preventDefault()
          voltar(e.shiftKey || e.code === 'KeyY')
        }
        return
      }
      if (e.altKey) return
      if (e.code === 'Space' && !e.target.closest('button,a')) {
        e.preventDefault()
        tocar()
        return
      }
      if (e.code === 'Escape') return play.parar()
      const n = TECLAS.indexOf(e.key.toLowerCase())
      if (n < 0 || canal === 4 || ((canal === 1 || canal === 2) && n >= 6)) return
      if (sequencia) adicionar(canal, n)
      else {
        if (canal === 2) setFx(n)
        ouvir(canal, n)
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  const desfazer = { pode: passado.current.length > 0, onClick: () => voltar() }
  const refazer = { pode: futuro.current.length > 0, onClick: () => voltar(true) }
  const pistas = sequencia ? [0, 1, 2] : baixo ? [0, 1, 3, 2, 4] : [0, 1, 2, 4]
  const resumo = mixagem ? 'Mixagem' : partes === 1 ? 'Juntar' : 'Arranjo'
  const dica =
    canal === 4 && !mixagem
      ? 'Use o fone para ouvir só uma pista. Toque em uma parte para editar.'
      : sequencia && canal === 2
        ? faixa === 'faisca'
          ? casa !== undefined
            ? 'Escolha outro som no palco para trocar.'
            : 'Ouça no alto-falante. Toque no palco para pôr o som!'
          : 'Escolha uma casa com som e toque em outro no palco para comparar.'
        : dicaDoCanal(sequencia > 0, canal)
  const janelas = {
    ajuda: () => <ComoUsar p={p} dica={dica} completa aoFechar={fechar} />,
    dica: () => <ComoUsar p={p} dica={dica} completa={false} aoFechar={fechar} />,
    adulto: () => (
      <PedirUmAdulto
        faixa={faixa}
        aoFechar={fechar}
        aoBaixar={() => {
          abrir('baixar')
        }}
      />
    ),
    baixar: () => (
      <JanelaDeBaixar
        p={p}
        faixa={faixa}
        temSom={ativo}
        fx={fx}
        recado={recado}
        aoEscolher={(n) => {
          setFx(n)
          ouvir(2, n)
        }}
        aoBaixar={baixar}
        aoFechar={fechar}
      />
    ),
    parte: () => (
      <TirarParte
        parte={parte}
        aoFechar={fechar}
        aoTirar={() => {
          editar((q) => q.partes.splice(parte, 1))
          irParte(0)
          fechar()
        }}
      />
    ),
    fim: () => (
      <MusicaPronta
        p={p}
        faixa={faixa}
        estado={livre.estado}
        ouvindo={livre.ouvindo}
        aoOuvir={livre.ouvir}
        aoBaixar={() => {
          livre.pararDeOuvir()
          pedirParaBaixar()
        }}
        aoFechar={fechar}
        aoSair={livre.sair}
        tentar={livre.tentar}
      />
    ),
    versoes: () => (
      <JanelaDeVersoes
        versoes={livre.versoes}
        ouvindo={livre.ouvindo}
        aoOuvir={livre.ouvir}
        recado={recado}
        aoGuardar={() =>
          contar(
            livre.guardarVersao()
              ? 'Versão guardada.'
              : 'Esta versão não foi guardada. Tente de novo.',
          )
        }
        aoVoltar={(antiga) => {
          editar((q) => Object.assign(q, structuredClone(antiga), { nome: q.nome }))
          irParte(0)
          fechar()
          contar('Pronto. Esta é a versão que você escolheu.')
        }}
        aoFechar={fechar}
      />
    ),
    nome: () => (
      <JanelaDoNome
        ferramenta="sonora"
        comSugestoes={!jovem}
        titulo="Mudar o nome"
        rotulo={jovem ? 'Nome da música' : undefined}
        figura={<Capa musica={p} />}
        tema="musica"
        atual={p.nome}
        usados={livre.nomesEmUso}
        botao="Guardar"
        onFechar={fechar}
        onGuardar={(nome) => {
          editar((q) => (q.nome = nome))
          fechar()
        }}
      />
    ),
  }

  return (
    <div
      ref={caixa}
      tabIndex={-1}
      className="sonora"
      data-band={faixa}
      data-na-aula={livre ? undefined : ''}
      data-sequencia={sequencia ? '' : undefined}
    >
      {livre ? (
        <BarraDaFerramenta
          faixa={faixa}
          voltar={{
            rotulo: 'Voltar para Minhas músicas',
            onClick: () => {
              play.parar()
              livre.sair()
            },
          }}
          miniatura={<Capa musica={p} />}
          nome={p.nome}
          onMudarNome={faixa === 'faisca' ? undefined : () => mostrar('nome')}
          estado={estaSoAqui(livre.estado) ? 'guardado' : livre.estado}
          conta={
            estaSoAqui(livre.estado)
              ? {
                  tone: 'warn',
                  icon: 'cloud',
                  label: 'Neste computador',
                  text: 'Guardado só neste computador',
                }
              : null
          }
          acoes={[
            ...(jovem
              ? [
                  {
                    id: 'versoes',
                    nome: 'Versões',
                    icone: History,
                    onClick: () => mostrar('versoes'),
                  },
                  { id: 'baixar', nome: 'Baixar', icone: Download, onClick: pedirParaBaixar },
                ]
              : []),
            ...(livre.ajuda
              ? []
              : [
                  {
                    id: 'ajuda',
                    nome: 'Como usar',
                    icone: CircleHelp,
                    onClick: () => mostrar('ajuda'),
                  },
                ]),
          ]}
          mais={
            celular
              ? [
                  {
                    id: 'volume',
                    nome: volume ? 'Tirar o som' : 'Ligar o som',
                    icone: volume ? VolumeX : Volume2,
                    onClick: () => ajustar(volume ? 0 : VOLUME),
                  },
                ]
              : []
          }
          apoios={apoios}
          ajuda={livre.ajuda}
          desfazer={desfazer}
          refazer={refazer}
          fim={{
            rotulo: 'Pronto!',
            onClick: () =>
              ativo ? mostrar('fim') : contar('Ponha pelo menos um som na sua música.'),
          }}
          naoGuardou={{
            frases: NAO_GUARDOU,
            ouvir: <Dizer frases={NAO_GUARDOU} />,
            tentar: livre.tentar,
          }}
        />
      ) : (
        <div className="son-da-aula">
          <BotaoDeDesenho
            icone={Undo2}
            rotulo="Desfazer"
            disabled={!desfazer.pode}
            onClick={desfazer.onClick}
          />
          <BotaoDeDesenho
            icone={Redo2}
            rotulo="Refazer"
            disabled={!refazer.pode}
            onClick={refazer.onClick}
          />
          <BotaoDeDesenho icone={Download} rotulo="Baixar" onClick={pedirParaBaixar} />
          <BotaoDeDesenho icone={CircleHelp} rotulo="Ajuda" onClick={() => mostrar('ajuda')} />
        </div>
      )}
      <div className="son-mesa">
        <div className="son-lado">
          <Sons
            {...{ p, faixa, canal, editar, ouvir, fx, audio, resumo, flash, destacar }}
            baixarEfeito={() => baixar(fx)}
          />
          {largura >= AO_LADO && detalhe}
          {sequencia ? (
            !detalhe && <DicaDoZappy emCima={largura >= AO_LADO}>{dica}</DicaDoZappy>
          ) : partes > 1 ? (
            <Partes
              {...{ p, parte, irParte, duplicar, canal, editar }}
              remover={() => mostrar('parte')}
            />
          ) : (
            !detalhe && <CenaDoZappy tocando={play.tocando} aoAbrir={() => mostrar('dica')} />
          )}
        </div>
        <section className="kz-carta son-trabalho" aria-label="Sua música">
          <div className="son-topo">
            <Abas
              rotulo="Pistas"
              className="son-pistas"
              abas={pistas.map((i) => ({
                id: String(i),
                nome: canais[i] ?? resumo,
                icone: ICONES[i],
              }))}
              aberta={String(canal)}
              onAbrir={(id) => trocar(Number(id))}
            />
            {canal === 4 ? null : (
              <div className="son-acoes">
                {sequencia > 0 && (
                  <BotaoDeDesenho
                    icone={Headphones}
                    rotulo={`Ouvir só ${canais[canal]}`}
                    aria-pressed={solo === canal}
                    onClick={() => setSolo(solo === canal ? -1 : canal)}
                  />
                )}
                {compacto && !sequencia ? (
                  <EmLinha
                    nome="Passos"
                    opcoes={[
                      [0, '1 a 8'],
                      [1, '9 a 16'],
                    ]}
                    escolhida={pagina}
                    aoEscolher={pag}
                  />
                ) : null}
                {celular && !sequencia ? (
                  <BotaoDeDesenho
                    icone={Shuffle}
                    rotulo="Surpresa"
                    onClick={() => {
                      play.parar()
                      selecionar(null)
                      pag(0)
                      editar((q) => surpresa(q, canal, parte))
                    }}
                  />
                ) : (
                  <Botao
                    papel="outro"
                    icone={Shuffle}
                    onClick={() => {
                      play.parar()
                      selecionar(null)
                      pag(0)
                      editar((q) => surpresa(q, canal, parte))
                    }}
                  >
                    Surpresa
                  </Botao>
                )}
                <BotaoDeDesenho icone={Trash2} rotulo="Limpar esta pista" onClick={limpar} />
              </div>
            )}
          </div>
          {sequencia ? (
            <Brinquedo
              {...{
                p,
                canal,
                play,
                adicionar,
                b,
                visitar,
                flash,
                alvo,
                escolha,

                pagina,
                pag,
                trocar,
                detalhe: largura < AO_LADO && detalhe,
              }}
            />
          ) : canal === 4 ? (
            <Mixagem
              {...{ p, editar, parte, solo, setSolo, play }}
              ir={(c, i) => {
                trocar(c)
                irParte(i)
              }}
            />
          ) : (
            <>
              <Ponte
                chave={livre?.chave}
                {...{ p, audio, play, compacto, pag, canal }}
                destacar={destacarPasso}
              />
              <Grade
                demo={demo}
                {...{
                  p,
                  canal,
                  parte,
                  play,
                  editar,
                  ouvir,
                  fx,
                  pagina,
                  compacto,
                  casa,
                  escolher: selecionar,
                }}
                selecionar={setFx}
              />
            </>
          )}
          {!sequencia && largura < AO_LADO && detalhe}
          <div className="son-transporte">
            <div className="son-tocar">
              <Botao
                papel="seguir"
                grande={sequencia > 0}
                icone={play.tocando ? Pause : Play}
                onClick={tocar}
              >
                {play.tocando ? 'Pausar' : 'Tocar'}
              </Botao>
              <BotaoDeDesenho icone={Square} rotulo="Parar" onClick={() => play.parar()} />
              <BotaoDeDesenho
                icone={Repeat2}
                rotulo="Repetir"
                aria-pressed={repetir}
                onClick={() => loop(!repetir)}
              />
            </div>
            {celular && livre ? null : <Volume volume={volume} ajustar={ajustar} />}
            <Andamento p={p} editar={editar} />
          </div>
        </section>
      </div>
      {livre ? <LugarDoFim /> : null}
      {janelas[janela]?.() ?? null}
      <div className="son-recado" role="status">
        {recado && !janela ? <p>{recado}</p> : null}
      </div>
    </div>
  )
}
