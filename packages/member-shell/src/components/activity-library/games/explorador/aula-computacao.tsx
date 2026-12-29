'use client'
import { rotaComputacao as rota } from '@sistemazero/core/activity-games'
import { Check, ChevronRight, CircleHelp, LockKeyhole, Play, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { MaoDaDemonstracao } from '../mao-da-demonstracao'
import { Arte, type Figura, nome } from './computacao-figuras'
import type { ExploradorGameProps } from './tipos'
import { useMoverFicha } from './use-mover-ficha'

type Props = ExploradorGameProps<'aula_computacao'>
type Cena = Props['config']['cena']
const pecas: Record<Cena, readonly Figura[]> = {
  jardim: ['abelha', 'flor'],
  noite: ['lua', 'estrela'],
  bichos: ['peixe', 'arvore'],
  voo: ['abelha', 'peixe'],
  semente: ['flor', 'semente', 'agua'],
  suco: ['espremer', 'suco', 'laranja'],
  abelha: ['direita', 'cima'],
  borboleta: ['esquerda', 'cima'],
  pedra: ['direita', 'cima'],
  desvio: ['esquerda', 'cima'],
  chuva: ['chapeu', 'guarda'],
  sol: ['grama', 'casa'],
  luz: ['ligar', 'lua'],
  vento: ['mais', 'ligar'],
  cartao: ['flor', 'abelha'],
  selo: ['lua', 'estrela'],
  foto: ['perguntar', 'enviar'],
  aviso: ['foto', 'adulto'],
}
function FiguraNaCena({ f }: { f: Figura }) {
  return (
    <span className="pc-fig" role="img" aria-label={nome(f)}>
      <Arte f={f} />
    </span>
  )
}

function Jardim({ c, passos, n }: { c: Cena; passos: readonly number[]; n: number }) {
  const { volta, meta, pedra, pos, trilha, parou } = rota(c, passos, n)
  const bicho = volta ? 'borboleta' : 'abelha'
  return (
    <div
      className="pc-mapa"
      role="img"
      aria-label={
        nome(bicho) +
        ' na casa ' +
        (pos + 1) +
        '. Flor na casa ' +
        (meta + 1) +
        (pedra >= 0 ? '. Pedra na casa ' + (pedra + 1) : '') +
        (parou ? '. Caminho interrompido.' : '')
      }
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} data-rastro={trilha.includes(i)}>
          {i === meta ? (
            <Arte f="flor" />
          ) : i === pedra ? (
            <Arte f="pedra" />
          ) : trilha.includes(i) ? (
            <i />
          ) : null}
        </div>
      ))}
      <span
        data-parou={parou}
        data-pos={pos}
        style={{ left: ((pos % 3) * 100) / 3 + '%', top: pos > 2 ? '50%' : '0%' }}
      >
        <Arte f={bicho} />
        {parou && <b>!</b>}
      </span>
    </div>
  )
}
function Dupla({ config, play, disabled, marks, onDecide, onPlay }: Props) {
  const c = config.cena
  const fim = marks.has('concluida')
  const segunda = marks.has('etapa-2')
  const anteriorConfirmada = useRef(segunda)
  useEffect(() => {
    if (!disabled) anteriorConfirmada.current = segunda
  }, [disabled, segunda])
  const depois = fim || segunda || (disabled && anteriorConfirmada.current)
  const tela = c === 'cartao' || c === 'selo'
  const mudou = depois && !fim
  const ligou = c === 'luz' || c === 'vento'
  const chove = c === 'chuva' ? !depois : depois
  const botoes: readonly Figura[] =
    depois && c === 'foto'
      ? ['enviar', 'guardar']
      : depois && c === 'aviso'
        ? ['longe', 'esticar']
        : depois && c === 'selo'
          ? ['estrela', 'lua']
          : pecas[c]
  const primeira = pecas[c][play.passos[0] ?? -1] ?? pecas[c][0]!
  const ultima = botoes[play.passos[1] ?? -1] ?? botoes[0]!
  const falhou = marks.has('ajustar')
  const alvo = useRef<HTMLDivElement>(null)
  const anterior = useRef(depois)
  useEffect(() => {
    if (disabled || anterior.current === depois) return
    anterior.current = depois
    alvo.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }, [depois, disabled])
  return (
    <div className="pc-dupla" data-cena={c} data-depois={depois}>
      <div className="pc-cenario" data-cena={c} data-acesa={c === 'luz' && mudou} data-fim={fim}>
        {ligou ? (
          <div className="pc-aparelho" data-girando={c === 'vento' && depois}>
            {c === 'luz' ? (
              <FiguraNaCena f="lampada" />
            ) : (
              <span className="pc-ventilador">
                <FiguraNaCena f="vento" />
              </span>
            )}
            {c === 'vento' && depois && (
              <b role="img" aria-label={fim ? 'Vento forte' : 'Vento fraco'}>
                {fim ? '≋ ≋ ≋' : '≋'}
              </b>
            )}
          </div>
        ) : tela ? (
          <div className="pc-album">
            <FiguraNaCena f={c === 'selo' ? 'caixa' : 'album'} />
            {depois && primeira && (
              <span className="pc-guardada">
                <FiguraNaCena f={primeira} />
              </span>
            )}
            {fim && <Check />}
          </div>
        ) : (
          <>
            <img
              src={
                c === 'sol' || c === 'foto'
                  ? '/ilustra/dede-flat.webp'
                  : '/ilustra/debinha-flat.webp'
              }
              alt={c === 'sol' || c === 'foto' ? 'Dedé' : 'Debinha'}
              draggable={false}
            />
            {c === 'chuva' || c === 'sol' ? (
              <>
                <div className="pc-ceu" key={String(chove)}>
                  <FiguraNaCena f={chove ? 'chuva' : 'sol'} />
                </div>
                {depois && (
                  <div className="pc-objeto">
                    <FiguraNaCena f={fim ? ultima : primeira} />
                  </div>
                )}
              </>
            ) : c === 'foto' ? (
              <>
                <FiguraNaCena f={fim ? 'guardar' : 'flor'} />
                {mudou && (
                  <b className="pc-nao">
                    Não <X />
                  </b>
                )}
              </>
            ) : (
              <div className="pc-tela">
                <FiguraNaCena f={fim ? ultima : depois ? 'adulto' : 'foto'} />
                {!depois && <b>?</b>}
              </div>
            )}
          </>
        )}
      </div>
      <div
        role="img"
        className="pc-contagem"
        aria-label={depois ? 'Segundo passo' : 'Primeiro passo'}
      >
        <i data-ok={depois} />
        <i data-ok={fim} />
      </div>
      <div className="pc-opcoes" ref={alvo}>
        {botoes.map((f, i) => {
          const erro = falhou && play.passos[depois ? 1 : 0] === i
          return (
            <button
              type="button"
              key={f}
              disabled={disabled}
              data-erro={erro}
              data-certo={fim && i === play.passos[1]}
              onClick={() =>
                (onDecide ?? onPlay)({
                  ...play,
                  passos: depois ? [play.passos[0] ?? -1, i] : [i, -1],
                })
              }
            >
              {c === 'selo' ? (
                <span className="pc-caixa" data-trocou={depois} data-lado={i}>
                  <Arte f="caixa" />
                  <span>
                    <Arte f={f} />
                  </span>
                </span>
              ) : (
                <Arte f={f} />
              )}
              <span>{nome(f)}</span>
              {erro && <X className="pc-erro" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Plano({ config, play, onPlay, onDecide, disabled, marks }: Props) {
  const c = config.cena
  const op = pecas[c]
  const voo = ['abelha', 'borboleta', 'pedra', 'desvio'].includes(c)
  const grupo = c === 'bichos' || c === 'voo'
  const historia = op.length === 3
  const modelo: readonly Figura[] =
    c === 'jardim'
      ? ['flor', 'abelha', 'flor', 'abelha']
      : c === 'noite'
        ? ['lua', 'estrela', 'lua', 'estrela']
        : c === 'bichos'
          ? ['flor', 'abelha']
          : c === 'voo'
            ? ['borboleta', 'caracol']
            : []
  const [demo, mostrar] = useState(0)
  const [rodando, rodar] = useState(0)
  const { lembrar, quadro } = useMoverFicha()
  const p = play.passos
  const [anteriores, registrar] = useState<readonly (readonly number[])[]>([])
  function editar(passos: readonly number[]) {
    registrar((h) => [...h.slice(-11), p])
    onPlay({ ...play, passos })
  }
  function desfazer() {
    const antes = anteriores.at(-1)
    if (!antes) return
    registrar((h) => h.slice(0, -1))
    onPlay({ ...play, passos: antes })
  }
  const alvo = p.indexOf(-1)
  const amostra = c === 'suco' ? 2 : ['jardim', 'bichos', 'semente', 'pedra'].includes(c) ? 1 : 0
  const ajuda = alvo < 0 ? 0 : alvo
  const pronta = alvo < 0
  const mostrarPlano = marks.has('ajustar') || marks.has('concluida')
  const travado = disabled || !!demo || !!rodando || marks.has('concluida')
  const duracao = rodando || (mostrarPlano || (disabled && pronta) ? p.length : 0)
  const plano = demo === 2 ? p.map((v, i) => (i === ajuda ? amostra : v)) : p
  // Executar a tentativa visível antes da conferência. Reiniciar desmonta este relógio.
  const conferir = useRef(() => {})
  conferir.current = () => {
    ;(onDecide ?? onPlay)(play)
  }
  useEffect(() => {
    if (!rodando) return
    const fim = rodando === p.length || (voo && rota(c, p, rodando).parou)
    const id = setTimeout(() => {
      if (fim) {
        rodar(0)
        conferir.current()
      } else rodar(rodando + 1)
    }, 650)
    return () => clearTimeout(id)
  }, [rodando, c, voo, p])
  useEffect(() => {
    if (!demo) return
    const t = setTimeout(
      () => {
        lembrar(amostra)
        mostrar(demo === 3 ? 0 : demo + 1)
      },
      demo === 2 ? 1400 : 850,
    )
    return () => clearTimeout(t)
  }, [demo, lembrar, amostra])
  function mover(i: number, j: number) {
    if (travado || j < 0 || j >= p.length || !op[i]) return
    const novo = [...p]
    if (historia && novo.includes(i)) novo[novo.indexOf(i)] = novo[j] ?? -1
    novo[j] = i
    lembrar(i)
    editar(novo)
  }
  const drag = useFaiscaDrag((id, dest) => mover(Number(id), Number(dest)))
  function tirar(i: number) {
    lembrar(p[i] ?? -1)
    editar(p.map((v, j) => (i === j ? -1 : v)))
  }
  const ordem = rodando ? rodando - 1 : -1
  const marcada = Number([...marks].find((x) => x.startsWith('passo-'))?.slice(6) ?? -1)
  const erros = marks.has('ajustar')
  const demonstrar = p.every((v) => v === -1)
  const atendido = marks.has('concluida')
  const corrigir = erros && historia && pronta && !rodando
  const temPedra = c === 'pedra' || c === 'desvio'
  function slot(v: number, i: number) {
    const fig = op[v]
    const erro = erros && marcada === i && !rodando
    return (
      <button
        key={'c' + i}
        type="button"
        className="pc-casa"
        data-fg-drop={i}
        data-vez={i === alvo && !demo}
        data-erro={erro}
        data-ativo={ordem === i || (demo === 2 && i === ajuda)}
        disabled={travado || !fig}
        onClick={() => tirar(i)}
        aria-label={'Lugar ' + (i + 1) + (fig ? ', tirar ' + nome(fig) : ', vazio')}
      >
        {fig ? (
          <span data-ficha={v}>
            <Arte f={fig} />
          </span>
        ) : (
          <CircleHelp />
        )}
        {erro && <X className="pc-erro" />}
      </button>
    )
  }
  return (
    <div ref={quadro} className="pc-plano" data-demo={demo} data-voo={voo}>
      {voo ? (
        <Jardim c={c} passos={plano} n={demo === 2 ? 1 : duracao} />
      ) : grupo ? (
        <div className="pc-casas">
          {modelo.map((f, i) => (
            <div key={f}>
              <FiguraNaCena f={f} />
              {slot(plano[i] ?? -1, i)}
            </div>
          ))}
        </div>
      ) : historia ? (
        <div className="pc-historia">
          {plano.map((v, i) => (
            <div key={'passo' + String(i)}>
              {i > 0 && <ChevronRight aria-hidden />}
              {slot(v, i)}
            </div>
          ))}
        </div>
      ) : (
        <div className="pc-fila" data-noite={c === 'noite'}>
          {modelo.map((f, i) => (
            <FiguraNaCena key={String(i) + f} f={f} />
          ))}
          {plano.map(slot)}
        </div>
      )}
      {voo && <div className="pc-passos">{plano.map(slot)}</div>}
      {!atendido && (
        <div className="pc-opcoes">
          {op.map((f, i) => {
            const usada = historia && plano.includes(i) && !corrigir
            const bloqueada =
              travado || usada || (pronta && !erros) || (erros && pronta && p[marcada] === i)
            return (
              <button
                key={f}
                type="button"
                data-ficha={plano.includes(i) ? undefined : i}
                className="pc-peca"
                data-usada={usada}
                data-ativo={demo === 1 && i === amostra}
                disabled={bloqueada}
                {...drag.bind(String(i), bloqueada)}
                onClick={drag.tap(() => mover(i, pronta && erros ? marcada : alvo))}
                aria-label={nome(f)}
              >
                <Arte f={f} />
                {usada && <Check className="pc-erro" />}
                {demo === 1 && i === amostra && <MaoDaDemonstracao className="pc-mao" />}
              </button>
            )
          })}
        </div>
      )}
      {temPedra && pronta && !erros && !atendido && !rodando && anteriores.length === 0 && (
        <p className="pc-nota">Toque em Testar e siga as setas.</p>
      )}
      {erros && pronta && !rodando && (
        <p className="pc-nota">
          {corrigir
            ? 'Escolha uma figura para trocar com a marcada.'
            : 'Toque na peça marcada para tirar ou escolha outra.'}
        </p>
      )}
      {!atendido && (
        <div className="pc-acoes">
          {demonstrar ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                if (demo === 2) lembrar(amostra)
                mostrar(demo ? 0 : 1)
              }}
            >
              {demo ? <X /> : <Play />}
              {demo ? 'Parar' : 'Ver como'}
            </button>
          ) : null}
          {!!anteriores.length && !demo && (
            <button type="button" disabled={travado} onClick={desfazer}>
              <Undo2 />
              Desfazer
            </button>
          )}
          <button
            className="pc-testar"
            type="button"
            disabled={!pronta || travado}
            onClick={() => rodar(1)}
          >
            {pronta ? <Play /> : <LockKeyhole />}Testar
          </button>
        </div>
      )}
    </div>
  )
}
export function AulaComputacao(props: Props) {
  return (
    <div className="pc-aula" data-cena={props.config.cena}>
      {props.config.depois ? <Dupla {...props} /> : <Plano {...props} />}
    </div>
  )
}
