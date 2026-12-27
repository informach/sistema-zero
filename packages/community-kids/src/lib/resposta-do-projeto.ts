import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/member-shell/components/kids'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'

/** Quantos dos objetivos obrigatórios da verificação aconteceram. */
export function casosQueBatem(resposta: ProjectCheckOutcome) {
  const casos = resposta.objectives.filter((objetivo) => !objetivo.optional)
  return { certos: casos.filter((caso) => caso.passed).length, total: casos.length }
}

/** Os objetivos cumpridos, para "O que você fez". */
export const oQueCumpriu = (resposta: ProjectCheckOutcome | null): string[] =>
  (resposta?.objectives ?? []).filter((objetivo) => objetivo.passed).map(({ label }) => label)

/**
 * O que a faixa do pé diz depois de "Verificar projeto". Até o Explorador é uma frase só, com o que
 * deu certo ou a dica; depois entra quantos casos batem e o próximo passo.
 */
export function respostaDoProjeto(
  faixa: AgeBand,
  resposta: ProjectCheckOutcome,
): { titulo: string; porque: string | null } {
  const { passed } = resposta
  const obrigatorios = resposta.objectives.filter((objetivo) => !objetivo.optional)
  // Sem obrigatórios, "passed" só informa que a prática não impede o avanço.
  if (obrigatorios.length === 0 && resposta.objectives.length > 0) {
    const extras = resposta.objectives
    const proximo = extras.find((objetivo) => !objetivo.passed)
    const feitos = extras.filter((objetivo) => objetivo.passed).length
    return {
      titulo: proximo ? `Prática opcional · ${feitos} de ${extras.length}` : 'Prática concluída!',
      porque: proximo ? proximo.hint || proximo.label : 'Você acertou todos os desafios extras.',
    }
  }
  const falta = obrigatorios.find((objetivo) => !objetivo.passed)
  if (!desde(faixa, 'construtor')) {
    const feito = obrigatorios.filter((objetivo) => objetivo.passed).at(-1)
    return {
      titulo: passed
        ? `Isso! ${feito?.label ?? 'Você conseguiu.'}`
        : `Quase! ${falta?.hint ?? falta?.label ?? 'Olhe de novo e tente outra vez.'}`,
      porque: null,
    }
  }
  if (desde(faixa, 'arquiteto')) {
    if (passed)
      return { titulo: 'Objetivos cumpridos!', porque: 'Tudo pronto nesta parte. Pode seguir!' }
    const faltam = obrigatorios.filter((objetivo) => !objetivo.passed).length
    return {
      titulo: faltam > 1 ? `Ainda faltam ${faltam} objetivos` : 'Ainda falta um objetivo',
      porque: falta?.hint ?? 'Veja a lista e tente de novo.',
    }
  }
  const { certos, total } = casosQueBatem(resposta)
  const conta = `${certos} de ${total} ${total === 1 ? 'caso bate' : 'casos batem'}`
  if (faixa === 'inventor')
    return passed
      ? {
          titulo: 'O projeto passou nos testes!',
          porque:
            'Compare o resultado com o que você esperava. Confira as partes que usam o que você mudou.',
        }
      : {
          titulo: `Ainda não: ${conta}`,
          porque: `${falta?.hint ?? `O caso "${falta?.label ?? ''}" ainda falha.`} Mude uma coisa e teste o mesmo caso.`,
        }
  return passed
    ? {
        titulo: `Isso! ${conta}.`,
        porque: 'Compare com a sua previsão e siga para a próxima parte.',
      }
    : {
        titulo: `Quase! ${conta}.`,
        porque: `${falta?.hint ?? `Olhe o caso "${falta?.label ?? ''}".`} Mude uma coisa e teste de novo.`,
      }
}
