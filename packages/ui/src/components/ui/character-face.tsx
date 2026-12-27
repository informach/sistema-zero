import {
  brows,
  type CharacterFace,
  type Expression,
  expressions,
  eyes,
  faceUrl,
  inkPath,
  mouths,
  pointLimit,
  preset,
  type Stroke,
  strokeLimit,
  styles,
} from '@sistemazero/core/character-face'
import { Check, Move, PenLine, Shapes, SlidersHorizontal, Trash2, Undo2 } from 'lucide-react'
import { type PointerEvent, type ReactNode, useRef, useState } from 'react'
import { Botao } from '../../kids/botao'
import { useChamarAdulto, usePecasDoKids } from '../../kids/contexto'
import { JanelaDoZappy } from '../../kids/galeria/partes'
export const labels = {
  normal: 'Normal',
  feliz: 'Feliz',
  triste: 'Triste',
  bravo: 'Bravo',
  surpreso: 'Surpreso',
}

const names = {
  redonda: 'Redondinha',
  cartum: 'Cartum',
  bichinho: 'Bichinho',
  robô: 'Robô',
  ciclope: 'Ciclope',
  perfil: 'De lado',
}
const palette = ['#30213f', '#164c82', '#93402a', '#107965', '#bd255e', '#fed454', '#ffffff']
const tabs = [
  ['Estilos', Shapes],
  ['Detalhes', SlidersHorizontal],
  ['Desenhar', PenLine],
] as const
export type Tab = (typeof tabs)[number][0]

function Badge({ face, emotion = 'normal' }: { face: CharacterFace; emotion?: Expression }) {
  return (
    <img
      alt=""
      draggable={false}
      src={faceUrl({ ...face, x: 0.5, y: 0.53, size: 1, angle: 0 }, emotion)}
    />
  )
}

type PreviewProps = {
  face: CharacterFace
  emotion: Expression
  test: (expression: Expression) => void
}
export function FaceChoices({
  face,
  emotion,
  test,
  band,
}: PreviewProps & { band?: string | null | undefined }) {
  return (
    <fieldset className="pf-choices" aria-label="Testar expressões">
      {expressions.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={emotion === item}
          aria-label={labels[item]}
          onClick={() => test(item)}
        >
          <Badge face={face} emotion={item} />
          {band !== 'faisca' && labels[item]}
        </button>
      ))}
    </fieldset>
  )
}
export function FaceOptions({
  face,
  emotion,
  test,
  set,
  tab,
  select,
  hint,
}: PreviewProps & {
  set: (face: CharacterFace) => void
  tab: Tab
  select: (tab: Tab) => void
  hint: string
}) {
  const [pen, color] = useState(face.ink)
  const custom = face.drawings[emotion]
  function update(strokes: Stroke[]) {
    const drawings = { ...face.drawings }
    if (strokes.length) drawings[emotion] = strokes
    else delete drawings[emotion]
    set({ ...face, drawings })
  }

  const kids = usePecasDoKids()
  return (
    <section className="pf-options" aria-label="Editar rosto">
      <div className="pf-tabs">
        {tabs.map(([name, Icon]) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => select(name)}>
            <Icon size={20} />
            {name}
          </button>
        ))}
      </div>
      <p>
        <Move size={17} />
        {hint}
      </p>
      {custom && tab !== 'Desenhar' && (
        <button className="pf-custom" type="button" onClick={() => select('Desenhar')}>
          <PenLine size={18} /> {labels[emotion]} tem um desenho seu. Editar
        </button>
      )}
      {tab === 'Estilos' && (
        <div className="pf-styles">
          {styles.map((style) => (
            <button
              type="button"
              key={style}
              aria-pressed={face.style === style}
              onClick={() => {
                set({ ...face, ...preset(style) })
                if (custom) test(expressions.find((x) => !face.drawings[x]) ?? emotion)
              }}
            >
              <Badge
                face={{ ...face, ...preset(style), drawings: {} }}
                emotion={custom ? 'normal' : emotion}
              />
              {names[style]}
            </button>
          ))}
        </div>
      )}
      {tab === 'Detalhes' && (
        <>
          {(
            [
              ['Olhos', 'eye', eyes],
              ['Sobrancelhas', 'brow', brows],
              ['Boca', 'mouth', mouths],
            ] as const
          ).map(([label, key, values]) => (
            <div key={key} className="pf-mix">
              <strong>{label}</strong>
              {values.map((value) => (
                <button
                  type="button"
                  key={value}
                  title={value}
                  aria-label={`${label} · ${value}`}
                  aria-pressed={face[key] === value}
                  onClick={() => {
                    set({ ...face, [key]: value })
                    test('normal')
                  }}
                >
                  <Badge face={{ ...face, [key]: value, drawings: {} }} />
                  {kids && <span>{value}</span>}
                </button>
              ))}
            </div>
          ))}
          {kids && <strong>Cor do rosto</strong>}
          <Colors value={face.ink} change={(ink) => set({ ...face, ink })} />
        </>
      )}
      {tab === 'Desenhar' && (
        <>
          <Paint
            key={emotion}
            strokes={custom ?? []}
            update={update}
            pen={pen}
            label={labels[emotion]}
          />
          <Colors value={pen} change={color} />
        </>
      )}
    </section>
  )
}
function Colors({ value, change }: { value: string; change: (ink: string) => void }) {
  return (
    <div className="pf-colors">
      {palette.map((ink, i) => (
        <button
          type="button"
          key={ink}
          aria-label={['Uva', 'Azul', 'Marrom', 'Verde', 'Rosa', 'Amarelo', 'Branco'][i]}
          aria-pressed={ink === value}
          onClick={() => change(ink)}
        >
          <span style={{ backgroundColor: ink }} />
        </button>
      ))}
    </div>
  )
}

