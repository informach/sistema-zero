'use client'

import type { LearnerAgeBandView } from '@sistemazero/core/age-bands'
import { PERMISSION_LABELS } from '@sistemazero/member-shell/components/family/guardian-ui'
import { areaAdultaContinuarUrl } from '@sistemazero/member-shell/lib/kids-links'
import { ArrowUpRight, School } from 'lucide-react'
import Link from 'next/link'
import { childBandReason } from '@/app/(app)/minha-familia/_components/child-band-explainer'
import { LearnerRemovalCard } from '@/app/(app)/minha-familia/_components/learner-removal'
import { ProfileEditor } from '@/app/(app)/minha-familia/_components/profile-editor'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { useBandNames } from '@/components/familia/band-names-provider'
import { ProfileMergeCard } from '@/components/familia/school/profile-merge-card'
import { mainEnrollment } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import type { CriancaPagina } from '@/lib/crianca-data'
import { dataPorExtenso, faixasVizinhas, proximaFaixaDaCrianca } from '@/lib/crianca-faixa'
import { profileAgeOn } from '@/lib/profile-age'
import { painelDaPagina } from './crianca-pagina'

/**
 * A aba Perfil (prancha CriancaPerfil): os dados da criança (o editor de sempre, embutido), a faixa
 * e o porquê, a escola, de onde vem a vaga e, embaixo, a exclusão definitiva (só o responsável
 * principal que decide pela criança). Quem acompanha sem organizar vê o que pode fazer, sem o
 * editor.
 */
