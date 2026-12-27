'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { Botao, BotaoComFigura, desde, Selo } from '@sistemazero/ui/kids'
import type { QuestaoNoPlano } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Flag, Grid3x3 } from 'lucide-react'
import { useMemo } from 'react'
import { type FalasDoSimulado, type PropsDoSimulado, useSimulado } from './estado'
import {
  type Correcao,
  chaveDoTreino,
  faltamTexto,
  leituraDaQuestao,
  lerSimulado,
  type Questao,
  rotuloDaMissao,
  type Simulado,
  textoDosPontos,
  valeTreinar,
} from './modelo'
import { ehDeComputacao, quaisFaltam, rotuloDeSeguir } from './modelo-computacao'
import {
  avisoDaProva,
  marcadasNaPausa,
  rotuloDoTreino,
  suaRespostaNoConstrutor,
  textosDaAberturaDoConstrutor,
  valeTreinarNoConstrutor,
} from './modelo-construtor'
import { textoDaSuaResposta, textosDaAbertura } from './modelo-explorador'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import { CorrecaoDaQuestao, PeDaCorrecao, type TreinoDaCorrecao } from './prova/correcao'
import { ProvaNaoAbriu, SeguirDeLa } from './prova/erros'
import {
  AberturaDaProva,
  JanelaDeEntrega,
  PausaDaProva,
  PeDaEntrega,
  PeDoResultado,
  PlanoInteiro,
  ResultadoDaProva,
} from './prova/momentos'
import { trechosNoPlano } from './prova/plano'
import {
  AlternativasDaQuestao,
  BalaoDaProva,
  FolhaDaFigura,
  type Legenda,
  PalcoDaQuestao,
  PlanoAoLado,
  RespostaEmNumero,
} from './prova/questao'
import {
  type Leitura,
  lugarDaProva,
  PeDaProva,
  QuestaoDaVez,
  TelaDaProva,
  useTamanhoDaTela,
} from './prova/tela'
import { rotuloDoJogo } from './treino-computacao'

/**
 * A prova do Explorador (7 e 8 anos) e do Construtor (9 e 10 anos): questões de escolha, com pausa
 * entre os trechos, a entrega e a correção. No Construtor entram o plano da prova ao lado, a
 * bandeirinha de revisar depois, o rabisco na figura e a resposta em número.
 */
export type FaixaDaCrianca = 'explorador' | 'construtor'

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

const RESPIRE_CONSTRUTOR =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'

const LEGENDA: Record<FaixaDaCrianca, Legenda> = {
  explorador: [
    { estado: 'respondida', nome: 'Respondida' },
    { estado: 'pulada', nome: 'Pulada' },
  ],
  construtor: [
    { estado: 'respondida', nome: 'Respondida' },
    { estado: 'marcada', nome: 'Para revisar' },
    { estado: 'pulada', nome: 'Pulada' },
  ],
}

const RESPIRE_EXPLORADOR =
  'Respire fundo e estique os braços. Se quiser parar, pode sair: fica tudo guardado para continuar outro dia.'

const VERDE = 'Verde é a que você acertou. Toque numa questão para ver a correção.'

/** O convite, os cartões e a frase do tempo, com os números da prova. */
function aberturaDaCrianca(simulado: Simulado, faixa: FaixaDaCrianca) {
  if (faixa === 'explorador') {
    const { cartoes, convite, relogio, ouvir } = textosDaAbertura(simulado)
    return { cartoes, convite: `Hoje é dia de simulado! ${convite}`, apoio: relogio, ouvir }
  }
  const { cartoes, subtitulo, relogioLongo, ouvir } = textosDaAberturaDoConstrutor(simulado)
  return { cartoes, convite: `Hoje é dia de simulado. ${subtitulo}`, apoio: relogioLongo, ouvir }
}

// ── A prova ───────────────────────────────────────────────────────────────────────────────

