'use client'

import type { ArtSlotImportMode } from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { useId, useState } from 'react'
import {
  type ArtSlotFillerKind,
  assetClashIssue,
  type LessonArtSlot,
  MAX_STUDIO_ART_SLOTS,
  normalizeArtSlotName,
  replaceModelIssue,
  type StudioArtSlotForm,
  suggestArtSlotName,
} from '@/lib/art-slot-authoring'

/**
 * Os campos da vaga de arte (etapa 6 de `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`):
 * no bloco de Pinta, "Desenho para o jogo" (qual vaga o desenho preenche e qual imagem do jogo ele
 * substitui); no bloco de Molda, "Modelo para o jogo" (a vaga que o modelo 3D preenche); no bloco
 * de Estúdio, "Desenhos da criança" (quais vagas o jogo importa e como).
 * As opções vêm do rascunho desta aula; vaga de outra aula entra pelo nome. Quem confere o curso
 * inteiro (vaga repetida, fora de ordem, imagem que o jogo não tem, o tipo de uma vaga de outra
 * aula) é o "Conferir" e a publicação. O aviso de colisão de nome (`clash`) só olha os jogos desta
 * aula que importam a vaga "Nos materiais" (`importingGameAssetClash`).
 */

const OUTRA = '__outra__'

export function PintaArtSlotFields(props: {
  name: string
  replaces: string
  gameImages: readonly string[]
  /** O material de mesmo nome num jogo desta aula que importa a vaga "Nos materiais". */
  clash?: ArtSlotFillerKind | null
  onChange: (next: { name: string; replaces: string }) => void
}) {
  const { name, replaces, gameImages, clash = null, onChange } = props
  const [on, setOn] = useState(Boolean(name || replaces))
  const [typing, setTyping] = useState(Boolean(replaces) && !gameImages.includes(replaces))
  const checkId = useId()
  const pick = (value: string) => {
    if (value === OUTRA) {
      setTyping(true)
      return
    }
    setTyping(false)
    onChange({ name: name || suggestArtSlotName(value), replaces: value })
  }
  return (
    <section aria-label="Desenho para o jogo" className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-start gap-2">
        <input
          id={checkId}
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          checked={on}
          onChange={(e) => {
            setOn(e.target.checked)
            if (!e.target.checked) onChange({ name: '', replaces: '' })
          }}
        />
        <label htmlFor={checkId} className="text-sm">
          <span className="font-medium">Este desenho entra num jogo do curso</span>
          <span className="block text-xs text-muted-foreground">
            O desenho que a criança enviar aparece nos materiais do jogo de um bloco de Estúdio (em
            "Desenhos da criança" daquele bloco). Sem molde por baixo: o vídeo ensina a desenhar.
          </span>
        </label>
      </div>
      {on ? (
        <>
          <Field
            label="Imagem do jogo que a criança vai redesenhar"
            hint="Opcional. É a referência da vaga e a imagem que o modo &quot;trocar&quot; substitui."
          >
            <Select value={typing ? OUTRA : replaces} onChange={(e) => pick(e.target.value)}>
              <option value="">Nenhuma</option>
              {gameImages.map((image) => (
                <option key={image} value={image}>
                  {image}
                </option>
              ))}
              <option value={OUTRA}>Outra imagem (digitar o nome)</option>
            </Select>
          </Field>
          {typing ? (
            <Field label="Nome da imagem do jogo" hint="O nome como aparece nos materiais do jogo.">
              <Input
                value={replaces}
                maxLength={48}
                placeholder="ex.: chave-dourada"
                onChange={(e) => onChange({ name, replaces: e.target.value })}
                onBlur={() => onChange({ name, replaces: normalizeArtSlotName(replaces) })}
              />
            </Field>
          ) : null}
          <Field
            label="Nome da vaga"
            hint="Vira o nome da imagem nos materiais do jogo. Só letras minúsculas, números e hífen. Cada vaga tem um desenho só no curso."
            error={name && clash ? assetClashIssue(name, clash) : undefined}
          >
            <Input
              value={name}
              maxLength={48}
              placeholder="ex.: minha-chave"
              onChange={(e) => onChange({ name: e.target.value, replaces })}
              onBlur={() => onChange({ name: normalizeArtSlotName(name), replaces })}
            />
          </Field>
        </>
      ) : null}
    </section>
  )
}

/**
 * Bloco de Molda (29/11/2026): o modelo 3D que a criança enviar entra nos MATERIAIS do jogo com o
 * nome da vaga. Sem "imagem que substitui": trocar um modelo do jogo fica para uma versão futura.
 */
