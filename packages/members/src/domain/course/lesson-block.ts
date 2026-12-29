import type { GiftBlock, PurchaseBlock } from '@sistemazero/core/commerce'
import type { CertificateSignatureRole } from '@sistemazero/core/course/certificate'
import type {
  CenaVivaPredictionScene,
  CenaVivaPredictionStage,
  InteractiveBlock,
  JeitoPredictionScene,
} from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'

export type { GiftBlock, PurchaseBlock } from '@sistemazero/core/commerce'

import type {
  QuizQuestionSpeech,
  SceneVozes,
  ZappySpeechOverride,
} from '@sistemazero/core/learning/scene'

export type { InteractiveBlock } from '@sistemazero/core/learning'

/**
 * Conteúdo de uma aula é uma lista ORDENADA de blocos tipados. Uma aula "composta"
 * (ex.: vídeo + interativo + texto) é simplesmente uma aula com vários blocos. Cada
 * bloco é uma união discriminada por `kind` — tipável e validável individualmente.
 * O modelo de blocos é o que viabiliza conteúdo composto (impossível com 1 payload).
 */
export const LESSON_BLOCK_KINDS = [
  'rich_text',
  'dialogue',
  'video',
  'image',
  'audio',
  'quiz',
  'embed',
  'ebook',
  'studio',
  'pinta',
  'interactive',
  'certificate',
  'coming_soon',
  'materials',
  'gift',
  'purchase',
  'molda',
  'conheca',
  'pensa',
] as const

export type LessonBlockKind = (typeof LESSON_BLOCK_KINDS)[number]

/** Kinds que compartilham o fluxo e a persistência de entrega de projeto. */
export type SubmissionBlockKind = Extract<LessonBlockKind, 'studio' | 'pinta' | 'molda' | 'pensa'>

/** O kind é de um bloco com entrega ao professor (Estúdio, Pinta ou Molda)? */
export function isSubmissionBlockKind(kind: string): kind is SubmissionBlockKind {
  return kind === 'studio' || kind === 'pinta' || kind === 'molda' || kind === 'pensa'
}

/**
 * Teto do RECADO da entrega ao professor (Estúdio, Pinta e galeria), em caracteres. É o
 * tamanho da coluna `studio_submissions.message` (`varchar(1000)`), e TODA borda que recebe o
 * recado usa esta constante: a galeria aceitava 2000, o upsert estourava "value too long"
 * (500) e o turno já tinha sido espelhado na conversa (14/10/2026).
 */
export const MAX_SUBMISSION_MESSAGE_CHARS = 1000

export function isLessonBlockKind(value: unknown): value is LessonBlockKind {
  return typeof value === 'string' && (LESSON_BLOCK_KINDS as readonly string[]).includes(value)
}

/** Texto rico (com highlight de código no front; guardamos a fonte + dicas de linguagem). */
export interface RichTextBlock {
  kind: 'rich_text'
  html?: string
  markdown?: string
  codeLanguageHints?: string[]
}

/**
 * Poses do mascote que o bloco de diálogo oferece. É um subconjunto DELIBERADO do
 * elenco: "dormindo" existe para tela vazia, e num balão de fala seria absurdo.
 */
export const DIALOGUE_POSES = ['speaking', 'happy', 'thinking', 'celebrating'] as const
export type DialoguePose = (typeof DIALOGUE_POSES)[number]

/** Tamanho máximo da fala. É régua EDITORIAL antes de ser limite técnico: o bloco
 *  existe para não ser parede de texto. Três frases curtas cabem folgadas. */
export const DIALOGUE_MAX_LENGTH = 400

/**
 * Fala do mascote num balão de conversa, no lugar de contexto corrido. Serve de
 * instrução ("agora você vai...") logo acima do bloco que ela explica.
 *
 * O texto é SIMPLES, não markdown, e isso é escolha: markdown num balão convida
 * título, imagem e bloco de código, que estouram a forma. Quebras de linha são
 * preservadas na apresentação. De brinde, superfície de XSS zero.
 *
 * O mascote é do KIDS; o renderizador compartilhado recebe a figura por slot e a
 * comunidade adulta vê o mesmo balão como um recado destacado, sem personagem.
 */
export interface DialogueBlock {
  kind: 'dialogue'
  /** Ausente = 'speaking' (o balão pede um mascote falando). */
  pose?: DialoguePose
  text: string
  /** A voz do Zappy: `texto falado → MP3`, gerado na autoria (core `voz.ts`). */
  vozes?: SceneVozes
  /** Pronúncia particular desta fala, presa ao texto que a criança vê. */
  zappySpeech?: ZappySpeechOverride
}

export type VideoProvider = 'mux' | 'youtube' | 'vimeo' | 'file'

export interface VideoCaption {
  lang: string
  url: string
}

export interface VideoBlock {
  kind: 'video'
  provider: VideoProvider
  src: string
  posterUrl?: string
  durationSeconds?: number
  captions?: VideoCaption[]
}