export function PlayerDaCrianca({
  faixa,
  abrirTreino,
  outraProva,
  simulado,
  ...props
}: PropsDoSimulado & Readonly<{ simulado: Simulado; faixa: FaixaDaCrianca }>) {
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const comPlano = desde(faixa, 'construtor')
  const estado = useSimulado({
    ...props,
    simulado,
    faixa,
    falas: comPlano ? FALAS_DO_CONSTRUTOR : FALAS_DO_EXPLORADOR,
    comBandeira: comPlano,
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
    correcao,
    faltam,
  } = estado
  const outra = useOutraProva(!!correcao, outraProva)
  const questao = simulado.questoes[q] as Questao
  const trechos = simulado.trechos.length
  const lugar = lugarDaProva(simulado, faixa)
  const celular = tamanho === 'celular'

  // ── Os textos ──
  const abertura = aberturaDaCrianca(simulado, faixa)
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}${comPlano ? '' : '!'}`
  const vistas = (simulado.trechos[pausaDoTrecho]?.fim ?? 0) + 1
  const pausaFeitas = `Você já passou por ${vistas} das ${total} questões.`
  const pausaMarcadas = comPlano ? marcadasNaPausa(quantasMarcadas) : null
  const respire = comPlano ? RESPIRE_CONSTRUTOR : RESPIRE_EXPLORADOR
  const doPlano = quantasMarcadas
    ? 'As com bandeirinha você marcou para revisar. Toque numa questão para ver ou mudar.'
    : 'Toque numa questão para ver ou mudar. Quando quiser, entregue.'
  const aviso = comPlano
    ? avisoDaProva(simulado, resp, faltam, quantasMarcadas)
    : `${ehDeComputacao(simulado) ? `${quaisFaltam(resp)}.` : faltamTexto(faltam)} Quer entregar mesmo assim?`
  const tituloDoPlano = comPlano ? 'O plano da prova' : `As ${total} questões`
  const entregou = `Você entregou o simulado${comPlano ? '' : '!'}`
  const pontosDaProva = textoDosPontos(correcao)
  const acertos = correcao?.filter((c) => c.acertou).length ?? 0
  const treinos = !correcao
    ? []
    : comPlano
      ? valeTreinarNoConstrutor(simulado, correcao, 4)
      : valeTreinar(simulado, correcao, 3).split('\n')
  const corr = correcao?.[q]
  const suaResposta = !corr
    ? ''
    : comPlano
      ? suaRespostaNoConstrutor(questao, corr)
      : textoDaSuaResposta(questao, corr)

  const textos: readonly string[] =
    tela === 'inicio'
      ? abertura.ouvir
      : tela === 'questao'
        ? leituraDaQuestao(questao)
        : tela === 'pausa'
          ? [pausaTitulo, pausaFeitas, ...(pausaMarcadas ? [pausaMarcadas] : []), respire]
          : tela === 'revisar'
            ? confirmar
              ? [aviso]
              : [`${tituloDoPlano}.`, doPlano]
            : tela === 'resultado'
              ? [
                  entregou,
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
  const leitura: Leitura = {
    textos,
    chave: `${tela}:${q}:${confirmar}`,
    aoOuvir: estado.ouviu,
  }

  // ── O plano ──
  const noPlano = simulado.questoes.map((x, i): QuestaoNoPlano & { trecho: number } => ({
    numero: i + 1,
    posicao: i,
    trecho: x.trecho,
    atual: tela === 'questao' && q === i,
    estado: marcadas[i] ? 'marcada' : resp[i] ? 'respondida' : puladas.has(i) ? 'pulada' : 'livre',
    rotulo: `Questão ${i + 1}, ${resp[i] ? 'respondida' : puladas.has(i) ? 'pulada' : 'sem resposta'}${
      marcadas[i] ? ', marcada para revisar' : ''
    }`,
  }))
  const plano = trechosNoPlano(trechos, noPlano)
  const abrir = entrega.enviando ? undefined : estado.irQuestao

  const treinoDa = (c: Correcao): TreinoDaCorrecao | null => {
    const href = treino?.[chaveDoTreino(c)]
    if (!href) return null
    return {
      href,
      rotulo: c.jogo
        ? rotuloDoJogo(c.jogo)
        : c.missao
          ? rotuloDaMissao(c.missao)
          : comPlano
            ? rotuloDoTreino(c.aula ?? 0)
            : `Treinar: jogo ${String(c.aula).padStart(2, '0')} do Explorador`,
    }
  }
  const onTreinar = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)
  const sair = () => void estado.sair()

  const daQuestao = (trecho: string | null) => (
    <QuestaoDaVez trecho={trecho} questao={q + 1} total={total} tamanho={tamanho} />
  )
  const verPlano = (nome: string, curto?: string) => (
    <Botao papel="outro" icone={Grid3x3} emPeNoCelular={curto} onClick={estado.irRevisar}>
      {nome}
    </Botao>
  )

  // ── O que aparece ──
  const [meio, miolo, pe] = (() => {
    if (tela === 'inicio')
      return [
        null,
        <AberturaDaProva
          key="inicio"
          leitura={leitura}
          convite={abertura.convite}
          cartoes={abertura.cartoes}
          apoio={abertura.apoio}
          acao={{
            rotulo: comPlano ? 'Começar o simulado' : 'Começar',
            onClick: () => estado.irQuestao(0),
          }}
        />,
        null,
      ]
    if (tela === 'questao') {
      const respondida = !!resp[q]
      const seguir =
        q >= ultima
          ? comPlano
            ? 'Ir para o plano'
            : 'Revisar e entregar'
          : comPlano && questao.tipo === 'numero' && respondida
            ? 'Guardar e seguir'
            : rotuloDeSeguir(simulado, respondida, tamanho !== 'grande')
      return [
        daQuestao(trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos}` : null),
        <>
          <BalaoDaProva leitura={leitura} aviso={estado.aviso}>
            {questao.enunciado}
          </BalaoDaProva>
          <PalcoDaQuestao
            lugar={lugar}
            plano={
              comPlano && tamanho === 'grande' ? (
                <PlanoAoLado trechos={plano} legenda={LEGENDA[faixa]} abrir={abrir} />
              ) : null
            }
            esquerda={
              questao.figura ? (
                <FolhaDaFigura key={questao.stepId} questao={questao} rabisco={comPlano} />
              ) : null
            }
          >
            {questao.tipo === 'numero' ? (
              <RespostaEmNumero
                valor={resp[q] ?? ''}
                unidade={questao.unidade}
                desligada={entrega.enviando}
                onMudar={(novo) => estado.responder(novo || null)}
              />
            ) : (
              <AlternativasDaQuestao
                questao={questao}
                valor={resp[q] ?? null}
                desligada={entrega.enviando}
                onEscolher={estado.responder}
              />
            )}
          </PalcoDaQuestao>
        </>,
        <PeDaProva
          key="pe"
          tamanho={tamanho}
          saida={
            <Botao
              papel="outro"
              icone={ChevronRight}
              disabled={entrega.enviando}
              onClick={estado.pular}
            >
              {celular ? 'Pular' : 'Pular por agora'}
            </Botao>
          }
          acao={
            estado.aviso ? (
              <Botao papel="denovo" grande onClick={estado.guardarDeNovo}>
                Tentar de novo
              </Botao>
            ) : (
              <Botao
                papel="terminar"
                icone={ArrowRight}
                iconeNoFim
                grande
                onClick={() => estado.avancar()}
              >
                {seguir}
              </Botao>
            )
          }
        >
          {comPlano ? null : q > 0 ? (
            <Botao
              papel="outro"
              icone={ArrowLeft}
              disabled={entrega.enviando}
              onClick={() => estado.irQuestao(q - 1)}
            >
              Anterior
            </Botao>
          ) : null}
          {comPlano ? (
            <BotaoComFigura
              icone={Flag}
              cor="amarelo"
              aria-pressed={marcadas[q] === true}
              aria-label={celular ? 'Revisar depois' : undefined}
              disabled={entrega.enviando}
              onClick={estado.marcar}
            >
              {celular ? 'Revisar' : marcadas[q] ? 'Marcada para revisar' : 'Revisar depois'}
            </BotaoComFigura>
          ) : null}
          {comPlano && tamanho !== 'grande' ? verPlano(celular ? 'Plano' : 'Plano da prova') : null}
          {tamanho === 'grande' ? (
            <Selo tipo="feito" icone={Check}>
              Dá para mudar até entregar
            </Selo>
          ) : null}
        </PeDaProva>,
      ]
    }
    if (tela === 'pausa')
      return [
        daQuestao(`Trecho ${pausaDoTrecho + 1} de ${trechos}`),
        <PausaDaProva
          key="pausa"
          titulo={pausaTitulo}
          leitura={leitura}
          feitas={pausaFeitas}
          feitos={pausaDoTrecho + 1}
          trechos={trechos}
          texto={respire}
        >
          {pausaMarcadas ? <p>{pausaMarcadas}</p> : null}
        </PausaDaProva>,
        <PeDaProva
          key="pe"
          tamanho={tamanho}
          emPilha
          acao={
            <Botao papel="seguir" grande onClick={() => estado.irQuestao(q + 1)}>
              Continuar
            </Botao>
          }
        >
          {verPlano(comPlano ? 'Ver o plano da prova' : 'Ver as questões')}
        </PeDaProva>,
      ]
    if (tela === 'revisar')
      return [
        <h2 key="plano" className="kz-nome">
          {tituloDoPlano}
        </h2>,
        <PlanoInteiro
          key="plano"
          leitura={leitura}
          frase={doPlano}
          aviso={entrega.erro ?? estado.aviso}
          lugar={lugar}
          trechos={plano}
          legenda={LEGENDA[faixa]}
          rotulo={`As ${total} questões`}
          abrir={abrir}
        />,
        <PeDaEntrega
          key="pe"
          tamanho={tamanho}
          entrega={entrega}
          onEntregar={estado.entregar}
          onTentar={() => void estado.enviarTudo()}
        />,
      ]
    if (tela === 'resultado' && correcao)
      return [
        null,
        <ResultadoDaProva
          key="resultado"
          tamanho={tamanho}
          titulo={entregou}
          leitura={leitura}
          conta={`Acertou ${acertos} de ${total}${pontosDaProva ? ` · ${pontosDaProva}` : ''}`}
          notas={correcao.map((c, i) => ({
            numero: i + 1,
            certa: c.acertou,
            rotulo: `Questão ${i + 1}, ${c.acertou ? 'acertou' : 'vale treinar'}`,
          }))}
          abrir={estado.verCorrecao}
          frase={VERDE}
          folhas={[{ titulo: 'Vale treinar', frases: treinos }]}
          falha={outra.erro}
        />,
        <PeDoResultado
          key="pe"
          tamanho={tamanho}
          onVer={() => estado.verCorrecao()}
          outraProva={outra.acao}
          onMapa={sair}
        />,
      ]
    if (corr)
      return [
        daQuestao('Correção'),
        <CorrecaoDaQuestao
          key={questao.stepId}
          leitura={leitura}
          lugar={lugar}
          questao={questao}
          correcao={corr}
          suaResposta={suaResposta}
          comoPensar={corr.comoPensar}
          treino={treinoDa(corr)}
          onTreinar={onTreinar}
        />,
        <PeDaCorrecao
          key="pe"
          tamanho={tamanho}
          primeira={q === 0}
          ultima={q >= ultima}
          onPasso={estado.corrPasso}
          onResultado={estado.irResultado}
        />,
      ]
    return [null, null, null]
  })()

  return (
    <TelaDaProva
      faixa={faixa}
      simulado={simulado}
      tela={tela}
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={sair}
      saindo={estado.saindo}
      meio={meio}
      fala={fala}
      pe={pe}
      janela={
        estado.emOutroLugar ? (
          <SeguirDeLa faixa={faixa} onSeguir={estado.seguirDeLa} />
        ) : confirmar ? (
          <JanelaDeEntrega
            leitura={leitura}
            aviso={aviso}
            faltam={noPlano.filter((x) => x.estado !== 'respondida')}
            abrir={(i) => {
              setConfirmar(false)
              estado.irQuestao(i)
            }}
            onVoltar={() => setConfirmar(false)}
            onEntregar={() => void estado.enviarTudo()}
          />
        ) : null
      }
    >
      {miolo}
    </TelaDaProva>
  )
}

// ── A abertura fora da tentativa ──────────────────────────────────────────────────────────

/** A ficha do simulado: a mesma abertura, com a ação de quem hospeda. */
export function AberturaDaCrianca({
  faixa,
  content,
  acao,
  outraProva,
  mensagem,
  onSair,
}: Readonly<{
  faixa: FaixaDaCrianca
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  /** Com a prova entregue: "Fazer de novo" ou "Fazer outra prova". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
}>) {
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <ProvaNaoAbriu faixa={faixa} onSair={onSair} />
  const abertura = aberturaDaCrianca(simulado, faixa)
  return (
    <TelaDaProva
      faixa={faixa}
      simulado={simulado}
      tela="ficha"
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={onSair}
    >
      <AberturaDaProva
        leitura={{ textos: abertura.ouvir, chave: 'ficha' }}
        convite={abertura.convite}
        cartoes={abertura.cartoes}
        apoio={abertura.apoio}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
      />
    </TelaDaProva>
  )
}
