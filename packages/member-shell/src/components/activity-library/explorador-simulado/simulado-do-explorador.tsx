'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { type ReactNode, useMemo } from 'react'
import { useRetrato } from '../games/explorador/m1-pecas'
import {
  type FaixaDoSimulado,
  type FalasDoSimulado,
  type PropsDoSimulado,
  useSimulado,
} from './estado'
import {
  chaveDoTreino,
  faltamTexto,
  leituraDaQuestao,
  lerSimulado,
  type Questao,
  type Simulado,
  textoDosPontos,
  valeTreinar,
} from './modelo'
import { ehDeComputacao, quaisFaltam, rotuloDeSeguir } from './modelo-computacao'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import { BarraDoSimulado, Botao3, type Ponto, T, ZappyDoSimulado } from './pecas'
import {
  AberturaDoArquiteto,
  PlayerDoArquiteto,
  type PropsDoArquiteto,
} from './simulado-do-arquiteto'
import { AberturaDoConstrutor, PlayerDoConstrutor } from './simulado-do-construtor'
import { AberturaDoInventor, PlayerDoInventor } from './simulado-do-inventor'
import {
  Palco,
  TelaAbertura,
  TelaCorrecao,
  TelaPausa,
  TelaQuestao,
  TelaResultado,
  TelaRevisar,
  textoDaSuaResposta,
  textosDaAbertura,
} from './telas'

export type { FaixaDoSimulado, SimuladoApi, TreinosDoSimulado } from './estado'
export type { MidiaDaExplicacao } from './midia-da-explicacao'
export type { PlanoDoSimulado } from './plano-do-simulado'

/**
 * O player de prova (o simulado) do fim da trilha de Matemática. A faixa escolhe a casca:
 * - `explorador` (7 e 8 anos, padrão): fiel ao protótipo do canvas de 17/12/2026 (abertura,
 *   questão, pausa entre os trechos, as questões, resultado e correção), só questões de escolha,
 *   sem relógio na tela e sem teclado. O simulado final de Computação usa a mesma casca, num trecho
 *   só e com as alternativas em frases (24/12/2026);
 * - `construtor` (9 e 10 anos): a casca do Construtor (`simulado-do-construtor.tsx`), com o plano
 *   da prova, a bandeirinha, o rabisco na figura e a questão de número;
 * - `inventor` (11 e 12 anos): a casca do Inventor (`simulado-do-inventor.tsx`), com "Conferi" e
 *   "Vou verificar", o relógio escondido com o ritmo e a 2ª fase em itens (a, b e c explicado);
 * - `arquiteto` (13 e 14 anos): a casca do Arquiteto (`simulado-do-arquiteto.tsx`), com o plano
 *   (estratégia e meta, pela prop `plano`), riscar, "Conferi por", as duas voltas, a correção com
 *   dois caminhos e o item c em três partes com a nota da criança;
 * - `visionario` (15 a 17 anos): a casca do Arquiteto no modo Visionário, com a folha de consulta,
 *   a estimativa, pular com motivo, o plano do dia, o que o adulto vê e o Investigue;
 * - `realizador` (18 anos ou mais): o Visionário com a calculadora, "Ler em partes", a meta
 *   opcional, "Onde isso aparece" e "Quem vê o seu resumo" (o link para quem acompanha).
 *
 * O estado e o servidor são os mesmos (`estado.tsx`): cada toque salva (`save`), entregar envia
 * (`submit`) cada questão e encerra (`complete`); o Zappy lê cada tela (botão Ouvir da barra); o
 * aparelho mede o tempo na questão e as leituras pedidas.
 */

// O rodapé da prova precisa acomodar o Zappy e os dois botões, inclusive "Revisar e entregar".
const LARGURA_SIMULADO = 1152

type Props = PropsDoArquiteto &
  Readonly<{
    /** A casca da faixa (padrão: Explorador). */
    faixa?: FaixaDoSimulado
  }>

