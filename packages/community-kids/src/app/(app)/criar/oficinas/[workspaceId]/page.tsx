import { LiveContinuedCreation } from '@sistemazero/member-shell/components/live/live-continued-creation'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'

/** O projeto que a criança começou numa oficina, aberto pela página Criar. */
export default async function ContinuedWorkshopProject({
  params,
}: {
  params: Promise<{ workspaceId: string }>
}) {
  return (
    <KidsBand tone="creme" larga innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Meu projeto da oficina"
        frase="Continue criando no mesmo projeto que você começou com a turma."
        fala={[
          'Meu projeto da oficina',
          'Continue criando no projeto que você começou com a turma.',
        ]}
        voltar={voltarPara('/criar')}
      />
      <LiveContinuedCreation workspaceId={(await params).workspaceId} />
    </KidsBand>
  )
}