export interface ImageBlock {
  kind: 'image'
  url: string
  alt?: string
  caption?: string
}

export interface AudioBlock {
  kind: 'audio'
  url: string
  durationSeconds?: number
}

export interface QuizChoice {
  id: string
  label: string
}

export interface QuizQuestion {
  id: string
  predictionScene?:
    | 'garden-touch'
    | 'garden-count'
    | 'garden-repeat'
    | 'lighthouse-order'
    | 'lighthouse-memory'
    | 'lighthouse-door'
    | 'lighthouse-retest'
    | 'island-view'
    | 'island-position'
    | 'island-height'
    | 'island-retest'
    | 'moedas-poucas'
    | 'moedas-igual'
    | 'moedas-volta'
    | 'cabana-so-chave'
    | 'cabana-ou'
    | 'cabana-ordem'
    | 'ponte-a-tempo'
    | 'ponte-atrasado'
    | 'ponte-de-novo'
    | 'simbolos-ordem'
    | 'simbolos-fora'
    | 'simbolos-recomeca'
    | 'escudo-protege'
    | 'escudo-acabou'
    | 'escudo-renova'
    | 'escudo-sem-guarda'
    | 'triplo-juntos'
    | 'triplo-leque'
    | 'triplo-um'
    | 'triplo-grupos'
    | 'inimigo-meio'
    | 'inimigo-segue'
    | 'inimigo-acerta'
    | 'inimigo-limpeza'
    | 'chefao-um-tiro'
    | 'chefao-sem-retirada'
    | 'chefao-sem-guarda'
    | 'chefao-guarda'
    | 'arma-trancada'
    | 'arma-plasma'
    | 'arma-reinicio'
    | 'arma-placar'
    // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista única do core.
    | JeitoPredictionScene
    // ⭐ A Cena Viva (Explorador, 11/12/2026).
    | CenaVivaPredictionScene
  /** O palco parado da Cena Viva antes da previsão (só com a cena `cena-viva`). */
  predictionStage?: CenaVivaPredictionStage
  prompt: string
  choices: QuizChoice[]
  correctChoiceIds: string[]
  explanation?: string
  /** Pronúncia da pergunta e da explicação, presa ao texto falado (core `voz-quiz.ts`). */
  zappySpeech?: QuizQuestionSpeech
  /** As habilidades da questão (Mapa de habilidades, lote 5); nunca vai à criança. */
  skills?: import('@sistemazero/core/skills').SkillId[]
}

export interface QuizBlock {
  kind: 'quiz'
  questions: QuizQuestion[]
  passingScore?: number
  /**
   * A voz do Zappy: pergunta e explicação de cada questão. ⚠️ Guarda o MP3 da explicação, que é
   * gabarito: a projeção do aluno só deixa sair o das perguntas (`toMemberFacingQuizContent`).
   */
  vozes?: SceneVozes
}

/**
 * Conteúdo interativo: HTML que roda SEMPRE em iframe sandbox no front do aluno.
 * A autoria v3 grava só `{html, sandbox?}`; `embedType`/`src`/`height` são legado
 * (blocos antigos podem tê-los — o renderer ignora).
 */
export interface EmbedBlock {
  kind: 'embed'
  html?: string
  sandbox?: string
  /** @deprecated legado da autoria v2 */
  embedType?: string
  /** @deprecated legado da autoria v2 */
  src?: string
  /** @deprecated legado da autoria v2 */
  height?: number
}

/**
 * E-book (PDF) renderizado como livro 3D interativo no front do aluno.
 * O bloco aponta para um arquivo desta aula. Sua URL privada nunca vai ao aluno;
 * o community a resolve pela rota autenticada e aplica a marca d'água.
 */
export interface EbookBlock {
  kind: 'ebook'
  attachmentId: string
  title?: string
}

/**
 * Teto do JSON do projeto do Estúdio (autoria e entrega). Anti-DoS do jsonb:
 * `JSON.stringify(project).length` acima disso → 413. Folgado para uma atividade de
 * aula (Blockly/código pequenos) e abaixo do teto de corpo do gateway (2 MB) — a
 * entrega do aluno passa pela borda.
 */
export const MAX_STUDIO_PROJECT_CHARS = 1_500_000

/**
 * Nível de aprendizado fixado pelo professor (espelha o BlockLevel do
 * @sistemazero/studio — escada de 6 degraus 2D/3D). Os 3 valores legados
 * seguem tolerados: vivem em jsonb de aulas antigas e o studio os normaliza.
 */
export type StudioLevel =
  | 'iniciante-2d'
  | 'iniciante-3d'
  | 'intermediario-2d'
  | 'intermediario-3d'
  | 'avancado-2d'
  | 'avancado-3d'
  | 'iniciante'
  | 'intermediario'
  | 'avancado'

