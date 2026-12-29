import { Botao, Filtro, Janela } from '@sistemazero/member-shell/components/kids'
import { Play, Star } from 'lucide-react'

const OPCOES = [{ id: 'todos', nome: 'Todos', icone: Star }]
function fechar() {}

/** Uma página do servidor com os erros que só aparecem quando ela abre. */
export default function PaginaErrada() {
  return (
    <>
      <Janela titulo="Oi" ouvir={null} onFechar={fechar} acoes={() => null} />
      <Filtro rotulo="Mostrar" opcoes={OPCOES} aberta="todos" onAbrir={fechar} />
      <Botao papel="seguir" icone={Play}>
        Continuar
      </Botao>
    </>
  )
}