export function MoldaArtSlotFields(props: {
  name: string
  /** O nome do modelo do bloco, a sugestão da vaga quando a caixa é marcada. */
  modelName: string
  /** O material de mesmo nome num jogo desta aula que importa a vaga "Nos materiais". */
  clash?: ArtSlotFillerKind | null
  onChange: (name: string) => void
}) {
  const { name, modelName, clash = null, onChange } = props
  const [on, setOn] = useState(Boolean(name))
  const checkId = useId()
  return (
    <section aria-label="Modelo para o jogo" className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-start gap-2">
        <input
          id={checkId}
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          checked={on}
          onChange={(e) => {
            setOn(e.target.checked)
            onChange(e.target.checked ? name || normalizeArtSlotName(modelName) : '')
          }}
        />
        <label htmlFor={checkId} className="text-sm">
          <span className="font-medium">Este modelo entra num jogo do curso</span>
          <span className="block text-xs text-muted-foreground">
            O modelo 3D que a criança enviar aparece nos materiais do jogo de um bloco de Estúdio
            (em "Desenhos da criança" daquele bloco, sempre "Nos materiais").
          </span>
        </label>
      </div>
      {on ? (
        <Field
          label="Nome da vaga"
          hint="Vira o nome do modelo nos materiais do jogo. Só letras minúsculas, números e hífen. Cada vaga recebe uma criação só no curso."
          error={name && clash ? assetClashIssue(name, clash) : undefined}
        >
          <Input
            value={name}
            maxLength={48}
            placeholder="ex.: minha-nave"
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => onChange(normalizeArtSlotName(name))}
          />
        </Field>
      ) : null}
    </section>
  )
}

const MODE_LABEL: Record<ArtSlotImportMode, string> = {
  add: 'Nos materiais (a criança faz a troca nos blocos)',
  replace: 'Trocando a imagem do jogo sozinho',
}

export function StudioArtSlotsFields(props: {
  value: readonly StudioArtSlotForm[]
  /** As vagas que os blocos de Pinta e de Molda desta aula preenchem. */
  candidates: readonly (Pick<LessonArtSlot, 'name' | 'replaces'> &
    Partial<Pick<LessonArtSlot, 'assetKind'>>)[]
  onChange: (next: StudioArtSlotForm[]) => void
}) {
  const { value, candidates, onChange } = props
  const [typed, setTyped] = useState('')
  // Uma linha por vaga: a mesma vaga em dois blocos vale pelo primeiro (sem chave repetida).
  const unique = candidates.filter(
    (c, i) => candidates.findIndex((other) => other.name === c.name) === i,
  )
  const known = new Set(unique.map((c) => c.name))
  const models = new Set(unique.filter((c) => c.assetKind === 'model3d').map((c) => c.name))
  const others = value.filter((slot) => !known.has(slot.name))
  const find = (name: string) => value.find((slot) => slot.name === name)
  const toggle = (name: string, on: boolean) =>
    onChange(on ? [...value, { name, mode: 'add' }] : value.filter((slot) => slot.name !== name))
  const setMode = (name: string, mode: ArtSlotImportMode) =>
    onChange(value.map((slot) => (slot.name === name ? { ...slot, mode } : slot)))
  const add = () => {
    const name = normalizeArtSlotName(typed)
    if (!name || find(name)) return
    onChange([...value, { name, mode: 'add' }])
    setTyped('')
  }
  const full = value.length >= MAX_STUDIO_ART_SLOTS
  const row = (name: string, detail: string | null) => {
    const slot = find(name)
    return (
      <li key={name} className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={Boolean(slot)}
            disabled={!slot && full}
            onChange={(e) => toggle(name, e.target.checked)}
          />
          <span className="font-mono">{name}</span>
          {detail ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
        </label>
        {slot && models.has(name) ? (
          slot.mode === 'replace' ? (
            <span className="flex flex-wrap items-center gap-2 text-xs text-destructive">
              {replaceModelIssue(name)}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setMode(name, 'add')}
              >
                Usar "Nos materiais"
              </Button>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Nos materiais do jogo</span>
          )
        ) : slot ? (
          <Select
            aria-label={`Como o desenho ${name} entra no jogo`}
            value={slot.mode}
            onChange={(e) => setMode(name, e.target.value as ArtSlotImportMode)}
            className="w-auto"
          >
            <option value="add">{MODE_LABEL.add}</option>
            <option value="replace">{MODE_LABEL.replace}</option>
          </Select>
        ) : null}
      </li>
    )
  }
  return (
    <section aria-label="Desenhos da criança" className="flex flex-col gap-3 rounded-lg border p-3">
      <div>
        <p className="text-sm font-medium">Desenhos da criança</p>
        <p className="text-xs text-muted-foreground">
          O desenho (Pinta) ou o modelo 3D (Molda) que a criança enviou numa vaga entra neste jogo a
          cada vez que ela abre a aula. Refez e enviou de novo? A versão nova chega sozinha.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {unique.map((c) =>
          row(
            c.name,
            c.assetKind === 'model3d'
              ? 'modelo 3D do Molda'
              : c.replaces
                ? `substitui ${c.replaces}`
                : null,
          ),
        )}
        {others.map((slot) => row(slot.name, 'de outra aula'))}
      </ul>
      {unique.length === 0 && others.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhum bloco de Pinta ou de Molda desta aula preenche uma vaga. Vaga de outra aula entra
          pelo nome.
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <Field
          label="Vaga de outra aula (nome)"
          hint="O tipo de uma vaga de outra aula é conferido no &quot;Conferir&quot; do curso: se ela recebe um modelo 3D do Molda, escolha &quot;Nos materiais&quot;."
        >
          <Input
            value={typed}
            maxLength={48}
            placeholder="ex.: minha-chave"
            disabled={full}
            onChange={(e) => setTyped(e.target.value)}
          />
        </Field>
        <Button type="button" variant="outline" onClick={add} disabled={full || !typed.trim()}>
          Acrescentar vaga
        </Button>
      </div>
    </section>
  )
}
