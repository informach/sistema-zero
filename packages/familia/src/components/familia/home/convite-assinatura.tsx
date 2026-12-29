import { Layers } from 'lucide-react'
import Link from 'next/link'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export function ConviteAssinatura() {
  return (
    <section
      className="sz-cartao-parte sz-parte-aprender flex flex-col items-start gap-3 p-5"
      aria-labelledby="mais-familia"
    >
      <span className="sz-ico sz-ico-forte">
        <Layers aria-hidden />
      </span>
      <h2 id="mais-familia" className="sz-h2">
        Quer continuar aprendendo?
      </h2>
      <p className="text-[0.9rem]">
        Com a assinatura, você pode fazer todos os cursos do Família, criar atividades e trocar
        experiências com outras famílias. O Kids também está incluído para quando fizer sentido.
      </p>
      <p className="text-[0.85rem] text-muted-foreground">
        Confira se o valor do seu curso pode virar desconto na primeira cobrança.
      </p>
      <Link href={FAMILIA_ROUTES.pacote} prefetch={false} className="sz-btn-outline max-sm:w-full">
        Conhecer a assinatura
      </Link>
    </section>
  )
}
