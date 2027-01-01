'use client'
import {
  type AdminIdea,
  type IdeaWrite,
  ideaArt,
  ideaGroups,
  ideaStatus,
  ideaTools,
  saveCreationIdeaSchema,
} from '@sistemazero/core/creation-ideas'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiSend } from '@/lib/api'

type Idea = IdeaWrite['ideia']
const positions = ['primeiro', 'segundo', 'terceiro'] as const
const blank: Idea = {
  grupo: 'pessoal',
  ferramenta: 'pensa',
  titulo: '',
  texto: '',
  passos: ['', '', ''],
  material: 'papel e lápis',
  papel: null,
  convite: '',
  imagem: null,
  curso: null,
}
const art = {
  pensa: '/criar/2df1dc30703d1864.svg',
  pinta: '/criar/cc6ddeec06fb4b33.svg',
  molda: '/criar/cb11c3f55f284002.svg',
  estudio: '/criar/ed6768d4837e4946.svg',
  sonora: '/criar/486aecdc4fe874bf.svg',
}
const local = (iso?: string | null) =>
  iso ? new Date(Date.parse(iso) - 3 * 3600000).toISOString().slice(0, 16) : ''
function toISO(value: string) {
  const ms = Date.parse(`${value}-03:00`)
  return Number.isFinite(ms) ? new Date(ms).toISOString() : ''
}
export function IdeaEditor({
  item,
  copy,
  close,
}: {
  item?: AdminIdea
  copy?: boolean
  close: (msg?: string) => void
}) {
  const original = copy ? undefined : item
  const [i, set] = useState<Idea>(item?.ideia ?? blank)
  const [offline, mode] = useState(false)
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const [dirty, change] = useState(false)
  const [start, begin] = useState(
    local(
      original && (original.estado === 'publicada' || Date.parse(original.inicio) > Date.now())
        ? original.inicio
        : null,
    ),
  )
  const [end, finish] = useState(local(original?.estado === 'arquivada' ? null : original?.fim))
  const { confirm, confirmDialog } = useConfirm()
  const writing = original?.estado === 'publicada'
  const when = toISO(start)
  const scheduled = !!when && Date.parse(when) > Date.now()
  function update(part: Partial<Idea>) {
    change(true)
    set({ ...i, ...part })
  }
  function back() {
    if (!dirty) close()
    else
      confirm({
        title: 'Sair sem salvar?',
        message: 'As mudanças que você fez aqui serão perdidas.',
        confirmText: 'Sair sem salvar',
        onConfirm: () => close(),
      })
  }
  async function send(input: IdeaWrite) {
    wait(true)
    warn('')
    try {
      const result = await apiSend<AdminIdea>('/api/ideias', 'POST', input)
      const situation = ideaStatus(result, Date.now())
      close(
        {
          rascunho: 'Rascunho salvo.',
          agendada: 'Publicação agendada.',
          publicada: 'Ideia publicada no Família.',
          arquivada: 'Ideia arquivada.',
          encerrada: 'Publicação encerrada.',
        }[situation],
      )
    } catch (e) {
      warn(
        (e as ApiError).status === 409
          ? 'Outra pessoa salvou uma mudança. Copie o que você escreveu e volte ao acervo para abrir a versão mais recente.'
          : 'Não conseguimos salvar. Confira sua conexão e tente de novo.',
      )
    } finally {
      wait(false)
    }
  }
  function save(estado: IdeaWrite['estado']) {
    const inicio = start ? when : new Date().toISOString()
    const fim = end ? toISO(end) : null
    if ((start && !when) || (end && !fim) || (fim && Date.parse(fim) <= Date.parse(inicio)))
      return warn('Escolha um horário de fim depois do início.')
    if (estado === 'publicada' && fim && Date.parse(fim) <= Date.now())
      return warn('O fim já passou. Escolha outra data ou deixe o fim em branco.')
    const data = saveCreationIdeaSchema.safeParse({
      id: original?.id ?? null,
      versao: original?.versao ?? 0,
      ideia: i,
      estado,
      inicio,
      fim,
    })
    if (!data.success)
      return warn(
        'Preencha o título, a apresentação, o material, os três passos e a pergunta. Use frases sem travessões e uma linha por campo.',
      )
    if (estado === 'rascunho') return send(data.data)
    confirm({
      title: scheduled ? 'Agendar esta ideia?' : 'Publicar no Família?',
      message: scheduled
        ? writing && ideaStatus(original, Date.now()) === 'publicada'
          ? 'A ideia vai sair do ar agora e voltar no horário escolhido.'
          : 'Ela vai aparecer em Criar no horário escolhido.'
        : 'Quem abrir a página Criar já poderá ver esta versão.',
      confirmText: scheduled ? 'Agendar' : 'Publicar',
      onConfirm: () => send(data.data),
    })
  }
  function retire() {
    if (!original) return
    const { atualizada: _, ...current } = original
    confirm({
      title: 'Arquivar a ideia?',
      message:
        'Ela sai da página Criar e fica guardada no acervo. Mudanças ainda não salvas serão descartadas.',
      confirmText: 'Arquivar',
      confirmVariant: 'destructive',
      onConfirm: () => send({ ...current, estado: 'arquivada' }),
    })
  }
  return (
    <div className="space-y-5">
      <AdminHeader
        community="Família"
        title={original ? 'Editar ideia' : copy ? 'Duplicar ideia' : 'Nova ideia'}
        description="Use frases curtas e proponha algo que também dê para fazer sem abrir a ferramenta."
        action={
          <Button disabled={busy} variant="outline" onClick={back}>
            Voltar ao acervo
          </Button>
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <Card>
            <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
              <Field className="sm:col-span-2" label="Título" htmlFor="titulo">
                <Input
                  id="titulo"
                  value={i.titulo}
                  maxLength={90}
                  onChange={(e) => update({ titulo: e.target.value })}
                />
              </Field>
              <Field label="Grupo" htmlFor="grupo">
                <Select
                  id="grupo"
                  value={i.grupo}
                  onChange={(e) => update({ grupo: e.target.value as Idea['grupo'] })}
                >
                  {Object.entries(ideaGroups).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Ferramenta" htmlFor="tool">
                <Select
                  id="tool"
                  value={i.ferramenta}
                  onChange={(e) => update({ ferramenta: e.target.value as Idea['ferramenta'] })}
                >
                  {Object.entries(ideaTools).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Ilustração" htmlFor="art">
                <Select
                  id="art"
                  value={i.imagem ?? ''}
                  onChange={(e) => update({ imagem: (e.target.value || null) as Idea['imagem'] })}
                >
                  <option value="">Da ferramenta</option>
                  <option value="mapa">Mapa do tesouro</option>
                  <option value="chave">Desafio da chave</option>
                  <option value="rotina">Rotina</option>
                </Select>
              </Field>
              <Field label="Curso relacionado" htmlFor="curso">
                <Select
                  id="curso"
                  value={i.curso ?? ''}
                  onChange={(e) => update({ curso: (e.target.value || null) as Idea['curso'] })}
                >
                  <option value="">Nenhum</option>
                  <option value="vivi">Frustrações e crises no autismo</option>
                  <option value="helena">Transformando o vilão em aliado</option>
                </Select>
              </Field>
              <Field label="Apresentação" className="sm:col-span-2" htmlFor="intro">
                <Textarea
                  id="intro"
                  maxLength={350}
                  value={i.texto}
                  onChange={(e) => update({ texto: e.target.value })}
                />
              </Field>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-4 pt-5">
              <h2 className="font-semibold">Passo a passo</h2>
              <Field label="Material para fazer sem a ferramenta" htmlFor="material">
                <Input
                  id="material"
                  maxLength={60}
                  value={i.material}
                  onChange={(e) => update({ material: e.target.value })}
                />
              </Field>
              {(['passos', 'papel'] as const).map((k) => (
                <div key={k} className="space-y-3">
                  {k === 'papel' && (
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={!!i.papel}
                        onChange={(e) => update({ papel: e.target.checked ? [...i.passos] : null })}
                      />{' '}
                      Usar passos diferentes para quem não tem a ferramenta
                    </label>
                  )}
                  {i[k]?.map((p, n) => (
                    <Field
                      key={k + positions[n]}
                      htmlFor={k + n}
                      label={`${k === 'papel' ? 'Sem a ferramenta · ' : ''}Passo ${n + 1}`}
                    >
                      <Textarea
                        id={k + n}
                        maxLength={300}
                        rows={2}
                        value={p}
                        onChange={(e) =>
                          update({ [k]: i[k]?.map((old, j) => (j === n ? e.target.value : old)) })
                        }
                      />
                    </Field>
                  ))}
                </div>
              ))}
              <Field label="Pergunta para pensar" htmlFor="pergunta">
                <Input
                  id="pergunta"
                  maxLength={220}
                  value={i.convite}
                  onChange={(e) => update({ convite: e.target.value })}
                />
              </Field>
            </CardContent>
          </Card>
        </fieldset>
        <div className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <Card>
            <CardContent className="space-y-3 pt-5">
              <h2 className="font-semibold">Prévia da ideia</h2>
              <div className="flex flex-wrap gap-2">
                {[false, true].map((o) => (
                  <Button
                    key={String(o)}
                    variant={offline === o ? 'default' : 'outline'}
                    aria-pressed={offline === o}
                    onClick={() => mode(o)}
                  >
                    {o ? 'Sem a ferramenta' : 'Com a ferramenta'}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 rounded-xl bg-[#fce6ef] p-4 text-[#10203b] [overflow-wrap:anywhere]">
                {/* biome-ignore lint/performance/noImgElement: SVG local do Família em tamanho natural. */}
                <img
                  className="mx-auto h-28 w-full object-contain"
                  alt=""
                  src={i.imagem ? ideaArt[i.imagem] : art[i.ferramenta]}
                />
                <p className="text-xs font-bold">
                  {ideaGroups[i.grupo]} · {offline ? i.material : ideaTools[i.ferramenta]}
                </p>
                <h3 className="text-lg font-bold">{i.titulo || 'Título da ideia'}</h3>
                <p className="text-sm">{i.texto}</p>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {(offline && i.papel ? i.papel : i.passos).map((p, n) => (
                    <li key={positions[n]}>{p || '…'}</li>
                  ))}
                </ol>
                <p className="text-sm font-semibold">{i.convite}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-4 pt-5">
              <h2 className="font-semibold">Publicação no Família</h2>
              <p className="text-sm text-muted-foreground">
                Horário de Brasília. Deixe o início em branco para publicar agora. Sem data de fim,
                a ideia continua disponível até você arquivar.
              </p>
              <Field label="Início" htmlFor="inicio">
                <Input
                  id="inicio"
                  type="datetime-local"
                  value={start}
                  onChange={(e) => {
                    change(true)
                    begin(e.target.value)
                  }}
                />
              </Field>
              <Field label="Fim" htmlFor="fim">
                <Input
                  id="fim"
                  type="datetime-local"
                  value={end}
                  onChange={(e) => {
                    change(true)
                    finish(e.target.value)
                  }}
                />
              </Field>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} onClick={() => save('publicada')}>
                  {scheduled
                    ? 'Agendar publicação'
                    : writing
                      ? 'Salvar publicação'
                      : 'Publicar agora'}
                </Button>
                {!writing && (
                  <Button variant="outline" disabled={busy} onClick={() => save('rascunho')}>
                    Salvar rascunho
                  </Button>
                )}
                {original && original.estado !== 'arquivada' && (
                  <Button disabled={busy} variant="ghost" onClick={retire}>
                    Arquivar
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      {confirmDialog}
    </div>
  )
}
