/** Common presentation contract of the canonical transactional email layout. */
export interface EmailBlocks {
  emailLayout(input: {
    preheader: string
    title: string
    content: string
    footerNote: string
  }): string
  p(html: string): string
  ctaButton(label: string, href: string): string
  fallbackLink(href: string): string
}
