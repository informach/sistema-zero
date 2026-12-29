import 'server-only'
import { getMultiplayerKnowledge, multiplayerEngineOf } from '@sistemazero/studio/server-knowledge'
import type { ZappyContextInput } from './zappy-ai'

/**
 * MP-52: a seção do Multiplayer do motor do projeto, para o Zappy. Ela vem com a regra de fala e
 * vale mais que os trechos do manual geral (que saem do prompt quando ela entra). Os blocos citados
 * são só os da paleta de quem pergunta (`allowedBlockIds`); no Pro, nenhum bloco.
 */
const MULTIPLAYER_TUTOR_RULE = [
  'MULTIPLAYER DESTE PROJETO (fonte oficial; vale mais que qualquer trecho de manual):',
  'Fale "a sala", "a sua vez", "quem abre a sala" e "quem cuida de você". Nunca diga "servidor" nem "pais".',
  'Explique a diferença entre o que é da sala (valor compartilhado e regra) e o que é só da sua tela. Ensine um passo da "Ordem para aprender" por vez, a partir do "Próximo passo deste projeto", e use os "Jeitos de jogar" como conhecimento seu, sem dizer que vieram de exemplos.',
  'Cite somente blocos que aparecem nesta seção E no catálogo permitido. Se a sala recusar por permissão ou por tempo, oriente pedir ajuda a quem cuida de você, sem falar de compra, assinatura ou pagamento. Nunca prometa sala, convite ou partida que a seção não diz que existe.',
].join('\n')

export function multiplayerKnowledgeFor(
  context: ZappyContextInput,
  allowedBlockIds?: Iterable<string>,
): string | null {
  const python = context.environment?.programmingLanguage === 'python'
  const installed = python
    ? (context.environment?.extensions.map((extension) => extension.id) ?? [])
    : context.installedExtensions
  const engineId = multiplayerEngineOf(installed)
  if (!engineId) return null
  const language = python ? 'python' : 'javascript'
  // Motor de outra linguagem (projeto inconsistente): sem seção, o Zappy usa o manual geral.
  if (engineId.startsWith('python-') !== python) return null
  const section = getMultiplayerKnowledge({
    engineId,
    language,
    capabilities: {
      kind: context.kind,
      ...(allowedBlockIds ? { allowedBlockIds } : {}),
      usedBlockIds: context.blocks.map((block) => block.type),
    },
  })
  return `${MULTIPLAYER_TUTOR_RULE}\n${section.content}`
}
