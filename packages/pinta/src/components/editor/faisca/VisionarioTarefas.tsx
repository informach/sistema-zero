/**
 * As partes das tarefas do Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda
 * para o Visionário"): a fase (protótipo | arte final) e as quatro cinzas do Desenhar, o "Alinhar e
 * distribuir" da Composição, o Testar com Pessoas (consentimento só na tela, "Mostrar por 5 s",
 * perguntas, registros sem dado pessoal, o resumo e "Virar decisão") e Custo (formas, pontos, peso e
 * o estudo de simplificar), e a intenção de cada estado. O Comparar, os Contextos e os Estados são
 * os do Arquiteto (`ArquitetoTarefas`), por import.
 *
 * O estado da tela mora no `VisionarioEditor`; tudo que muda o documento é UM commit (`onCommit`).
 * ⚠️ Rótulos, respostas, barreiras e intenções são texto da pessoa: a fala que os leva vai com
 * `fixa: false` (nunca para a voz da plataforma).
 */
import {
  perguntaInduz,
  resumoDosTestes,
  VISIONARIO_BATE,
  VISIONARIO_WORK_LIMITS,
  type VisionarioBate,
  type VisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import { type JSX, useEffect, useMemo, useState } from 'react'
import type { VectorShape } from '../../../vector/model'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useSession } from '../editorContext'
import type { DesenhoComCamadas } from './camadas'
import {
  comIntencao,
  custoDoDesenho,
  type DocumentoDaFaixa,
  type FaseDoDesenho,
  kbEmTexto,
  novoTeste,
  pesoDoArquivo,
  propostaDe,
  trabalhoDoVisionario,
} from './visionario'
import { VISIONARIO_COPY as V } from './visionarioCopy'

type Fala = (texto: string, fixa: boolean) => void

// ── Desenhar: a fase ────────────────────────────────────────────────────────

