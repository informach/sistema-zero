import { clsx } from 'clsx'
import { ArrowRight } from 'lucide-react'
import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { Desenho } from './icone'
import { etiqueta } from './tipos'

/**
 * O caminho para a lista inteira: "Ver todas", "Ver tudo". Ao lado do título é o botão branco, que
 * no celular vira link para caber na mesma linha; no pé de um cartão (`noCartao`) é sempre link.
 */
export function VerMais<C extends ElementType = 'a'>({
  como,
  noCartao = false,
  className,
  children,
  ...resto
}: { como?: C; noCartao?: boolean } & ComponentPropsWithoutRef<C>) {
  const Etiqueta = etiqueta(como, 'a')
  return (
    <Etiqueta
      {...resto}
      className={clsx(!noCartao && 'kz-botao kz-botao--branco', 'kz-ver', className)}
    >
      {noCartao ? null : <Desenho icone={ArrowRight} traco={2.6} />}
      <span>{children}</span>
      {noCartao ? <Desenho icone={ArrowRight} traco={3} /> : null}
    </Etiqueta>
  )
}