/** Modos do editor expostos ao aluno (espelha o IDEMode do @sistemazero/studio). */
export type StudioMode = 'blocks' | 'bridge' | 'code'

/**
 * Bloco Estúdio: renderiza uma versão LIMITADA do @sistemazero/studio pré-configurada
 * pelo admin para a atividade da aula. `initialProject` é o snapshot do Estúdio
 * (shape `Project` da lib) autorado no editor embutido da autoria — já codifica nome,
 * TIPO (extensões web/jogo-2D/jogo-3D) e o código/blocos de partida. O members NÃO importa
 * o runtime do editor (é backend): trata `initialProject` como JSON defensivo. O service valida o tipo e
 * o template dos projetos Pro, além do teto de tamanho; a autoria usa apenas o catálogo JSON
 * server-safe do Studio para validar critérios, sem carregar o editor. O Estúdio sanitiza o snapshot na
 * autoria e de novo no aluno. A ENTREGA do aluno (mesmo formato JSON) bloqueia a conclusão da
 * aula até ser enviada — espelha o gate do quiz (ver mark-lesson-complete.service).
 */
export interface StudioBlock {
  pythonLevel?: 1 | 2 | 3
  gallery?: import('@sistemazero/core/learning').GalleryDeliveryConfig
  purpose?: 'experiment' | 'submission'
  kind: 'studio'
  /** Snapshot `Project` do Estúdio autorado pelo admin (JSON opaco aqui). */
  initialProject: unknown
  /** Nível fixado (default 'avancado' = mostra tudo). */
  level?: StudioLevel
  /** Bloquinhos sempre visíveis, independente do nível (allowlist da aula). */
  allowBlocks?: string[]
  /** Categorias sempre visíveis, independente do nível. */
  allowCategories?: string[]
  /** Modos exibidos ao aluno (default: os permitidos pelo tipo do projeto). */
  allowedModes?: StudioMode[]
  /** Aluno pode revelar blocos avançados (default true). */
  allowLevelReveal?: boolean
  /**
   * Gabarito da professora (18/10/2026): um projeto que cumpre os objetivos da parte. Só a
   * autoria o usa ("Testar agora" e a revisão para publicar); a view do aluno nunca o leva
   * (`toMemberFacingStudioContent`).
   */
  solutionProject?: unknown
  /** Private JSON snapshots. Narrow through readStudioProjectExamples at the authoring boundary. */
  projectExamples?: unknown
  /**
   * Nome do PROJETO CONTÍNUO (cadeia). Aulas com o MESMO `chain` no mesmo curso
   * formam uma sequência que constrói um único projeto (ex.: um jogo ao longo de N
   * aulas): o Estúdio recupera a entrega anterior ou, no experimento da Cena Viva,
   * a última montagem aprovada na verificação final da etapa. Vazio/ausente = aula
   * independente (começa do `initialProject`). Várias cadeias por curso não se
   * misturam (resolução por nome).
   */
  chain?: string
  /**
   * VAGAS DE ARTE que o jogo importa (29/10/2026): os desenhos que a criança fez nos blocos de
   * Pinta do curso entram nos materiais do jogo com o nome da vaga (`add`) ou no lugar da imagem
   * que a vaga substitui (`replace`). Contrato e régua em `@sistemazero/core/learning`
   * (`art-slots.ts`); só nomes viajam aqui, nunca o desenho de outro perfil.
   */
  artSlots?: import('@sistemazero/core/learning').StudioArtSlotImport[]
  /**
   * VITRINE (Mural dos Criadores): o admin marca `enabled` no bloco da ÚLTIMA aula do
   * projeto. Ao concluí-la, o aluno ganha o botão "Publicar no Mural" (a conclusão
   * devolve o `showcase` no `LessonCompleteView`) e o post é montado com este `title`/
   * `summary` (autorados pelo admin — a criança NÃO escreve) + a capa (print do jogo
   * capturado no cliente, ou `defaultCoverUrl` para projetos web/fallback). Ausente/
   * `enabled:false` = a aula não publica nada.
   */
  showcase?: {
    enabled: boolean
    /** Título do post (default: título da aula). */
    title?: string
    /** Resumo do projeto (Markdown). */
    summary?: string
    /** Capa padrão (URL pública http(s)) p/ projetos web e fallback do print. */
    defaultCoverUrl?: string
  }
}

/**
 * Tipos de desenho do Pinta (ESTILO × PAPEL). Espelha o `PintaAssetKind` de
 * `@sistemazero/pinta` — o members não importa a lib (é backend, e o subpath com React não
 * resolveria aqui), então o union é copiado e travado por teste de conformidade.
 */
export type PintaAssetKindName =
  | 'map-set'
  | 'pixel-sprite'
  | 'pixel-background'
  | 'tileset'
  | 'tilemap'
  | 'vector-sprite'
  | 'vector-background'
  | 'vector-tileset'

