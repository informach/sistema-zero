'use client'

import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  CHILD_TAB_LABELS,
  type ChildTab,
  childEditHref,
  childHref,
  familyHref,
} from '@/app/(app)/minha-familia/parent-routes'
import { useBandNames } from '@/components/familia/band-names-provider'
import { BandLabel, ChildAvatar, useChildTone } from '@/components/familia/child-tone'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { PedidosKids } from '@/components/familia/home/acesso-kids'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import type { CriancaPagina } from '@/lib/crianca-data'
import { fraseDaProximaFaixa, proximaFaixaDaCrianca } from '@/lib/crianca-faixa'
import { fraseDoRestante, restanteHoje } from '@/lib/crianca-tempo'
import { CriacoesAba } from './criacoes'
import { LimitesAba } from './limites'
import { PerfilAba } from './perfil'
import { SemanaAba } from './semana'

/**
 * A página da criança (Mesa da família, lote 3, 16/12/2026; pranchas CriancaSemana,
 * CriancaLimites, CriancaAutorizacoes, CriancaPerfil e a parte da criança de FamiliaCelular): o
 * caminho "Minha família / X", o cabeçalho na cor da faixa com "Abrir o Kids de X", as abas
 * sublinhadas e a aba aberta. Tudo vem pronto do servidor (`server/crianca.ts`); trocar de aba é
 * navegar (o servidor lê só a aba aberta). Quem acompanha sem todas as permissões vê as mesmas
 * abas, sem as que a guarda não alcança.
 */
export function CriancaPaginaView({ pagina }: { pagina: CriancaPagina }) {
  const { crianca } = pagina
  const tone = useChildTone(crianca.band)
  const confirmar = useConfirmarQueEVoce()
  const [selo, atualizarSelo] = useState<{ pagina: CriancaPagina; total: number | null } | null>(
    null,
  )
  useAvisoDoPerfil(crianca.id, crianca.name, confirmar.pedir)
  return (
    <div style={tone} className="sz-page sz-crianca flex flex-col gap-5 pt-6 pb-16 md:pt-8">
      <nav
        aria-label="Caminho"
        className="flex flex-wrap items-center gap-2 font-bold text-[0.85rem] text-muted-foreground"
      >
        <Link
          href={familyHref(pagina.aluno)}
          prefetch={false}
          className="inline-flex min-h-11 items-center text-(--link) hover:underline"
        >
          Minha família
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="[overflow-wrap:anywhere]">
          {crianca.name}
        </span>
      </nav>
      <Cabecalho pagina={pagina} />
      <PedidosKids profile={pagina.crianca.id} />
      {pagina.origem.kind === 'legado' &&
      !pagina.origem.profile.birthDate &&
      pagina.aba !== 'perfil' ? (
        // A data é obrigatória desde 23/10/2026; os perfis de antes podem não ter. O aviso pede a
        // data sem bloquear a criança.
        <p className="flex flex-wrap items-center gap-x-2 rounded-[14px] bg-(--atencao-suave) px-4 py-2 text-(--atencao) text-[0.85rem]">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <span>
            Informe a data de nascimento de {crianca.name} para que o Kids mostre as atividades e as
            ferramentas da faixa certa.
          </span>
          <Link
            href={childHref(crianca.id, 'perfil')}
            prefetch={false}
            className="inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline"
          >
            Informar a data
          </Link>
        </p>
      ) : null}
      <Abas
        pagina={pagina}
        total={selo?.pagina === pagina ? selo.total : pagina.autorizacoesPendentes}
      />
      {pagina.aba === 'semana' ? <SemanaAba pagina={pagina} /> : null}
      {pagina.aba === 'criacoes' ? <CriacoesAba pagina={pagina} /> : null}
      {pagina.aba === 'limites' || pagina.aba === 'autorizacoes' ? (
        <LimitesAba
          key={crianca.id}
          pagina={pagina}
          onPendentes={(total) => atualizarSelo({ pagina, total })}
        />
      ) : null}
      {pagina.aba === 'perfil' ? <PerfilAba pagina={pagina} /> : null}
      {confirmar.dialogo}
    </div>
  )
}

/** O retrato da faixa que a aba aberta leu (Semana ou Perfil), quando leu. */
export function painelDaPagina(pagina: CriancaPagina): ParentDashboard | null {
  const painel = pagina.semana?.painel ?? pagina.perfil?.painel ?? null
  return painel?.state === 'ok' ? painel.value : null
}

