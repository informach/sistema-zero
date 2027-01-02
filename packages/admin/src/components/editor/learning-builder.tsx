'use client'

import {
  blockCheckpoint,
  evaluateLearning,
  type InteractiveBlock,
  type LearningActivity,
  type LearningChoice,
  type LearningPrediction,
  publicInteractiveBlock,
  scenePredictionTemplate,
} from '@sistemazero/core/learning'
import {
  type ExperimentationActivity,
  falasDaCena,
  isSceneAudioUrl,
  reconciliarVozesDoZappy,
  SCENE_LIMITS,
  SCENE_SPEECH_SLOTS,
  type SceneSpeechSlot,
  type SceneVozes,
  sceneModelFor,
  sceneTargets,
  type ZappySpeechOverride,
} from '@sistemazero/core/learning/scene'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import {
  type LessonPreviewContextValue,
  LessonPreviewProvider,
} from '@sistemazero/member-shell/components/lesson-preview-context'
import { ADULT_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { ExternalLink } from 'lucide-react'
import { lazy, Suspense, useId, useMemo, useRef, useState } from 'react'

export { EMPTY_LEARNING, newLearningActivity } from '../../lib/learning-form-defaults'

import {
  lessons as activityCopy,
  infoNames,
  infos,
  readyActivities,
  tools,
} from '@sistemazero/core/course-tools'
// ⚠️ Caminho relativo, e não o alias `@/`: o ensaio visual do kids compila este arquivo pelo
// CAMINHO, e lá o alias do admin não existe.
import { conferirMissao } from '../../lib/missoes-do-computador/conferir'
import {
  lembrar,
  type MemoriaDaAutoria,
  trocarCena,
  trocarTipo,
} from '../../lib/scene-authoring-rules'
import { HtmlCodeEditor } from './html-code-editor'
import { ConferirMissao } from './missao-do-computador'
import { ProjectPlayEditor } from './project-play-editor'
import { SceneCastEditor } from './scene-cast-editor'
import { ScenePicker } from './scene-picker'
import { SceneSetupEditor } from './scene-setup-editor'
import { ZappySpeechEditor } from './zappy-speech-editor'

const initialChoices = (): LearningChoice[] => [
  { id: 'first', label: 'Primeira possibilidade' },
  { id: 'second', label: 'Segunda possibilidade' },
]

const ZAPPY_SPEECH_LABELS: Partial<Record<SceneSpeechSlot, string>> = {
  instruction: 'Instrução da cena',
  'prediction-context': 'Contexto do palpite',
  'prediction-question': 'Pergunta do palpite',
  checkpoint: 'Pergunta do fim',
}

/** Uma previsão própria só publica depois de apresentar claramente o assunto da descoberta. */
const initialPrediction = (): LearningPrediction => ({
  context: { label: '', explanation: '' },
  prompt: '',
  choices: initialChoices(),
})

/**
 * ⚠⚠ O que o PROFESSOR escreve não passa pelo elenco — e com o campo nascendo já preenchido
 * (para marcar a caixa não piorar a tela da criança), é fácil não perceber isso.
 *
 * A régua do elenco veste o que a PLATAFORMA gera (metas, pistas, faixa, frase, palco, bancada e
 * as perguntas do modelo). Texto de autoria é do professor e fica como ele escreveu: se ele
 * trocar o elenco depois, a pergunta dele continua falando do personagem antigo, sozinha, no meio
 * de uma tela que já mudou de nome.
 */
function AvisoDeElenco({ campo }: { campo: string }) {
  return (
    <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
      Esta cena tem elenco próprio. O que você escrever {campo} fica como está: o elenco veste o
      texto que a plataforma gera, não o seu. Trocando o elenco depois, lembre de reescrever aqui.
    </p>
  )
}

/**
 * A pergunta que vem da CENA, mostrada ao professor exatamente como a criança vai receber.
 *
 * ⚠️ Com o elenco já vestido: os resolvedores aplicam o `castText`, então o professor de uma
 * turma de nave lê "nave" aqui, e não "Dino". Ver o texto de fábrica cru seria conferir
 * outra tela.
 */
function PerguntaHerdada({
  titulo,
  prompt,
  choices,
  correctChoiceId,
  explicacao,
}: {
  titulo: string
  prompt: string
  choices: readonly LearningChoice[]
  correctChoiceId?: string
  explicacao?: string
}) {
  return (
    <div className="rounded-xl bg-muted/40 p-3 text-sm">
      <p className="font-medium">{titulo}</p>
      <p className="mt-2">{prompt}</p>
      <ul className="mt-1 space-y-0.5 pl-1">
        {choices.map((choice) => (
          <li key={choice.id} className="text-muted-foreground">
            {choice.label}
            {/* ⚠️ Em PALAVRA, não num símbolo: um "✓" solto é lido como "marca de seleção" pelo
                leitor de tela e como enfeite por quem passa o olho. Aqui ele diz qual frase o
                servidor vai aceitar, que é a informação que o professor veio conferir. */}
            {choice.id === correctChoiceId ? (
              <span className="ml-2 font-medium text-foreground">(resposta esperada)</span>
            ) : null}
          </li>
        ))}
      </ul>
      {explicacao ? (
        <p className="mt-2 text-muted-foreground">Ao acertar, ela lê: {explicacao}</p>
      ) : null}
    </div>
  )
}

/**
 * Formas de atividade interativa oferecidas ao professor.
 */
export const ACTIVITY_KINDS = [
  {
    type: 'project-play',
    label: 'Jogo pronto para jogar',
    hint: 'O jogo completo na apresentação. Carregue ou edite um projeto e escolha como concluir.',
  },
  {
    type: 'experimentation',
    label: 'Experimentação',
    hint: 'A criança manipula a cena e observa o que muda. Fecha quando ela alcança as descobertas configuradas.',
  },
  {
    type: 'html',
    label: 'Experiência em HTML',
    hint: 'Uma página sua, isolada num quadro. Para o que as cenas não cobrem.',
  },
  ...(readyActivities.length
    ? [
        {
          type: 'platform' as const,
          label: 'Atividade pronta da plataforma',
          hint: 'Uma atividade feita para um curso, com o filho, o mapa e as ideias já ligados. Você só escolhe qual.',
        },
      ]
    : []),
] as const satisfies readonly { type: LearningActivity['type']; label: string; hint: string }[]

function ChoiceFields({
  choices,
  onChange,
}: {
  choices: LearningChoice[]
  onChange: (choices: LearningChoice[]) => void
}) {
  return (
    <div className="space-y-2">
      {choices.map((choice, i) => (
        <div key={choice.id} className="flex gap-2">
          <Input
            aria-label={`Texto da opção ${i + 1}`}
            value={choice.label}
            onChange={(e) =>
              onChange(
                choices.map((item) =>
                  item.id === choice.id ? { ...item, label: e.target.value } : item,
                ),
              )
            }
          />
          <Button
            variant="ghost"
            disabled={choices.length <= 2}
            onClick={() => onChange(choices.filter((item) => item.id !== choice.id))}
          >
            Remover
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        disabled={choices.length >= 20}
        onClick={() => onChange([...choices, { id: crypto.randomUUID(), label: '' }])}
      >
        Adicionar opção
      </Button>
    </div>
  )
}

/**
 * O ensaio da prévia do editor: o avaliador de VERDADE e nada guardado.
 *
 * ⚠️ Constante de módulo de propósito: ele não guarda estado (nem respostas, nem resultados), então
 * a prévia sempre abre do começo — e um objeto novo a cada render faria o player achar que o ensaio
 * mudou. O ensaio da aula INTEIRA (`lesson-rehearsal`) é o que guarda o percurso entre seções.
 */
const ENSAIO_DA_PREVIA: LessonPreviewContextValue = {
  answers: {},
  hintsUsed: {},
  results: {},
  workspaces: {},
  onWorkspaceChange: () => {},
  onProjectCheck: async () => '',
  onChange: () => {},
  onAttempt: async (_blockId, content, answers) => evaluateLearning(content, answers),
  onQuiz: async () => {},
}

export function LearningBuilder({
  value,
  onChange,
  sectionCriteria = false,
  kids = false,
  missoesHref,
}: {
  value: InteractiveBlock
  onChange: (value: InteractiveBlock) => void
  sectionCriteria?: boolean
  /**
   * Aula de curso kids: a prévia fala o vocabulário da criança ("Voltar à fase", "Esta pergunta
   * mudou. Abra a fase de novo."), como a prévia e o ensaio da aula inteira.
   */
  kids?: boolean
  /** A página "Missões do computador" desta aula. */
  missoesHref?: string
}) {
  const id = useId()
  const [preview, setPreview] = useState(false)
  const [aviso, setAviso] = useState('')
  // ⚠️ A memória do que o professor escreveu, viva enquanto este editor estiver aberto. Num
  // grupo de rádio a SETA já seleciona ao passar, então ir de um cartão ao outro pelo teclado
  // atravessava os do meio destruindo roteiro, HTML, áudio, impulso e a cena escolhida.
  const memoria = useRef<MemoriaDaAutoria>({})
  memoria.current = lembrar(memoria.current, value)
  const [queryReady, searchReady] = useState('')
  const a = value.activity
  const activity = (next: LearningActivity) => onChange({ ...value, activity: next })
  const checkpoint = value.checkpoint
  const cena = a.type === 'experimentation' ? a : null
  const falasDoZappy = cena ? falasDaCena(value) : []
  const cenaComRoteiroDoZappy = (
    slot: SceneSpeechSlot,
    ajuste: ZappySpeechOverride | undefined,
  ): ExperimentationActivity | null => {
    if (!cena) return null
    const proximo = { ...(cena.zappySpeech ?? {}) }
    if (ajuste) proximo[slot] = ajuste
    else delete proximo[slot]
    const { zappySpeech: _anterior, ...semAjustes } = cena
    return {
      ...semAjustes,
      ...(Object.keys(proximo).length ? { zappySpeech: proximo } : {}),
    }
  }
  const atualizarRoteiroDoZappy = (
    slot: SceneSpeechSlot,
    ajuste: ZappySpeechOverride | undefined,
  ) => {
    const proxima = cenaComRoteiroDoZappy(slot, ajuste)
    if (!proxima || !cena) return
    const vozes = reconciliarVozesDoZappy(
      falasDaCena(publicInteractiveBlock({ ...value, activity: proxima })).map(
        (fala) => fala.speechText,
      ),
      cena.vozes,
    )
    const { vozes: _anteriores, ...semVozes } = proxima
    activity({ ...semVozes, ...(vozes ? { vozes } : {}) })
  }
  const aplicarPreviaDoZappy = (
    idDaFala: string,
    ajuste: ZappySpeechOverride | undefined,
    novasVozes: SceneVozes,
  ) => {
    if (!(SCENE_SPEECH_SLOTS as readonly string[]).includes(idDaFala)) return
    const proxima = cenaComRoteiroDoZappy(idDaFala as SceneSpeechSlot, ajuste)
    if (!proxima || !cena) return
    const vozes = reconciliarVozesDoZappy(
      falasDaCena(publicInteractiveBlock({ ...value, activity: proxima })).map(
        (fala) => fala.speechText,
      ),
      cena.vozes,
      novasVozes,
    )
    const { vozes: _anteriores, ...semVozes } = proxima
    activity({ ...semVozes, ...(vozes ? { vozes } : {}) })
  }
  // ⚠️ Em const: dentro dos callbacks o TS perde o estreitamento de `value.prediction` (é
  // propriedade mutável) e o espalhamento volta a ter `prompt` opcional, que não é o tipo.
  const previsao = value.prediction
  /** Modelos do catálogo ajudam a autora, mas nunca entram implicitamente na aula da criança. */
  const heranca = {
    previsao: scenePredictionTemplate({ ...value, prediction: undefined }),
    // ⚠️ Sem o `semPerguntaFinal` também: o editor precisa MOSTRAR o que a cena oferece mesmo com a
    // caixa "sem a pergunta do fim" marcada, senão desmarcar viraria um salto no escuro.
    pergunta: blockCheckpoint({ ...value, checkpoint: undefined, semPerguntaFinal: undefined }),
  }
  /** "Esta cena entra sem a pergunta do fim" só existe onde há pergunta de fábrica para tirar. */
  const podeDispensarPergunta = a.type === 'experimentation' && Boolean(heranca.pergunta)
  const semPergunta = Boolean(value.semPerguntaFinal)
  // ⚠️ Só o ÁUDIO. Antes era `!isSceneActivity(cena)`, que também é falso por configuração inválida
  // e por impulso fora de faixa — então a tela acusava o endereço (um `https://` perfeito)
  // quando o defeito era outro. Apontar o culpado errado com precisão é pior que a parede.
  const audioInvalido =
    Boolean(cena?.instructionAudioUrl) && !isSceneAudioUrl(cena?.instructionAudioUrl)

  /**
   * ⚠️ O editor NÃO decide mais o que sobrevive a uma troca: quem decide são as regras puras de
   * `lib/scene-authoring-rules`, e aqui só se aplica o resultado e se mostra o recado. Cada
   * uma delas já esteve errada, e o erro só aparecia quando o trabalho já tinha sumido.
   */
  const aplicar = ({ bloco, aviso: recado }: { bloco: InteractiveBlock; aviso: string }) => {
    setAviso(recado)
    onChange(bloco)
  }

  /** O recado da última troca. ⚠️ FORA do `{cena && …}`: o aviso mais importante é justamente o
   *  de SAIR de uma cena, e ali ele desmontava junto com o bloco que o mostrava. */
  const avisoDaTroca = aviso ? (
    <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
      {aviso}
    </p>
  ) : null

  return (
    <div className="space-y-5">
      <Field label="Título da atividade" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          value={value.title}
          maxLength={200}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </Field>
      <Field label="O que o aluno vai experimentar" htmlFor={`${id}-instructions`}>
        <Textarea
          id={`${id}-instructions`}
          value={value.instructions}
          maxLength={10000}
          onChange={(e) => onChange({ ...value, instructions: e.target.value })}
        />
      </Field>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Tipo de atividade</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ACTIVITY_KINDS.map((kind) => (
            <label
              key={kind.type}
              className={`flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-4 ${
                a.type === kind.type
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <span className="flex items-center gap-3 font-semibold">
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={kind.type}
                  checked={a.type === kind.type}
                  onChange={() => {
                    const ready = readyActivities[0]
                    if (kind.type === 'platform' && ready)
                      onChange({
                        ...value,
                        activity: { type: 'platform', readyId: ready.id },
                        title: ready.title,
                        instructions: activityCopy[0].instructions,
                        collects: ready.collects,
                        prediction: undefined,
                        checkpoint: undefined,
                        semPerguntaFinal: undefined,
                      })
                    else {
                      const next = trocarTipo(value, kind.type, memoria.current)
                      if (a.type === 'platform') next.bloco.collects = undefined
                      aplicar(next)
                    }
                  }}
                  className="accent-primary"
                />
                {kind.label}
              </span>
              <span className="pl-7 text-sm text-muted-foreground">{kind.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {avisoDaTroca}
      {kids && missoesHref ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4 text-sm">
          <p>
            <strong className="block">Missões do computador</strong>
            Escolha uma missão pronta, teste e leve para a aula. A aula aberta fica como está.
          </p>
          {/* Noutra aba: o rascunho desta aula não pode se perder no caminho. */}
          <a
            href={missoesHref}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            Ver missões <ExternalLink />
          </a>
        </div>
      ) : null}
      {a.type === 'project-play' && <ProjectPlayEditor value={a} onChange={activity} />}
      {a.type === 'faisca-game' && (
        // O jogo da Faísca vem do manifesto do curso (seção "Faça você"): cada momento é uma rodada
        // do motor das bibliotecas, com a solução. Para mudar, atualize o manifesto da aula.
        <div className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
          <p className="font-semibold">Atividade interativa · {a.momentos.length} momentos</p>
          <ol className="list-decimal space-y-1 pl-5">
            {a.momentos.map((momento) => (
              <li key={momento.key}>
                <strong>{momento.title}</strong> ({momento.interaction.config.mechanic}):{' '}
                {momento.interaction.prompt}
                {momento.interaction.config.mechanic === 'simulador' && (
                  <MissaoDaAula interaction={momento.interaction} />
                )}
              </li>
            ))}
          </ol>
          <p className="text-muted-foreground">
            Vem do manifesto do curso. Para mudar os momentos, atualize o manifesto da aula.
          </p>
        </div>
      )}

      {cena && (
        <div className="space-y-4">
          {/* ⚠️ Sem `<Field>`: ele desenha um `<label>` sem `for` e sem controle dentro, então a
              palavra "Cena" não nomeia nada para o leitor de tela. O `ScenePicker` já traz os
              próprios `<fieldset>`/`<legend>`, um por família. */}
          <ScenePicker
            value={cena.scene}
            onChange={(scene) => aplicar(trocarCena(value, scene, memoria.current))}
          />
          <p className="rounded-xl bg-muted/40 p-4 text-sm">
            A criança usa os controles da cena. Toque, arraste e teclado levam ao mesmo lugar, e a
            atividade fecha em:{' '}
            {sceneModelFor(cena)
              .goals.filter((g) => sceneTargets(cena).includes(g.id))
              .map((g) => g.label)
              .join('; ')}
            .
          </p>
          {/* ⚠️⚠️ FORA do `<details>` desde 15/09/2026, e a medição é a razão: o caso estava
              ligado em 3 dos 52 blocos de cena dos cursos — 5%. É a alavanca que faz uma cena
              render dezenas de exercícios (o elenco troca QUEM está no palco; o caso troca DE
              ONDE ele parte e O QUE conta como descoberta), e estava atrás de um triângulo
              fechado, ao lado de "áudio e ajustes". Recurso que depende de alguém abrir a
              gaveta não é recurso, é intenção. */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <div>
              <p className="text-sm font-medium">O caso desta atividade</p>
              <p className="text-xs text-muted-foreground">
                Por onde a cena começa e o que ela cobra. Sem caso, a criança chega ao mundo de
                fábrica e a missão é a do modelo.
              </p>
            </div>
            <SceneSetupEditor activity={cena} onChange={activity} />
          </div>
          <details className="rounded-xl border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Elenco, áudio e ajustes da cena
            </summary>
            <div className="mt-3 space-y-3">
              <SceneCastEditor activity={cena} onChange={activity} />
              {cena.scene === 'layers' && (
                /* ⚠️⚠️ A pilha da `layers` com a ferramenta da aula (full review de experiência, A1): a
                   lista de blocos do Estúdio desenha a de cima PRIMEIRO, e o painel Camadas do Pinta
                   lista a da FRENTE em cima. Com a lista errada a cena ensina o gesto ao contrário do que
                   a criança faz logo depois na ferramenta. */
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Como a ordem de desenhar aparece</legend>
                  {(
                    [
                      [
                        'blocos',
                        'Lista de blocos do Estúdio',
                        'O 1º a desenhar fica em cima, como os blocos do Estúdio. Botões Descer e Subir.',
                      ],
                      [
                        'camadas',
                        'Painel Camadas do Pinta',
                        'A da frente fica em cima, como no Pinta. Botões Uma camada para a frente e Uma camada para trás.',
                      ],
                    ] as const
                  ).map(([valor, titulo, ajuda]) => (
                    <label
                      key={valor}
                      htmlFor={`${id}-pilha-${valor}`}
                      className="flex min-h-11 cursor-pointer items-start gap-2 text-sm"
                    >
                      <input
                        id={`${id}-pilha-${valor}`}
                        type="radio"
                        name={`${id}-pilha`}
                        className="mt-1"
                        checked={(cena.pilha ?? 'blocos') === valor}
                        onChange={() =>
                          activity({ ...cena, pilha: valor === 'blocos' ? undefined : valor })
                        }
                      />
                      <span>
                        <span className="font-medium">{titulo}</span>
                        <span className="block text-xs text-muted-foreground">{ajuda}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              {(cena.scene === 'gravity' || cena.scene === 'impulse') && (
                <Field
                  label="Impulso inicial do modelo"
                  htmlFor={`${id}-initial-impulse`}
                  hint={`Entre ${SCENE_LIMITS.impulse.min} e ${SCENE_LIMITS.impulse.max}. A gravidade permanece igual para comparar os saltos.`}
                >
                  <Input
                    id={`${id}-initial-impulse`}
                    type="number"
                    min={SCENE_LIMITS.impulse.min}
                    max={SCENE_LIMITS.impulse.max}
                    step={1}
                    value={cena.initialImpulse ?? 9}
                    onChange={(event) => {
                      const força = Number(event.target.value)
                      if (
                        Number.isInteger(força) &&
                        força >= SCENE_LIMITS.impulse.min &&
                        força <= SCENE_LIMITS.impulse.max
                      )
                        activity({ ...cena, initialImpulse: força })
                    }}
                  />
                </Field>
              )}
              {/* ⚠️ A mensagem é explícita: `http://` INVALIDA a atividade, e sem ela o
                  professor levava a parede genérica de "complete os campos" na publicação, que
                  fala de outra coisa. O `type="url"` do navegador aceita http. */}
              <Field
                label="Áudio revisado da instrução (opcional)"
                htmlFor={`${id}-audio`}
                hint="A criança poderá escolher Ouvir. A instrução escrita permanece disponível. Precisa ser https:// ou um caminho do próprio site."
                error={
                  audioInvalido ? 'O endereço precisa começar com https:// ou com /.' : undefined
                }
              >
                <Input
                  id={`${id}-audio`}
                  type="url"
                  placeholder="https://…"
                  value={cena.instructionAudioUrl ?? ''}
                  onChange={(event) =>
                    activity({ ...cena, instructionAudioUrl: event.target.value || undefined })
                  }
                />
              </Field>
            </div>
          </details>
          <ZappySpeechEditor
            rows={falasDoZappy.map((fala) => ({
              id: fala.slot,
              label: ZAPPY_SPEECH_LABELS[fala.slot] ?? `Etapa: ${fala.slot.slice(7)}`,
              visibleText: fala.visibleText,
              override: cena.zappySpeech?.[fala.slot],
            }))}
            onChange={(idDaFala, ajuste) => {
              if (!(SCENE_SPEECH_SLOTS as readonly string[]).includes(idDaFala)) return
              atualizarRoteiroDoZappy(idDaFala as SceneSpeechSlot, ajuste)
            }}
            onPreviewVoice={aplicarPreviaDoZappy}
          />
        </div>
      )}

      {a.type === 'html' && (
        <Field
          label="HTML da experiência"
          hint="Use learning.state, learning.save(estado), learning.participated() e o evento learning:restore. Sem rede ou acesso à sessão. A pergunta de verificação fica fora do HTML."
        >
          <HtmlCodeEditor value={a.html} onChange={(html) => activity({ ...a, html })} />
        </Field>
      )}

      {a.type === 'platform' && (
        <fieldset>
          <legend>Qual atividade?</legend>
          {readyActivities.length > 12 && (
            <input
              type="search"
              aria-label="Procurar atividade"
              value={queryReady}
              onChange={(e) => searchReady(e.target.value)}
              className="mb-3 w-full rounded-xl border p-3"
            />
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {readyActivities
              .filter((r) => r.title.toLowerCase().includes(queryReady.toLowerCase()))
              .map((r) => (
                <label
                  key={r.id}
                  className={
                    'cursor-pointer flex items-start gap-3 rounded-2xl border p-4 ' +
                    (a.readyId === r.id ? 'border-primary bg-primary/5' : 'bg-card')
                  }
                >
                  <input
                    type="radio"
                    checked={a.readyId === r.id}
                    onChange={() =>
                      onChange({
                        ...value,
                        activity: { type: 'platform', readyId: r.id },
                        title: r.title,
                        instructions:
                          activityCopy[readyActivities.indexOf(r)]?.instructions ??
                          r.description ??
                          r.title,
                        collects: r.collects,
                      })
                    }
                  />
                  <span>
                    <b className="block">{r.title}</b>
                    <span className="text-sm text-muted-foreground">{r.description}</span>
                  </span>
                </label>
              ))}
          </div>
        </fieldset>
      )}
      <fieldset className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <legend className="float-left w-full font-bold">O que esta atividade recolhe</legend>
        <p className="mb-3 text-sm text-muted-foreground">
          {a.type === 'platform'
            ? 'A atividade já define o que recolhe.'
            : 'Marque o que a pessoa responde aqui. As ferramentas do curso e as outras aulas aproveitam.'}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {infos.map((key) => {
            const checked = value.collects?.includes(key) ?? false
            const users = tools.filter((t) => t.requires.includes(key)).map((t) => t.title)
            return (
              <label
                key={key}
                className={
                  'flex items-start gap-2 rounded-xl border p-3 text-sm ' +
                  (checked ? 'border-primary/40 bg-primary/5' : 'bg-card')
                }
              >
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-primary"
                  disabled={a.type === 'platform'}
                  checked={checked}
                  onChange={() =>
                    onChange({
                      ...value,
                      collects: checked
                        ? value.collects?.filter((k) => k !== key)
                        : [...(value.collects ?? []), key],
                    })
                  }
                />
                <span>
                  <b>{infoNames[key]}</b>
                  <small className="mt-1 block text-muted-foreground">
                    Quem usa: {users.join(', ') || 'Nenhuma ferramenta'}
                  </small>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <Field label="Pistas (uma por linha)" htmlFor={`${id}-hints`}>
        <Textarea
          id={`${id}-hints`}
          rows={3}
          value={value.hints.join('\n')}
          // ⚠️ Linha em branco NÃO vira pista. `isInteractiveBlock` recusa pistas repetidas, e
          // duas linhas vazias são repetidas — separar as pistas com uma linha em branco, que é
          // o gesto mais natural desta caixa, derrubava a publicação com o recado genérico de
          // "complete os campos da descoberta", sem nada apontar para aqui.
          onChange={(e) =>
            onChange({
              ...value,
              hints: e.target.value
                .split('\n')
                .map((linha) => linha.trim())
                .filter(Boolean)
                .slice(0, 10),
            })
          }
        />
      </Field>
      {!sectionCriteria && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={value.required}
            onChange={(e) => onChange({ ...value, required: e.target.checked })}
          />
          Essencial para concluir esta aula
        </label>
      )}
      {sectionCriteria && (
        <p className="text-sm text-muted-foreground">
          A obrigatoriedade é escolhida nos critérios da parte, no percurso da aula.
        </p>
      )}
      {cena && (
        /* O palpite é seletivo: só entra quando uma hipótese plausível torna a observação mais
           significativa. Não avalia e não pergunta qual controle usar. */
        <div className="space-y-3 rounded-xl border border-border p-4">
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={Boolean(previsao)}
              onChange={(e) =>
                onChange({
                  ...value,
                  // O modelo é só um ponto de partida explícito para a autora.
                  prediction: e.target.checked
                    ? (heranca.previsao ?? initialPrediction())
                    : undefined,
                })
              }
            />
            Incluir um palpite antes da experiência
          </label>
          {!previsao && (
            <p className="text-sm text-muted-foreground">
              Use somente quando houver duas interpretações plausíveis e o primeiro teste mostrar
              rapidamente uma ideia importante. Pergunte sobre o conceito, nunca sobre o botão.
            </p>
          )}
          {previsao && (
            <>
              {cena?.cast ? <AvisoDeElenco campo="na previsão" /> : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="O que vamos usar"
                  htmlFor={`${id}-prediction-context-label`}
                  error={
                    previsao.context.label.trim()
                      ? undefined
                      : 'Dê um nome claro ao recurso ou ideia da descoberta.'
                  }
                >
                  <Input
                    id={`${id}-prediction-context-label`}
                    value={previsao.context.label}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        prediction: {
                          ...previsao,
                          context: { ...previsao.context, label: e.target.value },
                        },
                      })
                    }
                  />
                </Field>
                <Field
                  label="Como apresentar antes do palpite"
                  htmlFor={`${id}-prediction-context-explanation`}
                  error={
                    previsao.context.explanation.trim()
                      ? undefined
                      : 'Explique do que se trata antes de fazer a pergunta.'
                  }
                >
                  <Input
                    id={`${id}-prediction-context-explanation`}
                    value={previsao.context.explanation}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        prediction: {
                          ...previsao,
                          context: { ...previsao.context, explanation: e.target.value },
                        },
                      })
                    }
                  />
                </Field>
              </div>
              <Field
                label="Pergunta de antes"
                htmlFor={`${id}-prediction`}
                // ⚠️ Sem esta linha, uma previsão com a pergunta em branco só aparece lá em cima,
                // no "Complete os campos da descoberta antes de publicar" — a mesma armadilha da
                // caixa de pistas, que custou uma sessão para alguém achar.
                error={
                  previsao.prompt.trim() ? undefined : 'Escreva a pergunta, ou a aula não publica.'
                }
              >
                <Textarea
                  id={`${id}-prediction`}
                  value={previsao.prompt}
                  onChange={(e) =>
                    onChange({ ...value, prediction: { ...previsao, prompt: e.target.value } })
                  }
                />
              </Field>
              <ChoiceFields
                choices={previsao.choices}
                onChange={(choices) =>
                  onChange({
                    ...value,
                    prediction: {
                      ...previsao,
                      choices,
                      // O gabarito é OPCIONAL e não vale nota, mas se apontar para uma opção
                      // apagada o guard do core reprova a publicação.
                      correctChoiceId: choices.some((c) => c.id === previsao.correctChoiceId)
                        ? previsao.correctChoiceId
                        : undefined,
                    },
                  })
                }
              />
              <Field label="O que acontece de verdade (opcional)">
                <Select
                  aria-label="O que acontece de verdade"
                  value={previsao.correctChoiceId ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      prediction: { ...previsao, correctChoiceId: e.target.value || undefined },
                    })
                  }
                >
                  <option value="">Não dizer</option>
                  {previsao.choices.map((choice) => (
                    <option key={choice.id} value={choice.id}>
                      {choice.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="text-sm text-muted-foreground">
                Sem nota: a escolha volta ao lado do que a cena mostrou, sem “acertou” ou “errou”. O
                momento da comparação (`revealOn`) e o texto observado (`shows`) podem vir do
                manifesto.
              </p>
            </>
          )}
        </div>
      )}
      {/* A pergunta anexa vale para HTML e cena, não para o jogo pronto. Na cena ela é o terceiro
          tempo do ciclo (mexer, prever, enunciar a regra) e só aparece para a criança DEPOIS de a
          descoberta acontecer — antes disso, perguntar "por quê?" é pedir adivinhação. */}
      {a.type !== 'project-play' && a.type !== 'faisca-game' && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={Boolean(checkpoint)}
            onChange={(e) =>
              onChange({
                ...value,
                checkpoint: e.target.checked
                  ? (heranca.pergunta ?? {
                      prompt: '',
                      choices: initialChoices(),
                      correctChoiceId: 'first',
                      explanation: '',
                    })
                  : undefined,
                // ⚠️ Escrever a minha pergunta e dispensar a pergunta são ordens contrárias, e o
                // domínio recusa as duas juntas. Aqui quem chegou por último manda: a caixa marcada
                // agora é a escolha da professora, e não há trabalho a perder no outro lado.
                ...(e.target.checked ? { semPerguntaFinal: undefined } : {}),
              })
            }
          />
          {heranca.pergunta
            ? 'Escrever a minha pergunta (substitui a da cena)'
            : 'Incluir pergunta de verificação'}
        </label>
      )}
      {/* ⭐⭐ "Esta cena entra sem a pergunta do fim": a única maneira de uma aula pedir só o mexer.
          A Aula 1 do Corre Dino tem quatro cenas seguidas, e previsão + pergunta em cada uma dão
          oito momentos de responder na primeira aula da criança. ⚠️ A cena continua concluindo
          sozinha: quem dá a palavra final passa a ser a descoberta. */}
      {podeDispensarPergunta && !checkpoint && (
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={semPergunta}
            onChange={(e) =>
              onChange({ ...value, semPerguntaFinal: e.target.checked ? true : undefined })
            }
          />
          Esta cena entra sem a pergunta do fim (a criança só mexe e descobre)
        </label>
      )}
      {!checkpoint && heranca.pergunta && !semPergunta && (
        <PerguntaHerdada
          titulo="Depois da descoberta, a criança vai responder esta pergunta da cena:"
          prompt={heranca.pergunta.prompt}
          choices={heranca.pergunta.choices}
          correctChoiceId={heranca.pergunta.correctChoiceId}
          explicacao={heranca.pergunta.explanation}
        />
      )}
      {!checkpoint && semPergunta && (
        <p className="text-sm text-muted-foreground">
          A cena termina em “✓ Você descobriu!”, sem pergunta. A descoberta é que conclui o bloco e
          a parte. Desmarque a caixa para usar a pergunta da cena, ou marque a de cima para escrever
          a sua.
        </p>
      )}
      {value.required && a.type === 'html' && !checkpoint && !value.collects?.length && (
        <p role="status" className="text-sm text-destructive">
          Adicione uma pergunta de verificação ou indique o que esta atividade recolhe.
        </p>
      )}
      {checkpoint && (
        <div className="space-y-4 rounded-xl border border-border p-4">
          {cena?.cast ? <AvisoDeElenco campo="na pergunta" /> : null}
          <Field label="Pergunta" htmlFor={`${id}-question`}>
            <Textarea
              id={`${id}-question`}
              value={checkpoint.prompt}
              onChange={(e) =>
                onChange({ ...value, checkpoint: { ...checkpoint, prompt: e.target.value } })
              }
            />
          </Field>
          <ChoiceFields
            choices={checkpoint.choices}
            onChange={(choices) =>
              onChange({
                ...value,
                checkpoint: {
                  ...checkpoint,
                  choices,
                  correctChoiceId: choices.some(
                    (choice) => choice.id === checkpoint.correctChoiceId,
                  )
                    ? checkpoint.correctChoiceId
                    : (choices[0]?.id ?? ''),
                },
              })
            }
          />
          <Field label="Resposta esperada">
            <Select
              aria-label="Resposta esperada"
              value={checkpoint.correctChoiceId}
              onChange={(e) =>
                onChange({
                  ...value,
                  checkpoint: { ...checkpoint, correctChoiceId: e.target.value },
                })
              }
            >
              {checkpoint.choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Feedback explicativo">
            <Textarea
              aria-label="Feedback explicativo"
              value={checkpoint.explanation}
              onChange={(e) =>
                onChange({ ...value, checkpoint: { ...checkpoint, explanation: e.target.value } })
              }
            />
          </Field>
        </div>
      )}
      <Button variant="outline" onClick={() => setPreview((open) => !open)}>
        {preview ? 'Fechar prévia' : 'Experimentar a prévia'}
      </Button>
      {preview && (
        // ⚠️ O `sz-lesson-block` é o que dá o cartão à cena: ela não desenha o dela, e sem este
        // embrulho a prévia sai solta na página — diferente do que o ensaio e a aula mostram.
        // ⚠️⚠️ E um ENSAIO mínimo em volta, com o avaliador de verdade (lote 2 do Raio-X). Sem ele
        // a prévia não tinha quem corrigisse: qualquer resposta da pergunta concluía sem recado, e o
        // professor que testava ali concluía que toda opção passava, sem nunca ler a explicação que
        // ele mesmo escreveu.
        <LessonCopyProvider value={kids ? KIDS_LESSON_COPY : ADULT_LESSON_COPY}>
          <LessonPreviewProvider value={ENSAIO_DA_PREVIA}>
            <div className="sz-lesson-block">
              <InteractiveLessonBlock
                previewContent={value}
                block={{
                  id: 'author-preview',
                  kind: 'interactive',
                  sortOrder: 0,
                  content: publicInteractiveBlock(value),
                }}
              />
            </div>
          </LessonPreviewProvider>
        </LessonCopyProvider>
      )}
    </div>
  )
}
const TestarMissao = lazy(() => import('./testar-missao'))

/** A missão do computador que já está na aula: testar como a criança e ver as regras em palavras. */
function MissaoDaAula({
  interaction: { config, solution, prompt, hints },
}: {
  interaction: { config: unknown; solution: unknown; prompt: string; hints?: readonly string[] }
}) {
  const [aberta, abrir] = useState<'testar' | 'conferir' | null>(null)
  const conferencia = useMemo(() => conferirMissao(config, solution), [config, solution])
  if (!conferencia?.pronta) return <ConferirMissao conferencia={conferencia} hints={hints ?? []} />
  return (
    <div className="my-2 space-y-3">
      <div className="flex flex-wrap gap-2">
        {(['testar', 'conferir'] as const).map((parte) => (
          <Button
            key={parte}
            variant="outline"
            size="lg"
            aria-expanded={aberta === parte}
            onClick={() => abrir(aberta === parte ? null : parte)}
          >
            {parte === 'testar' ? 'Testar missão' : 'Conferir regras'}
          </Button>
        ))}
      </div>
      {aberta === 'testar' ? (
        <Suspense fallback={<p role="status">Abrindo a prévia…</p>}>
          <TestarMissao
            key={JSON.stringify([config, solution])}
            conferencia={conferencia}
            prompt={prompt}
            hints={hints ?? []}
          />
        </Suspense>
      ) : aberta ? (
        <ConferirMissao conferencia={conferencia} hints={hints ?? []} />
      ) : null}
    </div>
  )
}
