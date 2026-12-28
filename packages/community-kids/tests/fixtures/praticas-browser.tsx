import type { PublicFaiscaGameActivity } from '@sistemazero/core/learning'
import { OficinaDePratica } from '@sistemazero/member-shell/components/oficinas-de-pratica/index'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta o ponto de montagem')
const tela = createRoot(raiz)
document.documentElement.dataset.band = 'construtor'
window.addEventListener('pratica', (event) => {
  const { detail } = event as CustomEvent<PublicFaiscaGameActivity>
  tela.render(
    <PecasDoKids>
      <OficinaDePratica activity={detail} />
    </PecasDoKids>,
  )
})
