import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import Link from 'next/link'
import { PasswordSection, PersonalDataSection } from '@/app/(app)/conta/profile-client'
import { AmbassadorSection } from '@/components/community/profile/ambassador-section'
import { ProfileNav } from '@/components/community/profile/profile-nav'
import { PublicProfileSettings } from '@/components/community/public-profile-settings'
import { PersonAvatar } from '@/components/community/user-menu'
import { ComoPrefiroUsar } from '@/components/familia/account/como-prefiro-usar'
import { StudioOpenRouterCard } from '@/components/familia/account/studio-openrouter-card'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  AVATAR_EDITOR_HREF,
  type ContaDados,
  linhaDaPessoa,
  partesDaConta,
  voceNoSistemaZero,
} from '@/lib/conta'
import { BOAS_VINDAS_HREF } from '@/lib/familia-routes'
import { getUserDisplayName } from '@/lib/user-display'

/**
 * A parte já escreve o título; o seletor o empresta em vez de escrever a própria legenda. Dois
 * títulos empilhados dizendo a mesma coisa é ruído na tela e anúncio repetido no leitor.
 */
const TITULO_DA_COR = 'perfil-cor-do-tema'

/**
 * As caixinhas do `PalettePicker` (compartilhado, intocado) vestidas como na prancha: seis cartões
 * com a bolinha e o nome da cor à vista; a escolhida com o contorno na tinta. Tudo pelos filhos,
 * sem mexer no componente.
 */
const PALETTE_SKIN = [
  '[&>p:first-of-type]:hidden [&>p[role=status]:empty]:hidden',
  '[&_[role=radiogroup]]:mt-0 [&_[role=radiogroup]]:grid [&_[role=radiogroup]]:grid-cols-2 [&_[role=radiogroup]]:gap-3 @min-[16rem]:[&_[role=radiogroup]]:grid-cols-3 @min-[34rem]:[&_[role=radiogroup]]:grid-cols-6',
  '[&_label]:flex [&_label]:min-h-[5.4rem] [&_label]:flex-col [&_label]:items-center [&_label]:justify-center [&_label]:gap-1.5 [&_label]:rounded-[14px] [&_label]:border-[1.5px] [&_label]:bg-card [&_label]:p-2.5',
  '[&_label:not(:has(:checked))]:border-border [&_label:has(:checked)]:border-(--pen-tinta) [&_label:has(:checked)]:shadow-[0_0_0_2px_var(--pen-tinta)]',
  '[&_label>span[aria-hidden]]:size-[2rem] [&_label>span[aria-hidden]_svg]:size-5',
  '[&_label>span.sr-only]:not-sr-only [&_label>span.sr-only]:text-center [&_label>span.sr-only]:font-extrabold [&_label>span.sr-only]:text-[0.85rem]',
].join(' ')

/**
 * A Conta da Mesa da família (lote 6, 16/12/2026, prancha `Conta`): o cartão marinho com o nome,
 * o apelido, o e-mail e "Tenho um código"; o menu lateral na ordem da prancha; "Como prefiro usar"
 * primeiro, com a prévia do texto; a cor, os dados, "Você no Sistema Zero" e "Indicações" lado a
 * lado; e "Na comunidade", "Créditos e voz" e "Senha" como gavetas. Tudo já lido no servidor
 * (`server/conta.ts`); a escrita é a de sempre, de cada parte.
 */