function Cabecalho({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, origem } = pagina
  const names = useBandNames()
  const painel = painelDaPagina(pagina)
  const proxima = proximaFaixaDaCrianca(crianca, painel?.band ?? null, pagina.hoje, names)
  // "Os limites continuam valendo: hoje ainda tem 36 min", só com o uso e o limite lidos.
  const uso = pagina.semana?.uso ?? pagina.limites?.uso ?? null
  const controles = pagina.limites?.controles
  const limite =
    pagina.semana?.limite?.state === 'ok'
      ? pagina.semana.limite.value
      : controles?.state === 'ok'
        ? controles.value.controls.dailyLimitMinutes
        : undefined
  const restante =
    uso?.state === 'ok' && limite !== undefined
      ? fraseDoRestante(restanteHoje(uso.value, limite))
      : null
  const papel =
    origem.kind === 'guarda'
      ? origem.profile.guardian.role === 'principal'
        ? 'Você é responsável principal.'
        : 'Você acompanha como responsável.'
      : null
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[20px] bg-(--parte-suave) px-6 py-5 max-md:gap-3 max-md:px-4 max-md:py-4">
      <ChildAvatar
        name={crianca.name}
        band={crianca.band}
        photoUrl={crianca.photoUrl}
        size="lg"
        className="max-md:size-[2.45rem] max-md:text-[0.95rem]"
      />
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
        <h1 className="sz-h1 [overflow-wrap:anywhere] max-md:text-[1.45rem]">{crianca.name}</h1>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {crianca.band ? (
            <BandLabel
              band={crianca.band}
              className="sz-tag bg-(--parte) text-(--pen-cartao) max-md:whitespace-normal"
            />
          ) : null}
          {crianca.pendente ? (
            <span className="sz-tag sz-tag-atencao">Entrada em preparação</span>
          ) : null}
          {proxima || papel ? (
            <span className="text-[0.85rem] text-muted-foreground">
              {[proxima ? fraseDaProximaFaixa(proxima, names) : null, papel]
                .filter(Boolean)
                .join(' ')}
            </span>
          ) : null}
        </div>
      </div>
      {crianca.pendente ? null : (
        <KidsHandoffButton
          profileId={crianca.id}
          childName={crianca.name}
          next={pagina.aluno}
          band={crianca.band}
          photoUrl={crianca.photoUrl}
          restante={restante}
          className="sz-btn gap-2 max-md:w-full"
        />
      )}
    </div>
  )
}

function Abas({ pagina, total }: { pagina: CriancaPagina; total: number | null }) {
  const { crianca } = pagina
  return (
    // Em telas pequenas, todas as abas ficam visíveis.
    <nav
      aria-label={`Partes da página de ${crianca.name}`}
      className="sz-abas relative max-md:grid! max-md:grid-cols-2 max-md:gap-1"
    >
      {pagina.abas
        .filter((aba) => aba !== 'limites' || !pagina.abas.includes('autorizacoes'))
        .map((aba) => (
          <Link
            key={aba}
            href={childHref(crianca.id, aba, pagina.aluno)}
            prefetch={false}
            scroll={false}
            aria-current={
              pagina.aba === aba || (pagina.aba === 'limites' && aba === 'autorizacoes')
                ? 'page'
                : undefined
            }
            className="sz-aba inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap max-md:px-1 max-md:justify-center max-md:text-[0.85rem]"
          >
            <RotuloDaAba aba={aba} />
            {aba === 'autorizacoes' && total ? (
              <span className="sz-tag sz-tag-atencao min-h-[1.2rem] px-1.5">
                {total}
                <span className="sr-only"> esperando sua decisão</span>
              </span>
            ) : null}
          </Link>
        ))}
    </nav>
  )
}

/** O rótulo curto no celular ("Limites"), o inteiro no resto. */
function RotuloDaAba({ aba }: { aba: ChildTab }) {
  if (aba === 'autorizacoes') return <span>Permissões</span>
  if (aba !== 'limites') return <span>{CHILD_TAB_LABELS[aba]}</span>
  return (
    <>
      <span className="md:hidden">Limites</span>
      <span className="max-md:hidden">{CHILD_TAB_LABELS[aba]}</span>
    </>
  )
}

/**
 * O recado que o cadastro deixou no endereço (`?aviso=`), lido uma vez e apagado: a fala que ficou
 * esperando um login recente ou que não gravou.
 */
function useAvisoDoPerfil(
  id: string,
  name: string,
  pedir: ReturnType<typeof useConfirmarQueEVoce>['pedir'],
) {
  useEffect(() => {
    const url = new URL(window.location.href)
    const aviso = url.searchParams.get('aviso')
    if (!aviso) return
    url.searchParams.delete('aviso')
    window.history.replaceState(window.history.state, '', url)
    if (aviso === 'fala-entrar') {
      // Mesa da família, lote 7: o "Confirme que é você" abre aqui; confirmado, vai a Editar perfil.
      toast.info(
        `O perfil de ${name} foi criado, ainda sem a fala. Ligar a fala pede uma confirmação recente: confirme que é você e ligue em Editar perfil.`,
        {
          duration: 20_000,
          action: {
            label: 'Confirmar que é você',
            onClick: () =>
              pedir({ tipo: 'ligar-fala', crianca: name }, () =>
                window.location.assign(childEditHref(id)),
              ),
          },
        },
      )
    } else if (aviso === 'fala-nao-gravou')
      toast.error(
        'Não consegui guardar a escolha da fala agora. Confira na aba Perfil daqui a pouco.',
        { duration: 20_000 },
      )
  }, [id, name, pedir])
}
