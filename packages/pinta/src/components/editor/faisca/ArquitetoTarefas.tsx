/**
 * As partes das tarefas do Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para
 * o Arquiteto"): as cores com nome do Desenhar, o Comparar (A | B e os critérios), o Conferir em
 * contextos (o palco e os critérios), os Estados (o mapa, as setas e a continuidade) e a carta da
 * ferramenta nova. O estado da tela mora no `ArquitetoEditor`; tudo que muda o documento é UM
 * commit (`onCommit`).
 *
 * ⚠️ Nomes de cor, de critério, de estado e de versão são texto da criança: a dica que os leva vai
 * com `fixa: false` (nunca para a voz da plataforma).
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoContexto,
  type ArquitetoNota,
  type ArquitetoSeta,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { type JSX, useState } from 'react'
import { addAnimation, renameAnimation } from '../../../animation/frames'
import type { PintaVectorVersion, VectorFrame, VectorSpriteAsset } from '../../../core/project'
import { clipPathId, resolveMaskScene } from '../../../vector/mask'
import type { VectorShape } from '../../../vector/model'
import { SceneDefs, ShapeElement, VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useEditorStores, useSession } from '../editorContext'
import {
  CONTEXTOS_MEDIDOS,
  coresEfetivas,
  type EstadoDoCriterio,
  escolherVariacao,
  estadoDoCriterio,
  type FerramentaNova,
  formasNoContexto,
  lerContexto,
  limpar,
  novaCorComNome,
  novaSeta,
  novaVariacao,
  type Placar,
  quadroParaSuavizar,
  type SeloDoContexto,
  saltosDaAnimacao,
  setasValidas,
  suavizarQuadro,
  trabalhoDe,
  trocarCorComNome,
} from './arquiteto'
import { CONTEXTO_CENARIO, corNoContexto } from './arquitetoContextos'
import { ARQUITETO_COPY as C } from './arquitetoCopy'
import type { DesenhoComCamadas } from './camadas'
import { FAISCA_COLORS } from './faiscaEditor'
import { ALTURA_DO_HEROI } from './inventor'

type Fala = (texto: string, fixa: boolean) => void
type Commit = (next: DesenhoComCamadas) => boolean

/** Um quadro desenhado dentro de outro SVG (com os ids do degradê e dos recortes prefixados). */
function Formas({ shapes, prefixo }: { shapes: readonly VectorShape[]; prefixo: string }) {
  const visiveis = shapes.filter((shape) => shape.hidden !== true)
  return (
    <>
      <SceneDefs shapes={visiveis} idPrefix={prefixo} />
      {resolveMaskScene(visiveis).painted.map((shape) => (
        <ShapeElement
          key={`${prefixo}${shape.id}`}
          shape={shape}
          idPrefix={prefixo}
          clipPath={shape.maskId ? `url(#${clipPathId(shape.maskId, prefixo)})` : undefined}
        />
      ))}
    </>
  )
}

/** O desenho (W × H) encaixado numa caixa, em pé no fundo dela. */
function Encaixado({
  folha,
  shapes,
  prefixo,
  caixa,
}: {
  folha: { width: number; height: number }
  shapes: readonly VectorShape[]
  prefixo: string
  caixa: { x: number; y: number; w: number; h: number }
}): JSX.Element {
  const escala = Math.min(caixa.w / folha.width, caixa.h / folha.height)
  const w = folha.width * escala
  const h = folha.height * escala
  const x = caixa.x + (caixa.w - w) / 2
  const y = caixa.y + caixa.h - h
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <Formas shapes={shapes} prefixo={prefixo} />
    </g>
  )
}

/** O herói da fase (o mesmo do Conferir no jogo do Inventor), em pé no chão. */
function Heroi({ x, chao }: { x: number; chao: number }): JSX.Element {
  const h = ALTURA_DO_HEROI
  return (
    <g transform={`translate(${x} ${chao - h})`}>
      <rect
        x={h * 0.08}
        y={h * 0.33}
        width={h * 0.5}
        height={h * 0.67}
        rx={h * 0.12}
        fill="#CF3F36"
      />
      <circle cx={h * 0.33} cy={h * 0.2} r={h * 0.2} fill="#F2C29B" />
    </g>
  )
}

// ── Desenhar: as cores do projeto ───────────────────────────────────────────

