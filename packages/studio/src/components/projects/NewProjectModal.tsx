import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import {
  Botao,
  Campo,
  desde,
  EscolhaCurta,
  Escolhas,
  Foto,
  Janela,
  Passos,
  Pergunta,
} from '@sistemazero/ui/kids'
import { Dizer, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import {
  AppWindow,
  Blocks,
  Box,
  Check,
  ChevronDown,
  Footprints,
  Gamepad2,
  Gem,
  Grid3x3,
  Image,
  Layers,
  Lightbulb,
  type LucideIcon,
  Map as MapIcon,
  Puzzle,
  Rocket,
  Shield,
  Sparkles,
  Square,
  Sun,
  Swords,
  Turtle,
  Type,
} from 'lucide-react'
import type { JSX } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { PythonProjectCreationEnvironment } from '../../core/freeProjectOptions'
import { arteDoEstudio } from '../../projects/galeria/figuras'
import {
  JAVASCRIPT_CREATION_ENGINES,
  javaScriptExtensionPresentationGroups,
  type StudioExtensionPresentation,
} from '../../studio/extension-presentation'
import { useT } from '../../studio/i18n'
import type { ProTemplate } from '../code/pro-templates'

/** Como cada modelo do código aparece: o nome de sempre das páginas e o desenho de cada um. */
const MODELOS: Partial<Record<ProTemplate['id'], { nome?: string; icone: LucideIcon }>> = {
  'vanilla-js': { nome: 'Página interativa · JavaScript', icone: AppWindow },
  'vanilla-vite': { nome: 'Página interativa · TypeScript', icone: AppWindow },
  'react-ts': { nome: 'Aplicativo com telas e botões', icone: AppWindow },
  'three-js': { nome: 'Cena 3D para inventar · JavaScript', icone: Box },
  'three-ts': { nome: 'Cena 3D para inventar · TypeScript', icone: Box },
  'canvas-puzzle': { icone: Grid3x3 },
  'canvas-survival': { icone: Shield },
  'phaser-arcade': { icone: Rocket },
  'phaser-platformer': { icone: Footprints },
  'three-exploration': { icone: Gem },
  'canvas-grid-arena': { icone: Lightbulb },
  'phaser-tactics': { icone: Swords },
  'three-tactics': { icone: Swords },
  'three-action': { icone: Sun },
}
const nomeDoModelo = ({ id, name }: ProTemplate) => MODELOS[id]?.nome ?? name
/** A primeira frase cabe no cartão; o resto aparece embaixo, para o modelo escolhido. */
const frasesDoModelo = ({ description }: ProTemplate) => {
  const fim = description.indexOf('. ')
  return fim < 0 ? [description, ''] : [description.slice(0, fim + 1), description.slice(fim + 2)]
}

const CATEGORIAS = [
  { id: 'all', nome: 'Todos' },
  { id: '2d', nome: 'Jogos 2D' },
  { id: '3d', nome: 'Mundos 3D' },
  { id: 'web', nome: 'Páginas e aplicativos' },
] as const
type Categoria = (typeof CATEGORIAS)[number]['id']

/** Nomes para o "Sortear um nome" (a criança troca depois, se quiser). */
const NAME_IDEAS = [
  'Aventura da Raposa',
  'Corrida Espacial',
  'Caça ao Tesouro',
  'Dino Saltitante',
  'Ilha Misteriosa',
  'Robô Coletor',
  'Nave Veloz',
  'Floresta Encantada',
  'Pinguim no Gelo',
  'Castelo das Moedas',
]

export type NewProjectCreateOptions =
  | {
      kind: 'pro'
      templateId: string
    }
  | {
      /** JavaScript com blocos: o ponto de partida só instala extensões (nunca áreas). */
      kind: 'classic'
      extensionIds: readonly string[]
    }
  | {
      programmingLanguage: 'python'
      kind: 'classic' | 'pro'
      environmentKey: string
      /** Turtle ou Pygame Zero: o editor do Python instala ao abrir o projeto novo. */
      startingExtensionId?: string
    }
  | {
      /**
       * A nova criação da Cena Viva (no palco ou na mesa 3D): JavaScript
       * com blocos, a extensão instalada e o palco escolhido nos dados do projeto.
       */
      kind: 'cena-viva'
      palco: '2d' | '3d'
    }

export interface NewProjectModalProps {
  open: boolean
  defaultName: string
  onClose: () => void
  onCreate: (name: string, opts?: NewProjectCreateOptions) => void | Promise<void>
  /** Quando true, mostra a opção de criar com código (projeto profissional). */
  professionalAvailable?: boolean
  /** Host-resolved language eligibility; other authoring contexts keep JavaScript enabled. */
  javascriptAvailable?: boolean
  /** Templates profissionais oferecidos (quando `professionalAvailable`). */
  templates?: ProTemplate[]
  /** Verified host discovery. */
  pythonEnvironments?: readonly PythonProjectCreationEnvironment[]
  pythonDiscovery?: {
    loading: boolean
    unavailable: boolean
    error?: string
    retry(): void
  }
  /** Nomes já usados — duplicado mostra aviso e desabilita o Criar. */
  existingNames?: string[]
  /**
   * As extensões de jogo que o nível da criança libera no JavaScript ("game-2d", "game-3d"): cada
   * uma vira um ponto de partida além do "Em branco" (D5).
   */
  javascriptStartingExtensions?: readonly string[]
  /** O ponto de partida já marcado ao abrir (o host costumava instalar estas extensões). */
  defaultStartingExtensions?: readonly string[]
  extensionPresentation?: StudioExtensionPresentation
}

type Language = 'javascript' | 'python'
type Way = 'blocks' | 'code'

interface StartingPoint {
  id: string
  title: string
  hint: string
  /** A figura até o Inventor. */
  arte: string
  /** Do Arquiteto em diante, um quadrado com o desenho. */
  icone: LucideIcon
  extensionIds: readonly string[]
}

const JS_STARTING_POINTS: Readonly<Record<string, Omit<StartingPoint, 'extensionIds'>>> = {
  'cena-viva': {
    id: 'cena-viva',
    title: 'Cena Viva',
    hint: 'Escolha um palco e crie os programas dos personagens.',
    arte: 'v-peixes',
    icone: Image,
  },
  'jogo-de-treino': {
    id: 'jogo-de-treino',
    title: 'Jogo de Treino',
    hint: 'Um começo vazio para criar desafios e respostas.',
    arte: 'c-mat',
    icone: Puzzle,
  },
  'game-2d': {
    id: 'game-2d',
    title: 'Jogo 2D',
    hint: 'Já vem com os blocos de sprites, movimento e colisões.',
    arte: 'd-fase',
    icone: Gamepad2,
  },
  'game-3d': {
    id: 'game-3d',
    title: 'Jogo 3D',
    hint: 'Já vem com os blocos de mundos e objetos em 3D.',
    arte: 'm-carro',
    icone: Box,
  },
  'world-3d': {
    id: 'world-3d',
    title: 'Mundo 3D',
    hint: 'Um começo vazio para montar e explorar um mundo.',
    arte: 'm-castelo',
    icone: MapIcon,
  },
  'game-2d-advanced': {
    id: 'game-2d-advanced',
    title: 'Jogo 2D Avançado',
    hint: 'Um começo vazio com este motor de jogos 2D.',
    arte: 'd-nave',
    icone: Layers,
  },
  'game-3d-advanced': {
    id: 'game-3d-advanced',
    title: 'Jogo 3D Avançado',
    hint: 'Um começo vazio com este motor de jogos 3D.',
    arte: 'm-foguete',
    icone: Rocket,
  },
}

const BLANK: StartingPoint = {
  id: 'blank',
  title: 'Em branco',
  hint: 'Nada pronto: você escolhe as áreas e os blocos.',
  arte: 'c-comp',
  icone: Square,
  extensionIds: [],
}

const PYTHON_STARTING_POINTS: readonly StartingPoint[] = [
  BLANK,
  {
    id: 'python-turtle',
    title: 'Desenho com a tartaruga',
    hint: 'Já vem com os blocos da tartaruga (Turtle).',
    arte: 'd-estrela',
    icone: Turtle,
    extensionIds: ['python-turtle'],
  },
  {
    id: 'python-pgzero',
    title: 'Jogo com Pygame Zero',
    hint: 'Já vem com os blocos de atores, teclado e sons.',
    arte: 'd-heroi',
    icone: Gamepad2,
    extensionIds: ['python-pgzero'],
  },
]

/**
 * "Novo projeto", numa janela só. (1) A linguagem ainda não escolhida: "Criar e abrir" fica desligado,
 * e o que a descoberta do Python tem a dizer aparece embaixo dela; (2) JavaScript; (3) Python. Em
 * cada uma: com blocos ou com código (código só com o Pro liberado) e o ponto de partida. ⚠️ "Em
 * branco" é em branco mesmo: nenhuma área e nenhuma extensão; os outros pontos de partida só
 * instalam a extensão. Com uma linguagem só liberada, a janela já abre nela.
 */
export function NewProjectModal({
  open,
  defaultName,
  onClose,
  onCreate,
  professionalAvailable = false,
  javascriptAvailable = true,
  templates = [],
  pythonEnvironments = [],
  pythonDiscovery,
  existingNames,
  javascriptStartingExtensions = [],
  defaultStartingExtensions = [],
  extensionPresentation,
}: NewProjectModalProps): JSX.Element | null {
  const t = useT()
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const comFoto = !desde(faixa, 'arquiteto')
  const [name, setName] = useState(defaultName)
  const [language, setLanguage] = useState<Language | null>(null)
  const [way, setWay] = useState<Way>('blocks')
  const [start, setStart] = useState('blank')
  const [palco, setPalco] = useState<'2d' | '3d'>('2d')
  const [moreCreations, setMoreCreations] = useState(false)
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const [submitting, setSubmitting] = useState(false)
  /** O que não deu: a recusa traz a frase dela; o resto é a conexão. */
  const [falha, setFalha] = useState<{ recusa: string | null } | null>(null)
  const [category, setCategory] = useState<Categoria>('all')
  const creating = useRef(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pythonOffered = pythonEnvironments.length > 0 || Boolean(pythonDiscovery)

  const jsGroups = javaScriptExtensionPresentationGroups(
    javascriptStartingExtensions,
    extensionPresentation,
  )
  const jsPreset = () => {
    // Ampliar a apresentação revela escolhas; não troca o motor recomendado.
    const eligible = jsGroups.initialIds
    return (
      eligible.find((id) => defaultStartingExtensions.includes(id)) ??
      (extensionPresentation ? jsGroups.initialIds[0] : undefined) ??
      'blank'
    )
  }
  // Reseta os campos SÓ na transição fechado→aberto, e DURANTE a renderização (estado ajustado
  // quando a prop muda), nunca num efeito: o primeiro quadro com a janela já sai na linguagem certa.
  // Num efeito, esse quadro mostrava a escolha de linguagem por um instante, e na lista (janela
  // carregada sob demanda, fora do `act`) o teste via esse quadro e não achava "Com código".
  // `defaultName`/`templates` mudam de REFERÊNCIA a cada render do pai (default `[]`, lista
  // recarregada): só a transição conta, senão cada tecla resetaria o nome digitado.
  const [openedFor, setOpenedFor] = useState(false)
  if (open !== openedFor) {
    setOpenedFor(open)
    if (open) {
      setName(defaultName)
      // Com uma linguagem só, a janela já abre nela; com as duas, a criança escolhe (estado 1).
      const only: Language | null =
        javascriptAvailable && !pythonOffered
          ? 'javascript'
          : !javascriptAvailable && pythonOffered
            ? 'python'
            : null
      setLanguage(only)
      const pythonClassic = pythonEnvironments.some(({ kind }) => kind === 'classic')
      setWay(only === 'python' && !pythonClassic && professionalAvailable ? 'code' : 'blocks')
      setStart(only === 'javascript' ? jsPreset() : 'blank')
      setMoreCreations(false)
      setPalco('2d')
      setTemplateId(templates[0]?.id ?? '')
      setFalha(null)
      setCategory('all')
    }
  }

  const formulario = open && !falha
  useEffect(() => {
    if (!formulario) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [formulario])

  if (!open) return null

  const jsPoints: StartingPoint[] = [
    BLANK,
    ...jsGroups.offeredIds.flatMap((id) => {
      const point = JS_STARTING_POINTS[id]
      return point ? [{ ...point, extensionIds: [id] }] : []
    }),
  ]
  const jsInitialPoints = extensionPresentation
    ? jsPoints.filter((item) => jsGroups.initialIds.includes(item.id))
    : jsPoints
  if (jsInitialPoints.length === 0) jsInitialPoints.push(BLANK)
  // A oferta vem na ordem das conquistas. Em "Mais criações", use a mesma ordem
  // do catálogo em todas as contas, mantendo o ponto recomendado no início.
  const ordem = ['blank', ...JAVASCRIPT_CREATION_ENGINES]
  const jsAdditionalPoints = jsPoints
    .filter((item) => !jsInitialPoints.some((initial) => initial.id === item.id))
    .sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id))
  // Uma preferência pode chegar depois de o modal abrir. A escolha já feita continua visível,
  // inclusive "Em branco"; receber a nova apresentação nunca troca o motor silenciosamente.
  const allJsVisible =
    !extensionPresentation ||
    extensionPresentation.detail === 'expanded' ||
    moreCreations ||
    jsAdditionalPoints.some((item) => item.id === start)
  const pythonKind = way === 'code' ? 'pro' : 'classic'
  const pythonEnvironment = pythonEnvironments.find(({ kind }) => kind === pythonKind)
  // Turtle e Pygame Zero só aparecem com a extensão liberada no nível (as concessões vêm com o
  // ambiente); sem ela o pedido cairia em silêncio e o projeto nasceria em branco.
  const pythonGrants = pythonEnvironment?.context.grantedExtensionIds
  const pythonPoints =
    pythonKind === 'classic'
      ? PYTHON_STARTING_POINTS.filter(
          (item) =>
            !item.extensionIds[0] || !pythonGrants || pythonGrants.includes(item.extensionIds[0]),
        )
      : [BLANK]
  const points =
    language === 'python'
      ? pythonPoints
      : allJsVisible
        ? [...jsInitialPoints, ...jsAdditionalPoints]
        : jsInitialPoints
  const availablePoints = language === 'python' ? pythonPoints : jsPoints
  const point = availablePoints.find((item) => item.id === start) ?? BLANK
  const startingPointAvailable = availablePoints.some((item) => item.id === start)
  const codeOffered =
    professionalAvailable &&
    (language === 'python'
      ? pythonEnvironments.some(({ kind }) => kind === 'pro')
      : javascriptAvailable && templates.length > 0)
  // Os passos no alto são só do Arquiteto: a linguagem, blocos ou código e o ponto de partida.
  const passos = [
    ...(javascriptAvailable && pythonOffered ? ['Linguagem'] : []),
    ...(codeOffered || language === null ? ['Jeito de criar'] : []),
    'Ponto de partida',
  ]

  const submit = async () => {
    // Guard também aqui: o Enter no input chama submit() sem passar pelo botão.
    if (creating.current || !canSubmit) return
    creating.current = true
    setSubmitting(true)
    setFalha(null)
    try {
      const opts: NewProjectCreateOptions =
        language === 'python'
          ? {
              programmingLanguage: 'python',
              kind: pythonKind,
              environmentKey: pythonEnvironment?.key ?? '',
              ...(point.extensionIds[0] ? { startingExtensionId: point.extensionIds[0] } : {}),
            }
          : way === 'code'
            ? { kind: 'pro', templateId }
            : point.id === 'cena-viva'
              ? { kind: 'cena-viva', palco }
              : { kind: 'classic', extensionIds: point.extensionIds }
      await onCreate(name.trim() || defaultName, opts)
    } catch (error) {
      setFalha({
        recusa: isStudioCreationRefusal(error) && error instanceof Error ? error.message : null,
      })
    } finally {
      creating.current = false
      setSubmitting(false)
    }
  }

  const trimmed = name.trim()
  const duplicate = Boolean(trimmed) && (existingNames?.includes(trimmed) ?? false)
  const categoryOf = (template: ProTemplate) =>
    template.engine === 'three'
      ? '3d'
      : template.engine === 'canvas' || template.engine === 'phaser'
        ? '2d'
        : 'web'
  const visibleTemplates = templates.filter(
    (template) => category === 'all' || categoryOf(template) === category,
  )
  const selectedTemplate = templates.find((template) => template.id === templateId)
  const selectedAvailable =
    language === 'python'
      ? (pythonKind !== 'pro' || professionalAvailable) && Boolean(pythonEnvironment)
      : language === 'javascript' &&
        javascriptAvailable &&
        ((way === 'blocks' && startingPointAvailable) ||
          (way === 'code' &&
            professionalAvailable &&
            templates.some((template) => template.id === templateId) &&
            visibleTemplates.some((template) => template.id === templateId)))
  const canSubmit = Boolean(trimmed) && !duplicate && selectedAvailable
  const pythonStatus = pythonDiscovery?.error
    ? pythonDiscovery.error
    : pythonDiscovery?.loading
      ? 'Procurando o Python'
      : pythonDiscovery?.unavailable || (pythonOffered && !pythonEnvironments.length)
        ? 'Python ainda não está disponível para novos projetos.'
        : null
  const pythonReady = pythonEnvironments.length > 0
  const shuffleName = () => {
    const free = NAME_IDEAS.filter((idea) => idea !== trimmed && !existingNames?.includes(idea))
    const next = free[Math.floor(Math.random() * free.length)]
    if (next) setName(next)
  }
  const chooseLanguage = (next: Language) => {
    setLanguage(next)
    // O padrão do host (ex.: Jogo 2D) vale também quando a criança escolhe o JavaScript.
    setStart(next === 'javascript' ? jsPreset() : 'blank')
    setWay(
      next === 'python' &&
        !pythonEnvironments.some(({ kind }) => kind === 'classic') &&
        professionalAvailable
        ? 'code'
        : 'blocks',
    )
  }

  if (falha)
    return (
      <JanelaDoZappy
        key="falha"
        titulo={
          falha.recusa ? 'Esta criação não está liberada agora' : 'Não foi possível criar o projeto'
        }
        frase={falha.recusa ?? 'Confira a conexão e tente de novo.'}
        alerta
        onFechar={() => setFalha(null)}
        acoes={(fechar) =>
          falha.recusa ? (
            <Botao papel="outro" grande onClick={fechar}>
              Escolher outra
            </Botao>
          ) : (
            <>
              <Botao papel="denovo" grande onClick={() => void submit()}>
                Tentar de novo
              </Botao>
              <Botao papel="outro" grande onClick={fechar}>
                Agora não
              </Botao>
            </>
          )
        }
      />
    )

  const titulo = t('projects.newModal.title')
  const mostrarPontos =
    language !== null &&
    (way === 'blocks' || language === 'python') &&
    (points.length > 1 ||
      (language === 'javascript' && extensionPresentation && points[0]?.id !== 'blank'))
  const cartao = (nome: string, frase: string, icone: LucideIcon, arte?: string) => ({
    texto: nome,
    frase,
    ...(arte && comFoto
      ? { foto: <Foto src={arteDoEstudio(arte)} /> }
      : { figura: { icone, cor: 'azul' as const } }),
  })
  const doPython = pythonStatus ? (
    <div className="kz-linha">
      <p role={pythonDiscovery?.error ? 'alert' : 'status'} className="kz-apoio">
        {pythonStatus}
      </p>
      {pythonDiscovery?.error ? (
        <Botao papel="denovo" disabled={submitting} onClick={pythonDiscovery.retry}>
          Tentar de novo
        </Botao>
      ) : null}
    </div>
  ) : null

  return (
    <Janela
      key="criar"
      titulo={titulo}
      largura="larga"
      presa={submitting}
      onFechar={onClose}
      ouvir={
        <Dizer
          frases={[
            titulo,
            ...(mostrarPontos ? points.flatMap(({ title, hint }) => [`${title}.`, hint]) : []),
          ]}
        />
      }
      acoes={(fechar) => (
        <>
          <Botao
            papel="seguir"
            grande
            icone={Check}
            ocupado={submitting && 'Criando'}
            disabled={!canSubmit}
            onClick={() => void submit()}
          >
            {t('projects.newModal.create')}
          </Botao>
          <Botao papel="outro" grande disabled={submitting} onClick={fechar}>
            {t('projects.newModal.cancel')}
          </Botao>
        </>
      )}
    >
      {faixa === 'arquiteto' && passos.length > 1 ? (
        <Passos nomes={passos} atual={language === null ? 0 : passos.length - 1} />
      ) : null}
      <Campo
        ref={inputRef}
        rotulo={t('projects.newModal.nameLabel')}
        name="new-project-name"
        disabled={submitting}
        autoComplete="off"
        value={name}
        onChange={(evento) => setName(evento.target.value)}
        onKeyDown={(evento) => {
          if (evento.key === 'Enter') void submit()
        }}
        placeholder={t('projects.newModal.placeholder')}
        erro={duplicate ? <span role="status">{t('projects.newModal.duplicate')}</span> : undefined}
        lado={
          <Botao papel="outro" icone={Sparkles} disabled={submitting} onClick={shuffleName}>
            {t('projects.newModal.shuffle')}
          </Botao>
        }
      />
      {language !== null && !selectedAvailable && (way === 'code' || language === 'python') ? (
        <p role="status" className="kz-apoio">
          Este ambiente deixou de estar disponível para novos projetos. Seu nome foi preservado;
          escolha outro modelo ou reabra esta janela.
        </p>
      ) : null}

      <div className="kz-perguntas">
        {javascriptAvailable && pythonOffered ? (
          <EscolhaCurta
            titulo={t('projects.newModal.language')}
            opcoes={[
              { id: 'javascript', nome: 'JavaScript' },
              { id: 'python', nome: 'Python', desligada: !pythonReady },
            ]}
            escolhida={language}
            onEscolher={chooseLanguage}
            desligada={submitting}
          >
            {doPython}
          </EscolhaCurta>
        ) : null}
        {language !== null && codeOffered ? (
          <EscolhaCurta
            titulo={t('projects.newModal.way')}
            opcoes={[
              {
                id: 'blocks',
                nome: t('projects.newModal.way.blocks'),
                icone: Blocks,
                desligada:
                  language === 'python' && !pythonEnvironments.some((e) => e.kind === 'classic'),
              },
              { id: 'code', nome: t('projects.newModal.way.code'), icone: Type },
            ]}
            escolhida={way}
            onEscolher={(jeito) => {
              setWay(jeito)
              setStart(
                jeito === 'blocks' && language === 'javascript' && extensionPresentation
                  ? jsPreset()
                  : 'blank',
              )
            }}
            desligada={submitting}
          />
        ) : null}
      </div>
      {javascriptAvailable ? null : doPython}

      {mostrarPontos ? (
        <Pergunta titulo={t('projects.newModal.start')}>
          <Escolhas
            rotulo={t('projects.newModal.start')}
            marcarFoto={false}
            emLinha
            colunas={points.length > 4 ? 3 : 4}
            opcoes={points.map((item) => ({
              id: item.id,
              ...cartao(item.title, item.hint, item.icone, item.arte),
            }))}
            escolhidas={[point.id]}
            onEscolher={setStart}
            desligada={submitting}
          />
          {language === 'javascript' && jsAdditionalPoints.length > 0 && !allJsVisible ? (
            <Botao
              papel="outro"
              icone={ChevronDown}
              onClick={() => setMoreCreations(true)}
              disabled={submitting}
            >
              Mais criações
            </Botao>
          ) : null}
        </Pergunta>
      ) : null}
      {language === 'javascript' && way === 'blocks' && !startingPointAvailable ? (
        <p role="status" className="kz-apoio">
          Esta criação deixou de ser oferecida. Escolha outro ponto de partida.
        </p>
      ) : null}
      {language === 'javascript' && way === 'blocks' && point.id === 'cena-viva' ? (
        <EscolhaCurta
          titulo="Onde vai ser o seu jogo?"
          opcoes={[
            { id: '2d', nome: 'No palco 2D' },
            { id: '3d', nome: 'Na mesa 3D' },
          ]}
          escolhida={palco}
          onEscolher={setPalco}
          desligada={submitting}
        />
      ) : null}

      {language === 'javascript' && way === 'code' && templates.length > 0 ? (
        <>
          <EscolhaCurta
            titulo="O que você quer criar?"
            opcoes={CATEGORIAS}
            escolhida={category}
            onEscolher={(categoria) => {
              setCategory(categoria)
              const primeiro = templates.find(
                (template) => categoria === 'all' || categoryOf(template) === categoria,
              )
              if (
                primeiro &&
                (!selectedTemplate ||
                  (categoria !== 'all' && categoryOf(selectedTemplate) !== categoria))
              )
                setTemplateId(primeiro.id)
            }}
            desligada={submitting}
          />
          <Pergunta titulo="Escolha um ponto de partida">
            {visibleTemplates.length ? (
              <Escolhas
                rotulo="Escolha um ponto de partida"
                emLinha
                opcoes={visibleTemplates.map((template) => ({
                  id: template.id,
                  ...cartao(
                    nomeDoModelo(template),
                    frasesDoModelo(template)[0] ?? '',
                    MODELOS[template.id]?.icone ?? AppWindow,
                  ),
                }))}
                escolhidas={[templateId]}
                onEscolher={setTemplateId}
                desligada={submitting}
              />
            ) : (
              <p role="status" className="kz-apoio">
                Não há modelos dessa categoria disponíveis aqui.
              </p>
            )}
            {selectedTemplate && frasesDoModelo(selectedTemplate)[1] ? (
              <p className="kz-apoio">{frasesDoModelo(selectedTemplate)[1]}</p>
            ) : null}
          </Pergunta>
        </>
      ) : null}
    </Janela>
  )
}
