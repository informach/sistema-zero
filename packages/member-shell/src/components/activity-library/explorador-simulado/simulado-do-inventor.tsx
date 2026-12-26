'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { Botao, BotaoComFigura } from '@sistemazero/ui/kids'
import type { QuestaoNoPlano } from '@sistemazero/ui/kids/jogo'
import { ArrowRight, Check, ChevronRight, Flag, Grid3x3 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type FalasDoSimulado, type PropsDoSimulado, useSimulado } from './estado'
import type { MidiaDaExplicacao } from './midia-da-explicacao'
import {
  type Correcao,
  explicacaoFeita,
  lerSimulado,
  type Questao,
  rotuloDaMissao,
  type Simulado,
  textoDosPontos,
} from './modelo'
import { ehSegundaFase, resumoDosItensC, valeTreinarNoArquiteto } from './modelo-arquiteto-telas'
import { rotuloDeSeguir } from './modelo-computacao'
import { suaRespostaNoConstrutor } from './modelo-construtor'
import { jogoDaAulaDoInventor } from './modelo-inventor'
import {
  avisoDeEntregaDoInventor,
  conferiuESupos,
  conviteAComparar,
  leituraDaCorrecaoDoInventor,
  leituraDaQuestaoDoInventor,
  ritmoDosTrechos,
  rotuloDoTreinoDoInventor,
  separarSimbolos,
  somaDaSegundaFase,
  textosDaAberturaDoInventor,
  tituloDaAbertura,
  type Unidade,
  unidadeDoPasso,
  unidadesDaProva,
  valeTreinarNoInventor,
  verificarNaPausa,
} from './modelo-inventor-telas'
import { useNotasDaRevisao } from './notas-da-revisao'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import { CorrecaoDaQuestao, PeDaCorrecao, type TreinoDaCorrecao } from './prova/correcao'
import { ProvaNaoAbriu, SeguirDeLa } from './prova/erros'
import { RespostaExplicada, useExplicacao } from './prova/explicacao'
import {
  CorrecaoDosItens,
  compararComASua,
  type ItemCorrigido,
  type ItemNaAba,
  NotaDoItemC,
  QuestaoEmItens,
} from './prova/itens'
import {
  AberturaDaProva,
  BotaoDoTempo,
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
 * A prova do Inventor (11 e 12 anos): a do Construtor e, por cima, "Conferi" e "Vou verificar", o
 * relógio que só aparece se a pessoa pedir, o ritmo de cada trecho e a 2ª fase em itens, com o c
 * explicado escrevendo, desenhando ou falando (falar só com a permissão dos pais). Depois da entrega,
 * a própria pessoa compara o c com a rubrica e se dá a nota (`notas-da-revisao.tsx`).
 */

const RESPIRE =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'

const LEGENDA: Legenda = [
  { estado: 'respondida', nome: 'Respondida' },
  { estado: 'conferida', nome: 'Conferi' },
  { estado: 'marcada', nome: 'Vou verificar' },
  { estado: 'pulada', nome: 'Pulada' },
]

export type PropsDoInventor = PropsDoSimulado &
  Readonly<{
    /** Os pais permitem gravar a voz (o "Falar" do item c). */
    gravarFala?: boolean
    /** O envio do desenho e da fala do item c (sem ele, o item c fica só com Escrever). */
    midia?: MidiaDaExplicacao
  }>

function falasDoInventor(
  unidades: readonly Unidade[],
  daUnidade: readonly number[],
  simulado: Simulado,
  verificar: () => number,
  porTrecho: number,
): FalasDoSimulado {
  const n = (i: number) => unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
  return {
    inicio: 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.',
    questao: (i) => {
      const item = simulado.questoes[i]?.item
      return item
        ? `Questão ${n(i)}, item ${item.letra}. Toque em Ouvir se quiser que eu leia.`
        : `Questão ${n(i)}. Toque em Ouvir se quiser que eu leia.`
    },
    marcado: 'Marcado. Já conferiu ou vai verificar depois?',
    pulou: 'Tudo bem. Ela fica no plano para depois.',
    pausa: (t) => `Fim do trecho ${t + 1}. Hora de uma pausa.`,
    todas: () =>
      verificar()
        ? 'Esse é o plano da prova. Volte nas amarelas antes de entregar.'
        : 'Esse é o plano da prova. Quando quiser, entregue.',
    irRevisar: () => 'Esse é o plano da prova.',
    confirmar: () => 'Antes de entregar: veja o que falta e o que ficou para verificar.',
    entregando: 'Entregando…',
    entregue: 'Pronto! Agora dá para ver a correção de cada questão.',
    naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
    resultado: 'Esse é o seu resultado.',
    acertou: (k) => `Você acertou a ${n(k)}.`,
    vamosVer: (k) => `Vamos ver a ${n(k)} juntos.`,
    bandeira: (ligada) => (ligada ? 'Anotado como hipótese.' : 'Tirei a marca.'),
    confianca: (marca) =>
      marca === 'conferi'
        ? simulado.materia === 'computacao'
          ? 'Anotado: você conferiu. Como conferiu? Lendo de novo, testando um caso ou por outro caminho.'
          : 'Anotado: você conferiu. Como conferiu? Testando um caso, refazendo a conta ou pelo desenho.'
        : marca === 'verificar'
          ? 'Anotado como hipótese. Ela aparece amarela no plano para você voltar.'
          : 'Tirei a marca.',
    semResposta: 'Responda primeiro. Depois diga se conferiu.',
    tirouConferi: 'Você mudou a resposta, então tirei o “conferi”. Confira a nova.',
    tempo: (ligado) =>
      ligado
        ? `Mostrando o tempo. O ritmo sugerido aparece no plano: uns ${porTrecho} minutos por trecho.`
        : 'Escondi o tempo. Ele continua indo para o relatório.',
  }
}

/** O convite e os cartões, com os números da prova. */
function aberturaDoInventor(simulado: Simulado, celular: boolean) {
  const { subtitulo, cartoes, guardado, ouvir } = textosDaAberturaDoInventor(simulado)
  return {
    convite: `${tituloDaAbertura(simulado, celular)}. ${subtitulo}`,
    cartoes,
    guardado,
    ouvir,
  }
}

export function PlayerDoInventor({
  abrirTreino,
  outraProva,
  simulado,
  gravarFala = false,
  midia,
  ...props
}: PropsDoInventor & Readonly<{ simulado: Simulado }>) {
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const unidades = useMemo(() => unidadesDaProva(simulado), [simulado])
  const daUnidade = useMemo(() => unidadeDoPasso(unidades), [unidades])
  const ritmo = ritmoDosTrechos(simulado.minutos, simulado.trechos.length)
  const verificarRef = useRef(0)
  const falas = useMemo(
    () =>
      falasDoInventor(
        unidades,
        daUnidade,
        simulado,
        () => verificarRef.current,
        Math.round(simulado.minutos / Math.max(1, simulado.trechos.length)),
      ),
    [unidades, daUnidade, simulado],
  )
  const estado = useSimulado({
    ...props,
    simulado,
    faixa: 'inventor',
    falas,
    comBandeira: true,
    comConferi: true,
    comRelogio: true,
  })
  const {
    ultima,
    tela,
    q,
    resp,
    marcadas,
    conferidas,
    explicacoes,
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
    tempoAVista,
  } = estado
  verificarRef.current = quantasMarcadas
  const outra = useOutraProva(!!correcao, outraProva)
  // O item c é conferido pela própria pessoa: a nota dela entra na soma e na cor da questão.
  const revisao = useNotasDaRevisao(props.initial.attempt.id, simulado, explicacoes)
  const { notas } = revisao
  const explicacao = useExplicacao({ simulado, estado, midia, gravarFala })
  const M = unidades.length
  const questao = simulado.questoes[q] as Questao
  const unidadeAtual = daUnidade[q] ?? 0
  const unidade = unidades[unidadeAtual] as Unidade
  const trechos = simulado.trechos.length
  const lugar = lugarDaProva(simulado, 'inventor')
  const grande = tamanho === 'grande'
  const celular = tamanho === 'celular'

  // O relógio à vista anda de 15 em 15 segundos (os minutos na barra e no plano).
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tempoAVista || encerrada) return
    const id = setInterval(() => setTique((n) => n + 1), 15_000)
    return () => clearInterval(id)
  }, [tempoAVista, encerrada])
  const minutos = Math.floor(estado.tempoDeProvaMs() / 60_000)
  const tempo = (
    <BotaoDoTempo
      aVista={tempoAVista}
      minutos={tela === 'inicio' ? null : minutos}
      de={simulado.minutos}
      tamanho={tamanho}
      onAlternar={estado.alternarTempo}
    />
  )

  // ── O plano: a questão em itens é uma só ──
  const noPlano = unidades.map((u, k): QuestaoNoPlano & { trecho: number } => {
    const feitos = u.passos.filter((i) => resp[i]).length
    const inteira = feitos === u.passos.length
    const verificar = u.passos.some((i) => resp[i] && marcadas[i])
    const conferi = inteira && !verificar && u.passos.every((i) => conferidas[i])
    const pulada = !feitos && u.passos.some((i) => puladas.has(i))
    const dito = inteira
      ? 'respondida'
      : feitos
        ? `${feitos} de ${u.passos.length} itens`
        : pulada
          ? 'pulada'
          : 'sem resposta'
    return {
      numero: u.numero,
      posicao: k,
      trecho: u.trecho,
      atual: tela === 'questao' && unidadeAtual === k,
      estado: verificar
        ? 'marcada'
        : conferi
          ? 'conferida'
          : inteira
            ? 'respondida'
            : pulada
              ? 'pulada'
              : 'livre',
      rotulo: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, ${dito}${
        conferi ? ', conferida' : verificar ? ', vai verificar' : ''
      }`,
    }
  })
  const plano = trechosNoPlano(trechos, noPlano, (t) => {
    if (trechos === 1 && !tempoAVista) return null
    const daqui = unidades.filter((u) => u.trecho === t)
    const [a, b] = [daqui[0]?.numero, daqui[daqui.length - 1]?.numero]
    return (
      <span data-ritmo="">
        {tempoAVista
          ? `até uns ${ritmo[t]} min`
          : a === b
            ? `questão ${a}`
            : `questões ${a} a ${b}`}
      </span>
    )
  })
  const abrirUnidade = (k: number) => {
    const u = unidades[k]
    if (u) estado.irQuestao(u.passos.find((i) => !resp[i]) ?? (u.passos[0] as number))
  }
  const abrir = entrega.enviando ? undefined : abrirUnidade

  // ── Os textos ──
  const abertura = aberturaDoInventor(simulado, celular)
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = unidades.filter((u) => u.trecho <= pausaDoTrecho).length
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}`
  const pausaFeitas = `Você já passou por ${vistas} das ${M} questões.`
  const pausaVerificar = verificarNaPausa(quantasMarcadas)
  const pausaRitmo = tempoAVista
    ? `Você está em ${minutos} min. O ritmo sugerido para o fim deste trecho é uns ${ritmo[pausaDoTrecho]} min.`
    : 'O tempo está escondido. Se quiser treinar o ritmo, toque em “Mostrar o tempo”.'
  const explicacaoDoPlano = quantasMarcadas
    ? 'As amarelas são hipóteses que você quis verificar. Toque numa questão para ver ou mudar.'
    : 'Toque numa questão para ver ou mudar. Quando quiser, entregue.'
  const aviso = avisoDeEntregaDoInventor(simulado, resp, quantasMarcadas)

  // ── O resultado ──
  const corrigiveis = simulado.questoes.flatMap((x, i) => (x.tipo === 'explicacao' ? [] : [i]))
  const acertos = correcao ? corrigiveis.filter((i) => correcao[i]?.acertou).length : 0
  const segundaFase = ehSegundaFase(simulado)
  const pontosDaProva =
    segundaFase && correcao
      ? somaDaSegundaFase(simulado, correcao, notas)
      : textoDosPontos(correcao)
  const conta = `${segundaFase ? 'Itens a e b:' : 'Acertou'} ${acertos} de ${corrigiveis.length}${
    pontosDaProva ? ` · ${pontosDaProva}` : ''
  }`
  const itensC = resumoDosItensC(simulado, notas)
  const tempoFinal = estado.relogioFoiVisto ? `em ${minutos} min, de ${simulado.minutos}` : null
  const conferiu = correcao ? conferiuESupos(simulado, correcao, conferidas, marcadas) : []
  const convite = correcao ? conviteAComparar(simulado, correcao, notas) : null
  const treinos = !correcao
    ? []
    : convite
      ? [convite]
      : corrigiveis.length < simulado.questoes.length
        ? valeTreinarNoArquiteto(simulado, correcao, 4, jogoDaAulaDoInventor, notas)
        : valeTreinarNoInventor(simulado, correcao, 4)

  // ── A correção ──
  const corr = correcao?.[q]
  const treinoDa = ({ aula, missao, jogo: daProva }: Correcao): TreinoDaCorrecao | null => {
    const jogo = jogoDaAulaDoInventor(aula)
    const [chave, rotulo] = daProva
      ? [daProva.chave, rotuloDoJogo(daProva)]
      : missao
        ? [missao, rotuloDaMissao(missao)]
        : jogo
          ? [jogo, rotuloDoTreinoDoInventor(jogo)]
          : [null, '']
    const href = chave === null ? null : treino?.[chave]
    return href ? { rotulo, href } : null
  }
  const onTreinar = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)
  const itensCorrigidos: ItemCorrigido[] =
    correcao && unidade.itens
      ? unidade.passos.map((i) => {
          const x = simulado.questoes[i] as Questao
          const c = correcao[i] as Correcao
          return {
            questao: x,
            correcao: c,
            suaResposta: x.tipo === 'explicacao' ? '' : suaRespostaNoConstrutor(x, c),
            comoPensar: separarSimbolos(c.comoPensar).comoPensar,
            explicacao: explicacoes[i] ?? null,
          }
        })
      : []
  const itemC = itensCorrigidos.find((item) => item.questao.tipo === 'explicacao')
  const correcaoLida = !corr
    ? []
    : unidade.itens
      ? [
          questao.item?.contexto ?? '',
          ...itensCorrigidos.flatMap((it) => leituraDaCorrecaoDoInventor(it.questao, it.correcao)),
          ...(itemC
            ? [
                'Compare com a sua.',
                compararComASua(!explicacaoFeita(itemC.explicacao)),
                ...(itemC.correcao.rubrica ?? []),
              ]
            : []),
        ]
      : leituraDaCorrecaoDoInventor(questao, corr)

  const leitura: Leitura = {
    chave: `${tela}:${q}:${confirmar}`,
    aoOuvir: estado.ouviu,
    textos:
      tela === 'inicio'
        ? abertura.ouvir
        : tela === 'questao'
          ? leituraDaQuestaoDoInventor(questao, explicacao.comFala)
          : tela === 'pausa'
            ? [`${pausaTitulo}.`, pausaFeitas, pausaVerificar, pausaRitmo, RESPIRE]
            : tela === 'revisar'
              ? confirmar
                ? [aviso]
                : ['O plano da prova.', explicacaoDoPlano]
              : tela === 'resultado'
                ? [
                    'Você entregou o simulado.',
                    `${conta}.`,
                    ...(itensC ? [itensC] : []),
                    ...conferiu,
                    'Vale treinar:',
                    ...treinos,
                  ]
                : correcaoLida,
  }

  const sair = () => {
    explicacao.guardarDesenho()
    void estado.sair()
  }
  const daQuestao = (trecho: string | null) => (
    <QuestaoDaVez trecho={trecho} questao={unidade.numero} total={M} tamanho={tamanho} />
  )
  // As duas falas que pedem uma ação aparecem no balão; as outras ficam para o leitor de tela.
  const dica = [falas.semResposta, falas.tirouConferi].includes(fala) ? fala : null
  const verPlano = (nome: string) => (
    <Botao papel="outro" icone={Grid3x3} onClick={estado.irRevisar}>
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
          apoio={abertura.guardado}
          tempo={tempo}
          acao={{
            rotulo: celular ? 'Começar' : 'Começar o simulado',
            onClick: () => estado.irQuestao(0),
          }}
        />,
        null,
      ]
    if (tela === 'questao') {
      const respondida = !!resp[q]
      const seguir =
        q >= ultima
          ? celular
            ? 'Ver o plano'
            : 'Ir para o plano'
          : questao.item
            ? questao.item.letra === 'c'
              ? 'Guardar e seguir'
              : 'Próximo item'
            : rotuloDeSeguir(simulado, respondida, !grande)
      const aoLado = grande ? <PlanoAoLado trechos={plano} legenda={LEGENDA} abrir={abrir} /> : null
      const emNumero = (
        <RespostaEmNumero
          key={questao.stepId}
          valor={resp[q] ?? ''}
          unidade={questao.unidade}
          desligada={entrega.enviando}
          onMudar={(novo) => estado.responder(novo || null)}
        />
      )
      const abas = unidade.passos.map(
        (i): ItemNaAba => ({
          letra: simulado.questoes[i]?.item?.letra ?? 'a',
          passo: i,
          estado: !resp[i]
            ? 'falta'
            : conferidas[i]
              ? 'conferi'
              : marcadas[i]
                ? 'verificar'
                : 'feito',
        }),
      )
      return [
        daQuestao(trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos}` : null),
        questao.item ? (
          <QuestaoEmItens
            key="itens"
            leitura={leitura}
            aviso={estado.aviso}
            dica={dica}
            lugar={lugar}
            plano={aoLado}
            questao={questao}
            itens={abas}
            aberto={q}
            onAbrir={estado.irQuestao}
          >
            {questao.tipo === 'explicacao' ? (
              <RespostaExplicada
                questao={questao}
                item={explicacao.doItem(q)}
                desligada={entrega.enviando}
              />
            ) : (
              emNumero
            )}
          </QuestaoEmItens>
        ) : (
          <>
            <BalaoDaProva leitura={leitura} aviso={estado.aviso} dica={dica}>
              {questao.enunciado}
            </BalaoDaProva>
            <PalcoDaQuestao
              lugar={lugar}
              plano={aoLado}
              esquerda={
                questao.figura ? (
                  <FolhaDaFigura
                    key={questao.stepId}
                    questao={questao}
                    rabisco={simulado.materia !== 'computacao'}
                  />
                ) : null
              }
            >
              {questao.tipo === 'numero' ? (
                emNumero
              ) : (
                <AlternativasDaQuestao
                  questao={questao}
                  valor={resp[q] ?? null}
                  desligada={entrega.enviando}
                  onEscolher={estado.responder}
                />
              )}
            </PalcoDaQuestao>
          </>
        ),
        <PeDaProva
          key="pe"
          tamanho={tamanho}
          saida={
            questao.item ? null : (
              <Botao
                papel="outro"
                icone={ChevronRight}
                disabled={entrega.enviando}
                onClick={estado.pular}
              >
                {celular ? 'Pular' : 'Pular por agora'}
              </Botao>
            )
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
          <BotaoComFigura
            icone={Check}
            cor="verde"
            aria-label="Conferi esta resposta"
            aria-pressed={respondida && conferidas[q] === true}
            disabled={entrega.enviando}
            onClick={() => estado.marcarConfianca('conferi')}
          >
            Conferi
          </BotaoComFigura>
          <BotaoComFigura
            icone={Flag}
            cor="amarelo"
            aria-label="Vou verificar depois"
            aria-pressed={respondida && marcadas[q] === true}
            disabled={entrega.enviando}
            onClick={() => estado.marcarConfianca('verificar')}
          >
            Vou verificar
          </BotaoComFigura>
          {grande ? null : (
            <>
              {verPlano(celular ? 'Plano' : 'Plano da prova')}
              {tempo}
            </>
          )}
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
          texto={RESPIRE}
        >
          <p>{pausaVerificar}</p>
          <p data-ritmo-da-pausa="">{pausaRitmo}</p>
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
          {verPlano('Ver o plano da prova')}
          {tempo}
        </PeDaProva>,
      ]
    if (tela === 'revisar')
      return [
        <h2 key="plano" className="kz-nome">
          O plano da prova
        </h2>,
        <PlanoInteiro
          key="plano"
          leitura={leitura}
          frase={explicacaoDoPlano}
          aviso={entrega.erro ?? estado.aviso}
          lugar={lugar}
          trechos={plano}
          legenda={LEGENDA}
          rotulo={`As ${M} questões`}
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
          titulo="Você entregou o simulado"
          leitura={leitura}
          conta={conta}
          apoio={
            <>
              {itensC ? <p>{itensC}</p> : null}
              {tempoFinal ? (
                <p className="kz-apoio" data-tempo-final="">
                  {tempoFinal}
                </p>
              ) : null}
            </>
          }
          notas={simulado.questoes.map((x, i) => {
            const n = unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
            const nota = notas[i] ?? null
            const [certa, dito] =
              x.tipo === 'explicacao'
                ? nota === null
                  ? ([null, 'falta a sua nota'] as const)
                  : ([nota > 2, `você se deu ${nota}`] as const)
                : correcao[i]?.acertou
                  ? ([true, 'acertou'] as const)
                  : ([false, 'vale treinar'] as const)
            return {
              numero: x.item ? `${n}${x.item.letra}` : n,
              certa,
              rotulo: `Questão ${n}${x.item ? `, item ${x.item.letra}` : ''}, ${dito}`,
            }
          })}
          abrir={estado.verCorrecao}
          frase="Verde é a que você acertou. Toque numa questão para ver a correção."
          folhas={[
            { titulo: 'O que você conferiu e o que supôs', frases: conferiu },
            { titulo: 'Vale treinar', frases: treinos },
          ]}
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
    if (corr) {
      const { comoPensar, simbolos } = separarSimbolos(corr.comoPensar)
      const comum = { leitura, lugar, treino: treinoDa(corr), onTreinar }
      const passo = (d: number) => {
        const k = Math.min(M - 1, Math.max(0, unidadeAtual + d))
        estado.verCorrecao(unidades[k]?.passos[0])
      }
      return [
        daQuestao('Correção'),
        unidade.itens ? (
          <CorrecaoDosItens
            key={unidade.numero}
            {...comum}
            titulo="Um jeito de resolver"
            itens={itensCorrigidos}
            caminhos={(item) => {
              const emSimbolos = separarSimbolos(item.correcao.comoPensar).simbolos
              return emSimbolos ? [['Em símbolos:', emSimbolos]] : []
            }}
            midia={midia}
            nota={
              itemC ? (
                <NotaDoItemC
                  titulo="Compare com a sua"
                  item={itemC}
                  nota={notas[simulado.questoes.indexOf(itemC.questao)] ?? null}
                  onNota={(nota) => {
                    revisao.mudar(itemC.questao.stepId, nota)
                    estado.setFala(
                      `Anotado: você se deu ${nota}. O seu resultado já conta com ela.`,
                    )
                  }}
                >
                  <p className="kz-apoio">
                    Escrever, desenhar ou falar vale igual, e qualquer caminho certo serve. Dizer a
                    regra em palavras vale tanto quanto usar letras.
                  </p>
                </NotaDoItemC>
              ) : null
            }
          />
        ) : (
          <CorrecaoDaQuestao
            key={questao.stepId}
            {...comum}
            questao={questao}
            correcao={corr}
            suaResposta={suaRespostaNoConstrutor(questao, corr)}
            comoPensar={comoPensar}
            simbolos={simbolos}
          />
        ),
        <PeDaCorrecao
          key="pe"
          tamanho={tamanho}
          primeira={unidadeAtual === 0}
          ultima={unidadeAtual >= M - 1}
          onPasso={passo}
          onResultado={estado.irResultado}
        />,
      ]
    }
    return [null, null, null]
  })()

  return (
    <TelaDaProva
      faixa="inventor"
      simulado={simulado}
      tela={tela}
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={sair}
      saindo={estado.saindo}
      meio={meio}
      apoios={grande && tela === 'questao' ? tempo : null}
      fala={dica ? undefined : fala}
      pe={pe}
      janela={
        estado.emOutroLugar ? (
          <SeguirDeLa faixa="inventor" onSeguir={estado.seguirDeLa} />
        ) : confirmar ? (
          <JanelaDeEntrega
            leitura={leitura}
            aviso={aviso}
            faltam={noPlano.filter((x) => x.estado !== 'respondida' && x.estado !== 'conferida')}
            abrir={(k) => {
              setConfirmar(false)
              abrirUnidade(k)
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

/** A ficha do simulado: a mesma abertura, com a ação de quem hospeda e sem a escolha do tempo. */
export function AberturaDoInventor({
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
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <ProvaNaoAbriu onSair={onSair} />
  const abertura = aberturaDoInventor(simulado, tamanho === 'celular')
  return (
    <TelaDaProva
      faixa="inventor"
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
        apoio={abertura.guardado}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
      />
    </TelaDaProva>
  )
}
