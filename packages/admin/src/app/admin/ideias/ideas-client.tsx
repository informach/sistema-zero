'use client'
import {
  type AdminIdea,
  activeIdeas,
  ideaGroups,
  ideaStatus,
  ideaTools,
} from '@sistemazero/core/creation-ideas'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Select } from '@sistemazero/ui/select'
import { Copy, Info, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { apiGet } from '@/lib/api'
import { IdeaEditor } from './editor'

const labels = {
  rascunho: 'Rascunho',
  publicada: 'Publicada',
  arquivada: 'Arquivada',
  agendada: 'Agendada',
  encerrada: 'Encerrada',
}
const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})
export function IdeasClient() {
  const [loading, reload] = useState(true)
  const [items, setItems] = useState<AdminIdea[] | null>(null)
  const [failed, fail] = useState(false)
  const [editing, edit] = useState<{ item?: AdminIdea; copy?: boolean } | null>(null)
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const [group, choose] = useState('')
  const [now, time] = useState(0)
  const [notice, tell] = useState('')
  useEffect(() => {
    if (!loading) return
    const c = new AbortController()
    fail(false)
    apiGet<AdminIdea[]>('/api/ideias', { signal: c.signal })
      .then((list) => {
        time(Date.now())
        setItems(list)
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true)
      })
      .finally(() => {
        if (!c.signal.aborted) reload(false)
      })
    return () => c.abort()
  }, [loading])
  useEffect(() => {
    const timer = setInterval(() => time(Date.now()), 30000)
    return () => {
      clearInterval(timer)
    }
  }, [])
  function open(state: typeof editing) {
    edit(state)
    tell('')
    window.scrollTo(0, 0)
  }
  if (editing)
    return (
      <IdeaEditor
        {...editing}
        close={(message) => {
          open(null)
          if (message) {
            search('')
            filter('')
            choose('')
            tell(message)
          }
          reload(true)
        }}
      />
    )
  const list = (items ?? [])
    .filter(
      (i) =>
        (!status || ideaStatus(i, now) === status) &&
        (!group || group === i.ideia.grupo) &&
        [i.ideia.titulo, ideaTools[i.ideia.ferramenta]]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query.toLocaleLowerCase().trim()),
    )
    .sort(
      (a, b) => b.inicio.localeCompare(a.inicio) || a.ideia.titulo.localeCompare(b.ideia.titulo),
    )
  const active = activeIdeas(items ?? [], now)
  return (
    <div className="space-y-5">
      <AdminHeader
        community="Família"
        title="Ideias para experimentar"
        description="Organize e agende as sugestões que as pessoas encontram em Criar, no Família."
        action={
          <Button onClick={() => open({})}>
            <Plus /> Nova ideia
          </Button>
        }
      />
      {notice && (
        <p role="status" className="rounded-xl bg-lens-adult-tint p-4 text-foreground">
          {notice}
        </p>
      )}
      {failed ? (
        <div role="alert">
          Não conseguimos atualizar o acervo.{' '}
          <Button variant="outline" onClick={() => reload(true)}>
            Tentar de novo
          </Button>
        </div>
      ) : loading || !items ? (
        <p role="status">Buscando as ideias…</p>
      ) : (
        <>
          <section aria-labelledby="titulo-destaques" className="space-y-3">
            <div>
              <h2 id="titulo-destaques" className="text-lg font-bold">
                Destaques de cada grupo
              </h2>
              <p className="text-sm text-muted-foreground">
                A ideia mais recente assume o destaque do grupo assim que entra no ar. Quando há
                outras opções, o destaque muda às segundas, à meia-noite de Brasília.
              </p>
            </div>
            <div className="grid gap-3 lg:grid-cols-3">
              {Object.entries(ideaGroups).map(([k, name]) => {
                const first = active.find((x) => x.grupo === k)
                return (
                  <Card key={k}>
                    <CardContent className="space-y-1 pt-5">
                      <p className="text-xs font-semibold text-muted-foreground">
                        {name}
                        {first && ` · ${ideaTools[first.ferramenta]}`}
                      </p>
                      <p className="font-semibold [overflow-wrap:anywhere]">
                        {first?.titulo ?? 'Sem ideia publicada'}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 space-y-2">
                <p>
                  <strong>A primeira ideia pode variar de pessoa para pessoa.</strong> Por exemplo,
                  se o desenho em destaque usa o Pinta, quem ainda não tem acesso a ele pode ver
                  primeiro uma ideia de música no Sonora.
                </p>
                <details>
                  <summary className="cursor-pointer font-semibold text-primary">
                    Como o Família escolhe por onde começar?
                  </summary>
                  <ol className="mt-2 list-decimal space-y-2 pl-5">
                    <li>Quem abre um link de uma ideia disponível vai direto para ela.</li>
                    <li>
                      Para quem só tem acesso às ferramentas livres, o Família procura primeiro uma
                      ideia ligada a um curso que a pessoa já tem. Se não encontrar, procura uma
                      ideia de uma ferramenta que ela pode usar.
                    </li>
                    <li>
                      Nos demais casos, quem acompanha uma criança começa em “Para fazer juntos”.
                      Quem usa o Família por conta própria começa em “Para mim”. Se o grupo estiver
                      vazio, aparece outra ideia disponível.
                    </li>
                  </ol>
                  <p className="mt-2">
                    As outras sugestões continuam disponíveis. A pessoa pode trocar de grupo ou
                    tocar em “Outra ideia” quando houver mais de uma opção.
                  </p>
                </details>
              </div>
            </div>
          </section>
          <Card>
            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr]">
                <Input
                  aria-label="Buscar no acervo"
                  placeholder="Buscar por título ou ferramenta"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <Select
                  aria-label="Filtrar por grupo"
                  value={group}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">Todos os grupos</option>
                  {Object.entries(ideaGroups).map(([k, l]) => (
                    <option value={k} key={k}>
                      {l}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Filtrar por situação"
                  value={status}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">Todas as situações</option>
                  {Object.entries(labels).map(([k, l]) => (
                    <option value={k} key={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                Datas e horários de publicação seguem o horário de Brasília.
              </p>
              {!list.length && <p>Nenhuma ideia encontrada.</p>}
              <ul className="divide-y">
                {list.map((item) => {
                  const s = ideaStatus(item, now)
                  return (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 py-4">
                      <div className="min-w-0 flex-1 basis-64 space-y-1">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${s === 'publicada' ? 'bg-lens-adult-tint' : s === 'agendada' ? 'bg-primary/10' : 'bg-muted'}`}
                        >
                          {labels[s]}
                        </span>
                        <h2 className="font-semibold [overflow-wrap:anywhere]">
                          {item.ideia.titulo}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {ideaGroups[item.ideia.grupo]} · {ideaTools[item.ideia.ferramenta]}
                          {item.estado === 'publicada' && (
                            <>
                              {' '}
                              · {s === 'agendada' ? 'A partir de' : 'Desde'}{' '}
                              {date.format(new Date(item.inicio))}
                              {item.fim && ` até ${date.format(new Date(item.fim))}`}
                            </>
                          )}
                        </p>
                      </div>
                      <Button variant="ghost" onClick={() => open({ item, copy: true })}>
                        <Copy /> Duplicar
                      </Button>
                      <Button variant="outline" onClick={() => open({ item })}>
                        Editar
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