export function CoresDoProjeto({
  asset,
  cor,
  onUsar,
  onCommit,
  onFala,
}: {
  asset: DesenhoComCamadas
  /** A cor de pintar de agora. */
  cor: string
  /**
   * Arma a cor para as próximas pinceladas (Lápis, Balde, Formas). Não pinta a escolha: a troca de
   * uma cor com nome já recolore as formas dela, e um segundo commit desfaria pela metade.
   */
  onUsar: (hex: string) => void
  onCommit: Commit
  onFala: Fala
}): JSX.Element {
  const work = trabalhoDe(asset)
  const cores = coresEfetivas(work)
  const variacoes = work.variacoes ?? []
  const [trocando, setTrocando] = useState<string | null>(null)
  const [nomeando, setNomeando] = useState<'cor' | 'variacao' | null>(null)
  const [texto, setTexto] = useState('')
  const emTroca = cores.find((item) => item.id === trocando) ?? null

  function usar(id: string, hex: string, nomeDaCor: string): void {
    setTrocando(trocando === id ? null : id)
    onUsar(hex)
    onFala(C.corEscolhida(nomeDaCor), false)
  }

  function trocar(hex: string): void {
    if (!emTroca) return
    // Um commit: a cor com nome e TODAS as formas dela (em todos os quadros) mudam juntas.
    if (!onCommit(trocarCorComNome(asset, emTroca.id, hex))) return
    onUsar(hex)
    onFala(C.corTrocada(emTroca.nome), false)
  }

  /** O recado quando não dá para guardar; `null` = pode. */
  function recusa(limpo: string): string | null {
    if (nomeando === 'cor') {
      if (!limpo) return C.corSemNome
      return cores.length >= ARQUITETO_WORK_LIMITS.cores ? C.coresCheias : null
    }
    if (cores.length === 0) return C.variacaoSemCores
    if (variacoes.length >= ARQUITETO_WORK_LIMITS.variacoes) return C.variacoesCheias
    return limpo ? null : C.corSemNome
  }

  function guardar(): void {
    const limpo = limpar(texto, ARQUITETO_WORK_LIMITS.nome)
    const motivo = recusa(limpo)
    if (motivo) {
      onFala(motivo, true)
      return
    }
    const next = nomeando === 'cor' ? novaCorComNome(asset, limpo, cor) : novaVariacao(asset, limpo)
    if (!next || !onCommit(next)) return
    onFala(nomeando === 'cor' ? C.corGuardada(limpo) : C.variacaoCriada(limpo), false)
    setTexto('')
    setNomeando(null)
  }

  function variacao(id: string | null, nomeDaVariacao: string): void {
    if (!onCommit(escolherVariacao(asset, id))) return
    if (id) onFala(C.variacaoFala(nomeDaVariacao), false)
    else onFala(C.variacaoBaseFala, true)
  }

  return (
    <section className="pin-arquiteto-cores" aria-label={C.coresDoProjeto}>
      <div className="pin-arquiteto-cores__linha">
        <p className="pin-faisca-rotulo pin-arquiteto-cores__rotulo">{C.coresDoProjeto}</p>
        {cores.length === 0 ? <p className="pin-construtor-dica">{C.semCores}</p> : null}
        <ul className="pin-arquiteto-cores__lista">
          {cores.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="pin-arquiteto-cor"
                aria-pressed={trocando === item.id}
                aria-label={C.usarCor(item.nome)}
                onClick={() => usar(item.id, item.cor, item.nome)}
              >
                <span className="pin-arquiteto-cor__amostra" style={{ background: item.cor }} />
                <span className="pin-arquiteto-cor__nome">{item.nome}</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="pin-construtor-mini"
          aria-expanded={nomeando === 'cor'}
          onClick={() => setNomeando(nomeando === 'cor' ? null : 'cor')}
        >
          <span
            className="pin-arquiteto-cor__amostra pin-arquiteto-cor__amostra--mini"
            style={{ background: cor }}
          />
          {C.novaCor}
        </button>
        <fieldset className="pin-inventor-segmentos" aria-label={C.variacaoAria}>
          <button
            type="button"
            className="pin-inventor-segmento"
            aria-pressed={!work.variacao}
            onClick={() => variacao(null, C.variacaoBase)}
          >
            {C.variacaoBase}
          </button>
          {variacoes.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pin-inventor-segmento"
              aria-pressed={work.variacao === item.id}
              onClick={() => variacao(item.id, item.nome)}
            >
              {item.nome}
            </button>
          ))}
          <button
            type="button"
            className="pin-inventor-segmento"
            aria-expanded={nomeando === 'variacao'}
            onClick={() => setNomeando(nomeando === 'variacao' ? null : 'variacao')}
          >
            {C.novaVariacao}
          </button>
        </fieldset>
      </div>
      <p className="pin-construtor-dica pin-arquiteto-cores__nota">{C.coresNota}</p>
      {nomeando ? (
        <div className="pin-construtor-linha pin-arquiteto-cores__form">
          <label className="pin-construtor-campo">
            <span className="sr-only">{nomeando === 'cor' ? C.nomeDaCor : C.nomeDaVariacao}</span>
            <input
              type="text"
              value={texto}
              maxLength={ARQUITETO_WORK_LIMITS.nome}
              placeholder={nomeando === 'cor' ? C.nomeDaCorDica : C.nomeDaVariacaoDica}
              onChange={(event) => setTexto(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') guardar()
              }}
            />
          </label>
          <button type="button" className="pin-construtor-botao" onClick={guardar}>
            {C.guardarCor}
          </button>
        </div>
      ) : null}
      {emTroca ? (
        <fieldset
          className="pin-inventor-cores pin-arquiteto-cores__troca"
          aria-label={C.trocarCor(emTroca.nome)}
        >
          {FAISCA_COLORS.map((item) => (
            <button
              key={item.hex}
              type="button"
              className="pin-inventor-cor"
              aria-label={item.name}
              aria-pressed={emTroca.cor.toLowerCase() === item.hex.toLowerCase()}
              style={{ background: item.hex }}
              onClick={() => trocar(item.hex)}
            />
          ))}
        </fieldset>
      ) : null}
    </section>
  )
}

