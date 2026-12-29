'use client'

import { Input } from '@sistemazero/ui/input'
import { useState } from 'react'
import { LESSON_BLOCK_KINDS, type LessonBlockKind } from '@/lib/types'
import { LessonBlockKindBadge, lessonBlockKindLabel } from './lesson-block-kind'

const descriptions: Record<LessonBlockKind, string> = {
  video: 'Explicar, demonstrar ou orientar com vídeo e capa.',
  dialogue: 'Dar uma instrução curta com o balão e a expressão do Zappy.',
  interactive: 'Escolher uma cena para explorar, demonstrar ou resolver uma atividade.',
  studio: 'Criar um jogo na aula ou receber um projeto da galeria.',
  pinta: 'Desenhar na aula ou receber desenhos da galeria.',
  pensa: 'Organizar ideias, desenhos, imagens e ligações em um quadro manual na aula.',
  molda: 'Modelar um objeto 3D na aula, do zero ou a partir de um modelo pronto.',
  // ⚠️ Sem nome de outro bloco aqui: a busca do catálogo também lê a descrição, e "estúdio"
  // passaria a achar dois cartões.
  conheca: 'Ensinar a usar a aula com o Zappy: ampliar, reduzir, mexer e pedir ajuda.',
  rich_text: 'Escrever e formatar texto, com imagens e links.',
  ebook: 'Ler o livro 3D (para baixar, inclua o PDF num bloco de materiais).',
  quiz: 'Criar perguntas, respostas, comentários e nota de aprovação.',
  image: 'Mostrar uma imagem com legenda e descrição.',
  audio: 'Ouvir uma gravação ou orientação.',
  embed: 'Inserir uma experiência em HTML, sem progresso próprio.',
  certificate: 'Configurar o certificado de conclusão do curso.',
  coming_soon: 'Apresentar uma aula que ainda está em produção.',
  materials: 'Reunir arquivos, imagens, links e recados num bloco só.',
  gift: 'Conceder uma oferta de presente para a conta logada, pela campanha escolhida.',
  purchase: 'Comprar ou assinar uma oferta sem sair da plataforma.',
}

/**
 * Os tipos que entram como conteúdo NOVO. ⚠️ No curso ao vivo o bloco de vídeo sai: a
 * transmissão do encontro faz esse papel e é da aula inteira. Um bloco de vídeo antigo continua
 * editável (o editor avisa); só não se cria outro.
 */
export function catalogKinds(audience: 'kids' | 'adult', live = false): LessonBlockKind[] {
  const preferred: LessonBlockKind[] =
    audience === 'kids'
      ? ['video', 'dialogue', 'interactive', 'studio', 'pinta', 'molda', 'conheca', 'pensa']
      : ['rich_text', 'video', 'interactive', 'studio', 'pinta']
  const ordered = [...preferred, ...LESSON_BLOCK_KINDS.filter((kind) => !preferred.includes(kind))]
  return live ? ordered.filter((kind) => kind !== 'video') : ordered
}

export function LessonContentCatalog({
  audience,
  live = false,
  onSelect,
}: {
  audience: 'kids' | 'adult'
  /** Curso ao vivo: sem bloco de vídeo novo. */
  live?: boolean
  onSelect: (kind: LessonBlockKind) => void
}) {
  const [search, setSearch] = useState('')
  const ordered = catalogKinds(audience, live)
  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR')
  const items = ordered.filter((kind) =>
    normalize(`${lessonBlockKindLabel(kind)} ${kind} ${descriptions[kind]}`).includes(
      normalize(search),
    ),
  )
  return (
    <div className="space-y-4">
      <Input
        aria-label="Buscar tipo de conteúdo"
        placeholder={live ? 'Buscar Zappy, livro, quiz…' : 'Buscar vídeo, Zappy, livro, quiz…'}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => onSelect(kind)}
            className="space-y-2 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <LessonBlockKindBadge kind={kind} />
            <span className="block text-sm text-muted-foreground">{descriptions[kind]}</span>
          </button>
        ))}
      </div>
      {!items.length && (
        <p className="text-sm text-muted-foreground">
          Nenhum conteúdo encontrado. Tente outro nome.
        </p>
      )}
    </div>
  )
}