/**
 * Teto do JSON do desenho (autoria e entrega). MEDIDO contra o codec real do Pinta (15/08),
 * não estimado:
 *
 * | caso                                                | chars |
 * |-----------------------------------------------------|-------|
 * | personagem 128x128 com ruído                          |  42 k |
 * | mapa 128x128 com TODAS as células preenchidas         | 246 k |
 * | cenário 512x512, 4 camadas, manchas (desenho denso)   | 1,5 M |
 * | cenário 512x512, 4 camadas, ruído por PIXEL           | 2,6 M |
 *
 * ⚠️⚠️ **Quem manda no número é o GATEWAY, não esta linha.** O teto global de corpo da borda é
 * 2 MB e rota nenhuma pode subir acima dele (o boot falha se tentar), então de nada adiantaria
 * aceitar aqui um desenho que morre com 413 antes de chegar. 1,8 M deixa folga para o envelope
 * (`{"asset":…,"message":…}`) dentro dos 2 MB.
 *
 * ⚠️ **O que NÃO cabe, medido:** um cenário 512x512 com as 4 camadas cheias — 1,5 M num desenho
 * denso passa, mas o ruído por pixel (2,6 M) não. Não é hipótese remota: é o teto físico de uma
 * tela que a professora consegue configurar. Duas saídas, as duas fora deste arquivo — subir o
 * teto global do gateway, ou limitar o tamanho de tela oferecido na autoria do bloco.
 *
 * ⚠️ O VETOR não tem máximo físico comparável: uma FIGURA inserida carrega um data URL de até
 * 300 k chars e cabem centenas de formas. Ali o teto é POLÍTICA, não física — um desenho de aula
 * não é um álbum de fotos —, e a recusa é explícita.
 */
export const MAX_PINTA_ASSET_CHARS = 1_800_000

/**
 * Tetos de MAPA e de CONJUNTO DE PEÇAS do desenho de aula (autoria e entrega): 128 × 128 células,
 * 8 camadas, 64 peças. São os tetos da ENTREGA HTTP do curso, independentes da autoria pessoal
 * do Pinta (256 × 256, 32 camadas, 256 peças). A galeria pessoal continua lendo o formato completo.
 *
 * O bloco de aula fica com os tetos antigos de propósito: o `MAX_PINTA_ASSET_CHARS` acima foi
 * medido com um mapa de 128 × 128, e a entrega vira material do jogo do curso, que foi desenhado
 * para esse tamanho.
 */
export const PINTA_LESSON_MAP_LIMITS = {
  maxCols: 128,
  maxRows: 128,
  maxLayers: 8,
  maxTiles: 64,
} as const

export type PintaLessonLimitIssue = 'cols' | 'rows' | 'layers' | 'tiles'

/**
 * O que o desenho passa dos tetos da aula, ou `null` quando cabe. Lê só as chaves de tamanho do
 * JSON (o members não conhece o formato): quem valida o conteúdo é o sanitizador do Pinta, antes.
 * Um conjunto (`map-set`) é conferido pelo mapa que ele guarda. Desenho que não é mapa nem
 * conjunto de peças nunca tem problema aqui.
 */
export function pintaLessonLimitIssue(asset: unknown): PintaLessonLimitIssue | null {
  if (!asset || typeof asset !== 'object') return null
  const record = asset as Record<string, unknown>
  const count = (value: unknown): number => (Array.isArray(value) ? value.length : 0)
  const size = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0
  switch (record.kind) {
    case 'map-set':
      return pintaLessonLimitIssue(record.map)
    case 'tilemap':
      if (size(record.cols) > PINTA_LESSON_MAP_LIMITS.maxCols) return 'cols'
      if (size(record.rows) > PINTA_LESSON_MAP_LIMITS.maxRows) return 'rows'
      if (count(record.layers) > PINTA_LESSON_MAP_LIMITS.maxLayers) return 'layers'
      if (
        Array.isArray(record.resources) &&
        record.resources.some(
          (version) =>
            version &&
            typeof version === 'object' &&
            'asset' in version &&
            version.asset &&
            typeof version.asset === 'object' &&
            'kind' in version.asset &&
            (version.asset.kind === 'tileset' || version.asset.kind === 'vector-tileset') &&
            pintaLessonLimitIssue(version.asset) === 'tiles',
        )
      )
        return 'tiles'
      return null
    case 'tileset':
    case 'vector-tileset':
      return count(record.tiles) > PINTA_LESSON_MAP_LIMITS.maxTiles ? 'tiles' : null
    default:
      return null
  }
}

