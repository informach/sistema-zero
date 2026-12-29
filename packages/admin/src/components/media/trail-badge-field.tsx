'use client'

import { TRAIL_BADGES } from '@sistemazero/core/trail-badge'
import { TrailBadgeArt } from '@sistemazero/ui/trail-badge'
import { ImageUploader } from './image-uploader'

export function TrailBadgeField({
  kind,
  title,
  value,
  onChange,
  disabled,
}: {
  kind: 'course' | 'library' | 'activity'
  title: string
  value?: string | null
  onChange: (next: string | null) => void
  disabled?: boolean
}) {
  return (
    <fieldset className="col-span-full grid min-w-0 gap-3" disabled={disabled}>
      <legend className="mb-2 font-semibold text-sm">Selo da trilha</legend>
      <div className="flex items-center gap-4">
        <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-blue-500 bg-white">
          <TrailBadgeArt item={{ title, kind, trailBadge: value }} />
        </span>
        <p className="text-muted-foreground text-sm">
          Escolha um desenho ou envie uma imagem quadrada com a figura no centro. A opção automática
          usa o título e o tipo da etapa.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {['', ...Object.keys(TRAIL_BADGES)].map((id) => {
          const name = TRAIL_BADGES[id as keyof typeof TRAIL_BADGES] ?? 'Automático'
          return (
            <button
              type="button"
              key={id}
              title={name}
              aria-label={name}
              aria-pressed={id === (value ?? '')}
              onClick={() => onChange(id || null)}
              className={`grid h-11 place-items-center rounded-full border bg-white text-slate-800 text-sm aria-pressed:ring-2 aria-pressed:ring-blue-600 ${id ? 'w-11' : 'px-3'}`}
            >
              {id ? <TrailBadgeArt item={{ title, kind, trailBadge: id }} /> : name}
            </button>
          )
        })}
      </div>
      <ImageUploader
        scope="badge"
        allowManualUrl={false}
        value={value?.startsWith('https://') ? value : ''}
        onChange={(url) => onChange(url || null)}
      />
    </fieldset>
  )
}
