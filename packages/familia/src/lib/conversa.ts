import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentLessonNotes } from '@sistemazero/core/learning/lesson-learner-notes'
import type { Read } from '@/lib/home-data'

/**
 * "Para conversar hoje" no cartão da criança (Mesa da família, lote 2), puro: a anotação mais
 * recente do que ela escreveu ou falou na aula vira a citação, a origem e a pergunta, pelo tipo da
 * anotação. Sem anotação, o destaque das habilidades da semana (`skills.highlight`); sem nada,
 * `null` (o bloco sai). A tela escreve "Pergunte: " antes da pergunta.
 */
export interface Conversa {
  /** O texto da criança, sem aspas; `null` quando vem do destaque (não há fala dela). */
  citacao: string | null
  origem: string
  pergunta: string
}

type Note = ParentLessonNotes['notes'][number]
type Highlight = ParentDashboard['skills']['highlight']

/** A anotação mais recente (pelo `updatedAt`), sem confiar na ordem da lista. */
export function anotacaoMaisRecente(notes: readonly Note[]): Note | null {
  return notes.reduce<Note | null>(
    (latest, note) => (!latest || note.updatedAt > latest.updatedAt ? note : latest),
    null,
  )
}

export function conversaDaAnotacao(name: string, note: Note): Conversa {
  if (note.kind === 'reflexao')
    return {
      citacao: note.text,
      origem: `${name} contou na aula “${note.lessonTitle}”, de ${note.courseTitle}`,
      pergunta: 'o que você testou depois de mudar?',
    }
  if (note.kind === 'previsao' || note.kind === 'aprendi_suponho')
    return {
      citacao: note.text,
      origem: `O que ${name} supôs no diário, antes de testar · ${note.courseTitle}`,
      pergunta: 'o teste confirmou o que você achava?',
    }
  return {
    citacao: note.text,
    origem: `O que ${name} contou na última aula de ${note.courseTitle}`,
    pergunta: 'o que foi mais difícil de fazer funcionar?',
  }
}

/** O destaque das habilidades da semana, como o Início já perguntava. */
export function conversaDoDestaque(name: string, highlight: NonNullable<Highlight>): Conversa {
  return {
    citacao: null,
    origem: `${name} fez a aula “${highlight.lessonTitle}” nesta semana`,
    pergunta: 'como foi a aula? O que você testou e o que mudaria na próxima vez?',
  }
}

export function conversa(
  name: string,
  notes: readonly Note[] | null,
  highlight: Highlight | null,
): Conversa | null {
  const note = notes ? anotacaoMaisRecente(notes) : null
  if (note) return conversaDaAnotacao(name, note)
  return highlight ? conversaDoDestaque(name, highlight) : null
}

/** Atalho com as leituras da criança no Início (`HomeChild`): a que falhou conta como ausente. */
export function conversaDaCrianca(child: {
  name: string
  notes: Read<readonly Note[]>
  stats: Read<Pick<ParentDashboard, 'skills'>>
}): Conversa | null {
  return conversa(
    child.name,
    child.notes.state === 'ok' ? child.notes.value : null,
    child.stats.state === 'ok' ? child.stats.value.skills.highlight : null,
  )
}
