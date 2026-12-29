import { Mail } from 'lucide-react'

/**
 * `/recados` sem conversa do adulto para mostrar. Com uma, a lista (`RecadosView`) põe no lugar
 * desta a conversa mais recente dele, em prévia (aparecer não marca como lida). No celular, só a
 * lista.
 */
export default function RecadosPage() {
  return (
    <div className="sz-card flex min-h-[18rem] flex-col items-center justify-center gap-3 px-8 py-12 text-center max-lg:hidden">
      <span className="sz-ico sz-ico-forte sz-parte-conta">
        <Mail aria-hidden />
      </span>
      <p className="m-0 sz-h3">Escolha uma conversa para ler</p>
      <p className="m-0 max-w-md text-muted-foreground">
        Abra um recado da lista para ver as mensagens e o que você pode fazer em seguida.
      </p>
    </div>
  )
}
