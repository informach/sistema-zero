'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { type ReactNode, type Ref, useMemo } from 'react'
import { FONTE_NUNITO, useRetrato } from '../games/explorador/m1-pecas'
import { type FalasDoSimulado, type PropsDoSimulado, useSimulado } from './estado'
import {
  chaveDoTreino,
  leituraDaQuestao,
  lerSimulado,
  type Questao,
  type Simulado,
  textoDosPontos,
} from './modelo'
import { rotuloDeSeguir } from './modelo-computacao'
import {
  avisoDaProva,
  marcadasNaPausa,
  suaRespostaNoConstrutor,
  textosDaAberturaDoConstrutor,
  valeTreinarNoConstrutor,
} from './modelo-construtor'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import {
  BarraDoConstrutor,
  BotaoC,
  C,
  type EstadoDaQuestao,
  IconeBandeira,
  PlanoDaProva,
  SOMBRA_BRANCA,
} from './pecas-construtor'
import {
  TelaCorrecaoDoConstrutor,
  TelaInicioDoConstrutor,
  TelaPausaDoConstrutor,
  TelaPlanoDoConstrutor,
  TelaQuestaoDoConstrutor,
  TelaResultadoDoConstrutor,
} from './telas-construtor'

/**
 * A casca do Construtor (9 e 10 anos) do player de prova, fiel ao protótipo do canvas do
 * simulado do Construtor (17/12/2026): o chão azulado, a barra branca com o progresso por trecho,
 * o plano da prova sempre ao lado (no celular, pelo contador "4/15 ≡"), a carta da questão com a
 * figura grande e o "Rabiscar na figura", "Revisar depois" (a bandeirinha), a questão de número
 * com o teclado da tela, a pausa com Dedé e Debinha, a entrega pelo plano e a correção que leva ao
 * jogo da mesma aula. O estado e o servidor são os do `estado.tsx` (com a bandeirinha).
 */

/** Abaixo disso (o palco medido), a casca do celular em pé. */
const LARGURA_CONSTRUTOR = 980

const FALAS_DO_CONSTRUTOR: FalasDoSimulado = {
  inicio: 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.',
  questao: (i) => `Questão ${i + 1}. Toque em Ouvir se quiser que eu leia.`,
  marcado: 'Marcado. Você pode mudar até entregar.',
  pulou: 'Tudo bem. Ela fica no plano para depois.',
  pausa: (t) => `Fim do trecho ${t + 1}. Hora de uma pausa.`,
  todas: () => 'Esse é o plano da prova. Veja as marcadas antes de entregar.',
  irRevisar: () => 'Esse é o plano da prova.',
  confirmar: (faltam) =>
    faltam > 0
      ? 'Ainda tem questão sem resposta. Quer voltar ou entregar assim?'
      : 'Ainda tem questão marcada para revisar. Quer voltar ou entregar assim?',
  entregando: 'Entregando…',
  entregue: 'Pronto! Agora dá para ver a correção de cada questão.',
  naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
  resultado: 'Esse é o seu resultado.',
  acertou: (k) => `Você acertou a ${k + 1}.`,
  vamosVer: (k) => `Vamos ver a ${k + 1} juntos.`,
  bandeira: (ligada) =>
    ligada ? 'Guardei a bandeirinha. Ela aparece no plano da prova.' : 'Tirei a bandeirinha.',
}

const RESPIRE =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'