/**
 * Bloco PINTA: o ateliê de desenho embarcado na aula, com o desenho JÁ CRIADO pelo professor
 * (tipo e tamanho decididos por ele). A criança desenha dentro da aula e ENVIA ao professor;
 * como no Estúdio, isso BLOQUEIA a conclusão da aula até o envio.
 *
 * `initialAsset` é o snapshot do desenho (shape `PintaAsset` da lib) — JSON defensivo aqui. Quem
 * sanea é o Pinta, nas duas pontas (autoria e aluno).
 *
 * ⭐ **O TIPO do desenho não é um campo à parte, de propósito.** O plano previa um `assetKind`
 * espelhando o snapshot, mas dois lugares dizendo a mesma coisa drifam: bastaria o professor
 * trocar o desenho sem o admin reescrever o campo. Ele é LIDO do snapshot por
 * `pintaAssetKindOf` — uma leitura de string, que não obriga o members a conhecer o formato.
 */
export interface PintaBlock {
  gallery?: import('@sistemazero/core/learning').GalleryDeliveryConfig
  purpose?: 'experiment' | 'submission'
  kind: 'pinta'
  /** Snapshot `PintaAsset` autorado pelo admin (JSON opaco aqui). */
  initialAsset: unknown
  /**
   * Curadoria da CAIXA DE FERRAMENTAS, RESTRITIVA como o `allowBlocks` do Estúdio: lista
   * não-vazia = a criança vê só essas; ausente/vazia = a caixa inteira. Os ids e os presets
   * vivem em `@sistemazero/pinta/assets` (`PINTA_TOOL_PRESETS`); aqui é lista de string, porque
   * ferramenta nova no editor não pode exigir deploy do backend.
   */
  allowTools?: string[]
  /**
   * Nome do PROJETO CONTÍNUO (cadeia). Aulas com o MESMO `chain` no mesmo curso constroem um
   * único desenho. ⚠️ Diferente do Estúdio, aqui o TIPO é load-bearing: dois blocos da mesma
   * cadeia com desenhos de tipos diferentes não encaixam (ver a validação da autoria).
   */
  chain?: string
  /**
   * A VAGA DE ARTE que este desenho preenche (29/10/2026): o bloco de Estúdio que importa a vaga
   * recebe a entrega deste bloco como imagem do jogo. Ver `StudioBlock.artSlots`.
   */
  artSlot?: import('@sistemazero/core/learning').PintaArtSlot
  /**
   * A Proposta da parte (Visionário, 18/12/2026): público, critérios e o pedido de teste com
   * pessoas. Ver `core/src/learning/lesson-brief.ts`; validado pelo `lessonBriefIssue`.
   */
  brief?: import('@sistemazero/core/learning').LessonBrief
}

/**
 * O tipo do desenho inicial, lido do snapshot. `null` = snapshot ausente/ilegível ou tipo
 * desconhecido — quem chama decide (a autoria recusa; a leitura degrada).
 */
export function pintaAssetKindOf(block: PintaBlock): PintaAssetKindName | null {
  const model = PintaLessonModelSchema.safeParse(block.initialAsset)
  if (model.success) return model.data.root.kind
  const kind = (block.initialAsset as { kind?: unknown } | null | undefined)?.kind
  return typeof kind === 'string' && (PINTA_ASSET_KINDS as readonly string[]).includes(kind)
    ? (kind as PintaAssetKindName)
    : null
}

export const PINTA_ASSET_KINDS = [
  'map-set',
  'pixel-sprite',
  'pixel-background',
  'tileset',
  'tilemap',
  'vector-sprite',
  'vector-background',
  'vector-tileset',
] as const

/**
 * Rótulo em português de cada tipo, só para a MENSAGEM de erro da autoria — "a aula X já usa
 * esta cadeia com Personagem (pixel art)" é acionável; `pixel-sprite` não é. A UI tem os rótulos
 * dela (o admin monta o select); estes não são contrato.
 */
export const PINTA_ASSET_KIND_LABELS: Record<PintaAssetKindName, string> = {
  'map-set': 'Conjunto reutilizável',
  'pixel-sprite': 'Personagem (pixel art)',
  'pixel-background': 'Cenário (pixel art)',
  tileset: 'Peças de mapa (pixel art)',
  tilemap: 'Mapa (pixel art)',
  'vector-sprite': 'Personagem (formas)',
  'vector-background': 'Cenário (formas)',
  'vector-tileset': 'Peças de mapa (formas)',
}

/** Uma assinatura no certificado: imagem (URL http(s)) + nome de quem assina. */
export interface CertificateSignature {
  imageUrl?: string
  name?: string
  /**
   * Assina como (30/11/2026): `company` = pela empresa (o PDF põe razão social e CNPJ embaixo);
   * `instructor` = quem ministrou (o PDF põe "Ministrante · <formação>" e a validação mostra).
   * Ausente = só o nome, como sempre.
   */
  role?: CertificateSignatureRole
  /** Formação e registro do ministrante: até 2 linhas (`\n`), 200 caracteres. */
  credentials?: string
}

