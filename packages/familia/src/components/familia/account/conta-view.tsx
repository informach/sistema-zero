import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import { Pencil } from 'lucide-react'
import Link from 'next/link'
import { PasswordSection, PersonalDataSection } from '@/app/(app)/conta/profile-client'
import { AmbassadorSection } from '@/components/community/profile/ambassador-section'
import { ProfileNav } from '@/components/community/profile/profile-nav'
import { PublicProfileSettings } from '@/components/community/public-profile-settings'
import { PersonAvatar } from '@/components/community/user-menu'
import { ComoPrefiroUsar } from '@/components/familia/account/como-prefiro-usar'
import { StudioOpenRouterCard } from '@/components/familia/account/studio-openrouter-card'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { AVATAR_EDITOR_HREF, type ContaDados, partesDaConta, voceNoSistemaZero } from '@/lib/conta'
import { BOAS_VINDAS_HREF, FAMILIA_ROUTES } from '@/lib/familia-routes'
import { getUserDisplayName } from '@/lib/user-display'
import { ContaGaveta } from './conta-gaveta'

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

export function ContaView({
  dados,
  openRouter = dados.contaPropria,
}: {
  dados: ContaDados
  /** A conexão do Estúdio com o OpenRouter (só a conta própria). */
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
    assistentes: openRouter,
  })
  const maisTarde =
    dados.boasVindas?.state === 'ok' && dados.boasVindas.value.welcomeAudience === 'child_later'
  const voce = dados.boasVindas ? voceNoSistemaZero(dados.boasVindas) : null

  return (
    <div className="sz-page flex flex-col gap-6 pt-7 pb-16">
      <section aria-labelledby="conta-titulo" className="sz-card overflow-hidden p-0">
        <div className="sz-palco flex flex-wrap items-center gap-[1.1rem] px-7 py-6 max-md:px-5">
          {dados.readOnly ? (
            <PersonAvatar user={pessoa} tone="estrela" className="size-14" />
          ) : (
            <Link
              href={AVATAR_EDITOR_HREF}
              prefetch={false}
              aria-label={dados.avatarUrl ? 'Editar meu avatar' : 'Criar meu avatar'}
              className="flex items-center gap-3 rounded-full max-sm:w-full"
            >
              <span className="relative">
                <PersonAvatar
                  user={pessoa}
                  tone="estrela"
                  className="size-[3.55rem] text-[1.33rem]"
                />
                <span className="absolute -right-1 -bottom-0.5 rounded-full bg-white p-1">
                  <Pencil className="size-3.5 text-[#002d70]" aria-hidden />
                </span>
              </span>
              <span className="text-white text-[0.88rem] font-bold underline underline-offset-4 sm:hidden">
                {dados.avatarUrl ? 'Editar avatar' : 'Criar avatar'}
              </span>
            </Link>
          )}
          <div className="flex min-w-0 flex-1 basis-[13rem] flex-col gap-0.5">
            <span className="sz-kicker">Conta</span>
            <h1 id="conta-titulo" className="sz-h1 break-words text-[1.8rem]">
              {nome}
            </h1>
            <span className="break-words text-(--texto-claro-2) text-[0.85rem]">{user.email}</span>
            {dados.apelido ? (
              <span className="break-words text-[0.9rem]">
                Apelido público · <b>{dados.apelido}</b>
              </span>
            ) : null}
          </div>
          <Link
            href={FAMILIA_ROUTES.compras}
            prefetch={false}
            className="sz-btn-white min-h-11 max-sm:w-full"
          >
            Compras e assinatura
          </Link>
        </div>
      </section>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[13.4rem_minmax(0,1fr)] lg:items-start">
        <ProfileNav partes={partes} />
        <div className="flex min-w-0 flex-col gap-6">
          {voce ? (
            <section
              id="voce"
              aria-labelledby="conta-voce"
              className="sz-card flex scroll-mt-28 flex-col gap-3 p-5 md:p-7"
            >
              <h2 id="conta-voce" className="sz-h2">
                O que aparece primeiro no Início
              </h2>
              {voce.kind === 'falhou' ? (
                <NaoDeuParaLer parte="suas escolhas">
                  Suas preferências continuam guardadas.
                </NaoDeuParaLer>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    {voce.kind === 'sem-resposta'
                      ? 'Escolha por onde quer começar. Você pode estudar, criar projetos ou acompanhar uma criança e mudar de ideia quando quiser.'
                      : maisTarde
                        ? 'Você deixou o Kids para depois. Pode continuar aprendendo no Família e escolher quando começar a acompanhar uma criança.'
                        : voce.escolhidas.some((item) => item.purpose === 'acompanhar')
                          ? 'Suas escolhas ajudam a organizar o Início. Para ver as atividades ou ajustar o acesso de uma criança, abra Minha família.'
                          : 'Suas escolhas ajudam a organizar o Início. Você pode aprender e criar no seu ritmo, sem cadastrar uma criança.'}
                  </p>
                  {voce.kind === 'respostas' ? (
                    <ul
                      className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]"
                      aria-label="Suas escolhas"
                    >
                      {voce.escolhidas.map(({ purpose, rotulo }, index) => {
                        const [href, rotuloLink, tom] =
                          purpose === 'acompanhar'
                            ? [
                                FAMILIA_ROUTES.minhaFamilia,
                                maisTarde ? 'Conhecer Minha família' : 'Abrir Minha família',
                                'sz-parte-familia',
                              ]
                            : purpose === 'criar'
                              ? [FAMILIA_ROUTES.criar, 'Ir para Criar', 'sz-parte-criar']
                              : [FAMILIA_ROUTES.aprender, 'Ir para Aprender', 'sz-parte-aprender']
                        return (
                          <li
                            key={purpose}
                            className={`sz-cartao-parte ${tom} flex flex-col gap-1 px-4 pt-4 pb-2`}
                          >
                            <b className="text-(--parte)">
                              {voce.emOrdem ? `${index + 1} · ` : ''}
                              {rotulo}
                            </b>
                            <Link
                              href={href}
                              prefetch={false}
                              className="sz-link mt-auto inline-flex items-center min-h-11"
                            >
                              {rotuloLink}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {!dados.readOnly ? (
                      <Link
                        href={`${BOAS_VINDAS_HREF}?de=conta`}
                        prefetch={false}
                        className="sz-btn-outline min-h-11"
                      >
                        {voce.kind === 'sem-resposta'
                          ? 'Personalizar meu Início'
                          : 'Mudar minhas escolhas'}
                      </Link>
                    ) : null}
                    <Link href="/" className="sz-link inline-flex min-h-11 items-center">
                      Ver meu Início
                    </Link>
                  </div>
                </>
              )}
            </section>
          ) : null}
          {dados.cadastroIndisponivel ? (
            <section id="dados" className="sz-card scroll-mt-28 p-6">
              <h2 className="sz-h2">Dados pessoais</h2>
              <NaoDeuParaLer parte="seus dados">
                Tente de novo para conferir o nome e o telefone antes de editar.
              </NaoDeuParaLer>
            </section>
          ) : (
            <PersonalDataSection user={user} readOnly={dados.readOnly} apelido={dados.apelido} />
          )}
          <section aria-label="Perfil e acesso" className="sz-card px-2.5 py-2">
            <PublicProfileSettings
              initial={dados.preferencias}
              viewerId={dados.viewerId}
              readOnly={dados.readOnly}
              ai={dados.ai}
              podeEditarApelido={dados.contaPropria}
            />
            {dados.cadastroIndisponivel ? (
              <ContaGaveta id="senha" titulo="Senha" apoio="Consulte as opções de acesso">
                <NaoDeuParaLer parte="as opções de acesso" />
              </ContaGaveta>
            ) : (
              <PasswordSection
                impersonating={dados.impersonating}
                passwordSet={dados.passwordSet}
              />
            )}
          </section>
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
                Escolha a cor dos botões e destaques da sua área. O menu continua azul-marinho.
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

          {openRouter ? (
            <section aria-label="Ferramentas de criação" className="sz-card px-2.5 py-2">
              <ContaGaveta
                id="assistentes"
                titulo="Assistentes no Estúdio"
                apoio="Consulte o uso incluído e a conexão opcional com o OpenRouter."
              >
                <StudioOpenRouterCard />
              </ContaGaveta>
            </section>
          ) : null}
          {dados.indicacoes ? <AmbassadorSection initial={dados.indicacoes} /> : null}
        </div>
      </div>
    </div>
  )
}
