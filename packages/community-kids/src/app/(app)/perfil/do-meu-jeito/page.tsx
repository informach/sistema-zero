import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { cookies } from 'next/headers'
import { DoMeuJeito } from '@/components/kids/espaco/do-meu-jeito'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { exigirMeuEspaco } from '@/server/meu-espaco'

export const dynamic = 'force-dynamic'

/** Do meu jeito, do Explorador em diante. Na Faísca é um cartão do Meu espaço. */
export default async function DoMeuJeitoPage() {
  const { session } = await exigirMeuEspaco()
  // A cor vem do mesmo espelho que o layout raiz leu; o seletor confere com o servidor depois.
  const paleta = paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Do meu jeito"
        frase="As mudanças valem na hora, em todos os lugares."
        fala={['Do meu jeito', 'Escolha os botões, as cores e o que abre primeiro.']}
        voltar={voltarPara('/perfil')}
      />
      <DoMeuJeito viewerId={session.id} paleta={paleta} />
    </KidsBand>
  )
}