/**
 * Bloco CERTIFICADO: o "diploma" do curso. Pode ficar em QUALQUER aula — o botão de EMITIR
 * libera quando TODAS as aulas publicadas ANTES dela estão concluídas (aulas depois não
 * contam; ver `eligibleForCertificate`). A 1ª emissão congela um registro imutável (nº de
 * série + nome + título do curso) e gera o PDF; reemissões só rebaixam o MESMO PDF.
 *
 * **Layout por IMAGEM BASE (26/06):** cada curso sobe a sua `baseImageUrl` (fundo A4
 * paisagem com o logo/título/decoração já desenhados) e o renderizador do BFF desenha
 * POR CIMA o conteúdo dinâmico (linha de abertura, NOME do aluno, frase do curso,
 * parágrafo, data, assinaturas, QR). A config aqui é só metadado de AUTORIA (não-secreta,
 * vai ao front) — o members NÃO gera o PDF; o community/BFF monta com pdf-lib a partir do
 * registro imutável + desta config.
 */
export interface CertificateBlock {
  kind: 'certificate'
  /** Imagem base do certificado (fundo A4 paisagem, por curso) — URL http(s). */
  baseImageUrl?: string
  /** Linha fixa antes do nome (default "Certificamos que"). */
  introLine?: string
  /** Frase curta específica do curso (o que o aluno concluiu), abaixo do nome. */
  coursePhrase?: string
  /** Parágrafo explicando o que o aluno fez (abaixo da frase do curso). */
  bodyText?: string
  /** Assinaturas (até 2): imagem + nome. Ex.: Helena, Julio. */
  signatures?: CertificateSignature[]
  /** Cor do texto desenhado sobre a imagem (hex; default escuro). */
  accentColor?: string
  /** @deprecated layout antigo (sem imagem base) — tolerado p/ blocos legados. */
  title?: string
  /** @deprecated ver `signatures`. */
  issuerName?: string
  /** @deprecated ver `signatures`. */
  signatureImageUrl?: string
  /** @deprecated a imagem base já traz o logo. */
  logoUrl?: string
  /** @deprecated ver `bodyText`/`coursePhrase`. */
  message?: string
}

/**
 * "Em breve": a aula está EM PRODUÇÃO. Enquanto este bloco existir, a projeção do
 * aluno devolve só ele (os demais blocos e os anexos NÃO saem do servidor — ver
 * `toLessonDetailView`) e a conclusão é barrada (`LESSON_COMING_SOON`). Tirar o
 * bloco devolve a aula ao normal. `message` sobrescreve o recado padrão, que vive
 * em cada renderizador (o tom do kids ≠ o do adulto).
 */
export interface ComingSoonBlock {
  kind: 'coming_soon'
  message?: string
}

/** Os tipos de item que cabem num bloco de materiais complementares. */
export const MATERIAL_ITEM_KINDS = ['file', 'image', 'text', 'link', 'video'] as const
export type MaterialItemKind = (typeof MATERIAL_ITEM_KINDS)[number]
export const MATERIALS_MAX_ITEMS = 20

/**
 * Um item da lista de materiais complementares.
 *
 * ⚠️⚠️ **O item de ARQUIVO aponta para um anexo da aula (`lesson_attachments`) pelo id, e
 * NUNCA carrega a URL.** O anexo já tem a entrega privada inteira por trás — R2 privado,
 * `storageRef` que jamais chega ao navegador, marca d'água por aluno no PDF com cache por ETag,
 * 302 pré-assinado acima de 20 MB — e o `content` de um bloco viaja CRU para o aluno
 * (`toLessonDetailView`). Guardar `r2priv:<key>` aqui vazaria a chave do bucket E passaria por
 * fora da marca d'água, de uma vez só.
 *
 * ⚠️ `fileType`/`sizeBytes` são preenchidos pelo SERVIDOR na projeção do aluno (a partir do
 * anexo) e de propósito não existem no schema de autoria: o Elysia os descarta se alguém tentar
 * gravá-los, então eles nunca ficam velhos no banco.
 */
export type MaterialItem =
  | {
      id: string
      kind: 'file'
      attachmentId: string
      label?: string
      note?: string
      fileType?: string | null
      sizeBytes?: number | null
    }
  | { id: string; kind: 'image'; url: string; alt?: string; caption?: string }
  | { id: string; kind: 'text'; markdown: string }
  | { id: string; kind: 'link'; url: string; label: string; note?: string }
  | { id: string; kind: 'video'; url: string; label?: string }

/**
 * **Materiais complementares.** Um bloco de aula como qualquer outro: mora numa seção, obedece
 * à ordem de `section.blockIds` e aparece no ponto em que a autora o colocou — inclusive dentro
 * da coluna de conteúdo, embaixo do vídeo.
 *
 * ⚠️ O bloco não trava por si (`isCompletionGatingBlock`): arquivos só viram critério quando a
 * autora os seleciona explicitamente em `SectionCompletion.materialItems`. É o que substituiu os "materiais de apoio", que eram um
 * LUGAR fora das seções (`supportBlockIds`), em posição fixa e alheio à ordem da autora.
 */