export function SimuladoDoExplorador({
  faixa = 'explorador',
  gravarFala,
  midia,
  plano,
  resumo,
  enderecoDoResumo,
  questaoAberta,
  origemDoLink,
  ...props
}: Props) {
  const simulado = useMemo(() => lerSimulado(props.initial.content), [props.initial.content])
  // A casca do Explorador só tem a questão de escolha; a explicada é só do Inventor, do Arquiteto
  // e do Visionário.
  if (
    !simulado ||
    (faixa === 'explorador' && simulado.questoes.some((q) => q.tipo !== 'escolha')) ||
    (faixa !== 'inventor' &&
      faixa !== 'arquiteto' &&
      faixa !== 'visionario' &&
      faixa !== 'realizador' &&
      simulado.questoes.some((q) => q.tipo === 'explicacao'))
  )
    return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  if (faixa === 'construtor') return <PlayerDoConstrutor {...props} simulado={simulado} />
  if (faixa === 'inventor')
    return <PlayerDoInventor {...props} simulado={simulado} gravarFala={gravarFala} midia={midia} />
  if (faixa === 'arquiteto' || faixa === 'visionario' || faixa === 'realizador')
    return (
      <PlayerDoArquiteto
        {...props}
        simulado={simulado}
        gravarFala={gravarFala}
        midia={midia}
        plano={plano}
        faixa={faixa}
        {...(faixa === 'realizador'
          ? { resumo, enderecoDoResumo, questaoAberta, origemDoLink }
          : {})}
      />
    )
  return <Player {...props} simulado={simulado} />
}

const FALAS_DO_EXPLORADOR: FalasDoSimulado = {
  inicio: 'Oi! Hoje é dia de simulado. Eu leio as questões para você.',
  questao: (i) => `Questão ${i + 1}. Toque em Ouvir se quiser que eu leia.`,
  marcado: 'Marcado! Você pode mudar até entregar.',
  pulou: 'Tudo bem! Dá para voltar depois.',
  pausa: (t) => `Fim do trecho ${t + 1}. Hora de uma pausa!`,
  todas: (total) => `Essas são as ${total} questões. Veja se quer mudar alguma.`,
  irRevisar: (total) => `Essas são as ${total} questões.`,
  confirmar: () => 'Ainda tem questão sem resposta. Quer voltar ou entregar assim?',
  entregando: 'Entregando…',
  entregue: 'Pronto! Agora você pode ver a correção de cada questão.',
  naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
  resultado: 'Esse é o seu resultado.',
  acertou: (k) => `Você acertou a ${k + 1}!`,
  vamosVer: (k) => `Vamos ver a ${k + 1} juntos.`,
  bandeira: () => '',
}

/** O nome no alto: o da prova publicada; em Computação, a matéria e "Simulado final". */
function nomeDoSimulado(simulado: Simulado) {
  return simulado.materia === 'computacao'
    ? { olho: 'Computação · Explorador', titulo: 'Simulado final' }
    : { titulo: simulado.titulo }
}

/** As bolinhas se separam a cada trecho; na prova de um trecho só (Computação), de 5 em 5. */
function comecaGrupo(simulado: Simulado, i: number) {
  if (i === 0) return false
  return simulado.materia === 'computacao'
    ? i % 5 === 0
    : simulado.trechos.some((t) => t.inicio === i)
}

// ── O player ──────────────────────────────────────────────────────────────────────────────

