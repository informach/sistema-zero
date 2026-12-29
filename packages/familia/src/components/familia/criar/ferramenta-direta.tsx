import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { molduraDoEditor } from '@/lib/criar'
import { getSession } from '@/server/session'
import { CabecalhoDaFerramenta } from './cabecalho-da-ferramenta'

const DIRETAS = {
  sonora: { nome: 'Sonora', descricao: 'Músicas e efeitos', colecao: 'Minhas músicas' },
  'meu-computador': {
    nome: 'Meu Computador',
    descricao: 'Programas e arquivos',
    colecao: 'Meus arquivos',
  },
}

/** A ferramenta atual identifica o cabeçalho sem alterar o catálogo nem as páginas de Criar. */
export async function FerramentaDireta({
  tool,
  render,
}: {
  tool: keyof typeof DIRETAS
  render: (perfil: string, viewerId: string) => ReactNode
}) {
  const session = await getSession()
  if (!session || !learnerIdentity(session, 'adult')) redirect('/login')
  if (isReadonlyImpersonation(session))
    return <p role="status">Esta ferramenta não está disponível em modo de leitura.</p>
  // A área de trabalho ocupa a tela inteira e já traz o próprio Voltar.
  // Um cabeçalho atrás dela deixaria controles invisíveis no caminho do Tab.
  if (tool === 'meu-computador') return render(`adult:${session.id}`, session.id)
  const { tools } = molduraDoEditor('estudio')
  return (
    <CabecalhoDaFerramenta
      frame={{
        tool,
        tools: [
          ...tools,
          { key: tool, ...DIRETAS[tool], href: `/${tool}`, acao: { nome: 'Abrir', icone: 'olho' } },
        ],
      }}
    >
      <div data-band="realizador" className="h-full min-h-0 overflow-auto">
        {render(`adult:${session.id}`, session.id)}
      </div>
    </CabecalhoDaFerramenta>
  )
}