function Paint({
  strokes,
  pen,
  update,
  label,
}: {
  strokes: Stroke[]
  pen: string
  update: (lines: Stroke[]) => void
  label: string
}) {
  const active = useRef<Stroke | null>(null)
  function draw(e: PointerEvent<SVGSVGElement>) {
    const line = active.current
    if (!line || line.points.length >= pointLimit) return
    const rect = e.currentTarget.getBoundingClientRect()
    const coord = (v: number) => Math.max(0, Math.min(100, Math.round((v * 100) / rect.width)))
    const pt: [number, number] = [coord(e.clientX - rect.left), coord(e.clientY - rect.top)]
    const last = line.points.at(-1)
    if (last && last[0] === pt[0] && last[1] === pt[1]) return
    const next = { color: line.color, points: [...line.points, pt] }
    active.current = next
    update([...(last ? strokes.slice(0, -1) : strokes), next])
  }
  return (
    <div className="pf-paint">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={`Desenhe · ${label}`}
        onPointerDown={(e) => {
          if (!e.isPrimary || strokes.length >= strokeLimit) return
          e.currentTarget.setPointerCapture(e.pointerId)
          active.current = { color: pen, points: [] }
          draw(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) draw(e)
        }}
        onLostPointerCapture={() => {
          active.current = null
        }}
      >
        <circle cx="50" cy="50" r="47" stroke="#aab5c8" fill="none" strokeDasharray="2 3" />
        {strokes.map((s, index) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: os traços só entram e saem no fim da pilha e podem ser idênticos.
            key={index}
            d={inkPath(s.points)}
            stroke={s.color}
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div>
        <strong>{label}</strong>
        <button
          type="button"
          disabled={!strokes.length}
          onClick={() => update(strokes.slice(0, -1))}
        >
          <Undo2 size={16} />
          Desfazer
        </button>
        <button type="button" disabled={!strokes.length} onClick={() => update([])}>
          Usar estilo
        </button>
        {strokes.length >= strokeLimit && <small>Limite de traços</small>}
      </div>
    </div>
  )
}

/** As duas oficinas gravam formatos distintos, mas usam as mesmas ações de confirmação. */
export function FaceActions({
  band,
  remove,
  save,
  close,
  disabled,
  children,
}: {
  band?: string | null | undefined
  remove?: (() => void) | undefined
  save: () => void
  close: () => void
  disabled?: boolean
  children?: ReactNode
}) {
  const kids = usePecasDoKids()
  if (kids)
    return (
      <footer>
        {children}
        {remove && (
          <Botao papel="outro" icone={Trash2} aria-label="Tirar carinha" onClick={remove}>
            <span>
              Tirar<span className="pf-long"> a carinha</span>
            </span>
          </Botao>
        )}
        <Botao papel="terminar" disabled={disabled} onClick={save}>
          Pronto!
        </Botao>
        {band !== 'faisca' && (
          <Botao className="pf-cancel" papel="outro" onClick={close}>
            Agora não
          </Botao>
        )}
      </footer>
    )
  return (
    <footer>
      {children}
      {remove && (
        <button type="button" aria-label="Tirar carinha" onClick={remove}>
          <Trash2 size={17} />
          Tirar
        </button>
      )}
      <button type="button" onClick={close}>
        Agora não
      </button>
      <button type="button" className="pf-save" disabled={disabled} onClick={save}>
        <Check size={20} />
        Pronto
      </button>
    </footer>
  )
}

export function FaceSaveError({
  band,
  retry,
  dismiss,
}: {
  band?: string | null | undefined
  retry: () => void
  dismiss: () => void
}) {
  const adulto = useChamarAdulto()
  return (
    <JanelaDoZappy
      titulo="A carinha não foi guardada"
      frase="O seu rosto continua aqui."
      onFechar={dismiss}
      acoes={(sair) => (
        <>
          <Botao papel="denovo" onClick={retry}>
            Tentar de novo
          </Botao>
          {band === 'faisca' && adulto ? (
            adulto({})
          ) : (
            <Botao papel="outro" onClick={sair}>
              Agora não
            </Botao>
          )}
        </>
      )}
    />
  )
}
