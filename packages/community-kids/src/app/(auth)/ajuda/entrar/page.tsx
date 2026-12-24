import { AjudaParaEntrar } from '@/components/kids/entrada/ajuda'
import { familiaHref } from '@/server/familia-url'

export default function EntryHelpPage() {
  return (
    <AjudaParaEntrar
      familia={familiaHref('/login')}
      forgot={familiaHref('/esqueci-senha') ?? '/esqueci-senha'}
    />
  )
}