// ── Comparar ────────────────────────────────────────────────────────────────

/** O quadro que uma versão guardada mostra (o primeiro quadro do personagem). */
export function quadroDaVersao(versao: PintaVectorVersion): {
  width: number
  height: number
  shapes: readonly VectorShape[]
} {
  const snapshot = versao.snapshot
  return snapshot.kind === 'vector-background'
    ? { width: snapshot.width, height: snapshot.height, shapes: snapshot.shapes }
    : {
        width: snapshot.frameWidth,
        height: snapshot.frameHeight,
        shapes: (snapshot.animations[0]?.frames[0] ?? []) as VectorFrame,
      }
}

interface Alternativa {
  letra: 'A' | 'B'
  nome: string
  quadro: { width: number; height: number; shapes: readonly VectorShape[] }
}

export function PalcoComparar({
  versaoA,
  atual,
  escolhida,
  testarJogo,
  ganhou,
  onFazer,
}: {
  versaoA: PintaVectorVersion | null
  atual: { width: number; height: number; shapes: readonly VectorShape[] }
  escolhida: 'A' | 'B' | null
  testarJogo: boolean
  /** Os nomes dos critérios que cada uma ganhou. */
  ganhou: Record<'A' | 'B', string[]>
  onFazer: (() => void) | null
}): JSX.Element {
  if (!versaoA)
    return (
      <div className="pin-arquiteto-vazio">
        <p className="pin-construtor-dica">{C.semAlternativa}</p>
        {onFazer ? (
          <button
            type="button"
            className="pin-construtor-botao pin-arquiteto-roxo"
            onClick={onFazer}
          >
            {C.fazerAlternativa}
          </button>
        ) : null}
      </div>
    )
  const alternativas: Alternativa[] = [
    { letra: 'A', nome: versaoA.name, quadro: quadroDaVersao(versaoA) },
    { letra: 'B', nome: C.desenhoDeAgora, quadro: atual },
  ]
  // "No desenho": a escolhida; antes de escolher, o desenho de agora é a B.
  const noDesenho = escolhida ?? 'B'
  return (
    <div className="pin-arquiteto-ab">
      {alternativas.map((alt) => (
        <section
          key={alt.letra}
          className="pin-arquiteto-alt"
          aria-label={C.alternativaAria(alt.letra)}
          data-letra={alt.letra}
          data-escolhida={noDesenho === alt.letra ? '' : undefined}
        >
          <div className="pin-arquiteto-alt__cabeca">
            <span className="pin-arquiteto-alt__letra" data-letra={alt.letra}>
              {alt.letra}
            </span>
            <b className="pin-arquiteto-alt__nome">{alt.nome}</b>
            <span className="pin-faisca-espaco" />
            <span
              className="pin-inventor-chip"
              data-estado={noDesenho === alt.letra ? 'conferido' : undefined}
            >
              {noDesenho === alt.letra ? C.noDesenho : C.alternativa}
            </span>
          </div>
          {testarJogo ? (
            <svg className="pin-arquiteto-alt__svg" viewBox="0 0 280 170" aria-hidden="true">
              <rect width={280} height={170} fill={CONTEXTO_CENARIO.dia.ceu} />
              <rect y={140} width={280} height={30} fill={CONTEXTO_CENARIO.dia.chao} />
              <Heroi x={40} chao={140} />
              <text x={57} y={84} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0F1A33">
                {C.heroi}
              </text>
              {/* O desenho do tamanho de verdade no jogo (1 px = 1 px), em pé no chão. */}
              <Encaixado
                folha={alt.quadro}
                shapes={alt.quadro.shapes}
                prefixo={`jogo-${alt.letra}-`}
                caixa={{
                  x: 150,
                  y: 140 - Math.min(alt.quadro.height, 130),
                  w: Math.min(alt.quadro.width, 120),
                  h: Math.min(alt.quadro.height, 130),
                }}
              />
            </svg>
          ) : (
            <VectorFrameSvg
              width={alt.quadro.width}
              height={alt.quadro.height}
              shapes={alt.quadro.shapes as VectorShape[]}
              className="pin-arquiteto-alt__svg pin-arquiteto-alt__svg--folha"
            />
          )}
          <ul className="pin-arquiteto-chips">
            {(ganhou[alt.letra].length ? ganhou[alt.letra] : [C.ganhouNenhum]).map((nome) => (
              <li key={nome} className="pin-inventor-chip pin-arquiteto-chip-roxo">
                {nome}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function ColunaComparar({
  work,
  placar,
  escolhida,
  temAlternativa,
  onVotar,
  onFicar,
  onContraexemplo,
  onFazer,
  onCriarCriterio,
  medidos,
}: {
  work: ArquitetoWork
  placar: Placar
  escolhida: 'A' | 'B' | null
  temAlternativa: boolean
  onVotar: (criterioId: string, nota: ArquitetoNota, nome: string) => void
  onFicar: () => void
  onContraexemplo: () => void
  onFazer: (() => void) | null
  onCriarCriterio: () => void
  /**
   * Visionário (18/12/2026): critérios MEDIDOS, não votados (o peso). Para cada id, a frase da
   * medida no lugar dos botões; a nota dele já vem no `work`/`placar` de quem chama.
   */
  medidos?: Readonly<Record<string, string>>
}): JSX.Element {
  const criterios = work.criterios ?? []
  const notas = work.comparacao?.notas ?? {}
  const noDesenho = escolhida ?? 'B'
  const pode = placar.faltam === 0 && placar.vencedora !== null && placar.vencedora !== noDesenho
  const empate = placar.faltam === 0 && !placar.vencedora
  const nota =
    placar.faltam > 0
      ? C.placarFaltam
      : !placar.vencedora
        ? C.placarEmpate
        : placar.vencedora === noDesenho
          ? C.placarJaE
          : placar.vencedora === 'A'
            ? C.placarTroca('A')
            : C.placarFica('B')
  const botao =
    placar.vencedora && placar.faltam === 0
      ? placar.vencedora === noDesenho
        ? C.jaEDesenho(placar.vencedora)
        : C.ficarCom(placar.vencedora)
      : C.ficarComUma
  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.duasFormas}</p>
        <p className="pin-construtor-dica">{C.duasFormasNota}</p>
      </div>
      {!temAlternativa ? (
        onFazer ? (
          <button
            type="button"
            className="pin-construtor-botao pin-arquiteto-roxo"
            onClick={onFazer}
          >
            {C.fazerAlternativa}
          </button>
        ) : null
      ) : criterios.length === 0 ? (
        <div className="pin-inventor-bloco">
          <p className="pin-faisca-rotulo">{C.criteriosDaComparacao}</p>
          <p className="pin-construtor-dica">{C.semCriterios}</p>
          <button
            type="button"
            className="pin-construtor-botao pin-arquiteto-roxo"
            onClick={onCriarCriterio}
          >
            {C.novoCriterio}
          </button>
        </div>
      ) : (
        <>
          <div className="pin-inventor-bloco">
            <p className="pin-faisca-rotulo">{C.criteriosDaComparacao}</p>
            {criterios.map((criterio) => (
              <div key={criterio.id} className="pin-arquiteto-julgar">
                <b>{criterio.nome}</b>
                {medidos?.[criterio.id] !== undefined ? (
                  <p className="pin-construtor-dica" data-medido="">
                    {medidos[criterio.id]}
                  </p>
                ) : (
                  <fieldset className="pin-arquiteto-julgar__opcoes" aria-label={criterio.nome}>
                    {(['A', 'E', 'B'] as const).map((opcao) => (
                      <button
                        key={opcao}
                        type="button"
                        className="pin-arquiteto-voto"
                        aria-pressed={notas[criterio.id] === opcao}
                        onClick={() => onVotar(criterio.id, opcao, criterio.nome)}
                      >
                        {C.opcoes[opcao]}
                      </button>
                    ))}
                  </fieldset>
                )}
              </div>
            ))}
          </div>
          <div className="pin-arquiteto-placar">
            <p role="status" className="pin-arquiteto-placar__texto">
              {C.placar(placar.a, placar.b, placar.e, placar.faltam)}
            </p>
            <p className="pin-construtor-dica">{nota}</p>
            <button
              type="button"
              className="pin-construtor-botao pin-arquiteto-roxo"
              disabled={!empate && !pode}
              onClick={empate ? onCriarCriterio : onFicar}
            >
              {empate ? C.novoCriterio : botao}
            </button>
          </div>
          <button type="button" className="pin-construtor-mini" onClick={onContraexemplo}>
            {C.contraexemplo}
          </button>
        </>
      )}
    </>
  )
}

// ── Conferir em contextos ───────────────────────────────────────────────────

/** O selo do contexto no tom dos chips do Inventor (verde, rosa, amarelo; "olhar" sem tom). */
const TOM_DO_SELO: Record<SeloDoContexto, string | undefined> = {
  passa: 'conferido',
  naoPassa: 'mudou',
  confira: 'hipotese',
  olhar: undefined,
}

const TOM_DO_CRITERIO: Record<EstadoDoCriterio, string> = {
  hipotese: 'hipotese',
  conferido: 'conferido',
  mudou: 'hipotese',
  naoPassou: 'mudou',
}

function CenaDoContexto({
  contexto,
  folha,
  shapes,
}: {
  contexto: ArquitetoContexto
  folha: { width: number; height: number }
  shapes: readonly VectorShape[]
}): JSX.Element {
  const formas = formasNoContexto(shapes, contexto)
  const claro = contexto === 'icone' || contexto === 'silhueta'
  const base = contexto === 'noite' ? CONTEXTO_CENARIO.noite : CONTEXTO_CENARIO.dia
  const pintar = (hex: string) => corNoContexto(hex, contexto)
  const ceu = claro ? '#FFFFFF' : pintar(base.ceu)
  const chao = pintar(base.chao)
  const prefixo = `ctx-${contexto}-`
  const caixa =
    contexto === 'icone'
      ? { x: 124, y: 69, w: 32, h: 32 }
      : contexto === 'silhueta'
        ? { x: 65, y: 10, w: 150, h: 150 }
        : { x: 90, y: 40, w: 100, h: 100 }
  return (
    <svg className="pin-arquiteto-contexto__svg" viewBox="0 0 280 170" aria-hidden="true">
      {contexto === 'longe' ? (
        <defs>
          <filter id={`${prefixo}borrao`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={2.4} />
          </filter>
        </defs>
      ) : null}
      <rect width={280} height={170} fill={ceu} />
      {claro ? null : <rect y={140} width={280} height={30} fill={chao} />}
      <g filter={contexto === 'longe' ? `url(#${prefixo}borrao)` : undefined}>
        <Encaixado folha={folha} shapes={formas} prefixo={prefixo} caixa={caixa} />
      </g>
    </svg>
  )
}

export function PalcoConferir({
  ligados,
  folha,
  shapes,
}: {
  ligados: readonly ArquitetoContexto[]
  folha: { width: number; height: number }
  shapes: readonly VectorShape[]
}): JSX.Element {
  if (ligados.length === 0)
    return (
      <div className="pin-arquiteto-vazio">
        <p className="pin-construtor-dica">{C.nenhumContexto}</p>
      </div>
    )
  return (
    <ul className="pin-arquiteto-contextos">
      {ligados.map((contexto) => {
        const leitura = lerContexto(contexto, shapes)
        return (
          <li
            key={contexto}
            className="pin-arquiteto-contexto"
            data-contexto={contexto}
            data-selo={leitura.selo}
            role="img"
            aria-label={`${C.contextoAria(C.contexto[contexto])}. ${C.selo[leitura.selo]}. ${leitura.nota}`}
          >
            <div className="pin-arquiteto-contexto__cabeca">
              <b>{C.contexto[contexto]}</b>
              <span className="pin-faisca-espaco" />
              <span className="pin-inventor-chip" data-estado={TOM_DO_SELO[leitura.selo]}>
                {C.selo[leitura.selo]}
              </span>
            </div>
            <CenaDoContexto contexto={contexto} folha={folha} shapes={shapes} />
            <p className="pin-construtor-dica" data-nota="">
              {leitura.nota}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

export function ColunaConferir({
  work,
  disponiveis,
  ligados,
  impressao,
  onAlternar,
  onMarcar,
  onNovo,
  usar,
}: {
  work: ArquitetoWork
  /** Os contextos que a tela oferece (a tritanopia só com o apoio). */
  disponiveis: readonly ArquitetoContexto[]
  ligados: readonly ArquitetoContexto[]
  impressao: string | null
  onAlternar: (contexto: ArquitetoContexto) => void
  /** `true` = passou (olhado), `false` = não passou, `null` = a medida do contexto decide. */
  onMarcar: (criterioId: string, passou: boolean | null) => void
  onNovo: (nome: string, contexto: ArquitetoContexto | null) => boolean
  /**
   * "Usar no jogo" no fim da coluna (o do Inventor). Ausente na aula (o bloco é a entrega).
   * `liberado` = todos os critérios conferidos; desligado, o toque diz o que falta.
   */
  usar?: { liberado: boolean; usando: boolean; onUsar: () => void }
}): JSX.Element {
  const [nome, setNome] = useState('')
  const [contexto, setContexto] = useState<ArquitetoContexto | ''>('')
  const criterios = work.criterios ?? []
  const nomes = new Set(criterios.map((item) => item.nome.toLowerCase()))
  const sugestoes = C.sugestao.filter((item) => !nomes.has(item.nome.toLowerCase()))

  function guardar(): void {
    if (onNovo(nome, contexto || null)) {
      setNome('')
      setContexto('')
    }
  }

  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.contextosNoPalco}</p>
        <fieldset className="pin-arquiteto-pilulas" aria-label={C.contextosNoPalco}>
          {disponiveis.map((id) => (
            <button
              key={id}
              type="button"
              className="pin-arquiteto-pilula"
              aria-pressed={ligados.includes(id)}
              onClick={() => onAlternar(id)}
            >
              {C.contexto[id]}
            </button>
          ))}
        </fieldset>
        <p className="pin-construtor-dica">{C.contextosNota}</p>
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.meusCriterios}</p>
        {criterios.length === 0 ? (
          <p className="pin-construtor-dica">{C.semMeusCriterios}</p>
        ) : null}
        <ul className="pin-inventor-lista" aria-label={C.meusCriterios}>
          {criterios.map((criterio) => {
            const estado = estadoDoCriterio(criterio, impressao)
            const medido =
              criterio.contexto !== null && CONTEXTOS_MEDIDOS.includes(criterio.contexto)
            return (
              <li key={criterio.id} className="pin-arquiteto-criterio" data-estado={estado}>
                <div className="pin-arquiteto-criterio__cabeca">
                  <b>{criterio.nome}</b>
                  <span className="pin-inventor-chip" data-estado={TOM_DO_CRITERIO[estado]}>
                    {C.criterioEstado[estado]}
                  </span>
                </div>
                {criterio.contexto ? (
                  <p className="pin-construtor-dica">{C.contexto[criterio.contexto]}</p>
                ) : null}
                <p className="pin-construtor-dica">
                  <b>{C.evidencia}</b>{' '}
                  {estado === 'hipotese' ? C.aindaNaoOlhei : criterio.evidencia}
                </p>
                <div className="pin-construtor-linha">
                  <button
                    type="button"
                    className="pin-construtor-mini"
                    aria-label={`${estado === 'mudou' ? C.conferirDeNovoBotao : C.marcarConferido}: ${criterio.nome}`}
                    aria-pressed={estado === 'conferido'}
                    onClick={() => onMarcar(criterio.id, medido ? null : true)}
                  >
                    {estado === 'conferido'
                      ? C.conferido
                      : estado === 'mudou'
                        ? C.conferirDeNovoBotao
                        : C.marcarConferido}
                  </button>
                  {medido ? null : (
                    <button
                      type="button"
                      className="pin-construtor-mini"
                      aria-label={`${C.naoPassouBotao}: ${criterio.nome}`}
                      aria-pressed={estado === 'naoPassou'}
                      onClick={() => onMarcar(criterio.id, false)}
                    >
                      {C.naoPassouBotao}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        {sugestoes.length > 0 && criterios.length < ARQUITETO_WORK_LIMITS.criterios ? (
          <>
            <p className="pin-faisca-rotulo">{C.sugestoes}</p>
            <div className="pin-arquiteto-pilulas">
              {sugestoes.map((item) => (
                <button
                  key={item.nome}
                  type="button"
                  className="pin-arquiteto-pilula"
                  onClick={() => onNovo(item.nome, item.contexto)}
                >
                  {item.nome}
                </button>
              ))}
            </div>
          </>
        ) : null}
        <p className="pin-faisca-rotulo">{C.novoCriterio}</p>
        <label className="pin-construtor-campo">
          <span className="sr-only">{C.nomeDoCriterio}</span>
          <input
            type="text"
            value={nome}
            maxLength={ARQUITETO_WORK_LIMITS.nome}
            placeholder={C.nomeDoCriterioDica}
            onChange={(event) => setNome(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') guardar()
            }}
          />
        </label>
        <div className="pin-construtor-linha">
          <label className="pin-construtor-campo">
            <span className="sr-only">{C.contextoDoCriterio}</span>
            <select
              className="pin-arquiteto-select"
              value={contexto}
              onChange={(event) => setContexto(event.target.value as ArquitetoContexto | '')}
            >
              <option value="">{`${C.contextoDoCriterio}: ${C.semContexto}`}</option>
              {disponiveis.map((id) => (
                <option key={id} value={id}>
                  {C.contexto[id]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="pin-construtor-botao" onClick={guardar}>
            {C.guardarCriterio}
          </button>
        </div>
      </div>
      {usar ? (
        <div className="pin-inventor-bloco">
          <p className="pin-construtor-dica">{C.usarNota}</p>
          <button
            type="button"
            className="pin-construtor-botao pin-construtor-botao--verde pin-inventor-usar"
            aria-disabled={!usar.liberado || usar.usando}
            aria-busy={usar.usando}
            onClick={usar.onUsar}
          >
            {C.usarNoJogo}
          </button>
        </div>
      ) : null}
    </>
  )
}

// ── Estados ─────────────────────────────────────────────────────────────────

export function ColunaEstados({
  asset,
  setas,
  onSetas,
  onCommit,
  onFala,
}: {
  asset: VectorSpriteAsset
  /**
   * As setas que a tela mostra: as do documento (`arquiteto.setas`) ou, num desenho antigo, as
   * deste aparelho que ainda vão para o documento no primeiro commit.
   */
  setas: readonly ArquitetoSeta[]
  /** Grava a lista inteira de setas no documento: UM commit (um desfazer). */
  onSetas: (setas: readonly ArquitetoSeta[]) => boolean
  onCommit: Commit
  onFala: Fala
}): JSX.Element {
  const { session } = useEditorStores()
  const animationId = useSession((state) => state.animationId)
  const [nome, setNome] = useState('')
  const [de, setDe] = useState('')
  const [para, setPara] = useState('')
  const [quando, setQuando] = useState('')
  const ativa = asset.animations.find((item) => item.id === animationId) ?? asset.animations[0]
  const lado = Math.min(asset.frameWidth, asset.frameHeight)
  const saltos = ativa ? saltosDaAnimacao(ativa.frames, lado) : []
  const nomeDe = (id: string) => asset.animations.find((item) => item.id === id)?.name ?? null
  // Seta cuja animação sumiu some (da tela agora; do documento no próximo commit das setas).
  const validas = setasValidas(setas, asset.animations)

  function novoEstado(): void {
    const limpo = limpar(nome, 40)
    if (!limpo) {
      onFala(C.estadoSemNome, true)
      return
    }
    const criado = addAnimation(asset)
    if (!criado.animationId) {
      onFala(C.estadosCheios, true)
      return
    }
    // Criar e dar nome num commit só (um desfazer).
    const next = renameAnimation(criado.asset, criado.animationId, limpo)
    if (!onCommit(next)) return
    session.getState().selectAnimation(criado.animationId)
    setNome('')
    onFala(C.estadoCriado(limpo), false)
  }

  function guardarSeta(): void {
    const lista = novaSeta(validas, { de, para, quando: limpar(quando, 40) }, asset.animations)
    if (!lista) {
      onFala(C.setaSemQuando, true)
      return
    }
    if (!onSetas(lista)) return
    setQuando('')
    onFala(C.setaGuardada, true)
  }

  function tirarSeta(id: string): void {
    if (onSetas(validas.filter((seta) => seta.id !== id))) onFala(C.setaTirada, true)
  }

  const primeiroSalto = saltos[0] ?? null
  const total = ativa?.frames.length ?? 0
  const aSuavizar = quadroParaSuavizar(saltos, total)

  /** "Suavizar o quadro N": a parte que salta vai para o meio do caminho. Um commit. */
  function suavizar(): void {
    if (!ativa || aSuavizar === null) return
    const frames = suavizarQuadro(ativa.frames, aSuavizar, lado)
    if (!frames) {
      onFala(C.nadaASuavizar, true)
      return
    }
    const next: VectorSpriteAsset = {
      ...asset,
      animations: asset.animations.map((item) =>
        item.id === ativa.id ? { ...item, frames } : item,
      ),
    }
    if (!onCommit(next)) return
    session.getState().selectFrame(aSuavizar)
    onFala(C.suavizado(aSuavizar + 1, saltosDaAnimacao(frames, lado).length === 0), true)
  }
  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.mapaDosEstados}</p>
        <div className="pin-arquiteto-estados">
          {asset.animations.map((animation) => (
            <button
              key={animation.id}
              type="button"
              className="pin-arquiteto-estado"
              aria-pressed={animation.id === ativa?.id}
              onClick={() => {
                session.getState().selectAnimation(animation.id)
                onFala(C.estadoFala(animation.name, animation.frames.length), false)
              }}
            >
              {animation.name}
              <span>{C.estadoInfo(animation.frames.length, animation.fps)}</span>
            </button>
          ))}
        </div>
        <div className="pin-construtor-linha">
          <label className="pin-construtor-campo">
            <span className="sr-only">{C.nomeDoEstado}</span>
            <input
              type="text"
              value={nome}
              maxLength={40}
              placeholder={C.nomeDoEstadoDica}
              onChange={(event) => setNome(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') novoEstado()
              }}
            />
          </label>
          <button type="button" className="pin-construtor-botao" onClick={novoEstado}>
            {C.novoEstado}
          </button>
        </div>
        <p className="pin-construtor-dica">{C.estadosNota}</p>
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.setas}</p>
        {validas.length === 0 ? <p className="pin-construtor-dica">{C.semSetas}</p> : null}
        <ul className="pin-inventor-lista" aria-label={C.setas}>
          {validas.map((seta) => (
            <li
              key={seta.id}
              className="pin-arquiteto-seta"
              data-ativa={seta.de === ativa?.id || seta.para === ativa?.id ? '' : undefined}
            >
              <span>{nomeDe(seta.de)}</span>
              <span aria-hidden="true">→</span>
              <span>{nomeDe(seta.para)}</span>
              <span className="pin-faisca-espaco" />
              <span className="pin-arquiteto-seta__quando">{seta.quando}</span>
              <button
                type="button"
                className="pin-construtor-mini"
                aria-label={C.tirarSeta}
                onClick={() => tirarSeta(seta.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        {asset.animations.length > 1 ? (
          <div className="pin-arquiteto-seta-form">
            <label className="pin-construtor-campo">
              <span className="sr-only">{C.de}</span>
              <select
                className="pin-arquiteto-select"
                value={de}
                onChange={(event) => setDe(event.target.value)}
              >
                <option value="">{C.de}</option>
                {asset.animations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="pin-construtor-campo">
              <span className="sr-only">{C.para}</span>
              <select
                className="pin-arquiteto-select"
                value={para}
                onChange={(event) => setPara(event.target.value)}
              >
                <option value="">{C.para}</option>
                {asset.animations.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="pin-construtor-campo">
              <span className="sr-only">{C.quando}</span>
              <input
                type="text"
                value={quando}
                maxLength={40}
                placeholder={C.quandoDica}
                onChange={(event) => setQuando(event.target.value)}
              />
            </label>
            <button type="button" className="pin-construtor-botao" onClick={guardarSeta}>
              {C.guardarSeta}
            </button>
          </div>
        ) : null}
        <p className="pin-construtor-dica">{C.setasNota}</p>
      </div>
      {ativa ? (
        <div
          className="pin-arquiteto-continuidade"
          data-salto={primeiroSalto !== null ? '' : undefined}
        >
          <p className="pin-faisca-rotulo">{C.continuidade}</p>
          <p role="status" className="pin-arquiteto-placar__texto">
            {total < 2
              ? C.umQuadro
              : primeiroSalto !== null
                ? C.salto(primeiroSalto + 1, ((primeiroSalto + 1) % total) + 1)
                : C.semSalto}
          </p>
          <p className="pin-construtor-dica">{C.ritmo(ativa.fps)}</p>
          {primeiroSalto !== null ? (
            <div className="pin-construtor-linha pin-inventor-quebra">
              {aSuavizar !== null ? (
                <button type="button" className="pin-construtor-mini" onClick={suavizar}>
                  {C.suavizar(aSuavizar + 1)}
                </button>
              ) : null}
              <button
                type="button"
                className="pin-construtor-mini"
                onClick={() => session.getState().selectFrame((primeiroSalto + 1) % total)}
              >
                {C.irAoSalto(((primeiroSalto + 1) % total) + 1)}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

// ── A ferramenta nova ───────────────────────────────────────────────────────

export function CartaNova({
  id,
  info: deFora,
  podeEstudar,
  onFechar,
  onExperimentar,
  onUsar,
}: {
  id: FerramentaNova | null
  /**
   * Visionário (18/12/2026): a carta de outra ferramenta nova (Polígono, Estrela), com o mesmo
   * desenho. Presente, vence o `id`.
   */
  info?: { titulo: string; faz: string; quando: string }
  /** O estudo guarda uma versão: na aula, só "Usar no desenho". */
  podeEstudar: boolean
  onFechar: () => void
  onExperimentar: () => void
  onUsar: () => void
}): JSX.Element | null {
  const info = deFora ?? (id ? C.novidade[id] : null)
  if (!info) return null
  return (
    <section
      role="dialog"
      aria-label={info.titulo}
      className="pin-arquiteto-nova"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onFechar()
      }}
    >
      <div className="pin-arquiteto-nova__cabeca">
        <span className="pin-inventor-chip" data-estado="conferido">
          {C.novaNestaFaixa}
        </span>
        <span className="pin-faisca-espaco" />
        <button
          type="button"
          className="pin-construtor-mini"
          aria-label={C.fechar}
          onClick={onFechar}
        >
          ×
        </button>
      </div>
      <p className="pin-arquiteto-nova__titulo">{info.titulo}</p>
      <p className="pin-faisca-rotulo">{C.oQueFaz}</p>
      <p className="pin-arquiteto-nova__texto">{info.faz}</p>
      <p className="pin-faisca-rotulo">{C.quandoUsar}</p>
      <p className="pin-arquiteto-nova__texto">{info.quando}</p>
      <div className="pin-construtor-linha">
        {podeEstudar ? (
          <button
            type="button"
            className="pin-construtor-botao pin-arquiteto-verde"
            onClick={onExperimentar}
          >
            {C.experimentar}
          </button>
        ) : null}
        <button type="button" className="pin-construtor-mini" onClick={onUsar}>
          {C.usarNoDesenho}
        </button>
      </div>
    </section>
  )
}