export function FaseDoDesenhoBloco({
  fase,
  criterios,
  resumo,
  onFase,
  onVerTestes,
  arteNota = V.arteNota,
}: {
  fase: FaseDoDesenho
  /** Os nomes dos critérios da Proposta (o que o protótipo verifica). */
  criterios: readonly string[]
  resumo: { validos: number; entenderam: number }
  /** Trocar a fase: para a arte guarda o protótipo em Versões (um commit). */
  onFase: (fase: FaseDoDesenho) => void
  onVerTestes: () => void
  /** A nota da arte final (o pixel não guarda o protótipo em Versões e diz isso). */
  arteNota?: string
}): JSX.Element {
  const prototipo = fase === 'prototipo'
  return (
    <div className="pin-inventor-bloco pin-visionario-fase" data-fase={fase}>
      <fieldset className="pin-inventor-segmentos" aria-label={V.faseAria}>
        {(['prototipo', 'arte'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="pin-inventor-segmento"
            aria-pressed={fase === id}
            onClick={() => onFase(id)}
          >
            {V.fases[id]}
          </button>
        ))}
      </fieldset>
      <div className="pin-visionario-cartao" data-fase={fase}>
        <p className="pin-faisca-rotulo">{prototipo ? V.prototipoVerificar : V.fases.arte}</p>
        {prototipo ? (
          criterios.length ? (
            <ul className="pin-visionario-lista">
              {criterios.map((nome) => (
                <li key={nome}>{nome}</li>
              ))}
            </ul>
          ) : (
            <p className="pin-construtor-dica">{V.prototipoSemCriterios}</p>
          )
        ) : (
          <p className="pin-construtor-dica">{V.arteTexto}</p>
        )}
        <p className="pin-construtor-dica">
          {prototipo ? V.prototipoTestes(resumo.validos, resumo.entenderam) : arteNota}
        </p>
        {prototipo ? <p className="pin-construtor-dica">{V.prototipoTexto}</p> : null}
        <div className="pin-construtor-linha">
          {prototipo ? (
            <>
              <button
                type="button"
                className="pin-construtor-botao pin-arquiteto-roxo"
                onClick={() => onFase('arte')}
              >
                {V.passarParaArte}
              </button>
              <button type="button" className="pin-construtor-mini" onClick={onVerTestes}>
                {V.verOsTestes}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="pin-construtor-mini"
              onClick={() => onFase('prototipo')}
            >
              {V.voltarAoPrototipo}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/** As quatro cinzas do protótipo (no lugar das cores do projeto). */
export function CinzasDoPrototipo({
  cor,
  onUsar,
}: {
  cor: string
  onUsar: (hex: string) => void
}): JSX.Element {
  return (
    <section className="pin-arquiteto-cores pin-visionario-cinzas" aria-label={V.cinzasRotulo}>
      <div className="pin-arquiteto-cores__linha">
        <p className="pin-faisca-rotulo pin-arquiteto-cores__rotulo">{V.cinzasRotulo}</p>
        <ul className="pin-arquiteto-cores__lista">
          {V.cinzas.map((item) => (
            <li key={item.hex}>
              <button
                type="button"
                className="pin-arquiteto-cor"
                aria-pressed={cor.toLowerCase() === item.hex.toLowerCase()}
                onClick={() => onUsar(item.hex)}
              >
                <span className="pin-arquiteto-cor__amostra" style={{ background: item.hex }} />
                <span className="pin-arquiteto-cor__nome">{item.nome}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="pin-construtor-dica pin-arquiteto-cores__nota">{V.cinzasNota}</p>
    </section>
  )
}

// ── Composição: alinhar e distribuir ────────────────────────────────────────

export type BordaDeAlinhar = 'left' | 'centerH' | 'right' | 'top' | 'middleV' | 'bottom'
const BORDAS: readonly BordaDeAlinhar[] = ['left', 'centerH', 'right', 'top', 'middleV', 'bottom']

export function AlinharEDistribuir({
  nova,
  podeDistribuir,
  onAbrir,
  onAlinhar,
  onDistribuir,
}: {
  /** A marca "nova nesta faixa" (até a primeira vez). */
  nova: boolean
  podeDistribuir: boolean
  onAbrir: () => void
  onAlinhar: (borda: BordaDeAlinhar) => void
  onDistribuir: (eixo: 'horizontal' | 'vertical') => void
}): JSX.Element {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="pin-inventor-bloco pin-visionario-composicao">
      <p className="pin-faisca-rotulo">{V.composicao}</p>
      <button
        type="button"
        className="pin-construtor-mini pin-visionario-alinhar"
        aria-expanded={aberto}
        onClick={() => {
          setAberto(!aberto)
          if (!aberto) onAbrir()
        }}
      >
        {V.alinharDistribuir}
        {nova ? (
          <>
            <span className="pin-visionario-nova" aria-hidden="true" />
            <span className="sr-only">{V.novaNestaFaixaSr}</span>
          </>
        ) : null}
      </button>
      {aberto ? (
        <>
          <fieldset className="pin-visionario-grade" aria-label={V.alinharAria}>
            {BORDAS.map((borda) => (
              <button
                key={borda}
                type="button"
                className="pin-construtor-mini"
                onClick={() => onAlinhar(borda)}
              >
                {V.alinhar[borda]}
              </button>
            ))}
          </fieldset>
          <fieldset className="pin-visionario-grade" aria-label={V.distribuirAria}>
            {(['horizontal', 'vertical'] as const).map((eixo) => (
              <button
                key={eixo}
                type="button"
                className="pin-construtor-mini"
                aria-disabled={!podeDistribuir}
                onClick={() => onDistribuir(eixo)}
              >
                {V.distribuir[eixo]}
              </button>
            ))}
          </fieldset>
          <p className="pin-construtor-dica">{V.alinharNota}</p>
        </>
      ) : null}
    </div>
  )
}

// ── Testar ──────────────────────────────────────────────────────────────────

export type SubDoTestar = 'contextos' | 'pessoas' | 'custo'

export function SubabasDoTestar({
  sub,
  subs,
  onSub,
}: {
  sub: SubDoTestar
  subs: readonly SubDoTestar[]
  onSub: (sub: SubDoTestar) => void
}): JSX.Element {
  return (
    <fieldset className="pin-inventor-segmentos pin-visionario-subs" aria-label={V.subsAria}>
      {subs.map((id) => (
        <button
          key={id}
          type="button"
          className="pin-inventor-segmento"
          aria-pressed={sub === id}
          onClick={() => onSub(id)}
        >
          {V.subs[id]}
        </button>
      ))}
    </fieldset>
  )
}

export type EstadoDoMostrar = 'pronto' | 'mostrando' | 'escondido'

/**
 * A tela para mostrar à pessoa: o desenho no tamanho do jogo (1 px = 1 px), SEM o nome, sem dica e
 * sem a intenção. Escondida, só o aviso. Com menos movimento, nada anima (sem a transição).
 */
export function PalcoMostrar({
  estado,
  quadro,
  menosMovimento,
}: {
  estado: EstadoDoMostrar
  quadro: { width: number; height: number; shapes: readonly VectorShape[] }
  menosMovimento: boolean
}): JSX.Element {
  return (
    <section
      className="pin-visionario-mostrar"
      data-estado={estado}
      data-anima={menosMovimento ? undefined : ''}
      aria-label={V.telaParaMostrar}
    >
      <div className="pin-construtor-linha">
        <b>{V.telaParaMostrar}</b>
        <span className="pin-faisca-espaco" />
        <span
          className="pin-inventor-chip"
          data-estado={estado === 'mostrando' ? 'hipotese' : undefined}
        >
          {V.seloMostrar[estado]}
        </span>
      </div>
      <div className="pin-visionario-mostrar__tela">
        {estado === 'escondido' ? (
          <p className="pin-visionario-mostrar__escondido">{V.escondidoTexto}</p>
        ) : (
          <div
            className="pin-visionario-mostrar__desenho"
            role="img"
            aria-label={V.desenhoParaMostrar}
            style={{ width: quadro.width, height: quadro.height }}
          >
            <VectorFrameSvg
              width={quadro.width}
              height={quadro.height}
              shapes={quadro.shapes as VectorShape[]}
            />
          </div>
        )}
      </div>
      <p className="pin-construtor-dica">{V.mostrarNota}</p>
    </section>
  )
}

type JeitoDePerguntar = 'aberta' | 'tarefa' | 'escrita'

export function ColunaPessoas<A extends DocumentoDaFaixa>({
  asset,
  intencao,
  preparo,
  mostrar,
  onPreparo,
  onMostrar,
  onIntencao,
  onCommit,
  onFala,
  onVirarDecisao,
}: {
  /** O documento (vetor ou pixel): só o campo `visionario` é lido e trocado. */
  asset: A
  /** A intenção do desenho (só a pessoa vê): o que a pergunta não pode repetir. */
  intencao: string
  /** As duas confirmações, só nesta tela (nunca gravadas). */
  preparo: { topou: boolean; parar: boolean }
  mostrar: EstadoDoMostrar
  onPreparo: (id: 'topou' | 'parar') => void
  onMostrar: () => void
  /** Guarda a intenção do desenho (um commit). */
  onIntencao: (texto: string) => void
  onCommit: (next: A) => boolean
  onFala: Fala
  onVirarDecisao: () => void
}): JSX.Element {
  const work = trabalhoDoVisionario(asset)
  const testes = work.testes ?? []
  const criterios = propostaDe(work).criterios
  const resumo = resumoDosTestes(testes)
  const [rascunho, setRascunho] = useState(intencao)
  const [jeito, setJeito] = useState<JeitoDePerguntar>('aberta')
  const [tarefa, setTarefa] = useState('')
  const [escrita, setEscrita] = useState('')
  const [quem, setQuem] = useState('')
  const [entendeu, setEntendeu] = useState('')
  const [bate, setBate] = useState<VisionarioBate | null>(null)
  const [barreira, setBarreira] = useState('')
  const [criterio, setCriterio] = useState('')
  const [form, setForm] = useState(false)
  // A intenção guardada muda por fora (desfazer): o rascunho acompanha.
  useEffect(() => setRascunho(intencao), [intencao])

  const induz = jeito === 'escrita' && intencao ? perguntaInduz(escrita, intencao) : []
  const texto = jeito === 'aberta' ? V.perguntaAberta : jeito === 'tarefa' ? tarefa : escrita
  const pergunta = jeito === 'tarefa' ? 'tarefa' : induz.length ? 'induz' : 'aberta'
  const liberado = preparo.topou && preparo.parar

  function guardar(): void {
    const feito = novoTeste(
      asset,
      { quem, pergunta, texto, entendeu, bate, barreira, criterio },
      new Date().toISOString(),
    )
    if (!feito.ok) {
      onFala(feito.motivo === 'cheio' ? V.registrosCheios : V.registroIncompleto, true)
      return
    }
    if (!onCommit(feito.asset)) return
    setQuem('')
    setEntendeu('')
    setBate(null)
    setBarreira('')
    setForm(false)
    onFala(pergunta === 'induz' ? V.registroInduz : V.registroGuardado, true)
  }

  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.antesDeMostrar}</p>
        {(['topou', 'parar'] as const).map((id) => (
          <label key={id} className="pin-visionario-confirma">
            <input type="checkbox" checked={preparo[id]} onChange={() => onPreparo(id)} />
            {id === 'topou' ? V.topou : V.podeParar}
          </label>
        ))}
        <p className="pin-construtor-dica">{V.preparoNota}</p>
        <button
          type="button"
          className="pin-construtor-botao pin-visionario-azul"
          aria-disabled={!liberado || mostrar === 'mostrando'}
          onClick={onMostrar}
        >
          {mostrar === 'escondido' ? V.mostrarDeNovo : V.mostrar}
        </button>
      </div>
      <div className="pin-inventor-bloco">
        <label className="pin-construtor-campo pin-arquiteto-campo">
          <span>{V.intencao}</span>
          <input
            type="text"
            value={rascunho}
            maxLength={VISIONARIO_WORK_LIMITS.nome}
            placeholder={V.intencaoDica}
            onChange={(event) => setRascunho(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="pin-construtor-mini"
          onClick={() => onIntencao(rascunho)}
          disabled={rascunho.trim() === intencao}
        >
          {V.guardarIntencao}
        </button>
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.comoPerguntar}</p>
        <fieldset className="pin-inventor-segmentos" aria-label={V.perguntaAria}>
          {(['aberta', 'tarefa', 'escrita'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className="pin-inventor-segmento"
              aria-pressed={jeito === id}
              onClick={() => setJeito(id)}
            >
              {V.perguntas[id]}
            </button>
          ))}
        </fieldset>
        {jeito === 'aberta' ? (
          <>
            <p className="pin-visionario-pergunta">{V.perguntaAberta}</p>
            <p className="pin-construtor-dica">{V.perguntaAbertaNota}</p>
          </>
        ) : (
          <label className="pin-construtor-campo">
            <span className="sr-only">{V.perguntaTexto}</span>
            <input
              type="text"
              value={jeito === 'tarefa' ? tarefa : escrita}
              maxLength={VISIONARIO_WORK_LIMITS.texto}
              placeholder={jeito === 'tarefa' ? V.tarefaDica : V.escritaDica}
              onChange={(event) =>
                jeito === 'tarefa' ? setTarefa(event.target.value) : setEscrita(event.target.value)
              }
            />
          </label>
        )}
        {jeito === 'tarefa' ? <p className="pin-construtor-dica">{V.tarefaNota}</p> : null}
        {jeito === 'escrita' ? (
          <p
            className="pin-construtor-dica pin-visionario-aviso"
            data-induz={induz.length ? '' : undefined}
            role="status"
          >
            {!intencao
              ? V.semIntencao
              : induz.length
                ? V.induz(induz.map((palavra) => `"${palavra}"`).join(' e '))
                : escrita.trim()
                  ? V.naoInduz
                  : ''}
          </p>
        ) : null}
      </div>
      <div className="pin-inventor-bloco">
        <div className="pin-construtor-linha">
          <p className="pin-faisca-rotulo">{V.oQueEntenderam}</p>
          <span className="pin-faisca-espaco" />
          <button
            type="button"
            className="pin-construtor-mini"
            aria-expanded={form}
            onClick={() => setForm(!form)}
          >
            {V.novoRegistro}
          </button>
        </div>
        {form ? (
          <div className="pin-arquiteto-form">
            <label className="pin-construtor-campo pin-arquiteto-campo">
              <span>{V.quem}</span>
              <input
                type="text"
                value={quem}
                maxLength={VISIONARIO_WORK_LIMITS.quem}
                placeholder={V.quemDica}
                onChange={(event) => setQuem(event.target.value)}
              />
            </label>
            <label className="pin-construtor-campo pin-arquiteto-campo">
              <span>{V.entendeu}</span>
              <input
                type="text"
                value={entendeu}
                maxLength={VISIONARIO_WORK_LIMITS.texto}
                placeholder={V.entendeuDica}
                onChange={(event) => setEntendeu(event.target.value)}
              />
            </label>
            <fieldset className="pin-inventor-segmentos" aria-label={V.bateu}>
              {VISIONARIO_BATE.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="pin-inventor-segmento"
                  aria-pressed={bate === id}
                  onClick={() => setBate(id)}
                >
                  {V.bate[id]}
                </button>
              ))}
            </fieldset>
            <label className="pin-construtor-campo pin-arquiteto-campo">
              <span>{V.barreira}</span>
              <input
                type="text"
                value={barreira}
                maxLength={VISIONARIO_WORK_LIMITS.texto}
                placeholder={V.barreiraDica}
                onChange={(event) => setBarreira(event.target.value)}
              />
            </label>
            {criterios.length ? (
              <label className="pin-construtor-campo pin-arquiteto-campo">
                <span>{V.criterioDoTeste}</span>
                <select
                  className="pin-arquiteto-select"
                  value={criterio}
                  onChange={(event) => setCriterio(event.target.value)}
                >
                  <option value="">{V.semCriterio}</option>
                  {criterios.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <button type="button" className="pin-construtor-botao" onClick={guardar}>
              {V.guardarRegistro}
            </button>
          </div>
        ) : null}
        {testes.length === 0 ? (
          <p className="pin-construtor-dica">{V.semRegistros}</p>
        ) : (
          <ul className="pin-inventor-lista" aria-label={V.oQueEntenderam}>
            {testes.map((teste) => (
              <li key={teste.id} className="pin-visionario-registro" data-bate={teste.bate}>
                <span className="pin-construtor-linha">
                  <b>{teste.quem}</b>
                  <span
                    className="pin-inventor-chip"
                    data-estado={teste.pergunta === 'induz' ? 'mudou' : undefined}
                  >
                    {V.tipoDaPergunta[teste.pergunta]}
                  </span>
                  <span
                    className="pin-inventor-chip"
                    data-estado={
                      teste.bate === 'sim'
                        ? 'conferido'
                        : teste.bate === 'parcial'
                          ? 'hipotese'
                          : 'mudou'
                    }
                  >
                    {V.bate[teste.bate]}
                  </span>
                </span>
                <span>"{teste.entendeu}"</span>
                {teste.barreira ? (
                  <span className="pin-construtor-dica">
                    <b>{V.barreiraRotulo}</b> {teste.barreira}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="pin-arquiteto-placar__texto">
          {V.resumo(resumo.entenderam, resumo.validos, resumo.induzidos, resumo.barreiras.length)}
        </p>
        <p className="pin-construtor-dica">{V.semDadoPessoal}</p>
        <p className="pin-construtor-dica">{V.poucosTestes}</p>
        <button
          type="button"
          className="pin-construtor-botao pin-arquiteto-roxo"
          aria-disabled={testes.length === 0}
          onClick={onVirarDecisao}
        >
          {V.virarDecisao}
        </button>
      </div>
    </>
  )
}

export interface EstudoDeSimplificar {
  antes: { pontos: number; peso: number | null }
  depois: { pontos: number; peso: number | null }
}

/**
 * Custo: formas, pontos e o peso do `.pinta.json`, calculados SÓ com a aba aberta (este componente
 * só monta nela), ao lado da meta da Proposta.
 */
export function ColunaCusto({
  asset,
  meta,
  estudo,
  onSimplificar,
}: {
  asset: DesenhoComCamadas
  /** A meta de peso da Proposta, em bytes, ou `null`. */
  meta: number | null
  /** O resultado do estudo aberto, se houver. */
  estudo: EstudoDeSimplificar | null
  /** "Simplificar num estudo". Ausente na aula (sem estudo). */
  onSimplificar?: () => void
}): JSX.Element {
  const custo = useMemo(() => custoDoDesenho(asset), [asset])
  const peso = useMemo(() => pesoDoArquivo(asset), [asset])
  const naMeta = meta !== null && peso !== null ? peso <= meta : null
  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.custoTitulo}</p>
        <dl className="pin-inventor-ficha pin-visionario-numeros">
          <div className="pin-inventor-ficha__linha">
            <dt>{V.formas}</dt>
            <dd data-custo="formas">{custo.formas}</dd>
          </div>
          <div className="pin-inventor-ficha__linha">
            <dt>{V.pontos}</dt>
            <dd data-custo="pontos">{custo.pontos}</dd>
          </div>
          <div className="pin-inventor-ficha__linha">
            <dt>{V.peso}</dt>
            <dd data-custo="peso">{peso === null ? '?' : kbEmTexto(peso)}</dd>
          </div>
        </dl>
        <p className="pin-construtor-dica">{V.pesoNota}</p>
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.metaDaProposta}</p>
        {meta === null ? (
          <p className="pin-construtor-dica">{V.semMeta}</p>
        ) : (
          <p className="pin-construtor-linha">
            <span>{V.metaTexto(kbEmTexto(meta))}</span>
            {naMeta !== null ? (
              <span className="pin-inventor-chip" data-estado={naMeta ? 'conferido' : 'mudou'}>
                {naMeta ? V.naMeta : V.acimaDaMeta}
              </span>
            ) : null}
          </p>
        )}
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.medirAntes}</p>
        <p className="pin-construtor-dica">{V.medirAntesNota}</p>
        {estudo ? (
          <p role="status" className="pin-visionario-estudo">
            {V.simplificado(
              estudo.antes.pontos,
              estudo.depois.pontos,
              estudo.antes.peso === null ? '?' : kbEmTexto(estudo.antes.peso),
              estudo.depois.peso === null ? '?' : kbEmTexto(estudo.depois.peso),
            )}
          </p>
        ) : onSimplificar ? (
          <>
            <p className="pin-construtor-dica">{V.simplificarNota}</p>
            <button type="button" className="pin-construtor-botao" onClick={onSimplificar}>
              {V.simplificar}
            </button>
          </>
        ) : null}
      </div>
    </>
  )
}

// ── Estados: a intenção de cada um ──────────────────────────────────────────

export function IntencaoDoEstado<
  A extends {
    animations: ReadonlyArray<{ id: string; fps: number }>
    visionario?: VisionarioWork
  },
>({
  asset,
  onCommit,
  onFala,
}: {
  /** O personagem (vetor ou pixel): as animações e o campo `visionario`. */
  asset: A
  onCommit: (next: A) => boolean
  onFala: Fala
}): JSX.Element | null {
  const animationId = useSession((state) => state.animationId)
  const ativa = asset.animations.find((item) => item.id === animationId) ?? asset.animations[0]
  const guardada = ativa ? (trabalhoDoVisionario(asset).intencoes?.[ativa.id] ?? '') : ''
  const [texto, setTexto] = useState(guardada)
  useEffect(() => setTexto(guardada), [guardada])
  if (!ativa) return null

  function guardar(): void {
    if (!ativa) return
    const intencoes = trabalhoDoVisionario(asset).intencoes ?? {}
    if (
      !(ativa.id in intencoes) &&
      Object.keys(intencoes).length >= VISIONARIO_WORK_LIMITS.intencoes
    ) {
      onFala(V.intencoesCheias, true)
      return
    }
    if (!onCommit(comIntencao(asset, ativa.id, texto))) return
    onFala(V.intencaoDoEstadoGuardada, true)
  }

  return (
    <div className="pin-inventor-bloco pin-visionario-intencao">
      <label className="pin-construtor-campo pin-arquiteto-campo">
        <span>{V.intencaoDoEstado}</span>
        <input
          type="text"
          value={texto}
          maxLength={VISIONARIO_WORK_LIMITS.nome}
          placeholder={V.intencaoDoEstadoDica}
          onChange={(event) => setTexto(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') guardar()
          }}
        />
      </label>
      <p className="pin-construtor-dica">{V.intencaoDoEstadoNota(ativa.fps)}</p>
      <button
        type="button"
        className="pin-construtor-mini"
        disabled={texto.trim() === guardada}
        onClick={guardar}
      >
        {V.guardarIntencao}
      </button>
    </div>
  )
}
