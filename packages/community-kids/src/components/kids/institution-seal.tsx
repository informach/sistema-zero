import { institutionInitials } from '@/lib/codigo-inscricao'

/**
 * O selo da instituição no alto das telas da inscrição pelo código (lote 14): as iniciais das duas
 * primeiras palavras num círculo e "com <instituição>". Sem estado: serve à página pública e às da
 * área dos pais.
 */
export function InstitutionSeal({ name }: { name: string }) {
  return (
    <p className="m-0 inline-flex items-center gap-2.5 rounded-full bg-(--band-lilas) py-1.5 pr-4 pl-1.5 font-semibold text-sm">
      <span
        aria-hidden="true"
        className="kids-marca flex size-8 items-center justify-center rounded-full font-extrabold text-xs"
      >
        {institutionInitials(name)}
      </span>
      <span>
        com <strong>{name}</strong>
      </span>
    </p>
  )
}
