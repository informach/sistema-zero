import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { cookies } from 'next/headers'
import { DoMeuJeito } from '@/components/kids/explorador/espaco/do-meu-jeito'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { exigirExplorador } from '@/server/explorador-espaco'

export const dynamic = 'force-dynamic'

/** Do meu jeito: os apoios, as cores e o que abre no Início (só o Explorador). */
export default async function DoMeuJeitoPage() {
  const session = await exigirExplorador('/perfil')
  // A cor vem do mesmo espelho que o layout raiz leu; o seletor confere com o servidor depois.
  const paleta = paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo="Do meu jeito"
        fala={['Do meu jeito', 'Escolha os botões, as cores e o que abre primeiro.']}
        voltar={voltarPara('/perfil')}
        semApoios
      />
      <DoMeuJeito viewerId={session.id} paleta={paleta} />
    </KidsBand>
  )
}