export interface MaterialsBlock {
  kind: 'materials'
  /** "Arquivos do Pinta". Vazio = só a etiqueta do bloco. */
  title?: string
  /** Exibe o primeiro PDF deste bloco em um leitor na outra coluna da seção. */
  bookPreview?: boolean
  items: MaterialItem[]
}

/**
 * Troca os ids de anexo citados pelo conteúdo de um bloco (e-book e item de arquivo dos
 * materiais). O clone de curso dá ids novos aos anexos; sem trocar aqui, o curso copiado
 * apontava para os anexos da ORIGEM e o arquivo aparecia "sem uso" na aula copiada
 * (26/10/2026). Id fora do mapa fica como está; sem troca, devolve o mesmo objeto.
 */
export function remapBlockAttachmentIds<T extends { kind: string }>(
  content: T,
  attachmentId: (id: string) => string | undefined,
): T {
  const block = content as unknown as LessonBlockContent
  if (block.kind === 'ebook') {
    const mapped = attachmentId(block.attachmentId)
    return mapped && mapped !== block.attachmentId
      ? ({ ...block, attachmentId: mapped } as unknown as T)
      : content
  }
  if (block.kind === 'materials') {
    let changed = false
    const items = block.items.map((item) => {
      if (item.kind !== 'file') return item
      const mapped = attachmentId(item.attachmentId)
      if (!mapped || mapped === item.attachmentId) return item
      changed = true
      return { ...item, attachmentId: mapped }
    })
    return changed ? ({ ...block, items } as unknown as T) : content
  }
  return content
}

/**
 * Teto do JSON do modelo 3D do bloco de Molda (a entrega: `sceneToJson` de
 * `@sistemazero/molda/scene-document`). Abaixo do teto de corpo do gateway (2 MB), como o Pinta:
 * a entrega atravessa a borda. Folgado para um modelo de aula (o teto de triângulos do professor
 * vem antes) e não para a pintura de folhas inteiras em RGBA.
 */
export const MAX_MOLDA_LESSON_CHARS = 1_800_000

/**
 * Bloco MOLDA (29/11/2026): a oficina 3D embarcada na aula. Diferente do Pinta, NÃO há documento
 * autorado: o professor escolhe só como começa (vazio ou um modelo pronto do Molda), o nome do
 * modelo, a faixa de ferramentas e o teto de triângulos. O documento nasce no navegador da criança.
 * A criança ENVIA o modelo (o `MoldaSceneDocument` serializado) e isso BLOQUEIA a conclusão da aula,
 * como no Estúdio e no Pinta. Forma e régua em `@sistemazero/core/learning` (`molda-block.ts`).
 *
 * Sem galeria e sem cadeia nesta versão.
 */
export type PensaBlock = import('@sistemazero/core/learning').PensaLessonBlock
export type MoldaBlock = import('@sistemazero/core/learning').MoldaLessonBlock

/**
 * CONHEÇA A AULA (11/12/2026): a experiência guiada que ensina o ambiente da aula, apontando para os
 * controles reais da parte. Guarda só o tema; o jeito vem da faixa de quem joga. NUNCA trava a
 * conclusão. Forma e régua em `@sistemazero/core/learning` (`conheca.ts`).
 */
export type ConhecaBlock = import('@sistemazero/core/learning').ConhecaBlock

/** União discriminada por `kind` — o conteúdo guardado na coluna `lesson_blocks.content`. */
export type LessonBlockContent =
  | InteractiveBlock
  | RichTextBlock
  | DialogueBlock
  | VideoBlock
  | ImageBlock
  | AudioBlock
  | QuizBlock
  | EmbedBlock
  | EbookBlock
  | StudioBlock
  | PintaBlock
  | MoldaBlock
  | PensaBlock
  | ConhecaBlock
  | CertificateBlock
  | ComingSoonBlock
  | MaterialsBlock
  | GiftBlock
  | PurchaseBlock

/**
 * O bloco TRAVA a conclusão da aula? Estúdio, Pinta e Molda SEMPRE travam (exigem envio —
 * `STUDIO_GATE_NOT_SUBMITTED` / `PINTA_GATE_NOT_SUBMITTED` / `MOLDA_GATE_NOT_SUBMITTED`, ver
 * mark-lesson-complete);
 * "em breve" SEMPRE trava (a
 * aula ainda está sendo montada); quiz só trava COM nota de corte (`passingScore`). Os
 * demais (texto/vídeo/imagem/áudio/embed/ebook/quiz de fixação/materiais) são conteúdo livre —
 * e no caso dos MATERIAIS isso é definição, não omissão: complementar é o que está fora do
 * percurso obrigatório.
 * O CRUD legado sem seções mantém a aula do certificado sem gates: a emissão conclui
 * essa aula diretamente. Na autoria por seções, `certificateLessonIssues` permite quiz
 * obrigatório em seção anterior, e a primeira emissão confere a progressão no servidor.
 */
