import Link from 'next/link'

export type PageTab<K extends string> = { key: K; href: string; label: string }

/**
 * Abas de página (as de Criar jogos e as de Aprender): cada aba é um link com endereço próprio (o
 * voltar do navegador funciona) e a atual leva `aria-current`. Desde a Mesa da família (lote 4,
 * 16/12/2026) são as `sz-abas` da moldura (o sublinhado de 3 px na tinta): o `--menu-ativo` virou o
 * branco da pílula do trilho, e a aba atual sumia sobre a página clara.
 */
export function PageTabs<K extends string>({
  label,
  tabs,
  current,
  wrap = false,
}: {
  label: string
  tabs: readonly PageTab<K>[]
  current: K
  wrap?: boolean
}) {
  return (
    <nav aria-label={label} className="mt-3 overflow-x-auto">
      <ul
        className={
          wrap
            ? 'sz-abas m-0 list-none flex-wrap p-0 max-md:[&_a]:px-2'
            : 'sz-abas m-0 min-w-max list-none flex-nowrap p-0'
        }
      >
        {tabs.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              prefetch={false}
              aria-current={tab.key === current ? 'page' : undefined}
              className="sz-aba inline-flex min-h-11 items-center"
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
