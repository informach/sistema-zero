import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { Oficinas } from '@/components/kids/oficinas/oficinas'
import { getSession } from '@/server/session'

/** As oficinas ao vivo da criança. Do Inventor em diante estão no menu; antes, o Início leva aqui. */
export default async function OficinasPage() {
  const session = await getSession().catch(() => null)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Oficinas viewerId={session?.id ?? null} numeros={<NumerosDaPagina />} />
    </KidsBand>
  )
}