/** O invólucro das duas cascas (computador e celular em pé) com a barra, o plano e os botões. */
function Casca({
  retrato,
  tela,
  barra,
  plano,
  fala,
  aviso,
  botoes,
  children,
  refDoPalco,
}: Readonly<{
  retrato: boolean
  tela: string
  barra: ReactNode
  plano: ReactNode
  fala: string
  aviso: string | null
  botoes: ReactNode
  children: ReactNode
  refDoPalco: Ref<HTMLDivElement>
}>) {
  const recado = aviso ? (
    <p
      role="alert"
      className="m-0 rounded-2xl px-4 py-2 text-center"
      style={{ background: C.avisoFundo, boxShadow: `0 0 0 2px ${C.avisoLinha}`, fontWeight: 800 }}
    >
      {aviso}
    </p>
  ) : null
  return (
    <div
      ref={refDoPalco}
      data-simulado-construtor=""
      data-retrato={retrato ? '' : undefined}
      data-tela={tela}
      className="flex w-full select-none flex-col"
      style={{
        minHeight: '100dvh',
        background: C.chao,
        color: C.tinta,
        fontFamily: FONTE_NUNITO,
      }}
    >
      {barra}
      {retrato ? (
        <>
          <main className="flex flex-1 flex-col" style={{ padding: '8px 12px 12px', gap: 10 }}>
            {children}
            {recado}
            <span className="sr-only" aria-live="polite">
              {fala}
            </span>
          </main>
          {botoes ? (
            <div
              className="sticky bottom-0 flex"
              style={{ gap: 8, padding: '10px 12px 14px', background: C.chao }}
            >
              {botoes}
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-1">
          {plano}
          <main className="flex min-w-0 flex-1 flex-col" style={{ padding: '22px 26px' }}>
            <div
              className="mx-auto flex w-full flex-1 flex-col"
              style={{ maxWidth: 1080, gap: 16 }}
            >
              {children}
              {recado}
              {botoes ? (
                <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
                  {botoes}
                </div>
              ) : null}
            </div>
          </main>
        </div>
      )}
    </div>
  )
}

export function PlayerDoConstrutor({
  abrirTreino,
  outraProva,
  simulado,
  ...props
}: PropsDoSimulado & Readonly<{ simulado: Simulado }>) {
  const [ref, retrato] = useRetrato(LARGURA_CONSTRUTOR)
  const estado = useSimulado({
    ...props,
    simulado,
    faixa: 'construtor',
    falas: FALAS_DO_CONSTRUTOR,
    comBandeira: true,
  })
  const {
    total,
    ultima,
    tela,
    q,
    resp,
    marcadas,
    quantasMarcadas,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    entrega,
    treino,
    encerrada,
    correcao,
    faltam,
  } = estado
  const outra = useOutraProva(!!correcao, outraProva)
  const questao = simulado.questoes[q] as Questao
  const trechos = simulado.trechos.length
  const comQuestao = tela === 'questao' || tela === 'correcao'
  const estados: EstadoDaQuestao[] = simulado.questoes.map((_, i) => ({
    estado: correcao
      ? correcao[i]?.acertou
        ? 'certa'
        : 'errada'
      : resp[i]
        ? 'respondida'
        : puladas.has(i)
          ? 'pulada'
          : 'sem resposta',
    marcada: marcadas[i] === true,
    atual: comQuestao && q === i,
  }))
  const abertura = textosDaAberturaDoConstrutor(simulado)
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = (simulado.trechos[pausaDoTrecho]?.fim ?? 0) + 1
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}`
  const pausaFeitas = `${vistas} de ${total} questões já vistas`
  const pausaMarcadas = marcadasNaPausa(quantasMarcadas)
  const explicacao = quantasMarcadas
    ? 'As com bolinha amarela você marcou para revisar. Toque numa questão para ver ou mudar.'
    : 'Toque numa questão para ver ou mudar. Quando quiser, entregue.'
  const aviso = avisoDaProva(simulado, resp, faltam, quantasMarcadas)
  const pontosDaProva = textoDosPontos(correcao)
  const acertos = correcao?.filter((c) => c.acertou).length ?? 0
  const treinos = correcao ? valeTreinarNoConstrutor(simulado, correcao, retrato ? 3 : 4) : []
  const corr = correcao?.[q]
  const suaResposta = corr ? suaRespostaNoConstrutor(questao, corr) : ''
  const rotuloDaQuestao = `${trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos} · ` : ''}Questão ${q + 1} de ${total}`

  const ouvir: string[] =
    tela === 'inicio'
      ? abertura.ouvir
      : tela === 'questao'
        ? leituraDaQuestao(questao)
        : tela === 'pausa'
          ? [`${pausaTitulo}.`, `${pausaFeitas}.`, RESPIRE, pausaMarcadas]
          : tela === 'revisar'
            ? ['O plano da prova.', explicacao, ...(confirmar ? [aviso] : [])]
            : tela === 'resultado'
              ? [
                  'Você entregou o simulado.',
                  `Acertou ${acertos} de ${total}.`,
                  ...(pontosDaProva ? [pontosDaProva] : []),
                  'Vale treinar:',
                  ...treinos,
                ]
              : [
                  ...leituraDaQuestao(questao),
                  ...(corr?.certaTexto ? [`A resposta: ${corr.certaTexto}.`] : []),
                  `Sua resposta: ${suaResposta}`,
                  ...(corr?.comoPensar ? [`Como pensar: ${corr.comoPensar}`] : []),
                ]

  const telaAtual =
    tela === 'inicio' ? (
      <TelaInicioDoConstrutor
        retrato={retrato}
        subtitulo={abertura.subtitulo}
        cartoes={abertura.cartoes}
        relogio={retrato ? abertura.relogio : abertura.relogioLongo}
        acao={{
          rotulo: retrato ? 'Começar' : 'Começar o simulado',
          onClick: () => estado.irQuestao(0),
        }}
      />
    ) : tela === 'questao' ? (
      <TelaQuestaoDoConstrutor
        retrato={retrato}
        questao={questao}
        rotuloDaQuestao={rotuloDaQuestao}
        valor={resp[q] ?? null}
        disabled={entrega.enviando}
        onResponder={estado.responder}
      />
    ) : tela === 'pausa' ? (
      <TelaPausaDoConstrutor
        retrato={retrato}
        titulo={pausaTitulo}
        feitas={pausaFeitas}
        respire={RESPIRE}
        marcadas={pausaMarcadas}
        onContinuar={() => estado.irQuestao(q + 1)}
        onPlano={estado.irRevisar}
      />
    ) : tela === 'revisar' ? (
      <TelaPlanoDoConstrutor
        retrato={retrato}
        estados={estados}
        explicacao={explicacao}
        confirmar={confirmar}
        aviso={aviso}
        entrega={entrega}
        onAbrir={estado.irQuestao}
        onEntregar={estado.entregar}
        onEntregarAssim={() => void estado.enviarTudo()}
        onVoltar={() => setConfirmar(false)}
      />
    ) : tela === 'resultado' && correcao ? (
      <TelaResultadoDoConstrutor
        retrato={retrato}
        total={total}
        acertos={acertos}
        correcao={correcao}
        treinos={treinos}
        onVer={estado.verCorrecao}
        outraProva={outra.acao}
      />
    ) : corr ? (
      <TelaCorrecaoDoConstrutor
        retrato={retrato}
        questao={questao}
        total={total}
        correcao={corr}
        suaResposta={suaResposta}
        treino={treino?.[chaveDoTreino(corr)] ?? null}
        onTreinar={(href) => (abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href))}
      />
    ) : null

  const marcada = marcadas[q] === true
  const proxima =
    q >= ultima
      ? retrato
        ? 'Ver o plano'
        : 'Ir para o plano'
      : questao.tipo === 'numero' && resp[q]
        ? 'Guardar e seguir'
        : rotuloDeSeguir(simulado, !!resp[q], retrato)
  const botoes =
    tela === 'questao' ? (
      <>
        <button
          type="button"
          aria-pressed={marcada}
          aria-label={retrato ? 'Revisar depois' : undefined}
          onClick={estado.marcar}
          disabled={entrega.enviando}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center active:translate-y-[3px] disabled:opacity-60"
          style={{
            width: retrato ? 112 : undefined,
            minHeight: retrato ? 60 : 56,
            border: 0,
            borderRadius: 16,
            padding: retrato ? 0 : '0 18px',
            gap: retrato ? 6 : 8,
            fontWeight: 900,
            fontSize: retrato ? 16 : 18,
            color: C.tinta,
            background: marcada ? C.sol : '#fff',
            boxShadow: marcada ? `0 5px 0 ${C.solEscuro}` : SOMBRA_BRANCA,
          }}
        >
          <IconeBandeira />
          {retrato ? 'Revisar' : marcada ? 'Marcada para revisar' : 'Revisar depois'}
        </button>
        {retrato ? null : <div className="flex-1" />}
        <BotaoC
          tipo="branco"
          onClick={estado.pular}
          disabled={entrega.enviando}
          altura={retrato ? 60 : 56}
          fonte={retrato ? 17 : 19}
          largura={retrato ? 88 : undefined}
          style={retrato ? { padding: 0 } : undefined}
        >
          {retrato ? 'Pular' : 'Pular por agora'}
        </BotaoC>
        <BotaoC
          onClick={() => estado.avancar()}
          altura={retrato ? 60 : 56}
          fonte={retrato ? 17 : 19}
          largura={retrato ? undefined : 210}
          style={retrato ? { flex: 1, padding: '0 10px' } : undefined}
        >
          {proxima}
        </BotaoC>
      </>
    ) : tela === 'correcao' ? (
      <>
        {retrato ? null : <div className="flex-1" />}
        {(
          [
            ['Anterior', () => estado.corrPasso(-1), q === 0, 'branco'],
            ['Resultado', estado.irResultado, false, 'branco'],
            ['Próxima', () => estado.corrPasso(1), q >= ultima, 'acao'],
          ] as const
        ).map(([rotulo, onClick, disabled, tipo]) => (
          <BotaoC
            key={rotulo}
            tipo={tipo}
            onClick={onClick}
            disabled={disabled}
            altura={retrato ? 54 : 56}
            fonte={retrato ? 16 : 19}
            style={retrato ? { flex: 1, padding: '0 6px' } : undefined}
          >
            {rotulo}
          </BotaoC>
        ))}
      </>
    ) : null

  const abrirNoPlano = encerrada
    ? estado.verCorrecao
    : entrega.enviando
      ? undefined
      : estado.irQuestao
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela={tela}
      fala={fala}
      aviso={estado.aviso ?? outra.erro}
      botoes={botoes}
      barra={
        <BarraDoConstrutor
          retrato={retrato}
          simulado={simulado}
          estados={estados}
          contador={!encerrada && tela !== 'inicio' ? `${q + 1}/${total}` : null}
          contadorLongo={comQuestao ? `Questão ${q + 1} de ${total}` : `${total} questões`}
          onPlano={entrega.enviando ? undefined : estado.irRevisar}
          ouvir={ouvir}
          ouvirChave={`${tela}:${q}:${confirmar}`}
          onOuvir={estado.ouviu}
          onSair={() => void estado.sair()}
          saindo={estado.saindo}
        />
      }
      plano={
        <PlanoDaProva
          simulado={simulado}
          estados={estados}
          trechoAtual={comQuestao ? questao.trecho : null}
          encerrada={!!encerrada}
          fala={fala}
          onAbrir={abrirNoPlano}
        />
      }
    >
      {telaAtual}
    </Casca>
  )
}