export function isCompletionGatingBlock(content: LessonBlockContent): boolean {
  if (
    content.kind === 'studio' ||
    content.kind === 'pinta' ||
    content.kind === 'molda' ||
    content.kind === 'pensa'
  )
    return content.purpose !== 'experiment'
  if (content.kind === 'interactive') return content.required
  if (content.kind === 'coming_soon') return true
  if (content.kind === 'quiz') return content.passingScore !== undefined
  return false
}

/**
 * A aula está EM PRODUÇÃO (tem bloco "em breve")? Portão do conteúdo e da conclusão.
 *
 * O portão NÃO pode viver só na projeção da aula (`toLessonDetailView`): um id de
 * bloco/anexo visto ANTES de o bloco entrar sobrevive na aba aberta, no histórico e
 * num HAR, e as rotas laterais resolvem o conteúdo direto de `lesson.blocks`. Por
 * isso ele é aplicado nas CINCO portas que carregam a aula pelo id, além do
 * `mark-lesson-complete`:
 *  - `get-attachment-download` e `get-ebook-download` → 404;
 *  - `submit-quiz-attempt` → 404 (a resposta ainda devolveria o GABARITO e daria XP);
 *  - `submit-studio-project` → 404 (o upsert último-vence sobrescreveria a entrega boa);
 *  - `get-showcase-payload` → `eligible:false` (mantém o contrato do consumidor). É a
 *    única com efeito PÚBLICO: o HUB revalida por ela no publish, então sem o portão
 *    uma aba velha publicaria no Mural um projeto de aula não-servida.
 *
 * FORA de propósito: `get-studio-carryover` e `get-own-studio-submission` devolvem o
 * projeto do PRÓPRIO aluno, não conteúdo autoral — barrá-los só tiraria dele o
 * trabalho que já é dele.
 */
/**
 * O bloco Estúdio como a CRIANÇA o recebe: tudo o que monta o editor, sem o gabarito da
 * professora (`solutionProject`) e sem a `activity` de conteúdo gravado antes de 18/10/2026
 * (a auto-correção antiga, que levava as respostas esperadas ao navegador).
 */
export const STUDIO_MEMBER_CONTENT_KEYS = [
  'kind',
  'initialProject',
  'pythonLevel',
  'gallery',
  'purpose',
  'level',
  'allowBlocks',
  'allowCategories',
  'allowedModes',
  'allowLevelReveal',
  'chain',
  'artSlots',
  'showcase',
] as const satisfies readonly (keyof StudioBlock)[]

export const STUDIO_MEMBER_GALLERY_KEYS = ['minItems', 'maxItems'] as const
export const STUDIO_MEMBER_SHOWCASE_KEYS = [
  'enabled',
  'title',
  'summary',
  'defaultCoverUrl',
] as const

export type MemberFacingStudioBlock = Pick<StudioBlock, (typeof STUDIO_MEMBER_CONTENT_KEYS)[number]>

export function toMemberFacingStudioContent(content: StudioBlock): MemberFacingStudioBlock {
  return {
    kind: 'studio',
    initialProject: content.initialProject,
    ...(content.pythonLevel !== undefined ? { pythonLevel: content.pythonLevel } : {}),
    ...(content.gallery
      ? { gallery: { minItems: content.gallery.minItems, maxItems: content.gallery.maxItems } }
      : {}),
    ...(content.purpose !== undefined ? { purpose: content.purpose } : {}),
    ...(content.level !== undefined ? { level: content.level } : {}),
    ...(content.allowBlocks ? { allowBlocks: [...content.allowBlocks] } : {}),
    ...(content.allowCategories ? { allowCategories: [...content.allowCategories] } : {}),
    ...(content.allowedModes ? { allowedModes: [...content.allowedModes] } : {}),
    ...(content.allowLevelReveal !== undefined
      ? { allowLevelReveal: content.allowLevelReveal }
      : {}),
    ...(content.chain !== undefined ? { chain: content.chain } : {}),
    ...(content.artSlots
      ? { artSlots: content.artSlots.map((slot) => ({ name: slot.name, mode: slot.mode })) }
      : {}),
    ...(content.showcase
      ? {
          showcase: {
            enabled: content.showcase.enabled,
            ...(content.showcase.title !== undefined ? { title: content.showcase.title } : {}),
            ...(content.showcase.summary !== undefined
              ? { summary: content.showcase.summary }
              : {}),
            ...(content.showcase.defaultCoverUrl !== undefined
              ? { defaultCoverUrl: content.showcase.defaultCoverUrl }
              : {}),
          },
        }
      : {}),
  }
}

export function hasComingSoonBlock(blocks: readonly { content: LessonBlockContent }[]): boolean {
  return blocks.some((b) => b.content.kind === 'coming_soon')
}
