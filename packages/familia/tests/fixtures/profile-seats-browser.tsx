import { createRoot } from 'react-dom/client'
import { ProfileSeats } from '../../src/app/(app)/minha-familia/crianca/[id]/acessos/profile-seats'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <ProfileSeats profileId="44444444-aaaa-4444-8444-444444444444" parentName="Ana" label="Lia" />,
)
