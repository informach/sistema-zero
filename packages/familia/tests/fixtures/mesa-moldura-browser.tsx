import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { PageBand, PageBody } from '../../src/components/community/page'
import { Voce } from '../../src/components/community/voce'
import { ChildWeekSection } from '../../src/components/familia/home/child-week'
import { PorOndeSeguir } from '../../src/components/familia/home/por-onde-seguir'
import { PrecisaDeVoce } from '../../src/components/familia/home/precisa-de-voce'
import { VagaParaCrianca } from '../../src/components/familia/home/vaga-para-crianca'
import { criancaDeExemplo, LIA } from './home-children'

const router = {
  back() {
    history.back()
  },
  forward() {
    history.forward()
  },
  refresh() {},
  push(href: string) {
    history.pushState(null, '', href)
    window.dispatchEvent(new Event('popstate'))
  },
  replace(href: string) {
    history.replaceState(null, '', href)
    window.dispatchEvent(new Event('popstate'))
  },
  prefetch() {},
}
const params = new URLSearchParams(window.location.search)
const temCrianca = params.get('crianca') !== 'nao'
const user = {
  id: '66666666-aaaa-4666-8666-666666666666',
  email: 'carla@exemplo.com',
  firstName: temCrianca ? 'Carla' : 'Beatriz',
  lastName: temCrianca ? 'Souza' : 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

const CRIANCAS = [
  { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo', band: 'explorador' as const },
  { id: '55555555-aaaa-4555-8555-555555555555', name: 'Lia', band: 'construtor' as const },
]

/** A moldura da Mesa da família (15/12/2026), com o Início com e sem perfil de criança. */
function Fixture() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const sync = () => setPath(location.pathname)
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={path}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={temCrianca}
            criancas={temCrianca ? CRIANCAS : []}
            nickname="Lua Criadora"
          >
            {path === '/mais' ? (
              <Voce user={user} apelido="Lua Criadora" propria novos={2} />
            ) : (
              <>
                <PageBand
                  title={`Boa tarde, ${temCrianca ? 'Carla' : 'Beatriz'}`}
                  lead={
                    temCrianca
                      ? 'Veja o que precisa de você, como foi a semana dos seus filhos e continue o seu curso de onde parou.'
                      : 'Continue o seu curso de onde parou, experimente criar e converse com quem também está aprendendo.'
                  }
                  ouvir={['Boa tarde']}
                />
                <PageBody>
                  {temCrianca ? (
                    <>
                      <div className="grid items-start gap-6 lg:grid-cols-2">
                        <PrecisaDeVoce
                          aparelhos={[
                            {
                              profileId: '55555555-aaaa-4555-8555-555555555555',
                              title: 'O acesso de Lia no aparelho Tablet da sala termina em 15/12.',
                              action: 'Renovar prazo',
                            },
                          ]}
                          filhos={[{ id: '55555555-aaaa-4555-8555-555555555555', name: 'Lia' }]}
                        />
                        <section className="sz-card flex flex-col gap-3 p-5">
                          <span className="sz-kicker">Continue de onde parou</span>
                          <h2 className="sz-h3">Transformando o vilão em aliado</h2>
                          <a className="sz-btn self-start" href="#continuar">
                            Continuar a aula 3
                          </a>
                        </section>
                      </div>
                      <ChildWeekSection
                        criancas={[
                          criancaDeExemplo(),
                          criancaDeExemplo({ id: LIA, name: 'Lia', band: 'construtor' }),
                        ]}
                      />
                    </>
                  ) : (
                    <>
                      <VagaParaCrianca />
                      <PorOndeSeguir comunidade={{ state: 'ok', value: null }} />
                    </>
                  )}
                </PageBody>
              </>
            )}
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