/**
 * A ficha do simulado do Construtor (a abertura fora da tentativa): a mesma casca, com a ação de
 * quem hospeda (Começar, Continuar ou Ver o resultado) e o plano vazio. Com a prova entregue,
 * `outraProva` põe o segundo botão ao lado ("Fazer de novo" ou "Fazer outra prova").
 */
export function AberturaDoConstrutor({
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
  const [ref, retrato] = useRetrato(LARGURA_CONSTRUTOR)
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  const total = simulado.questoes.length
  const abertura = textosDaAberturaDoConstrutor(simulado)
  const estados: EstadoDaQuestao[] = simulado.questoes.map(() => ({
    estado: 'sem resposta',
    marcada: false,
    atual: false,
  }))
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela="ficha"
      fala={FALAS_DO_CONSTRUTOR.inicio}
      aviso={null}
      botoes={null}
      barra={
        <BarraDoConstrutor
          retrato={retrato}
          simulado={simulado}
          estados={estados}
          contador={null}
          contadorLongo={`${total} questões`}
          ouvir={abertura.ouvir}
          ouvirChave="ficha"
          onSair={onSair}
          saindo={false}
        />
      }
      plano={
        <PlanoDaProva
          simulado={simulado}
          estados={estados}
          trechoAtual={null}
          encerrada={false}
          fala={FALAS_DO_CONSTRUTOR.inicio}
        />
      }
    >
      <TelaInicioDoConstrutor
        retrato={retrato}
        subtitulo={abertura.subtitulo}
        cartoes={abertura.cartoes}
        relogio={retrato ? abertura.relogio : abertura.relogioLongo}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
      />
    </Casca>
  )
}