export function ContaView({
  dados,
  openRouter = dados.contaPropria,
}: {
  dados: ContaDados
  /** A conexão do Estúdio com o OpenRouter (só a conta própria; a prova de navegador desliga). */
  openRouter?: boolean
}) {
  const { user } = dados
  const nome = getUserDisplayName(user.firstName, user.lastName, user.email)
  const pessoa = {
    avatarUrl: dados.avatarUrl,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  }
  const partes = partesDaConta({
    creditos: dados.ai !== null,
    indicacoes: dados.indicacoes !== null,
    contaPropria: dados.contaPropria,
  })
  const voce = dados.boasVindas ? voceNoSistemaZero(dados.boasVindas) : null

  return (
    <div className="sz-page flex flex-col gap-6 pt-7 pb-16">
      <section aria-labelledby="conta-titulo" className="sz-card overflow-hidden p-0">
        <div className="sz-palco flex flex-wrap items-center gap-[1.1rem] px-7 py-6 max-md:px-5">
          <Link
            href={AVATAR_EDITOR_HREF}
            prefetch={false}
            aria-label={dados.avatarUrl ? 'Editar meu avatar' : 'Criar meu avatar'}
            className="rounded-full"
          >
            <PersonAvatar user={pessoa} tone="estrela" className="size-[3.55rem] text-[1.33rem]" />
          </Link>
          <div className="flex min-w-0 flex-1 basis-[13rem] flex-col gap-0.5">
            <span className="sz-kicker">Conta</span>
            <h1 id="conta-titulo" className="sz-h1 break-words text-[1.8rem]">
              {nome}
            </h1>
            <span className="break-words text-(--texto-claro-2) text-[0.85rem]">
              {linhaDaPessoa(dados.apelido, user.email)}
            </span>
          </div>
          {/* Lote F: o bilhete da escola (F1). Só a própria conta do responsável faz o primeiro
              acesso; a página do bilhete confere de novo. */}
          {dados.contaPropria ? (
            <Link href="/bilhete" prefetch={false} className="sz-btn-white min-h-11">
              Tenho um código
            </Link>
          ) : null}
        </div>
      </section>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[13.4rem_minmax(0,1fr)] lg:items-start">
        <ProfileNav partes={partes} />
        <div className="flex min-w-0 flex-col gap-6">
          <ComoPrefiroUsar viewerId={dados.viewerId} readOnly={dados.readOnly} />
          <section
            id="cor"
            aria-labelledby={TITULO_DA_COR}
            className="@container sz-card flex scroll-mt-28 flex-col gap-3.5 p-6 md:p-7"
          >
            <div className="flex flex-col gap-1">
              <h2 id={TITULO_DA_COR} className="sz-h2">
                Cor da plataforma
              </h2>
              <p className="text-[0.85rem] text-muted-foreground">
                Muda a cor dos botões e dos destaques. A moldura marinho e as cores das crianças
                continuam as mesmas.
              </p>
            </div>
            <PalettePicker
              viewerId={dados.viewerId}
              initial={dados.paleta}
              readOnly={dados.readOnly}
              labelledBy={TITULO_DA_COR}
              className={PALETTE_SKIN}
            />
          </section>
          <PersonalDataSection user={user} readOnly={dados.readOnly} apelido={dados.apelido} />
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(20rem,100%),1fr))]">
            {voce ? (
              <section
                id="voce"
                aria-labelledby="conta-voce"
                className="sz-card flex scroll-mt-28 flex-col gap-3 p-6 md:p-7"
              >
                <h2 id="conta-voce" className="sz-h3">
                  Você no Sistema Zero
                </h2>
                {voce.kind === 'falhou' ? (
                  <NaoDeuParaLer>As respostas das boas-vindas continuam guardadas.</NaoDeuParaLer>
                ) : voce.kind === 'sem-resposta' ? (
                  <p className="text-[0.85rem] text-muted-foreground">
                    Você ainda não contou o que quer fazer por aqui. Responder ajuda a pôr no Início
                    o que importa para você primeiro.
                  </p>
                ) : (
                  <>
                    <p className="text-[0.85rem] text-muted-foreground">
                      {voce.emOrdem
                        ? 'O que você escolheu nas boas-vindas. O Início segue esta ordem.'
                        : 'O que você escolheu nas boas-vindas.'}
                    </p>
                    <ul className="flex flex-wrap gap-2" aria-label="Suas respostas">
                      {voce.escolhidas.map((item, index) => (
                        <li
                          key={item.purpose}
                          className="sz-tag sz-tag-marinho min-h-7 max-w-full whitespace-normal text-[0.85rem] [overflow-wrap:anywhere]"
                        >
                          {voce.emOrdem ? `${index + 1} · ${item.rotulo}` : item.rotulo}
                        </li>
                      ))}
                      {voce.outras.map((item) => (
                        <li
                          key={item.purpose}
                          className="sz-tag min-h-7 max-w-full whitespace-normal text-[0.85rem] [overflow-wrap:anywhere]"
                        >
                          <span className="sr-only">Não escolhida: </span>
                          {item.rotulo}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {voce.kind !== 'falhou' && !dados.readOnly ? (
                  <Link
                    href={BOAS_VINDAS_HREF}
                    prefetch={false}
                    className="sz-btn-outline min-h-11 self-start"
                  >
                    {voce.kind === 'sem-resposta' ? 'Responder agora' : 'Mudar as respostas'}
                  </Link>
                ) : null}
              </section>
            ) : null}
            {dados.indicacoes ? <AmbassadorSection initial={dados.indicacoes} /> : null}
          </div>
          <section aria-label="Outras partes da conta" className="sz-card px-2.5 py-2">
            <PublicProfileSettings
              initial={dados.preferencias}
              viewerId={dados.viewerId}
              readOnly={dados.readOnly}
              ai={dados.ai}
            />
            <PasswordSection impersonating={dados.impersonating} passwordSet={dados.passwordSet} />
          </section>
          {/* A conexão do Estúdio com o OpenRouter (veio da Conta dos pais do Kids, #32). */}
          {openRouter ? <StudioOpenRouterCard /> : null}
        </div>
      </div>
    </div>
  )
}