function Player({
  abrirTreino,
  outraProva,
  simulado,
  ...props
}: PropsDoSimulado & Readonly<{ simulado: Simulado }>) {
  const [ref, retrato] = useRetrato(LARGURA_SIMULADO)
  const estado = useSimulado({
    ...props,
    simulado,
    faixa: 'explorador',
    falas: FALAS_DO_EXPLORADOR,
    comBandeira: false,
  })
  const {
    total,
    ultima,
    tela,
    q,
    resp,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    aviso,
    entrega,
    saindo,
    treino,
    correcao,
    faltam,
    irQuestao,
    responder: escolher,
    avancar,
    pular,
    irRevisar,
    entregar,
    enviarTudo,
    verCorrecao,
    corrPasso,
    irResultado,
    sair,
  } = estado
  const outra = useOutraProva(!!correcao, outraProva)
  const recado = aviso ?? outra.erro

  // ── O que aparece ──
  const questao = simulado.questoes[q] as Questao
  const trechos = simulado.trechos.length
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = (simulado.trechos[pausaDoTrecho]?.fim ?? 0) + 1
  const comQuestao = tela === 'questao' || tela === 'correcao'
  const pontos: Ponto[] = simulado.questoes.map((_, i) => ({
    estado: correcao
      ? correcao[i]?.acertou
        ? 'certa'
        : 'errada'
      : resp[i]
        ? 'respondida'
        : puladas.has(i)
          ? 'pulada'
          : 'vazia',
    atual: comQuestao && q === i,
    inicioDeTrecho: comecaGrupo(simulado, i),
  }))
  const abertura = textosDaAbertura(simulado, retrato)
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}!`
  const pausaFeitas = retrato
    ? `${vistas} de ${total} questões já vistas.`
    : `Você já passou por ${vistas} das ${total} questões.`
  const respire =
    'Respire fundo e estique os braços. Se quiser parar, pode sair: fica tudo guardado para continuar outro dia.'
  const pontosDaProva = textoDosPontos(correcao)
  const acertos = correcao?.filter((c) => c.acertou).length ?? 0
  // Em Computação cada linha leva o nome do jogo: três cabem na caixa.
  const daComputacao = ehDeComputacao(simulado)
  const treinarTexto = correcao
    ? valeTreinar(simulado, correcao, retrato || daComputacao ? 3 : 5)
    : ''
  const faltamTxt = daComputacao ? `${quaisFaltam(resp)}.` : faltamTexto(faltam)
  const corr = correcao?.[q]
  const suaResposta = corr ? textoDaSuaResposta(questao, corr) : ''

  const ouvir: string[] =
    tela === 'inicio'
      ? abertura.ouvir
      : tela === 'questao'
        ? leituraDaQuestao(questao)
        : tela === 'pausa'
          ? [pausaTitulo, pausaFeitas, respire]
          : tela === 'revisar'
            ? [
                `As ${total} questões.`,
                'Toque numa questão para ver ou mudar. Quando quiser, entregue.',
                ...(confirmar ? [`${faltamTxt} Quer entregar mesmo assim?`] : []),
              ]
            : tela === 'resultado'
              ? [
                  'Você entregou o simulado!',
                  `Acertou ${acertos} de ${total}.`,
                  ...(pontosDaProva ? [pontosDaProva] : []),
                  `Vale treinar: ${treinarTexto}`,
                ]
              : [
                  ...leituraDaQuestao(questao),
                  `Sua resposta: ${suaResposta}`,
                  ...(corr?.comoPensar ? [`Como pensar: ${corr.comoPensar}`] : []),
                ]

  const telaAtual =
    tela === 'inicio' ? (
      <TelaAbertura
        retrato={retrato}
        cartoes={abertura.cartoes}
        relogio={abertura.relogio}
        convite={abertura.convite}
        acao={{ rotulo: 'Começar', onClick: () => irQuestao(0) }}
      />
    ) : tela === 'questao' ? (
      <TelaQuestao
        retrato={retrato}
        questao={questao}
        rotulo={`${trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos} · ` : ''}Questão ${q + 1} de ${total}`}
        escolha={resp[q] ?? null}
        disabled={entrega.enviando}
        onEscolher={escolher}
      />
    ) : tela === 'pausa' ? (
      <TelaPausa
        retrato={retrato}
        titulo={pausaTitulo}
        feitas={pausaFeitas}
        respire={respire}
        trechos={trechos}
        feitosAte={pausaDoTrecho}
        onContinuar={() => irQuestao(q + 1)}
        onRevisar={irRevisar}
      />
    ) : tela === 'revisar' ? (
      <TelaRevisar
        retrato={retrato}
        total={total}
        estados={simulado.questoes.map((_, i) =>
          resp[i] ? 'respondida' : puladas.has(i) ? 'pulada' : 'sem resposta',
        )}
        confirmar={confirmar}
        faltam={faltamTxt}
        entrega={entrega}
        onAbrir={irQuestao}
        onEntregar={entregar}
        onEntregarAssim={() => void enviarTudo()}
        onVoltar={() => setConfirmar(false)}
      />
    ) : tela === 'resultado' && correcao ? (
      <TelaResultado
        retrato={retrato}
        total={total}
        acertos={acertos}
        correcao={correcao}
        treinar={treinarTexto}
        onVer={verCorrecao}
        outraProva={outra.acao}
      />
    ) : corr ? (
      <TelaCorrecao
        retrato={retrato}
        questao={questao}
        total={total}
        correcao={corr}
        suaResposta={suaResposta}
        treino={treino?.[chaveDoTreino(corr)] ?? null}
        onTreinar={(href) => (abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href))}
      />
    ) : null

  const alturaBotao = retrato ? 72 : 84
  const seguir = rotuloDeSeguir(simulado, !!resp[q], retrato)
  const botoes =
    tela === 'questao' ? (
      <>
        <Botao3
          onClick={pular}
          altura={alturaBotao}
          fonte={retrato ? 22 : 26}
          largura={retrato ? 'calc((100% - 10px) * 0.38)' : undefined}
          disabled={entrega.enviando}
        >
          {/* Com o "Guardar e ir para a próxima" ao lado, o nome curto cabe na linha. */}
          {retrato || (q < ultima && seguir !== 'Próxima') ? 'Pular' : 'Pular por agora'}
        </Botao3>
        <Botao3
          primario
          onClick={() => avancar()}
          altura={alturaBotao}
          fonte={retrato ? 22 : 26}
          largura={retrato ? 'calc((100% - 10px) * 0.62)' : undefined}
        >
          {q >= ultima ? (retrato ? 'Revisar' : 'Revisar e entregar') : seguir}
        </Botao3>
      </>
    ) : tela === 'correcao' ? (
      (
        [
          ['Anterior', () => corrPasso(-1), q === 0, false, 'calc((100% - 20px) * 0.32)'],
          ['Resultado', irResultado, false, false, 'calc((100% - 20px) * 0.36)'],
          ['Próxima', () => corrPasso(1), q >= ultima, true, 'calc((100% - 20px) * 0.32)'],
        ] as const
      ).map(([rotulo, onClick, disabled, primario, largura]) => (
        <Botao3
          key={rotulo}
          primario={primario}
          onClick={onClick}
          disabled={disabled}
          altura={alturaBotao}
          fonte={retrato ? 18 : 26}
          largura={retrato ? largura : undefined}
          style={retrato ? { padding: '0 8px' } : undefined}
        >
          {rotulo}
        </Botao3>
      ))
    ) : null

  return (
    <div
      ref={ref}
      data-simulado-explorador=""
      data-retrato={retrato ? '' : undefined}
      data-tela={tela}
      className="flex w-full select-none flex-col"
      style={{
        minHeight: 'calc(100dvh - 2rem)',
        gap: retrato ? 8 : 16,
        color: T.tinta,
        fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
      }}
    >
      <BarraDoSimulado
        retrato={retrato}
        {...nomeDoSimulado(simulado)}
        contador={comQuestao ? `${q + 1}/${total}` : null}
        contadorLongo={comQuestao ? `Questão ${q + 1} de ${total}` : `${total} questões`}
        pontos={pontos}
        onPonto={tela === 'questao' && !entrega.enviando ? irQuestao : undefined}
        ouvir={ouvir}
        ouvirChave={`${tela}:${q}:${confirmar}`}
        onOuvir={estado.ouviu}
        onSair={() => void sair()}
        saindo={saindo}
      />
      <Palco retrato={retrato} folha={comQuestao}>
        {telaAtual}
      </Palco>
      {recado ? (
        <p
          role="alert"
          className="m-0 rounded-2xl px-4 py-2 text-center"
          style={{
            background: T.avisoFundo,
            boxShadow: `0 0 0 2px ${T.avisoLinha}`,
            fontWeight: 800,
          }}
        >
          {recado}
        </p>
      ) : null}
      {/* Tela deitada e baixa: o balão fica ao lado dos botões, para eles não saírem da tela. */}
      <div
        className={
          retrato
            ? 'flex flex-col gap-3 landscape:min-[48rem]:flex-row landscape:min-[48rem]:items-center'
            : 'flex items-end justify-between gap-4'
        }
      >
        <div className="min-w-0 landscape:min-[48rem]:flex-1">
          <ZappyDoSimulado
            fala={fala}
            retrato={retrato}
            expressao={
              tela === 'resultado'
                ? 'celebrating'
                : tela === 'correcao' && !corr?.acertou
                  ? 'thinking'
                  : 'happy'
            }
          />
        </div>
        {botoes ? (
          <div
            className={
              retrato
                ? 'flex items-center landscape:min-[48rem]:w-[48%]'
                : 'flex shrink-0 items-center'
            }
            style={{ gap: retrato ? 10 : 14 }}
          >
            {botoes}
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ── A abertura fora da tentativa (a ficha do Kids) ────────────────────────────────────────

/**
 * A ficha do simulado: a mesma abertura, com a ação de quem hospeda (Começar, Continuar ou Ver o
 * resultado). Sem tentativa ainda: as bolinhas vazias e nada guardado.
 */
export function AberturaDoSimulado({
  faixa = 'explorador',
  ...props
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  /** Com a prova entregue: "Fazer de novo" ou "Fazer outra prova", ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
  /** A casca da faixa (padrão: Explorador). */
  faixa?: FaixaDoSimulado
  /** Realizador: embaixo do Começar ("Não sabe por onde começar? Faça a sondagem"). */
  rodape?: ReactNode
}>) {
  const { rodape, ...resto } = props
  if (faixa === 'realizador')
    return <AberturaDoArquiteto {...resto} faixa="realizador" rodape={rodape} />
  if (faixa === 'construtor') return <AberturaDoConstrutor {...resto} />
  if (faixa === 'inventor') return <AberturaDoInventor {...resto} />
  if (faixa === 'arquiteto') return <AberturaDoArquiteto {...resto} />
  if (faixa === 'visionario') return <AberturaDoArquiteto {...resto} faixa="visionario" />
  return <AberturaDoExplorador {...resto} />
}

function AberturaDoExplorador({
  content,
  acao,
  outraProva,
  mensagem,
  onSair,
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
}>) {
  const [ref, retrato] = useRetrato(LARGURA_SIMULADO)
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  const total = simulado.questoes.length
  const abertura = textosDaAbertura(simulado, retrato)
  return (
    <div
      ref={ref}
      data-simulado-explorador=""
      data-tela="ficha"
      className="flex w-full select-none flex-col"
      style={{
        minHeight: 'calc(100dvh - 2rem)',
        gap: retrato ? 8 : 16,
        color: T.tinta,
        fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
      }}
    >
      <BarraDoSimulado
        retrato={retrato}
        {...nomeDoSimulado(simulado)}
        contador={null}
        contadorLongo={`${total} questões`}
        pontos={simulado.questoes.map((_, i) => ({
          estado: 'vazia',
          atual: false,
          inicioDeTrecho: comecaGrupo(simulado, i),
        }))}
        ouvir={abertura.ouvir}
        ouvirChave="ficha"
        onSair={onSair}
        saindo={false}
      />
      <Palco retrato={retrato} folha={false}>
        <TelaAbertura
          retrato={retrato}
          cartoes={abertura.cartoes}
          relogio={abertura.relogio}
          convite={abertura.convite}
          acao={acao}
          outraProva={outraProva}
          mensagem={mensagem}
        />
      </Palco>
      <ZappyDoSimulado
        fala="Oi! Hoje é dia de simulado. Eu leio as questões para você."
        retrato={retrato}
      />
    </div>
  )
}