export function PerfilAba({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, origem, permissoes } = pagina
  const idade =
    origem.kind === 'legado' && origem.profile.birthDate
      ? profileAgeOn(origem.profile.birthDate, pagina.hoje)
      : null
  const exclusao = origem.kind === 'guarda' && permissoes.principal && permissoes.decide
  return (
    <div className="flex flex-col gap-6">
      {idade !== null && idade >= 18 ? (
        // O perfil Kids não é cortado aos 18 (regra aprovada): ele segue funcionando, e a área
        // adulta passa a existir como caminho, com conta própria.
        <section aria-label="Aviso dos 18 anos" className="sz-card flex flex-col gap-3 p-5">
          <p>
            {crianca.name} fez 18 anos. O perfil Kids continua funcionando enquanto a sua assinatura
            estiver ativa, com os projetos que já estão aqui. Agora {crianca.name} também pode ter
            uma conta própria na área adulta, que começa nova e usa o mesmo Estúdio.
          </p>
          <a
            href={areaAdultaContinuarUrl('pais-perfil-18')}
            target="_blank"
            rel="noopener noreferrer"
            className="sz-btn gap-2 self-start"
          >
            Conhecer a área adulta <ArrowUpRight aria-hidden="true" />
          </a>
        </section>
      ) : null}
      {permissoes.organiza ? (
        // O espaço vai no próprio cartão: sem par para juntar, nenhum vão vazio.
        <ProfileMergeCard profileId={crianca.id} confirmNext={childHref(crianca.id, 'perfil')} />
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="perfil-dados"
          className="sz-card flex min-w-0 flex-col gap-4 p-5 max-md:p-4"
        >
          <h2 id="perfil-dados" className="sz-h2 [overflow-wrap:anywhere]">
            {permissoes.organiza ? `Dados de ${crianca.name}` : 'Seu acompanhamento'}
          </h2>
          {origem.kind === 'legado' ? (
            <ProfileEditor
              key={crianca.id}
              profile={origem.profile}
              voiceAvailable={pagina.voiceAvailable}
              embedded
            />
          ) : permissoes.organiza ? (
            <ProfileEditor key={crianca.id} guardedProfile={origem.profile} embedded />
          ) : (
            <>
              <p className="text-[0.9rem] text-muted-foreground">
                Você pode consultar este perfil. Para editar os dados, peça ao responsável principal
                a permissão de organizar atividades e cadastro.
              </p>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-[0.9rem]">
                {permissoes.lista.map((permissao) => (
                  <li key={permissao}>{PERMISSION_LABELS[permissao]}</li>
                ))}
              </ul>
            </>
          )}
        </section>
        <div className="flex min-w-0 flex-col gap-6">
          <Faixa pagina={pagina} />
          <Escola pagina={pagina} />
          {permissoes.organiza ? (
            <section
              aria-labelledby="perfil-vaga"
              className="sz-card flex min-w-0 flex-col gap-2.5 p-5 max-md:p-4"
            >
              <h2 id="perfil-vaga" className="sz-h3 [overflow-wrap:anywhere]">
                Como {crianca.name} acessa o Kids
              </h2>
              <p className="text-[0.9rem] text-muted-foreground">
                Confira os acessos disponíveis e até quando valem. Se o acesso mudar, o perfil e as
                criações continuam aqui.
              </p>
              <Link
                href={`/minha-familia/crianca/${encodeURIComponent(crianca.id)}/acessos`}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem] self-start"
              >
                Consultar acessos
              </Link>
            </section>
          ) : null}
        </div>
      </div>
      {exclusao ? (
        <section
          aria-label="Excluir o perfil definitivamente"
          className="grid gap-6 rounded-[20px] border border-[color-mix(in_oklab,var(--erro)_25%,var(--card))] bg-card p-5 max-md:p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
        >
          <LearnerRemovalCard profileId={crianca.id} name={crianca.name} />
          <p className="sz-flat self-start text-[0.9rem] text-muted-foreground">
            Quer só parar por um tempo? Você pode pôr um limite de tempo ou não entregar o aparelho.
            Nada disso apaga o que {crianca.name} fez.
          </p>
        </section>
      ) : null}
    </div>
  )
}

/** "Por que X está na faixa Y": a faixa vem da idade (ou da turma), com as vizinhas e a próxima. */
function Faixa({ pagina }: { pagina: CriancaPagina }) {
  const names = useBandNames()
  const { crianca } = pagina
  const painel = painelDaPagina(pagina)
  const view: LearnerAgeBandView | null = painel?.band ?? null
  const band = view?.band ?? crianca.band
  if (!band) return null
  const proxima = proximaFaixaDaCrianca(crianca, view, pagina.hoje, names)
  const porque = view
    ? childBandReason(crianca.name, view, crianca.birthDate, pagina.hoje, names)
    : null
  return (
    <section
      aria-labelledby="perfil-faixa"
      className="@container sz-card flex min-w-0 flex-col gap-3.5 p-5 max-md:p-4"
    >
      <h2 id="perfil-faixa" className="sz-h2 [overflow-wrap:anywhere]">
        Por que {crianca.name} está na faixa {names.label(band)}
      </h2>
      <p className="text-[0.9rem] text-muted-foreground">
        A faixa muda a forma das telas, o tamanho dos botões e o jeito de explicar no Kids. Não é
        nota nem nível.
      </p>
      <ol aria-label="Faixas" className="grid grid-cols-1 gap-2.5 @min-[25rem]:grid-cols-3">
        {faixasVizinhas(band).map((faixa) => (
          <li
            key={faixa.band}
            aria-current={faixa.atual ? 'step' : undefined}
            className={cn(
              'flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-[12px] border-[1.5px] px-3 py-2.5 @min-[25rem]:flex-col @min-[25rem]:items-start',
              faixa.atual
                ? 'border-(--parte) bg-(--parte-suave)'
                : 'border-(--linha-forte) text-muted-foreground',
            )}
          >
            <span className="font-extrabold text-[0.85rem] text-foreground [overflow-wrap:anywhere]">
              {names.label(faixa.band)}
              {faixa.atual ? ' · agora' : ''}
            </span>
            <span className="text-[0.85rem]">{names.ageLabel(faixa.band)}</span>
          </li>
        ))}
      </ol>
      {porque ? <p className="text-[0.9rem]">{porque}</p> : null}
      {proxima ? (
        <p className="text-[0.9rem]">
          {crianca.name} passa para a faixa <b>{names.label(proxima.band)}</b>
          {proxima.em
            ? ` em ${dataPorExtenso(proxima.em)}, quando fizer ${proxima.idade} anos.`
            : ` aos ${proxima.idade} anos.`}
        </p>
      ) : null}
    </section>
  )
}

/** A escola: a matrícula ativa ou, sem ela, o bilhete que liga o perfil da escola a este. */
function Escola({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, escola, permissoes } = pagina
  const matricula = mainEnrollment(escola)
  if (!matricula && !permissoes.organiza) return null
  return (
    <section
      aria-labelledby="perfil-escola"
      className="sz-card flex min-w-0 flex-col gap-2.5 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="perfil-escola" className="sz-h3">
          Escola
        </h2>
        {matricula ? (
          <span className="sz-tag sz-tag-azul max-w-full gap-1.5">
            <School className="size-4 shrink-0" aria-hidden />
            <span className="[overflow-wrap:anywhere]">{matricula.institutionName}</span>
          </span>
        ) : (
          <span className="sz-tag sz-tag-marinho">Sem escola ligada</span>
        )}
      </div>
      {matricula ? (
        <p className="text-[0.9rem] text-muted-foreground">
          {crianca.name} usa o mesmo perfil em casa e na escola.
          {permissoes.decide ? ' O que a escola vê está em Autorizações, em "Quem vê o quê".' : ''}
        </p>
      ) : (
        <>
          <p className="text-[0.9rem] text-muted-foreground">
            Se a escola de {crianca.name} usa o Sistema Zero Escola, ela manda um bilhete com um
            código. Com ele, você liga o perfil da escola a este e decide o que a escola pode saber
            de casa.
          </p>
          <Link href="/bilhete" prefetch={false} className="sz-btn-outline self-start">
            Tenho um bilhete: usar o código
          </Link>
        </>
      )}
    </section>
  )
}
