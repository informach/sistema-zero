import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'
import { AberturaDoJogoDaTrilha } from '../../src/components/kids/jogos/abertura'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { FamiliaNaFaixa } from '../../src/components/kids/moldura/familia-na-faixa'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { PLAYER_IDS, playerView } from './activity-player-view'

const root = document.getElementById('root')
if (!root) throw new Error('Faltou o elemento da página')
const materias = [
  ['Desafio final de Computação', 'pergunta'],
  ['Desafio final de Matemática', 'pergunta'],
  ['Desafio das pequenas escolhas', 'planejamento'],
] as const
const [title, mecanica] = materias[Number(location.search.slice(1))] ?? materias[0]
const conteudo = playerView().content
// O modo sem telinha começa direto com a mão chamando para o botão.
createRoot(root).render(
  <PecasDoKids familia={(cena) => <FamiliaNaFaixa cena={cena} />}>
    <PlatformSupports band="faisca" viewerId={PLAYER_IDS.profile} readOnly>
      <EstadosDaFaixaKids>
        <main
          style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}
          data-band="faisca"
        >
          <AberturaDoJogoDaTrilha
            mecanica={mecanica}
            content={{ ...conteudo, title }}
            recado={null}
            voltar={{ href: '/trilhas', label: 'Voltar para a trilha' }}
            acao={{
              tipo: 'comecar',
              ocupado: false,
              onClick: () => {
                root.dataset.iniciou = 'sim'
              },
            }}
          />
        </main>
      </EstadosDaFaixaKids>
    </PlatformSupports>
  </PecasDoKids>,
)
