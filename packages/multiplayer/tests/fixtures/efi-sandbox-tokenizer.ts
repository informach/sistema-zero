import { tokenizeEfiCard } from '../../../ui/src/lib/efi-card-token'

declare global {
  interface Window {
    mp12Tokenize: (
      config: { accountIdentifier: string; environment: 'sandbox' },
      reuse: boolean,
    ) => ReturnType<typeof tokenizeEfiCard>
  }
}
window.mp12Tokenize = (config, reuse) =>
  tokenizeEfiCard(config, {
    brand: 'visa',
    number: '4485785674290087',
    cvv: '123',
    expirationMonth: '12',
    expirationYear: '2030',
    holderName: 'Gorbadoc Oldbuck',
    holderDocument: '94271564656',
    reuse,
  })
