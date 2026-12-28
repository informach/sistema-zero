import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { Botao, PecasDoKids } from '@sistemazero/ui/kids'
import { Plus } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { FocusModeProvider, useFocusMode } from '../../src/components/kids/focus-mode'
import { FocusModeToggle } from '../../src/components/kids/focus-mode-toggle'
import { KidsBand } from '../../src/components/kids/kids-band'
import { MainContainer } from '../../src/components/kids/main-container'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { BarraDoCelular, TopoDoCelular } from '../../src/components/kids/moldura/menu-do-celular'
import { MenuLateral } from '../../src/components/kids/moldura/menu-lateral'
import { Numeros } from '../../src/components/kids/moldura/numeros'
import { voltarPara } from '../../src/components/kids/nav'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { KidsTeacherUnreadProvider } from '../../src/components/kids/teacher-unread-provider'
import { contaDe } from './conta-do-menu'

/** A moldura inteira (o menu do lado, o alto, a barra e a conta) em volta de uma página vazia. */
const busca = new URLSearchParams(location.search)
const faixa = AgeBandSchema.parse(busca.get('faixa'))
const jogo = busca.has('jogo')
const conta = contaDe(faixa)
const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
} as never

function Criacao() {
  const { galleryNav, setWorkspaceActive } = useFocusMode()
  return (
    <Botao papel="outro" onClick={() => setWorkspaceActive(galleryNav)}>
      {galleryNav ? 'Abrir criação' : 'Fechar criação'}
    </Botao>
  )
}

/** O alto das páginas: a principal, a que tem ação, a de dentro, a trilha e um nome sem espaço. */
function Alto({ tela }: { tela: string }) {
  const numeros = ['explorador', 'construtor', 'inventor'].includes(faixa) ? (
    <Numeros dados={conta.gamification} no="pagina" />
  ) : null
  if (tela === 'inicio')
    return (
      <AltoDaPagina
        titulo={faixa === 'faisca' ? 'Oi, Debinha!' : 'Olá, Debinha!'}
        saudacao={null}
        frase="Continue seu projeto."
        fala={['Olá!']}
        numeros={numeros}
      />
    )
  if (tela === 'criar')
    return (
      <AltoDaPagina
        titulo="Criar"
        frase="Combine as partes de uma ideia pequena. Teste uma regra e revise sua criação."
        fala={['Criar']}
        numeros={numeros}
      >
        <Botao papel="seguir" icone={Plus}>
          Novo projeto
        </Botao>
      </AltoDaPagina>
    )
  if (tela === 'cheio')
    return (
      <AltoDaPagina titulo="Mural" fala={['Mural']}>
        <Botao papel="outro">Avisos da equipe</Botao>
        <Botao papel="outro">Clube dos Criadores</Botao>
        <Botao papel="seguir">Mostrar uma criação</Botao>
      </AltoDaPagina>
    )
  const voltar = voltarPara(tela === 'trilha' ? '/trilhas' : '/perfil')
  if (tela === 'trilha') return <AltoDaPagina titulo={null} fala={null} voltar={voltar} />
  const titulo = { dentro: 'Meus certificados', nome: 'NaveContraAsteroidesSuperMegaDoLipe' }[tela]
  return (
    <AltoDaPagina
      titulo={titulo ?? 'Página de exemplo'}
      frase={titulo ? 'Um para cada curso que você terminou.' : null}
      fala={titulo ? ['Meus certificados'] : null}
      voltar={titulo ? voltar : null}
    />
  )
}

const raiz = document.getElementById('root')
if (!raiz) throw Error('Sem a raiz da prova')
createRoot(raiz).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={location.pathname}>
        <KidsTeacherUnreadProvider viewerId={conta.user.id}>
          <FocusModeProvider viewerId={conta.user.id}>
            <div className="kids-shell-row flex min-h-screen">
              <MenuLateral conta={conta} arquipelagoLiberado={jogo} />
              <FocusModeToggle target="nav" />
              <div className="flex min-w-0 flex-1 flex-col">
                <TopoDoCelular conta={conta} />
                <MainContainer>
                  <PlatformSupports viewerId={conta.user.id} band={faixa} readOnly={false}>
                    <KidsBand tone="creme">
                      <Alto tela={busca.get('alto') ?? ''} />
                      <Criacao />
                      {busca.has('adulto') && <ChamarAdulto />}
                    </KidsBand>
                  </PlatformSupports>
                </MainContainer>
                <BarraDoCelular faixa={faixa} arquipelagoLiberado={jogo} />
              </div>
            </div>
          </FocusModeProvider>
        </KidsTeacherUnreadProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
