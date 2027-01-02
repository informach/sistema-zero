/**
 * Popula/ATUALIZA os templates de mensagem (UPSERT idempotente — a key que já
 * existe tem subject/body/variables/name atualizados; `active` é preservado).
 * Uso: `bun run templates:seed`.
 *
 * O conteúdo aqui é a fonte dos modelos padrão. As logos viajam como anexos inline
 * (Content-ID). O corpo é fluido até 600 px e usa tabelas e estilos compatíveis com e-mail.
 */
import { EmailSender } from '../src/domain/sender/email-sender.aggregate'
import { Template } from '../src/domain/template/template.aggregate'
import { loadEnv } from '../src/infrastructure/config/env'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleSenderRepository } from '../src/infrastructure/persistence/drizzle/sender.repository'
import { DrizzleTemplateRepository } from '../src/infrastructure/persistence/drizzle/template.repository'
import { activityDemoRetentionTemplates } from './activity-demo-retention-templates'
import { familyAnnualRenewalTemplates } from './family-annual-renewal-templates'
import { familyPauseTemplates } from './family-pause-templates'
import { familySubscriptionNoticeTemplates } from './family-subscription-notice-templates'
import { subscriptionRecoveryTemplates } from './subscription-recovery-templates'

// Logos EMBUTIDAS no e-mail (attachment inline + Content-ID, padrão do
// comunidade-sistema-zero): a imagem viaja DENTRO da mensagem — sem hospedagem
// externa, sem proxy de imagem, sem link que quebra. As PNGs (puras, sem efeito,
// geradas dos SVGs do community) vivem em `assets/` e o composition-root as
// injeta no gateway do SendGrid, que anexa só as referenciadas por `cid:`.
const LOGO_URL = 'cid:logo-sz-light' // tinta escura (tema claro)
const LOGO_DARK_URL = 'cid:logo-sz-dark' // texto claro (swap no dark desenhado)

// ── Paleta da marca (hex ≈ tokens oklch do community/admin) ───────────────────
const INK = '#0d1117' // foreground / tinta da logo
const TEXT = '#2b3036' // corpo de texto (um passo mais suave que a tinta)
const MUTED = '#5f6469' // muted-foreground
const BORDER = '#dcdee1' // border
const PAGE_BG = '#fbfaf7' // background
const BOX_BG = '#eef0f3' // secondary (caixa do código OTP)
const LINK = '#00647c' // link
const CYAN = '#42e5e0' // brand-cyan (início do gradiente CTA)
const LIME = '#bfea00' // brand-lime (fim do gradiente CTA)
const FONT = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

// ── Tema DARK desenhado (hex ≈ tokens `.dark` do community) ───────────────────
// Só vale nos clientes que respeitam `prefers-color-scheme` (Apple Mail, Samsung,
// Outlook iOS/2019+). O Gmail IGNORA o media query e inverte cores por conta
// própria — p/ ele a defesa é a logo-chip e uma paleta que inverte sem quebrar.
const D_PAGE = '#05070b' // background dark
const D_CARD = '#0d1117' // card dark
const D_TEXT = '#d3d8dd' // corpo
const D_BRIGHT = '#f5f7f9' // títulos/código
const D_MUTED = '#7a8286' // muted-foreground dark
const D_BORDER = '#262c36' // bordas/divisores
const D_BOX = '#161b22' // caixa do código OTP
const D_LINK = LIME // link no dark = brand-lime (token --link do community dark)

// ── Blocos reutilizáveis (e-mail-safe: tabelas + CSS inline) ──────────────────

/** Botão "à prova de bala": tabela + bgcolor sólido (Outlook) + gradiente da marca. */
function ctaButton(label: string, href: string): string {
  return `
<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" style="margin:28px auto;">
  <tr>
    <td align="center" bgcolor="${CYAN}" class="btn" style="border-radius:10px;background:${CYAN};background-image:linear-gradient(90deg,${CYAN},${LIME});">
      <a href="${href}" target="_blank" style="display:inline-block;padding:15px 40px;font-family:${FONT};font-size:16px;line-height:20px;font-weight:700;color:${INK};text-decoration:none;border-radius:10px;">${label}</a>
    </td>
  </tr>
</table>`
}

/** Linha de fallback do CTA (clientes que bloqueiam botão/imagens). */
function fallbackLink(href: string): string {
  return `
<p class="mut" style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};">
  Se o botão não funcionar, copie e cole este endereço no navegador:
</p>
<p style="margin:0;font-family:${FONT};font-size:13px;line-height:20px;word-break:break-all;">
  <a href="${href}" target="_blank" class="lnk" style="color:${LINK};text-decoration:underline;">${href}</a>
</p>`
}

/** Caixa de destaque do código OTP (mono, espaçado, alto contraste). */
function codeBox(code: string): string {
  return `
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:28px 0;">
  <tr>
    <td align="center" bgcolor="${BOX_BG}" class="codebox" style="background:${BOX_BG};border:1px solid ${BORDER};border-radius:12px;padding:24px 16px;">
      <span class="code" style="font-family:'Courier New',Courier,monospace;font-size:34px;line-height:40px;font-weight:700;letter-spacing:8px;color:${INK};">${code}</span>
    </td>
  </tr>
</table>`
}

interface EmailLayoutInput {
  familia?: boolean
  /** Texto de pré-visualização (aparece ao lado do assunto na inbox; fica oculto no corpo). */
  preheader: string
  title: string
  /** Blocos HTML do miolo (parágrafos/CTA/caixas — já com os {{placeholders}}). */
  content: string
  /** "Você recebeu este e-mail porque…" (transacional, por template). */
  footerNote: string
}

/**
 * Layout base: página 600px, card branco com logo, miolo e rodapé institucional.
 *
 * Dark mode (duas camadas):
 *  1. Gmail/inversão FORÇADA (ignora media query): a logo é o "chip" com fundo
 *     branco baked na PNG (imagens não são recoloridas) e a paleta clara inverte
 *     sem quebrar (texto escuro→claro, fundos claros→escuros).
 *  2. Clientes com dark de VERDADE (Apple Mail, Samsung, Outlook iOS/2019+):
 *     `prefers-color-scheme: dark` aplica o tema dark do community (com
 *     `!important` p/ vencer os estilos inline) e troca o chip pela logo de
 *     texto claro (transparente).
 */
function emailLayout(input: EmailLayoutInput): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Sistema Zero</title>
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media (max-width: 480px) {
      .card { padding: 24px 18px !important; }
      .btn a { padding-inline: 18px !important; }
      .code { font-size: 28px !important; letter-spacing: 5px !important; }
    }
    @media (prefers-color-scheme: dark) {
      body, .page { background: ${D_PAGE} !important; }
      .card { background: ${D_CARD} !important; border-color: ${D_BORDER} !important; }
      .ttl, .code { color: ${D_BRIGHT} !important; }
      .txt { color: ${D_TEXT} !important; }
      .mut { color: ${D_MUTED} !important; }
      .dvd { border-top-color: ${D_BORDER} !important; }
      .codebox { background: ${D_BOX} !important; border-color: ${D_BORDER} !important; }
      .lnk { color: ${D_LINK} !important; }
      /* Gradiente invertido no dark (lime→cyan), como no community. */
      .btn { background: ${LIME} !important; background-image: linear-gradient(90deg, ${LIME}, ${CYAN}) !important; }
      .logo-light { display: none !important; }
      .logo-dark { display: block !important; }
    }
  </style>
</head>
<body class="page" style="margin:0;padding:0;background:${PAGE_BG};">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${input.preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="${PAGE_BG}" class="page" style="background:${PAGE_BG};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%;max-width:600px;table-layout:fixed;overflow-wrap:anywhere;">
          <!-- Logo: chip (default/Gmail) + texto claro (só no dark desenhado) -->
          <tr>
            ${
              input.familia
                ? `<td bgcolor="#062c70" style="background:#062c70;color:#fff;padding:16px 20px;border-radius:16px 16px 0 0;font:800 19px Arial,sans-serif">SISTEMA <span style="color:#7cc2ff">ZERO</span> <span style="background:#0065df;color:#fff;border-radius:12px;padding:2px 7px;font-size:13px">família</span></td>`
                : `<td align="center" style="padding:0 0 24px;">
              <img src="${LOGO_URL}" width="232" alt="Sistema Zero" class="logo-light" style="display:block;width:232px;max-width:70%;height:auto;border:0;">
              <img src="${LOGO_DARK_URL}" width="232" alt="Sistema Zero" class="logo-dark" style="display:none;width:232px;max-width:70%;height:auto;border:0;mso-hide:all;">
            </td>`
            }
          </tr>
          <!-- Card -->
          <tr>
            <td bgcolor="#ffffff" class="card" style="background:#ffffff;border:1px solid ${BORDER};border-radius:14px;padding:40px 40px 32px;">
              <h1 class="ttl" style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:30px;font-weight:700;color:${INK};">${input.title}</h1>
              ${input.content}
            </td>
          </tr>
          <!-- Rodapé -->
          <tr>
            <td align="center" style="padding:24px 24px 0;">
              <p class="mut" style="margin:0 0 6px;font-family:${FONT};font-size:12px;line-height:18px;color:${MUTED};">${input.footerNote}</p>
              <p class="mut" style="margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${MUTED};">Sistema Zero · Mensagem automática — não é necessário responder.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

const p = (html: string) =>
  `<p class="txt" style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:24px;color:${TEXT};">${html}</p>`
const small = (html: string) =>
  `<p class="mut" style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};">${html}</p>`
const divider = `<hr class="dvd" style="border:0;border-top:1px solid ${BORDER};margin:28px 0 20px;">`

// Os dois canais usam o mesmo roteiro. Só os rótulos ganham destaque no e-mail.
const DEVICE_SETUP_HTML =
  'Depois de entrar, abra <strong>Minha família</strong>. Se precisar criar o perfil, toque em <strong>Adicionar uma criança</strong>. Se a criança já tem perfil, abra o dela. Na página da criança, abra <strong>Limites e aparelhos</strong> e toque em <strong>Autorizar aparelho</strong>. Dê um nome ao aparelho, escolha o prazo e toque em <strong>Gerar código</strong>. No aparelho da criança, abra o Sistema Zero Kids. Se aparecerem perfis, toque em <strong>Tenho um código</strong>. Digite o código do aparelho e toque em <strong>Entrar</strong>. A criança pode entrar pelo próprio perfil, sem sua senha nem o código do seu e-mail.'
const DEVICE_SETUP = {
  html: DEVICE_SETUP_HTML,
  text: DEVICE_SETUP_HTML.replaceAll(/<\/?strong>/g, ''),
}

/** Conta que já existia: a autorização feita antes continua valendo. */
const DEVICE_ALREADY_READY =
  'Se você já autorizou o computador do seu filho, não precisa refazer: ele continua entrando pelo próprio perfil até o prazo que você escolheu terminar.'

/** Esqueceu a senha: na entrada dos responsáveis, o código chega ao e-mail. */
const PARENT_SIGN_IN_HELP =
  'Não lembra a senha? Na entrada do Família, escolha “Com código por e-mail” ou “Esqueci minha senha”.'

// ── Presente adulto (20/10/2026; oferta do catálogo desde 15/11/2026) ─────────
/** O que o presente adulto libera: o curso e o prazo prontos (`curso`, `prazo`). */
const ADULT_GIFT = 'o curso <strong>{{curso}}</strong>, com acesso liberado {{prazo}}.'
const adultGiftOrigin = (campaign: boolean) =>
  campaign ? 'da campanha <strong>{{campanha}}</strong>' : 'de <strong>{{indicador}}</strong>'

// ── Templates ─────────────────────────────────────────────────────────────────

export const seeds = [
  {
    key: 'plano-pergunta-semana',
    channel: 'email' as const,
    name: 'Plano Telas Aliadas, pergunta dos sete dias',
    subject: 'Uma pergunta rápida sobre a sua semana',
    variables: ['filho', 'pronome', 'link', 'parar'],
    body: emailLayout({
      familia: true,
      preheader: 'Faz uma semana que você terminou o curso.',
      title: 'Uma pergunta rápida sobre a sua semana',
      content: [
        p(
          'Faz uma semana que você terminou o curso. Quantas vezes você aproveitou um vídeo ou um jogo {{filho}} pra ajudar {{pronome}} a pensar, explicar ou inventar? É um toque só.',
        ),
        '<a href="{{link}}" style="display:inline-block;padding:14px 18px;border-radius:12px;background:#005fcf;color:#fff;text-decoration:none;font-weight:bold">Responder no meu plano</a>',
        divider,
        p('<a href="{{parar}}">Parar de receber</a>'),
      ].join(''),
      footerNote: 'Plano Telas Aliadas',
    }),
  },
  {
    key: 'plano-telas-aliadas',
    channel: 'email' as const,
    name: 'Plano Telas Aliadas, lembrete do dia',
    subject: 'A frase de hoje do seu plano',
    variables: ['saudacao', 'convite', 'frase', 'noite', 'rotulo', 'sinal', 'link', 'parar'],
    body: emailLayout({
      familia: true,
      preheader: 'Você pediu este lembrete no seu plano.',
      title: 'Plano Telas Aliadas',
      content: [
        p('{{saudacao}}'),
        p('{{convite}}'),
        `<p style="margin:0 0 20px;padding:16px;border-radius:12px;background:#fff1cc;color:#09264d;font:700 19px/26px ${FONT};overflow-wrap:anywhere;">{{frase}}</p>`,
        p('{{noite}}'),
        p('<strong>{{rotulo}}</strong> {{sinal}}'),
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td align="center" bgcolor="#005fcf" style="border-radius:12px"><a href="{{link}}" style="display:block;padding:14px 10px;color:#ffffff;text-decoration:none;font:700 16px/22px ${FONT};">Abrir o plano de hoje →</a></td></tr></table>`,
        p('Seu dia mudou? No plano, você troca a frase com um toque.'),
        divider,
        p(
          'Você pediu este lembrete no seu plano. <a class="lnk" style="color:#005fcf" href="{{parar}}">Parar de receber</a>',
        ),
      ].join('\n'),
      footerNote: 'Pra mudar a hora, abra A semana no seu plano.',
    }),
  },
  ...subscriptionRecoveryTemplates({ emailLayout, p, ctaButton, fallbackLink }),
  ...familyPauseTemplates({ emailLayout, p, ctaButton, fallbackLink }),
  ...familySubscriptionNoticeTemplates({ emailLayout, p, ctaButton, fallbackLink }),
  ...activityDemoRetentionTemplates({ emailLayout, p, ctaButton, fallbackLink }),
  ...familyAnnualRenewalTemplates({ emailLayout, p, ctaButton, fallbackLink }),
  ...(['kids-welcome', 'kids-new-access'] as const).flatMap((key) => {
    const first = key === 'kids-welcome'
    const greeting = first
      ? 'Olá, {{nome}}! Sua compra foi confirmada.'
      : 'Olá, {{nome}}! Há um novo acesso liberado para sua família.'
    const instruction = (where: 'botão' | 'link') =>
      first
        ? `Crie sua senha pelo ${where} abaixo e entre no Sistema Zero Família.`
        : 'Entre no Sistema Zero Família com o código enviado ao seu e-mail ou com sua senha.'
    return [
      {
        key,
        channel: 'email' as const,
        name: first ? 'Primeiro acesso Kids (e-mail)' : 'Novo acesso Kids (e-mail)',
        subject: first
          ? 'Vamos preparar o acesso do seu filho, {{nome}}?'
          : 'Novo acesso liberado para sua família, {{nome}}',
        variables: ['nome', 'link'],
        body: emailLayout({
          preheader: first
            ? 'Crie sua senha e prepare o computador para seu filho entrar pelo próprio perfil.'
            : 'O novo acesso já está na sua conta. Confira o computador do seu filho em Minha família.',
          title: first
            ? 'Compra confirmada! Falta preparar o acesso'
            : 'Há um novo acesso na sua conta',
          content: [
            p(greeting),
            p(instruction('botão')),
            p(DEVICE_SETUP.html),
            ...(first ? [] : [p(DEVICE_ALREADY_READY)]),
            ctaButton(first ? 'Criar senha e entrar' : 'Abrir Minha família', '{{link}}'),
            divider,
            small(
              'Cada criança e cada computador têm uma autorização própria. Você escolhe o prazo e pode encerrar o acesso quando precisar.',
            ),
            small(
              first
                ? 'O link para criar a senha pode ser usado uma vez. Se ele vencer, use “Esqueci minha senha” na entrada dos responsáveis.'
                : PARENT_SIGN_IN_HELP,
            ),
            fallbackLink('{{link}}'),
          ].join('\n'),
          footerNote: first
            ? 'Você recebeu este e-mail porque uma compra foi realizada com este endereço.'
            : 'Você recebeu este e-mail porque um acesso foi liberado para sua família.',
        }),
      },
      {
        key,
        channel: 'whatsapp' as const,
        name: first ? 'Primeiro acesso Kids (WhatsApp)' : 'Novo acesso Kids (WhatsApp)',
        variables: ['nome', 'link'],
        body: [
          greeting,
          instruction('link'),
          '{{link}}',
          DEVICE_SETUP.text,
          ...(first ? [] : [DEVICE_ALREADY_READY]),
        ].join('\n\n'),
      },
    ]
  }),
  // Aviso da TRANSIÇÃO para o acesso por aparelho (10/10/2026). Na publicação,
  // toda sessão Kids antiga cai e a família prepara o computador uma vez. Só o
  // template: o envio (lista de destinatários e horário) depende de decisão da
  // dona e não tem script. `link` = `<kids>/login/responsavel`.
  {
    key: 'kids-access-transition',
    channel: 'email' as const,
    name: 'Mudança na entrada das crianças (e-mail)',
    subject: 'A entrada das crianças mudou, {{nome}}',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader:
        'Prepare o computador uma vez em Minha família, no Sistema Zero Família. Perfis, criações e progresso continuam guardados.',
      title: 'A entrada das crianças mudou',
      content: [
        p(
          'Olá, {{nome}}! Mudamos a forma de entrar na plataforma. Agora seu filho entra pelo próprio perfil, sem usar a sua senha nem o código que chega ao seu e-mail.',
        ),
        p(
          'Para isso, você prepara o computador dele uma vez. Entre no Sistema Zero Família e, em <strong>Minha família</strong>, abra o perfil da criança. Em <strong>Limites e aparelhos</strong>, clique em <strong>Autorizar aparelho</strong>. Dê um nome ao aparelho, escolha o prazo e clique em <strong>Gerar código</strong>. O Família mostra um código para a criança digitar no computador dela.',
        ),
        p(
          'No aparelho da criança, abra o Sistema Zero Kids. Se aparecerem perfis, toque em <strong>Tenho um código</strong>. Digite o código do aparelho e toque em <strong>Entrar</strong>. Irmãos no mesmo computador recebem cada um a sua autorização, na página de cada criança.',
        ),
        p('Os perfis, as criações e o progresso continuam guardados. Ninguém precisa recomeçar.'),
        ctaButton('Abrir Minha família', '{{link}}'),
        divider,
        small(
          'Por segurança, quem já estava com a plataforma aberta vai precisar entrar de novo uma vez.',
        ),
        small(PARENT_SIGN_IN_HELP),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque há um perfil de criança na sua conta do Sistema Zero.',
    }),
  },
  {
    key: 'kids-access-transition',
    channel: 'whatsapp' as const,
    name: 'Mudança na entrada das crianças (WhatsApp)',
    variables: ['nome', 'link'],
    body: [
      'Olá, {{nome}}! Mudamos a forma de entrar na plataforma. Agora seu filho entra pelo próprio perfil, sem usar a sua senha nem o código que chega ao seu e-mail.',
      'Você prepara o computador dele uma vez: entre no Sistema Zero Família pelo link abaixo, abra Minha família e escolha o perfil da criança. Em Limites e aparelhos, clique em Autorizar aparelho. Dê um nome ao aparelho, escolha o prazo e clique em Gerar código. O Família mostra um código para a criança digitar no computador dela.',
      '{{link}}',
      'No aparelho da criança, abra o Sistema Zero Kids. Se aparecerem perfis, toque em Tenho um código. Digite o código do aparelho e toque em Entrar. Os perfis, as criações e o progresso continuam guardados.',
    ].join('\n\n'),
  },
  // Compra de curso PARA PAIS (10/12/2026): quem compra assiste no próprio Família (Para pais), sem
  // criança nem aparelho, e entra com o código do e-mail. Novo ou recorrente, sem link de senha.
  // `link` = `<familia>/login?next=/cursos/<slug>` (com sessão, abre direto o curso). A entrada do
  ...(process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
    ? [
        {
          key: 'parents-course-start',
          channel: 'email' as const,
          name: 'Família · primeira aula',
          subject: 'Seu curso já está no Família',
          variables: ['nome', 'curso', 'link', 'aula', 'pergunta', 'orientacao'],
          body: emailLayout({
            preheader: 'Entre com o e-mail da compra e abra sua primeira aula.',
            title: 'Seu curso já está no Família',
            content: [
              p('Oi, {{nome}}! Seu pagamento foi confirmado. O curso já está na sua conta.'),
              p('<strong>{{curso}}</strong><br>Aula 1 · {{aula}}'),
              p('<strong>{{pergunta}}</strong> {{orientacao}}'),
              ctaButton('Começar a primeira aula', '{{link}}'),
              p(
                'Entre com o e-mail da compra. Você pode pedir um código de 6 números ou usar sua senha. Para voltar, abra Aprender no Família.',
              ),
              divider,
              small('Precisou de ajuda? Escreva para contato@sistemazero.com.br.'),
              fallbackLink('{{link}}'),
            ].join('\n'),
            footerNote:
              'Você recebeu este e-mail porque uma compra foi realizada com este endereço.',
          }),
        },
        {
          key: 'parents-course-start',
          channel: 'whatsapp' as const,
          name: 'Família · abrir meu curso',
          variables: ['nome', 'link'],
          body: 'Oi, {{nome}}! Seu curso já está disponível no Sistema Zero Família. Entre com o e-mail da compra. Se preferir, peça um código na tela de entrada. O código é só seu. Não envie por mensagem.\n\nAbrir meu curso · {{link}}',
        },
      ]
    : []),
  // Família abre na senha: o texto manda escolher "Com código por e-mail" (rótulo real da tela).
  {
    key: 'parents-course-access',
    channel: 'email' as const,
    name: 'Curso para pais liberado (e-mail)',
    subject: '{{nome}}, seu curso já está liberado',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'Entre com o código que chega no seu e-mail e assista à primeira aula.',
      title: 'Compra confirmada! Seu curso está liberado',
      content: [
        p('Olá, {{nome}}! Você já pode começar <strong>{{curso}}</strong>.'),
        p(
          'Se precisar entrar, escolha <strong>Com código por e-mail</strong>. Informe o e-mail da compra, toque em <strong>Enviar código</strong> e use os seis números que chegarem aqui.',
        ),
        ctaButton('Abrir meu curso', '{{link}}'),
        p('Para continuar depois, abra <strong>Aprender</strong> no Sistema Zero Família.'),
        divider,
        small('Não achou o código? Confira também as pastas Spam e Promoções.'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque uma compra foi realizada com este endereço.',
    }),
  },
  {
    key: 'parents-course-access',
    channel: 'whatsapp' as const,
    name: 'Curso para pais liberado (WhatsApp)',
    variables: ['nome', 'curso', 'link'],
    body: [
      'Olá, {{nome}}! Seu curso *{{curso}}* já está disponível no Sistema Zero Família.',
      '{{link}}',
      'Se precisar entrar, escolha *Com código por e-mail*, informe o e-mail da compra e toque em *Enviar código*.',
      'Para continuar depois, abra *Aprender*.',
    ].join('\n\n'),
  },
  {
    key: 'welcome',
    channel: 'email' as const,
    name: 'Boas-vindas (e-mail)',
    subject: 'Bem-vindo(a) ao Sistema Zero, {{nome}}! Seu acesso está pronto',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Acesse o Família com o e-mail da compra. A senha é opcional.',
      title: 'Seu acesso está pronto, {{nome}} 🎉',
      content: [
        p(
          'Que bom ter você com a gente! Sua compra foi confirmada e a sua conta no <strong>Sistema Zero</strong> já está criada.',
        ),
        p(
          'Você pode entrar em Sistema Zero Família com o e-mail da compra. Escolha <strong>Com código por e-mail</strong> ou crie uma senha pelo botão abaixo.',
        ),
        ctaButton('Criar minha senha', '{{link}}'),
        p(
          'Em Aprender, escolha o curso e abra a primeira aula. Você pode começar sem cadastrar uma criança.',
        ),
        divider,
        small(
          'Por segurança, o link acima expira em <strong>1 hora</strong> e só pode ser usado uma vez. Se expirar, use a opção <strong>“Esqueci minha senha”</strong> na página de login para gerar outro.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque uma compra foi realizada com este endereço.',
    }),
  },
  {
    key: 'welcome',
    channel: 'whatsapp' as const,
    name: 'Boas-vindas (WhatsApp)',
    variables: ['nome', 'link'],
    body: [
      'Olá, {{nome}}! 👋',
      '',
      'Que bom ter você com a gente! Sua compra foi confirmada e o seu acesso ao *Sistema Zero* já está pronto. 🎉',
      '',
      'Na entrada do Família, escolha Com código por e-mail. Se preferir criar uma senha, use este link:',
      '{{link}}',
      '',
      '_Por segurança, o link expira em 1 hora e só pode ser usado uma vez. Se expirar, use a opção "Esqueci minha senha" na página de login._',
      '',
      'Bons estudos! 🚀',
    ].join('\n'),
  },
  {
    key: 'new-access',
    channel: 'email' as const,
    name: 'Novo acesso liberado (e-mail)',
    subject: 'Novo curso liberado, {{nome}}! 🎉',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Seu novo acesso já está na área de membros — é só entrar.',
      title: 'Novo curso liberado, {{nome}}! 🎉',
      content: [
        p(
          'Boa notícia! Um novo curso já está liberado na sua conta do <strong>Sistema Zero</strong>.',
        ),
        p(
          'Entre com o e-mail da compra. Escolha <strong>Com código por e-mail</strong> ou use sua senha. Em <strong>Aprender</strong>, procure o curso pelo nome.',
        ),
        ctaButton('Ver meus cursos', '{{link}}'),
        divider,
        small(
          'Esqueceu a senha? Use a opção <strong>“Esqueci minha senha”</strong> na página de login para criar uma nova.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque um novo acesso foi liberado para este endereço.',
    }),
  },
  {
    key: 'new-access',
    channel: 'whatsapp' as const,
    name: 'Novo acesso liberado (WhatsApp)',
    variables: ['nome', 'link'],
    body: [
      'Olá, {{nome}}! 👋',
      '',
      'Boa notícia! Um novo curso já está liberado no seu *Sistema Zero*. 🎉',
      '',
      'Entre com o e-mail da compra. Escolha Com código por e-mail ou use sua senha. Procure o curso em Aprender:',
      '{{link}}',
      '',
      '_Esqueceu a senha? Use a opção "Esqueci minha senha" na página de login._',
      '',
      'Bons estudos! 🚀',
    ].join('\n'),
  },
  {
    key: 'password-reset',
    channel: 'email' as const,
    name: 'Redefinição de senha (e-mail)',
    subject: 'Redefina sua senha do Sistema Zero',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Recebemos um pedido para redefinir a sua senha. O link expira em 1 hora.',
      title: 'Vamos redefinir sua senha?',
      content: [
        p('Olá, {{nome}}.'),
        p(
          'Recebemos um pedido para redefinir a senha da sua conta no <strong>Sistema Zero</strong>. Para criar uma nova senha, clique no botão abaixo:',
        ),
        ctaButton('Redefinir minha senha', '{{link}}'),
        divider,
        small('O link expira em <strong>1 hora</strong> e só pode ser usado uma vez.'),
        small(
          '<strong>Não foi você?</strong> Pode ignorar este e-mail com tranquilidade — sua senha atual continua valendo e nada muda na sua conta.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque alguém pediu a redefinição de senha desta conta.',
    }),
  },
  {
    key: 'otp',
    channel: 'email' as const,
    name: 'Código de acesso (e-mail)',
    subject: 'Seu código de acesso: {{codigo}}',
    variables: ['nome', 'codigo'],
    body: emailLayout({
      preheader: 'Use este código para entrar na sua conta. Ele expira em poucos minutos.',
      title: 'Seu código de acesso',
      content: [
        p('Olá, {{nome}}.'),
        p('Use o código abaixo para entrar na sua conta do <strong>Sistema Zero</strong>:'),
        codeBox('{{codigo}}'),
        small('O código expira em <strong>poucos minutos</strong> e só pode ser usado uma vez.'),
        divider,
        small(
          '🔒 Nunca compartilhe este código — nossa equipe <strong>jamais</strong> vai pedi-lo por telefone, WhatsApp ou e-mail.',
        ),
        small(
          '<strong>Não foi você?</strong> Pode ignorar este e-mail — sem o código, ninguém entra na sua conta.',
        ),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque alguém pediu um código de acesso para esta conta.',
    }),
  },
  {
    key: 'nfse-emitida',
    channel: 'email' as const,
    name: 'Nota fiscal emitida (e-mail)',
    subject: 'Sua nota fiscal — {{produto}}',
    variables: ['nome', 'produto', 'valor', 'chave'],
    body: emailLayout({
      preheader: 'A nota fiscal da sua compra foi emitida e está anexada em PDF neste e-mail.',
      title: 'Sua nota fiscal chegou, {{nome}}',
      content: [
        p(
          'A nota fiscal da sua compra de <strong>{{produto}}</strong>, no valor de <strong>{{valor}}</strong>, foi emitida com sucesso.',
        ),
        p(
          'O documento (DANFSe) está <strong>anexado a este e-mail em PDF</strong> — é só abrir ou baixar quando precisar. Guarde-o para a sua referência.',
        ),
        divider,
        small('Chave de acesso da NFS-e:'),
        `<p class="mut" style="margin:0;font-family:'Courier New',Courier,monospace;font-size:12px;line-height:18px;word-break:break-all;color:${MUTED};">{{chave}}</p>`,
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque uma compra foi realizada com este endereço.',
    }),
  },
  {
    key: 'otp',
    channel: 'whatsapp' as const,
    name: 'Código de acesso (WhatsApp)',
    variables: ['nome', 'codigo'],
    body: [
      'Olá, {{nome}}! Seu código de acesso ao *Sistema Zero* é:',
      '',
      '*{{codigo}}*',
      '',
      'Ele expira em poucos minutos e só pode ser usado uma vez.',
      '',
      '🔒 _Nunca compartilhe este código — nossa equipe jamais vai pedi-lo. Se você não solicitou, ignore esta mensagem._',
    ].join('\n'),
  },
  // Report SEMANAL dos pais (kids, Fase 5 07/2026) — enviado pelo MEMBERS (consumer
  // HMAC `members` no gateway) toda sexta 17h SP, com a semana corrente parcial.
  // CONTRATO de variáveis com o members (send-parent-reports): NÃO renomear sem
  // mudar o chamador. `resumo` é TEXTO com quebras de linha (o render escapa HTML;
  // o bloco pre-wrap preserva as quebras).
  {
    key: 'weekly-report',
    channel: 'email' as const,
    name: 'Resumo semanal para os pais (e-mail)',
    subject: 'Essa semana no Sistema Zero: as conquistas de {{criancas}} 🌟',
    variables: ['nome', 'criancas', 'semana', 'resumo', 'link'],
    body: emailLayout({
      preheader: 'O resumo da semana de aprendizado e criação das crianças.',
      title: 'Olá, {{nome}}! Veja como foi a semana 🌟',
      content: [
        p(
          'Este é o resumo da semana ({{semana}}) de <strong>{{criancas}}</strong> no <strong>Sistema Zero</strong>:',
        ),
        `<div class="codebox" style="white-space:pre-wrap;font-family:${FONT};font-size:15px;line-height:24px;color:${TEXT};background:${BOX_BG};border:1px solid ${BORDER};border-radius:12px;padding:16px 20px;margin:20px 0;">{{resumo}}</div>`,
        ctaButton('Ver o acompanhamento', '{{link}}'),
        divider,
        small(
          'Para deixar de receber este e-mail, abra <strong>Minha família</strong> e escolha uma criança. Na aba <strong>Semana</strong>, desligue <strong>Resumo da semana por e-mail</strong>. A escolha vale para todas as crianças da sua conta.',
        ),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque há um perfil de criança ativo na sua conta do Sistema Zero.',
    }),
  },
  // Ciclo do Desafio do Primeiro Jogo (acesso fixo de 6 meses desde 27/11/2026; antes, 30 dias). O funil envia
  // `challenge-access-approved` nos dois canais; o MEMBERS envia os demais por
  // e-mail, com dedupe por matrícula + vencimento + marco.
  {
    key: 'challenge-access-approved',
    channel: 'email' as const,
    name: 'Desafio: acesso aprovado (e-mail)',
    subject: 'O primeiro jogo do seu filho pode começar, {{nome}} 🎮',
    variables: ['nome', 'link', 'expira_em', 'acao', 'orientacao'],
    body: emailLayout({
      preheader: 'O acesso está liberado. Veja a data final e abram juntos a primeira etapa.',
      title: 'O primeiro jogo pode começar 🎮',
      content: [
        p(
          'Olá, {{nome}}! O pagamento foi aprovado e o <strong>Desafio do Primeiro Jogo</strong> já está liberado para sua família. Vocês vão conhecer A Chave do Farol: uma aventura para jogar e, depois, aprender a construir as regras.',
        ),
        p(
          'O curso e o Mural completo ficam disponíveis até <strong>{{expira_em}}</strong>. Depois, permanece o Mural visitante para ver e jogar. Não há renovação automática.',
        ),
        p('{{orientacao}}'),
        ctaButton('{{acao}}', '{{link}}'),
        divider,
        small(
          'Escolham um momento com o computador disponível e abram a introdução juntos. Ali vocês conhecem o Farol jogando uma versão pronta. Depois, seu filho monta as regras em três etapas, distribuídas dentro do período de acesso.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque comprou o Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-access-approved',
    channel: 'whatsapp' as const,
    name: 'Desafio: acesso aprovado (WhatsApp)',
    variables: ['nome', 'link', 'expira_em', 'acao', 'orientacao'],
    body: [
      'Olá, {{nome}}! 🎮',
      '',
      'O pagamento foi aprovado e o *Desafio do Primeiro Jogo* já está liberado para sua família. A aventura é A Chave do Farol.',
      'Curso e Mural completo até *{{expira_em}}*. Depois, Mural visitante para ver e jogar. Sem renovação automática.',
      '',
      '{{orientacao}}',
      '{{link}}',
      '',
      'Escolham um momento com o computador disponível e abram a introdução. Primeiro vocês conhecem a aventura; depois, seu filho começa a montar as regras.',
    ].join('\n'),
  },
  {
    key: 'challenge-not-activated',
    channel: 'email' as const,
    name: 'Desafio: conta ainda não ativada (e-mail)',
    subject: '{{nome}}, o Desafio de vocês já está liberado',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Seu acesso está contando. Entre com um código no e-mail; a senha é opcional.',
      title: 'Seu Desafio está esperando por vocês',
      content: [
        p('Olá, {{nome}}! O acesso já foi liberado, mas a conta ainda não foi aberta.'),
        p(
          'Como o prazo de acesso começou na aprovação do pagamento, vale entrar agora. Não precisa de senha: use o botão abaixo, informe o e-mail da compra e digite o código de 6 números que chega no seu e-mail.',
        ),
        ctaButton('Entrar com o código do e-mail', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque comprou o Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-not-started',
    channel: 'email' as const,
    name: 'Desafio: etapa 1 ainda não iniciada (e-mail)',
    subject: 'Que tal abrir a primeira etapa, {{nome}}?',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader:
        'A conta está pronta. Escolham um momento com o computador disponível para conhecer o Farol.',
      title: 'Hoje pode ser o começo do primeiro jogo',
      content: [
        p('Olá, {{nome}}! A conta já está pronta, mas a primeira etapa ainda não foi iniciada.'),
        p(
          'Entre no Sistema Zero Família e, em <strong>Minha família</strong>, prepare o computador da criança em <strong>Limites e aparelhos</strong>. No computador autorizado, ela escolhe o próprio perfil e abre a introdução para conhecer A Chave do Farol jogando. Depois vêm as três etapas de montagem. Vocês podem pausar e continuar dentro do prazo de acesso; não precisam fazer tudo no mesmo dia.',
        ),
        ctaButton('Abrir Minha família', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem acesso ativo ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-day-one-complete',
    channel: 'email' as const,
    name: 'Desafio: etapa 1 concluída (e-mail)',
    subject: 'Uma primeira etapa concluída para vocês conhecerem juntos 🎉',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Celebre o primeiro passo e continue do ponto em que a criança parou.',
      title: 'Primeira fase concluída 🎉',
      content: [
        p(
          'Olá, {{nome}}! A primeira etapa aparece como concluída no perfil. Vale abrir o projeto com seu filho e pedir que mostre o que já fez e o que gostaria de entender melhor.',
        ),
        p('Quando estiverem prontos, retomem do mesmo ponto. Uma etapa de cada vez é suficiente.'),
        ctaButton('Continuar o Desafio', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque há progresso no Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-expiry-7d',
    channel: 'email' as const,
    name: 'Desafio: faltam 7 dias (e-mail)',
    subject: 'Falta uma semana para o acesso ao Desafio terminar',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader: 'O acesso vai até {{data}}. Retome do ponto em que a criança parou.',
      title: 'Ainda dá tempo de avançar com calma',
      content: [
        p(
          'Olá, {{nome}}! O acesso ao Desafio do Primeiro Jogo termina em <strong>{{data}}</strong>.',
        ),
        p(
          'Falta uma semana. Abra <strong>Minha família</strong>, escolha a criança e veja onde ela parou na aba <strong>Semana</strong>. No computador autorizado, ela entra pelo próprio perfil e continua de onde parou.',
        ),
        ctaButton('Ver onde a criança parou', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque tem acesso temporário ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-expiry-3d',
    channel: 'email' as const,
    name: 'Desafio: faltam 3 dias (e-mail)',
    subject: 'Últimos 3 dias do acesso ao Desafio do Primeiro Jogo',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader:
        'O acesso termina em {{data}}. Abra a plataforma e conclua o próximo passo possível.',
      title: 'Últimos dias para continuar o projeto',
      content: [
        p('Olá, {{nome}}! O período do Desafio termina em <strong>{{data}}</strong>.'),
        p(
          'Se o jogo ainda não ficou pronto, tudo bem: retomem agora e avancem até o próximo marco possível. No computador autorizado, a criança entra pelo próprio perfil e continua de onde parou. O projeto e o progresso continuam guardados na conta.',
        ),
        p(
          'Se o acesso do computador tiver vencido, renove o prazo em <strong>Limites e aparelhos</strong>, em <strong>Minha família</strong>.',
        ),
        ctaButton('Abrir Minha família', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque tem acesso temporário ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-completed',
    channel: 'email' as const,
    name: 'Desafio: concluído (e-mail)',
    subject: 'O Desafio foi concluído. Qual será o próximo passo?',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Celebre a conquista e conheça o caminho que vem depois do primeiro jogo.',
      title: 'Um percurso concluído, uma criação para conhecer',
      content: [
        p(
          'Olá, {{nome}}. O Desafio do Primeiro Jogo aparece como concluído no perfil. Abra a criação com seu filho e peça que mostre uma regra que montou. Se o jogo já está publicado no Mural, vocês podem compartilhar o link. Se ainda não publicou e o acesso está ativo, a seção de publicação explica como fazer.',
        ),
        p(
          'Se vocês quiserem continuar, a Comunidade dos Criadores reúne cursos e ferramentas na mesma conta, conforme as liberações da Jornada. É uma contratação separada e opcional. A conclusão do curso não encerra antes do prazo o acesso já comprado ao Desafio.',
        ),
        p('Conheça os planos e as condições na página, sem compromisso.'),
        ctaButton('Ver o caminho depois do primeiro jogo', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque o Desafio do Primeiro Jogo foi concluído na sua conta.',
    }),
  },
  {
    key: 'challenge-expired',
    channel: 'email' as const,
    name: 'Desafio: acesso encerrado (e-mail)',
    subject: 'O período do Desafio terminou, {{nome}}',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader: 'O período terminou, mas o progresso e os projetos continuam guardados.',
      title: 'O período do Desafio terminou',
      content: [
        p(
          'Olá, {{nome}}! O acesso ao Desafio do Primeiro Jogo terminou em <strong>{{data}}</strong>.',
        ),
        p(
          'O Mural permanece no modo visitante: vocês podem ver e jogar, mas não fazer novas publicações, comentários ou reações. O link de um jogo publicado continua funcionando enquanto a publicação estiver disponível. O progresso e os projetos guardados permanecem na conta.',
        ),
        p(
          'Permanecer como visitante não gera cobrança. Se quiserem retomar o curso ou conhecer o conjunto de experiências da Comunidade, confiram os planos e as condições na página de continuidade.',
        ),
        ctaButton('Conhecer a continuidade na Comunidade', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque teve acesso ao Desafio do Primeiro Jogo.',
    }),
  },
  // Desafio do Primeiro Jogo para ADULTOS (21/10/2026): a mesma régua do Kids, com as MESMAS
  // variáveis de cada equivalente (contrato com o funil e o members; não renomear sem mudar os
  // chamadores), falando com a própria pessoa. O funil envia `challenge-access-approved-adult`
  // nos dois canais (sem `orientacao`: a orientação está no texto); o members envia os demais por
  // e-mail. Light Copy: sem "!", travessão, pergunta de gancho ou emoji.
  {
    key: 'challenge-access-approved-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: acesso aprovado (e-mail)',
    subject: '{{nome}}, o seu primeiro jogo pode começar',
    variables: ['nome', 'link', 'expira_em', 'acao'],
    body: emailLayout({
      preheader: 'O acesso está liberado até {{expira_em}}.',
      title: 'O seu primeiro jogo pode começar',
      content: [
        p(
          'Olá, {{nome}}. O pagamento foi aprovado e o <strong>Desafio do Primeiro Jogo</strong> está liberado na sua conta. Você vai montar A Chave do Farol com blocos, em três fases, e publicar o jogo no Mural adulto.',
        ),
        p(
          'O curso e o Mural completo ficam disponíveis até <strong>{{expira_em}}</strong>. Depois, o Mural continua aberto para ver e jogar. Não há renovação automática.',
        ),
        ctaButton('{{acao}}', '{{link}}'),
        divider,
        small(
          'Abra a primeira aula num computador com mouse e teclado. Primeiro você joga a versão pronta e vê aonde vai chegar. Depois monta as regras, uma fase de cada vez, no seu ritmo dentro do prazo.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque comprou o Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-access-approved-adult',
    channel: 'whatsapp' as const,
    name: 'Desafio adulto: acesso aprovado (WhatsApp)',
    variables: ['nome', 'link', 'expira_em', 'acao'],
    body: [
      'Olá, {{nome}}.',
      '',
      'O pagamento foi aprovado e o *Desafio do Primeiro Jogo* está liberado na sua conta. Você vai montar A Chave do Farol com blocos, em três fases.',
      'Curso e Mural completo até *{{expira_em}}*. Depois, o Mural continua aberto para ver e jogar. Sem renovação automática.',
      '',
      '{{acao}}:',
      '{{link}}',
      '',
      'Abra a primeira aula num computador com mouse e teclado. Primeiro você joga a versão pronta; depois monta as regras, uma fase de cada vez.',
    ].join('\n'),
  },
  {
    key: 'challenge-not-activated-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: conta ainda não ativada (e-mail)',
    subject: '{{nome}}, o seu Desafio já está liberado',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'O seu acesso já está contando. Entre com um código no e-mail.',
      title: 'O seu Desafio está esperando por você',
      content: [
        p('Olá, {{nome}}. O acesso já foi liberado, mas a sua conta ainda não foi aberta.'),
        p(
          'O prazo de acesso começou na aprovação do pagamento, então vale entrar agora. A senha é opcional. Use o botão abaixo, toque em <strong>Com código por e-mail</strong>, informe o e-mail da compra e digite o código de 6 números que chega para você.',
        ),
        ctaButton('Entrar com o código do e-mail', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque comprou o Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-not-started-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: primeira aula ainda não aberta (e-mail)',
    subject: '{{nome}}, a primeira aula do Desafio está esperando por você',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'A conta está pronta. Comece jogando a versão pronta da Chave do Farol.',
      title: 'Hoje pode ser o começo do seu primeiro jogo',
      content: [
        p('Olá, {{nome}}. A conta está pronta, mas a primeira aula ainda não foi aberta.'),
        p(
          'Num computador com mouse e teclado, abra o curso e jogue a versão pronta da Chave do Farol. Depois vêm as três fases de montagem. Você pode pausar e continuar dentro do prazo, sem fazer tudo no mesmo dia.',
        ),
        ctaButton('Abrir a primeira aula', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem acesso ativo ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-day-one-complete-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: primeira fase concluída (e-mail)',
    subject: 'A primeira fase do seu jogo está concluída',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Continue do ponto em que parou, uma fase de cada vez.',
      title: 'Primeira fase concluída',
      content: [
        p('Olá, {{nome}}. A primeira fase do Desafio aparece como concluída na sua conta.'),
        p('Quando quiser, retome do mesmo ponto. Uma fase de cada vez basta.'),
        ctaButton('Continuar o Desafio', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque há progresso no Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-expiry-7d-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: faltam 7 dias (e-mail)',
    subject: 'Falta uma semana para o seu acesso ao Desafio terminar',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader: 'O acesso vai até {{data}}. Continue de onde parou.',
      title: 'Ainda dá tempo de avançar com calma',
      content: [
        p(
          'Olá, {{nome}}. O seu acesso ao Desafio do Primeiro Jogo termina em <strong>{{data}}</strong>.',
        ),
        p(
          'Falta uma semana. Em <strong>Seu progresso</strong>, você vê em que fase parou e segue para a próxima, sem recomeçar.',
        ),
        ctaButton('Ver o meu progresso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque tem acesso temporário ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-expiry-3d-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: faltam 3 dias (e-mail)',
    subject: 'Últimos 3 dias do seu acesso ao Desafio do Primeiro Jogo',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader: 'O acesso termina em {{data}}. Conclua o próximo passo possível.',
      title: 'Últimos dias para continuar o projeto',
      content: [
        p('Olá, {{nome}}. O seu acesso ao Desafio termina em <strong>{{data}}</strong>.'),
        p(
          'Se o jogo ainda não ficou pronto, retome agora e avance até a próxima fase possível. O projeto e o progresso continuam guardados na sua conta.',
        ),
        ctaButton('Continuar o Desafio', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque tem acesso temporário ao Desafio do Primeiro Jogo.',
    }),
  },
  {
    key: 'challenge-completed-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: concluído (e-mail)',
    subject: 'Você concluiu o Desafio do Primeiro Jogo',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'O seu jogo está pronto. Veja o caminho que vem depois.',
      title: 'O seu primeiro jogo está pronto',
      content: [
        p(
          'Olá, {{nome}}. O Desafio do Primeiro Jogo aparece como concluído na sua conta. Se o jogo já está publicado no Mural, mande o link para alguém jogar. Se ainda não publicou e o acesso está ativo, a aula de publicação mostra como fazer.',
        ),
        p(
          'Se quiser continuar, a Comunidade dos Criadores reúne os próximos cursos, o Estúdio e o Mural na mesma conta. É uma contratação separada e opcional, e a conclusão do curso não encerra antes do prazo o acesso que você já comprou.',
        ),
        ctaButton('Ver o caminho depois do primeiro jogo', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque concluiu o Desafio do Primeiro Jogo na sua conta.',
    }),
  },
  {
    key: 'challenge-expired-adult',
    channel: 'email' as const,
    name: 'Desafio adulto: acesso encerrado (e-mail)',
    subject: 'O seu acesso ao Desafio terminou, {{nome}}',
    variables: ['nome', 'data', 'link'],
    body: emailLayout({
      preheader: 'Os projetos e o progresso continuam guardados na sua conta.',
      title: 'O período do Desafio terminou',
      content: [
        p(
          'Olá, {{nome}}. O seu acesso ao Desafio do Primeiro Jogo terminou em <strong>{{data}}</strong>.',
        ),
        p(
          'O Mural adulto continua aberto para ver e jogar, sem novas publicações, comentários ou reações. O link do jogo que você publicou continua funcionando enquanto a publicação estiver no ar. Os projetos e o progresso ficam guardados na sua conta.',
        ),
        p(
          'Continuar como visitante não gera cobrança. Para retomar o curso e seguir com os próximos, veja os planos da Comunidade dos Criadores.',
        ),
        ctaButton('Ver como continuar na Comunidade', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque teve acesso ao Desafio do Primeiro Jogo.',
    }),
  },
  // Fim do acesso (20/10/2026), enviados pelo MEMBERS (consumer HMAC `members`, job do ciclo
  // de vencimentos, `send-access-ended-messages`). CONTRATO de variáveis com o members: NÃO
  // renomear sem mudar o chamador. `data` chega formatada (dd/mm/aaaa, calendário de São
  // Paulo); `link` já vem com as UTMs. Presente com prazo (resgate `scholarship:`, um curso e às
  // vezes o Mural por tempo limitado, NÃO a assinatura da Comunidade): dois dias antes e no dia
  // em que termina. Desde 15/11/2026 (presente por oferta) também `curso` (título do curso) e
  // `mural` (frase pronta, vazia quando o presente não incluía o Mural). Assinatura da Comunidade: no dia em que o acesso venceu,
  // Kids e adulta separadas. Light Copy: sem "!", sem travessão, sem pergunta de gancho.
  {
    key: 'gift-expiry-2d',
    channel: 'email' as const,
    name: 'Presente do curso: faltam 2 dias (e-mail)',
    subject: '{{nome}}, o presente do curso termina em {{data}}',
    variables: ['nome', 'curso', 'mural', 'data', 'link'],
    body: emailLayout({
      preheader: 'O perfil, os projetos e os jogos publicados continuam guardados na conta.',
      title: 'O presente do curso termina em {{data}}',
      content: [
        p(
          'Olá, {{nome}}. O acesso de presente ao curso <strong>{{curso}}</strong> termina em <strong>{{data}}</strong>.',
        ),
        p('{{mural}}'),
        p(
          'O perfil, os projetos e os jogos publicados continuam guardados na conta. Para seguir com os próximos cursos no mesmo perfil, use o mesmo e-mail na assinatura.',
        ),
        ctaButton('Ver como continuar', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque recebeu um presente na sua conta.',
    }),
  },
  {
    key: 'gift-expired',
    channel: 'email' as const,
    name: 'Presente do curso: terminou (e-mail)',
    subject: 'O presente do curso terminou, {{nome}}',
    variables: ['nome', 'curso', 'mural', 'link'],
    body: emailLayout({
      preheader: 'O perfil, os projetos e os jogos publicados no Mural continuam na conta.',
      title: 'O presente do curso terminou',
      content: [
        p(
          'Olá, {{nome}}. O presente do curso <strong>{{curso}}</strong> terminou. O que foi feito continua na conta: o perfil da criança, os projetos e os jogos publicados no Mural.',
        ),
        p('{{mural}}'),
        p(
          'Com a assinatura, a criança segue de onde parou, faz os próximos cursos e cria jogos cada vez maiores.',
        ),
        ctaButton('Ver como continuar', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque recebeu um presente na sua conta.',
    }),
  },
  // Bolsas próprias do Sistema Zero (P1-09), enviadas pelo MEMBERS (ciclo das bolsas). O members
  // manda o programa, o fim do período em São Paulo, a frase de renovação pronta e o link da Conta.
  // Nunca levam o motivo ou a justificativa da equipe. Bolsa não é cobrança nem presente.
  {
    key: 'scholarship-awarded',
    channel: 'email' as const,
    name: 'Bolsa do Sistema Zero: concedida (e-mail)',
    subject: '{{nome}}, a bolsa do Sistema Zero foi liberada',
    variables: ['nome', 'programa', 'fim', 'renovacao', 'link'],
    body: emailLayout({
      preheader: 'A bolsa não gera cobrança e os detalhes ficam na sua Conta.',
      title: 'A bolsa foi liberada',
      content: [
        p(
          'Olá, {{nome}}. A equipe do Sistema Zero concedeu a bolsa <strong>{{programa}}</strong> para a sua família. Ela vale até <strong>{{fim}}</strong> e não gera nenhuma cobrança.',
        ),
        p('{{renovacao}}'),
        ctaButton('Ver a bolsa', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua família recebeu uma bolsa do Sistema Zero.',
    }),
  },
  {
    key: 'scholarship-expiring',
    channel: 'email' as const,
    name: 'Bolsa do Sistema Zero: termina em 7 dias (e-mail)',
    subject: '{{nome}}, a bolsa termina em {{fim}}',
    variables: ['nome', 'programa', 'fim', 'renovacao', 'link'],
    body: emailLayout({
      preheader: 'Os projetos continuam com a criança depois do fim.',
      title: 'A bolsa termina em {{fim}}',
      content: [
        p('A bolsa <strong>{{programa}}</strong> termina em <strong>{{fim}}</strong>.'),
        p('{{renovacao}}'),
        p(
          'Depois do fim, os projetos continuam com a criança e as outras compras da família seguem valendo.',
        ),
        ctaButton('Ver a bolsa', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua família recebeu uma bolsa do Sistema Zero.',
    }),
  },
  {
    key: 'scholarship-renewed',
    channel: 'email' as const,
    name: 'Bolsa do Sistema Zero: renovada (e-mail)',
    subject: '{{nome}}, a bolsa foi renovada',
    variables: ['nome', 'programa', 'fim', 'renovacao', 'link'],
    body: emailLayout({
      preheader: 'O novo período também não gera cobrança.',
      title: 'A bolsa foi renovada',
      content: [
        p(
          'Olá, {{nome}}. A equipe renovou a bolsa <strong>{{programa}}</strong>. O novo período vai até <strong>{{fim}}</strong>, sem cobrança.',
        ),
        p('{{renovacao}}'),
        ctaButton('Ver a bolsa', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua família recebeu uma bolsa do Sistema Zero.',
    }),
  },
  {
    key: 'scholarship-ended',
    channel: 'email' as const,
    name: 'Bolsa do Sistema Zero: terminou (e-mail)',
    subject: 'A bolsa {{programa}} terminou',
    variables: ['nome', 'programa', 'fim', 'renovacao', 'link'],
    body: emailLayout({
      preheader: 'Os projetos continuam com a criança.',
      title: 'A bolsa terminou',
      content: [
        p(
          'Olá, {{nome}}. A bolsa <strong>{{programa}}</strong> terminou. Os projetos continuam com a criança: ela pode concluir o que começou por 30 dias e exportar por 90.',
        ),
        p('As outras compras da família seguem valendo.'),
        ctaButton('Ver a Conta', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua família recebeu uma bolsa do Sistema Zero.',
    }),
  },
  // Fim do presente ADULTO (20/10/2026), enviados pelo MEMBERS no mesmo ciclo do Kids, com as
  // MESMAS variáveis de `gift-expiry-2d` e `gift-expired` (contrato: não renomear sem mudar o
  // chamador). O `link` é o da continuidade adulta, com as UTMs. Copy do Canvas aprovado
  // ("Presente Kids e adulto", quadro E-mails). O Canvas prevê um segundo botão para Cursos no
  // e-mail de 2 dias; sem variável para o app adulto, o e-mail leva só o `link` recebido.
  {
    key: 'gift-expiry-2d-adult',
    channel: 'email' as const,
    name: 'Presente adulto: faltam 2 dias (e-mail)',
    subject: '{{nome}}, o seu presente termina em {{data}}',
    variables: ['nome', 'curso', 'mural', 'data', 'link'],
    body: emailLayout({
      preheader: 'Os seus projetos continuam guardados na conta depois do fim.',
      title: 'O seu presente termina em {{data}}',
      content: [
        p(
          'O acesso de presente ao curso <strong>{{curso}}</strong> termina em <strong>{{data}}</strong>.',
        ),
        p('{{mural}}'),
        p(
          'Se ainda falta uma parte, estes dois dias servem para terminar. Depois do fim, os seus projetos continuam guardados na conta. Para seguir com os próximos cursos, a assinatura usa este mesmo e-mail.',
        ),
        ctaButton('Ver como continuar na Comunidade', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque recebeu um presente na sua conta.',
    }),
  },
  {
    key: 'gift-expired-adult',
    channel: 'email' as const,
    name: 'Presente adulto: terminou (e-mail)',
    subject: 'O seu presente terminou, {{nome}}',
    variables: ['nome', 'curso', 'mural', 'link'],
    body: emailLayout({
      preheader: 'Os projetos e o progresso no curso continuam na sua conta.',
      title: 'O seu presente terminou',
      content: [
        p(
          'O presente do curso <strong>{{curso}}</strong> terminou. O que você fez continua na conta: os projetos e o progresso no curso.',
        ),
        p('{{mural}}'),
        p(
          'Com a assinatura da Comunidade dos Criadores, você segue de onde parou, com os próximos cursos, o Estúdio e o Mural. Cada curso ensina uma parte nova, e os seus jogos ficam maiores, até o jogo com a sua ideia. São 7 etapas, e cada uma libera blocos ou ferramentas novas no Estúdio.',
        ),
        ctaButton('Ver como continuar', '{{link}}'),
        small('7 dias de garantia na assinatura. Cancele quando quiser.'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque recebeu um presente na sua conta.',
    }),
  },
  // Dias de SURPRESA (25/11/2026): a oferta divulga menos dias que o prazo real; no fim do prazo
  // divulgado o MEMBERS avisa os dias a mais. Serve ao presente e à compra de prazo fixo (o texto
  // fala do acesso ao curso, não do presente). CONTRATO: `nome`+`curso`+`dias` ("8 dias")+`data`
  // (fim real, dd/mm/aaaa)+`link` (Kids: entrada do responsável; adulto: `/cursos`).
  {
    key: 'gift-bonus-days',
    channel: 'email' as const,
    name: 'Dias de surpresa no curso (e-mail)',
    subject: '{{nome}}, você ganhou mais {{dias}} no curso',
    variables: ['nome', 'curso', 'dias', 'data', 'link'],
    body: emailLayout({
      preheader: 'Uma surpresa para a criança terminar o curso com calma.',
      title: 'Você ganhou mais {{dias}} para terminar',
      content: [
        p(
          'Olá, {{nome}}. Uma surpresa: o acesso ao curso <strong>{{curso}}</strong> ganhou mais <strong>{{dias}}</strong>. Agora ele vai até <strong>{{data}}</strong>.',
        ),
        p(
          'Se o jogo ficou pela metade, a criança continua de onde parou, com as aulas e o projeto guardados no perfil dela.',
        ),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'gift-bonus-days-adult',
    channel: 'email' as const,
    name: 'Dias de surpresa no curso, adulto (e-mail)',
    subject: '{{nome}}, você ganhou mais {{dias}} no curso',
    variables: ['nome', 'curso', 'dias', 'data', 'link'],
    body: emailLayout({
      preheader: 'Uma surpresa para você terminar o curso com calma.',
      title: 'Você ganhou mais {{dias}} para terminar',
      content: [
        p(
          'Oi, {{nome}}. Uma surpresa: o seu acesso ao curso <strong>{{curso}}</strong> ganhou mais <strong>{{dias}}</strong>. Agora ele vai até <strong>{{data}}</strong>.',
        ),
        p(
          'Se o seu jogo ficou pela metade, você continua de onde parou. Os seus projetos estão guardados na conta.',
        ),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  // Lembretes do curso (25/11/2026), enviados pelo MEMBERS para o curso comprado ou recebido de
  // presente (fora o Desafio, que tem os seus): não começou (2 dias depois do acesso), parou (7 dias
  // sem atividade) e concluiu (apresenta a Comunidade). Kids vai ao responsável (vale também para o
  // guia dos pais, que o próprio responsável assiste); `-adult` vai à própria pessoa. CONTRATO:
  // `nome`+`curso`+`link` (onde continuar: Kids `<app>/login/responsavel` ou `<app>/pais/cursos/
  // <slug>`; adulto `<app>/cursos`) e, na conclusão, `comunidade` (continuidade com UTMs).
  {
    key: 'course-not-started',
    channel: 'email' as const,
    name: 'Lembrete: curso ainda não começou (e-mail)',
    subject: '{{nome}}, o curso {{curso}} está esperando',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'O curso já está liberado na conta. Comece pela primeira aula.',
      title: 'O curso {{curso}} está esperando',
      content: [
        p(
          'Olá, {{nome}}. O curso <strong>{{curso}}</strong> está liberado na conta e ainda não começou.',
        ),
        p(
          'Comece pela primeira aula. O progresso fica guardado, e dá para continuar de onde parou em outro dia.',
        ),
        ctaButton('Começar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'course-not-started-adult',
    channel: 'email' as const,
    name: 'Lembrete: curso ainda não começou, adulto (e-mail)',
    subject: '{{nome}}, o seu curso {{curso}} está esperando',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'O curso já está liberado na sua conta. Comece pela primeira aula.',
      title: 'O seu curso {{curso}} está esperando',
      content: [
        p(
          'Oi, {{nome}}. O seu curso <strong>{{curso}}</strong> está liberado e ainda não começou.',
        ),
        p(
          'Comece pela primeira aula. O seu progresso fica guardado na conta, e você continua de onde parou quando quiser.',
        ),
        ctaButton('Começar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'course-stalled',
    channel: 'email' as const,
    name: 'Lembrete: curso parado há uma semana (e-mail)',
    subject: '{{nome}}, o curso {{curso}} continua de onde parou',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'O que já foi feito continua guardado na conta.',
      title: 'O curso {{curso}} continua de onde parou',
      content: [
        p(
          'Olá, {{nome}}. Faz uma semana que ninguém abre o curso <strong>{{curso}}</strong>. O que já foi feito continua guardado, e a próxima aula começa de onde parou.',
        ),
        p('Um pouco por vez já ajuda: uma aula hoje mantém o projeto andando.'),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'course-stalled-adult',
    channel: 'email' as const,
    name: 'Lembrete: curso parado há uma semana, adulto (e-mail)',
    subject: '{{nome}}, o seu curso {{curso}} continua de onde parou',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'O que você já fez continua guardado na sua conta.',
      title: 'O seu curso {{curso}} continua de onde parou',
      content: [
        p(
          'Oi, {{nome}}. Faz uma semana que você não abre o curso <strong>{{curso}}</strong>. O que você já fez continua guardado, e a próxima aula começa de onde parou.',
        ),
        p('Um pouco por vez já ajuda: uma aula hoje mantém o seu projeto andando.'),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'course-completed',
    channel: 'email' as const,
    name: 'Curso concluído, com a Comunidade (e-mail)',
    subject: '{{nome}}, o curso {{curso}} foi concluído',
    variables: ['nome', 'curso', 'link', 'comunidade'],
    body: emailLayout({
      preheader: 'Parabéns pelo caminho até aqui. O que foi criado continua na conta.',
      title: 'Curso concluído',
      content: [
        p(
          'Olá, {{nome}}. O curso <strong>{{curso}}</strong> foi concluído. Parabéns pelo caminho até aqui.',
        ),
        p(
          'O que foi criado continua guardado na conta, e dá para rever as aulas pelo <a href="{{link}}">acesso de sempre</a>.',
        ),
        p(
          'Para a criança continuar criando jogos, a Comunidade dos Criadores reúne os próximos cursos, o Estúdio e o Mural, para crianças de 5 a 17 anos.',
        ),
        ctaButton('Conhecer a Comunidade', '{{comunidade}}'),
        fallbackLink('{{comunidade}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  {
    key: 'course-completed-adult',
    channel: 'email' as const,
    name: 'Curso concluído, com a Comunidade adulta (e-mail)',
    subject: '{{nome}}, você concluiu o curso {{curso}}',
    variables: ['nome', 'curso', 'link', 'comunidade'],
    body: emailLayout({
      preheader: 'Parabéns pelo caminho até aqui. O que você criou continua na sua conta.',
      title: 'Curso concluído',
      content: [
        p(
          'Oi, {{nome}}. Você concluiu o curso <strong>{{curso}}</strong>. Parabéns pelo caminho até aqui.',
        ),
        p(
          'O que você criou continua guardado na sua conta, e dá para rever as aulas pelo <a href="{{link}}">acesso de sempre</a>.',
        ),
        p(
          'Para continuar criando, a Comunidade dos Criadores reúne os próximos cursos, o Estúdio e o Mural para quem quer criar os próprios jogos.',
        ),
        ctaButton('Conhecer a Comunidade', '{{comunidade}}'),
        fallbackLink('{{comunidade}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso liberado na sua conta.',
    }),
  },
  // Lembretes dos cursos PARA PAIS (25/11/2026): quem assiste é o próprio responsável, na área
  // dos pais. Cada curso para pais tem os seus três e-mails, escritos para o conteúdo dele
  // (`-vilao-em-aliado` é o guia); curso novo sem os próprios usa os neutros `-pais`, que nunca
  // falam da criança criando. Mesmas variáveis dos lembretes do curso.
  {
    key: 'course-not-started-vilao-em-aliado',
    channel: 'email' as const,
    name: 'Guia dos pais: ainda não começou (e-mail)',
    subject: '{{nome}}, a primeira aula do guia já está no Sistema Zero Família',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'As aulas são curtas e dá para assistir no celular ou no computador.',
      title: 'A primeira aula do guia',
      content: [
        p(
          'Olá, {{nome}}. O guia <strong>Transformando o vilão em aliado</strong> está liberado na sua conta, em Aprender.',
        ),
        p(
          'Na primeira aula, a Helena mostra como a tela que hoje vira briga em casa pode ajudar o seu filho a planejar, seguir um passo a passo e lidar com o erro. As aulas são curtas, e dá para assistir no celular ou no computador.',
        ),
        ctaButton('Assistir à primeira aula', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-stalled-vilao-em-aliado',
    channel: 'email' as const,
    name: 'Guia dos pais: parou no meio (e-mail)',
    subject: '{{nome}}, o guia continua de onde você parou',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'As aulas são curtas, e a apostila ajuda a lembrar o que você já viu.',
      title: 'O guia continua de onde você parou',
      content: [
        p(
          'Olá, {{nome}}. Você começou o guia <strong>Transformando o vilão em aliado</strong>, e ele continua no Sistema Zero Família, de onde você parou.',
        ),
        p(
          'Cada aula traz uma ideia para levar para a rotina com o seu filho. As aulas são curtas, e a apostila ajuda a lembrar o que você já viu.',
        ),
        ctaButton('Continuar o guia', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-completed-vilao-em-aliado',
    channel: 'email' as const,
    name: 'Guia dos pais: concluído (e-mail)',
    subject: '{{nome}}, você concluiu o guia Transformando o vilão em aliado',
    variables: ['nome', 'link', 'comunidade'],
    body: emailLayout({
      preheader: 'Parabéns por ter chegado até o fim do guia.',
      title: 'Guia concluído',
      content: [
        p(
          'Olá, {{nome}}. Você concluiu o guia <strong>Transformando o vilão em aliado</strong>. Parabéns por ter chegado até o fim.',
        ),
        p(
          'As aulas e a apostila continuam no Sistema Zero Família para você rever, e o certificado fica na última aula.',
        ),
        ctaButton('Abrir o guia', '{{link}}'),
        p(
          'Para ver na prática o que o guia mostra, a Comunidade dos Criadores é onde o seu filho cria jogos com orientação, de 5 a 17 anos. Ele planeja, testa, erra e ajusta, com os cursos, o Estúdio e o Mural.',
        ),
        ctaButton('Conhecer a Comunidade', '{{comunidade}}'),
        fallbackLink('{{comunidade}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  // Curso para pais da Vivianne ("Como ajudar seu filho autista a lidar com frustrações e evitar
  // crises", 25/11/2026): os três e-mails falam do conteúdo dele, sem prometer o fim das crises.
  {
    key: 'course-not-started-autismo-frustracoes',
    channel: 'email' as const,
    name: 'Curso da Vivianne: ainda não começou (e-mail)',
    subject: '{{nome}}, a primeira aula com a Vivianne já está no Sistema Zero Família',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'São 5 aulas curtas, para assistir no celular ou no computador.',
      title: 'A primeira aula do curso',
      content: [
        p(
          'Olá, {{nome}}. O curso <strong>Como ajudar seu filho autista a lidar com frustrações e evitar crises</strong> está liberado na sua conta, em Aprender.',
        ),
        p(
          'Na primeira aula, a psicóloga Vivianne Lima parte de uma cena conhecida, a hora de parar uma brincadeira, para mostrar o que a crise pode estar dizendo. As aulas são curtas, e dá para assistir no celular ou no computador.',
        ),
        ctaButton('Assistir à primeira aula', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-stalled-autismo-frustracoes',
    channel: 'email' as const,
    name: 'Curso da Vivianne: parou no meio (e-mail)',
    subject: '{{nome}}, o curso da Vivianne continua de onde você parou',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'As aulas são curtas, e a apostila ajuda a lembrar o que você já viu.',
      title: 'O curso continua de onde você parou',
      content: [
        p(
          'Olá, {{nome}}. Você começou o curso <strong>Como ajudar seu filho autista a lidar com frustrações e evitar crises</strong>, e ele continua no Sistema Zero Família, de onde você parou.',
        ),
        p(
          'As próximas aulas seguem o caminho de antes, durante e depois de uma crise, com exemplos do dia a dia. A apostila ajuda a lembrar o que você já viu.',
        ),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-completed-autismo-frustracoes',
    channel: 'email' as const,
    name: 'Curso da Vivianne: concluído (e-mail)',
    subject: '{{nome}}, você concluiu o curso com a Vivianne',
    variables: ['nome', 'link', 'comunidade'],
    body: emailLayout({
      preheader: 'Parabéns por ter chegado até o fim do curso.',
      title: 'Curso concluído',
      content: [
        p(
          'Olá, {{nome}}. Você concluiu o curso <strong>Como ajudar seu filho autista a lidar com frustrações e evitar crises</strong>. Parabéns por ter chegado até o fim.',
        ),
        p(
          'As aulas e a apostila continuam no Sistema Zero Família para você rever quando precisar, e o certificado fica na última aula.',
        ),
        ctaButton('Abrir o curso', '{{link}}'),
        p(
          'Na Comunidade dos Criadores, o seu filho cria jogos com orientação, de 5 a 17 anos, e a assinatura inclui os cursos para pais. Ele planeja, testa, erra e ajusta, com os cursos, o Estúdio e o Mural.',
        ),
        ctaButton('Conhecer a Comunidade', '{{comunidade}}'),
        fallbackLink('{{comunidade}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-not-started-pais',
    channel: 'email' as const,
    name: 'Curso para pais: ainda não começou (e-mail)',
    subject: '{{nome}}, o curso {{curso}} está no Sistema Zero Família',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'As aulas ficam no Sistema Zero Família, para você assistir no seu ritmo.',
      title: 'O curso está no Sistema Zero Família',
      content: [
        p(
          'Olá, {{nome}}. O curso <strong>{{curso}}</strong> está liberado na sua conta, em Aprender.',
        ),
        p(
          'As aulas ficam no Sistema Zero Família, e você assiste no seu ritmo, no celular ou no computador.',
        ),
        ctaButton('Assistir à primeira aula', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-stalled-pais',
    channel: 'email' as const,
    name: 'Curso para pais: parou no meio (e-mail)',
    subject: '{{nome}}, o curso {{curso}} continua de onde você parou',
    variables: ['nome', 'curso', 'link'],
    body: emailLayout({
      preheader: 'As aulas continuam no Sistema Zero Família.',
      title: 'O curso continua de onde você parou',
      content: [
        p(
          'Olá, {{nome}}. Você começou o curso <strong>{{curso}}</strong>, e ele continua no Sistema Zero Família, de onde você parou.',
        ),
        ctaButton('Continuar o curso', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'course-completed-pais',
    channel: 'email' as const,
    name: 'Curso para pais: concluído (e-mail)',
    subject: '{{nome}}, você concluiu o curso {{curso}}',
    variables: ['nome', 'curso', 'link', 'comunidade'],
    body: emailLayout({
      preheader: 'Parabéns por ter chegado até o fim do curso.',
      title: 'Curso concluído',
      content: [
        p(
          'Olá, {{nome}}. Você concluiu o curso <strong>{{curso}}</strong>. Parabéns por ter chegado até o fim.',
        ),
        p('As aulas continuam no Sistema Zero Família para você rever.'),
        ctaButton('Abrir o curso', '{{link}}'),
        p(
          'Para o seu filho criar jogos com orientação, a Comunidade dos Criadores reúne cursos, o Estúdio e o Mural, para crianças de 5 a 17 anos.',
        ),
        ctaButton('Conhecer a Comunidade', '{{comunidade}}'),
        fallbackLink('{{comunidade}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um curso para pais liberado na sua conta.',
    }),
  },
  {
    key: 'subscription-ended-kids',
    channel: 'email' as const,
    name: 'Assinatura Kids encerrada (e-mail)',
    subject: 'A assinatura da Comunidade terminou, {{nome}}',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'O perfil, a Jornada, os projetos e os jogos publicados continuam na conta.',
      title: 'A assinatura da Comunidade terminou',
      content: [
        p(
          'Olá, {{nome}}. O perfil, o posto da Jornada, os projetos guardados, os certificados e os jogos publicados continuam na conta.',
        ),
        p(
          'Quando quiser voltar, a assinatura nova começa no dia em que o pagamento é aprovado e a criança segue de onde parou.',
        ),
        ctaButton('Ver como voltar', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a assinatura da Comunidade dos Criadores terminou na sua conta.',
    }),
  },
  {
    key: 'subscription-ended-adult',
    channel: 'email' as const,
    name: 'Assinatura adulta encerrada (e-mail)',
    subject: 'A sua assinatura da Comunidade terminou, {{nome}}',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Os projetos, os certificados e o progresso continuam na sua conta.',
      title: 'A sua assinatura da Comunidade terminou',
      content: [
        p(
          'Olá, {{nome}}. Os projetos em Meus Jogos, os jogos publicados no Mural, os certificados e o progresso nos cursos continuam na sua conta. A etapa que você alcançou e os blocos que liberou também ficam.',
        ),
        p(
          'Quando quiser voltar, a assinatura nova começa no dia em que o pagamento é aprovado e você segue de onde parou.',
        ),
        ctaButton('Ver como voltar', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua assinatura da Comunidade dos Criadores terminou.',
    }),
  },
  // Troca de plano pronta (29/11/2026, Famílias e Escolas, lote 15), enviada pelo FUNIL (consumer
  // `funnel`) na manhã do dia em que o período pago termina e de novo 2 dias depois, para o pedido
  // guardado na tela Planos. E-mail só. CONTRATO com o funil (`plan-change-cycle`): `nome`,
  // `plano` (o nome do plano novo), `data` (o fim do período pago, por extenso) e `link` (a tela
  // Planos do Kids, pelo login do responsável). Copy da seção 9.5 do contrato do lote 15.
  {
    key: 'plan-change-ready',
    channel: 'email' as const,
    name: 'Troca de plano pronta (e-mail)',
    subject: 'Sua troca de plano está pronta, {{nome}}',
    variables: ['nome', 'plano', 'data', 'link'],
    body: emailLayout({
      preheader: 'Seu plano foi pago até {{data}}. Assine o {{plano}} para continuar.',
      title: 'Sua troca está pronta',
      content: [
        p(
          'Olá, {{nome}}. Hoje termina o período pago do seu plano, como você pediu. Para continuar com o {{plano}}, assine pelo link.',
        ),
        p('Você digita o cartão de novo. Nos planos pagos no Pix, você gera o código na hora.'),
        ctaButton('Assinar o {{plano}}', '{{link}}'),
        divider,
        small('Se você já assinou, pode ignorar este e-mail.'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque pediu uma troca de plano na sua conta.',
    }),
  },
  // Fim do plano pelo código (29/11/2026, Famílias e Escolas, lote 15), enviado pelo MEMBERS
  // (consumer `members`, `SendAccessEndedMessagesService`) quando a mensal pelo código encerra ou
  // quando os 6 meses vencem sem renovação. E-mail só. CONTRATO com o members: `nome` e `link` (a
  // tela Planos do Kids, pelo login do responsável). Copy da seção 9.5 do contrato do lote 15.
  {
    key: 'code-plan-ended',
    channel: 'email' as const,
    name: 'Plano pelo código encerrado (e-mail)',
    subject: 'O plano pelo código terminou, {{nome}}',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'O perfil, a Jornada, os projetos e os jogos publicados continuam na conta.',
      title: 'O plano pelo código terminou',
      content: [
        p(
          'Olá, {{nome}}. O perfil, o posto da Jornada, os projetos e os jogos publicados continuam na conta.',
        ),
        p(
          'Para voltar, assine de novo em Conta, na tela Planos: com a inscrição numa escola ou instituição, pelo preço do código; sem ela, pelo plano completo.',
        ),
        ctaButton('Ver os planos', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque o plano pelo código terminou na sua conta.',
    }),
  },
  // Perfil Kids que fez 18 anos (20/10/2026), enviado pelo AUTH ao responsável. E-mail só.
  // CONTRATO: `nome` (primeiro nome do responsável), `nome_perfil` e `link` (área adulta).
  {
    key: 'profile-turned-18',
    channel: 'email' as const,
    name: 'Perfil Kids fez 18 anos (e-mail)',
    subject: '{{nome_perfil}} fez 18 anos',
    variables: ['nome', 'nome_perfil', 'link'],
    body: emailLayout({
      preheader:
        'O perfil Kids continua com a sua assinatura, e agora existe também a área adulta.',
      title: '{{nome_perfil}} fez 18 anos',
      content: [
        p(
          'Olá, {{nome}}. {{nome_perfil}} fez 18 anos e pode continuar no Kids até os 24 anos completos. Aos 25, o acesso existente e os trabalhos continuam disponíveis; a plataforma apresenta a opção de conhecer a experiência adulta.',
        ),
        p(
          'Agora {{nome_perfil}} também pode ter uma conta própria na área adulta. Ela começa nova, usa o mesmo Estúdio, e os projetos continuam no perfil Kids.',
        ),
        ctaButton('Conhecer a área adulta', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque é responsável por um perfil Kids na sua conta.',
    }),
  },
  // Convite do SEGUNDO ADULTO para a família (proposta Família, 04/12/2026), enviado pelo AUTH.
  // E-mail só. CONTRATO: `quem_convida` (apelido de quem convidou ou o primeiro nome),
  // `validade` (dd/mm/aaaa) e `link` (app Família, com o segredo no fragmento).
  {
    key: 'family-adult-invitation',
    channel: 'email' as const,
    name: 'Convite para participar da família (e-mail)',
    subject: '{{quem_convida}} convidou você para a família no Sistema Zero',
    variables: ['quem_convida', 'validade', 'link'],
    body: emailLayout({
      preheader: 'Aceite o convite para participar da família como responsável.',
      title: 'Você recebeu um convite',
      content: [
        p(
          '{{quem_convida}} convidou você para participar da família no Sistema Zero como responsável familiar.',
        ),
        p(
          'Entre com este e-mail para aceitar. Se você já tem conta, ela é usada; nada é duplicado. O acompanhamento de cada criança é confirmado depois do aceite.',
        ),
        ctaButton('Ver o convite', '{{link}}'),
        fallbackLink('{{link}}'),
        p('O convite vale até {{validade}}.'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque alguém informou este endereço num convite. Se não reconhece o convite, ignore esta mensagem.',
    }),
  },
  // Lembrete de RENOVAÇÃO do plano anual à vista (assinaturas, 07/2026) — enviado
  // pelo MEMBERS (consumer HMAC `members` via gateway) ~7 dias antes da validade
  // da matrícula vencer. CONTRATO de variáveis com o members
  // (send-renewal-reminders): NÃO renomear sem mudar o chamador. `data` chega
  // formatada (dd/mm/aaaa); `link` = /renovar?oferta=<slug> no funil.
  {
    key: 'renewal-reminder',
    channel: 'email' as const,
    name: 'Lembrete de renovação (e-mail)',
    subject: 'Seu acesso a {{produto}} vence em breve, {{nome}}',
    variables: ['nome', 'produto', 'data', 'link'],
    body: emailLayout({
      preheader: 'Renove agora e continue com acesso sem interrupção.',
      title: 'Hora de renovar, {{nome}} ⏰',
      content: [
        p(
          'Seu acesso a <strong>{{produto}}</strong> vale até <strong>{{data}}</strong>. Depois dessa data, a plataforma fica indisponível até a renovação.',
        ),
        p('Para continuar sem interrupção, renove agora — leva menos de dois minutos.'),
        ctaButton('Renovar meu acesso', '{{link}}'),
        divider,
        small(
          'Se você já renovou, pode ignorar este e-mail — o novo período entra em vigor automaticamente.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque tem um plano ativo no Sistema Zero.',
    }),
  },
  {
    key: 'renewal-reminder',
    channel: 'whatsapp' as const,
    name: 'Lembrete de renovação (WhatsApp)',
    variables: ['nome', 'produto', 'data', 'link'],
    body: [
      'Olá, {{nome}}! ⏰',
      '',
      'Seu acesso a *{{produto}}* vale até *{{data}}*.',
      '',
      'Para continuar sem interrupção, renove agora (leva menos de dois minutos):',
      '{{link}}',
      '',
      '_Se você já renovou, pode ignorar esta mensagem._',
    ].join('\n'),
  },
  // Lembrete de publicação MANUAL do app de marketing (F1, 07/2026) — enviado
  // pelo MARKETING (consumer HMAC `marketing` no gateway) na hora agendada de
  // uma publicação em modo lembrete. CONTRATO de variáveis com o marketing
  // (publisher-worker): NÃO renomear sem mudar o chamador. `horario` já chega
  // formatado em America/Sao_Paulo; `link` abre o composer da publicação.
  {
    key: 'marketing-reminder',
    channel: 'whatsapp' as const,
    name: 'Lembrete de publicação (WhatsApp)',
    variables: ['titulo', 'formato', 'horario', 'link'],
    body: [
      '📣 Hora de publicar!',
      '',
      '*{{titulo}}*',
      '{{formato}} — agendado para {{horario}}.',
      '',
      'Publique na rede e depois marque como publicada aqui:',
      '{{link}}',
    ].join('\n'),
  },
  // ── Indicações e bolsas (@sistemazero/referrals, 08/2026) — E-MAIL SÓ ──────
  // Decisão de produto: a plataforma NUNCA dispara WhatsApp frio (Evolution é
  // não-oficial, mensagem a desconhecido = risco de ban do chip + LGPD frágil);
  // o embaixador compartilha o link no PRÓPRIO WhatsApp.
  {
    key: 'referrals-ambassador-link',
    channel: 'email' as const,
    name: 'Página do embaixador (e-mail)',
    subject: 'Seu painel de embaixador do Sistema Zero está pronto, {{nome}}',
    variables: ['nome', 'link'],
    body: emailLayout({
      preheader: 'Escolha um curso do Família e copie seu link de indicação.',
      title: 'Seu painel está pronto, {{nome}}',
      content: [
        p(
          'Uma conversa sobre os desafios de cuidar de uma criança pode ser um bom ponto de partida para indicar um curso.',
        ),
        p(
          'Abra seu painel, escolha um curso do <strong>Sistema Zero Família</strong> e copie o link de indicação. A página do curso apresenta as aulas e o preço. Para quem já decidiu comprar, há um link direto de pagamento.',
        ),
        p(
          'A compra avulsa registra a indicação. Se a pessoa fizer a primeira assinatura com o mesmo e-mail dentro do prazo, você pode receber um bônus. Confira as condições e acompanhe o andamento no painel.',
        ),
        ctaButton('Abrir meu painel', '{{link}}'),
        divider,
        small(
          'Guarde este e-mail só para você. O botão dá acesso à sua chave Pix. Compartilhe apenas os links dos cursos que estão dentro do painel.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque foi cadastrado(a) como embaixador(a) do Sistema Zero.',
    }),
  },
  {
    key: 'referrals-scholarship-invite',
    channel: 'email' as const,
    name: 'Convite de bolsa (e-mail)',
    subject: '{{indicador}} indicou você para o curso Cadê Todo Mundo? 🎁',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'Seu filho pode criar um jogo de procurar personagens, sem custo pelo convite.',
      title: '{{nome}}, você ganhou um presente de {{indicador}} 🎁',
      content: [
        p(
          '<strong>{{indicador}}</strong> pensou na sua família e convidou você para receber o curso <strong>Cadê Todo Mundo?</strong>, do Sistema Zero, sem custo.',
        ),
        p(
          'No Sistema Zero, crianças aprendem criando projetos. Neste curso, crianças de 5 a 17 anos (abaixo de 9 anos, com um responsável acompanhando) montam, passo a passo, um jogo de procurar personagens e concluem o curso com um certificado. O convite libera este curso e a participação no Mural dos Criadores por sete dias. A assinatura da Comunidade dos Criadores é uma contratação separada.',
        ),
        p('O acesso ao curso dura 7 dias a partir do cadastro pelo link, não da primeira aula.'),
        p(
          'Durante os sete dias, seu filho também pode <strong>publicar o jogo do curso, comentar e reagir no Mural dos Criadores</strong>. Depois, vocês continuam podendo ver e jogar enquanto a conta existir. O link do jogo publicado continua funcionando enquanto a publicação estiver disponível, para compartilhar com a família e os amigos. Ferramentas de criação livre e a opção de fazer a própria versão de um jogo do Mural não estão incluídas.',
        ),
        p(
          'Para receber o curso, confirme seus dados de responsável no link abaixo. Não pedimos cartão:',
        ),
        ctaButton('Conhecer e liberar o curso', '{{link}}'),
        divider,
        small(
          'Este é um convite único: {{indicador}} nos passou o seu e-mail só para isso. Se não tiver interesse, pode ignorar, que a gente não escreve de novo.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Convite enviado a pedido de {{indicador}}. Sem interesse? Pode ignorar, não enviaremos de novo.',
    }),
  },
  {
    key: 'referrals-scholarship-welcome',
    channel: 'email' as const,
    name: 'Boas-vindas da bolsa (e-mail)',
    subject: 'Seu acesso está pronto, {{nome}}. Crie sua senha',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'O curso recebido por indicação já está na sua conta.',
      title: 'Seu acesso está pronto, {{nome}} 🎉',
      content: [
        p(
          'O curso indicado por <strong>{{indicador}}</strong> já está liberado na sua conta do <strong>Sistema Zero</strong>.',
        ),
        p('Primeiro, crie a sua senha pelo botão abaixo e entre no Sistema Zero Família.'),
        p(DEVICE_SETUP.html),
        ctaButton('Criar senha e entrar', '{{link}}'),
        p('Depois, seu filho já pode abrir o curso no computador e começar.'),
        divider,
        small(
          'Por segurança, o link acima expira em <strong>14 dias</strong> e só pode ser usado uma vez. Se expirar, use a opção <strong>“Esqueci minha senha”</strong> na página de login para gerar outro.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque uma bolsa foi resgatada com este endereço.',
    }),
  },
  {
    key: 'referrals-scholarship-welcome-7d',
    channel: 'email' as const,
    name: 'Boas-vindas do presente por sete dias (conta nova)',
    subject: 'Seu curso está liberado por 7 dias, {{nome}}',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'Cadê Todo Mundo? já está na sua conta. Seus 7 dias começaram no cadastro.',
      title: 'Seu presente está pronto, {{nome}} 🎁',
      content: [
        p(
          '<strong>{{indicador}}</strong> indicou sua família para receber o curso <strong>Cadê Todo Mundo?</strong> sem custo.',
        ),
        p(
          'Você tem 7 dias de acesso ao curso a partir do cadastro pelo link. Criar ou recuperar a senha depois não reinicia esse prazo. Vale começar agora com a criança.',
        ),
        p(DEVICE_SETUP.html),
        ctaButton('Criar minha senha e começar', '{{link}}'),
        divider,
        small(
          'O link para criar a senha expira em 14 dias e só pode ser usado uma vez. Esse prazo do link é diferente dos 7 dias de acesso ao curso. Se o link expirar, use “Esqueci minha senha” na página de login.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  },
  {
    key: 'referrals-scholarship-existing-7d',
    channel: 'email' as const,
    name: 'Presente por sete dias (conta existente)',
    subject: 'Cadê Todo Mundo? está na sua conta por 7 dias, {{nome}}',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'Entre na sua conta para começar o curso recebido por indicação.',
      title: 'Seu presente está na sua conta, {{nome}} 🎁',
      content: [
        p(
          '<strong>{{indicador}}</strong> indicou sua família para receber o curso <strong>Cadê Todo Mundo?</strong> sem custo.',
        ),
        p(
          'O acesso a este curso dura 7 dias a partir do cadastro pelo link. Entre como responsável e comece agora. Recuperar a senha não reinicia esse prazo.',
        ),
        p(DEVICE_SETUP.html),
        p(DEVICE_ALREADY_READY),
        ctaButton('Abrir o Sistema Zero Família', '{{link}}'),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  },
  {
    key: 'referrals-scholarship-welcome-7d-mural',
    channel: 'email' as const,
    name: 'Presente de sete dias com Mural visitante (conta nova)',
    subject: 'Seu curso e o Mural estão liberados, {{nome}}',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'Cadê Todo Mundo? por 7 dias; jogos do Mural para ver e jogar sem prazo.',
      title: 'Seu presente está pronto, {{nome}} 🎁',
      content: [
        p(
          '<strong>{{indicador}}</strong> indicou sua família para receber o curso <strong>Cadê Todo Mundo?</strong> sem custo.',
        ),
        p(
          'O curso fica disponível por <strong>7 dias a partir do cadastro pelo link</strong>. Criar ou recuperar a senha depois não reinicia esse prazo.',
        ),
        p(
          'Vocês também podem <strong>ver e jogar os jogos do Mural dos Criadores</strong> enquanto a conta existir, mesmo depois dos 7 dias. Este presente não libera publicar, comentar, reagir nem fazer a própria versão de jogos do Mural. Uma assinatura ativa libera a participação completa.',
        ),
        p(DEVICE_SETUP.html),
        ctaButton('Criar minha senha e começar', '{{link}}'),
        divider,
        small(
          'O link para criar a senha expira em 14 dias e só pode ser usado uma vez. Esse prazo é diferente dos 7 dias de acesso ao curso. Se expirar, use “Esqueci minha senha” na página de login.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  },
  {
    key: 'referrals-scholarship-existing-7d-mural',
    channel: 'email' as const,
    name: 'Presente de sete dias com Mural visitante (conta existente)',
    subject: 'Seu curso e o Mural estão na sua conta, {{nome}}',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'Entre na sua conta para começar o curso e jogar no Mural.',
      title: 'Seu presente está na sua conta, {{nome}} 🎁',
      content: [
        p(
          '<strong>{{indicador}}</strong> indicou sua família para receber o curso <strong>Cadê Todo Mundo?</strong> sem custo.',
        ),
        p(
          'O curso fica disponível por <strong>7 dias a partir do cadastro pelo link</strong>. Recuperar a senha não reinicia esse prazo.',
        ),
        p(
          'O acesso para <strong>ver e jogar os jogos do Mural dos Criadores</strong> continua enquanto sua conta existir. Publicar, comentar, reagir e fazer a própria versão de jogos do Mural não fazem parte do presente; uma assinatura ativa libera a participação completa.',
        ),
        p(DEVICE_SETUP.html),
        p(DEVICE_ALREADY_READY),
        ctaButton('Acessar meu presente', '{{link}}'),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  },
  {
    key: 'referrals-campaign-welcome',
    channel: 'email' as const,
    name: 'Presente de campanha (conta nova)',
    subject: 'Seu presente está pronto, {{nome}}',
    variables: ['nome', 'campanha', 'validade', 'link'],
    body: emailLayout({
      preheader: 'Crie sua senha para começar o Cadê Todo Mundo? com seu filho.',
      title: 'Seu presente está liberado, {{nome}}',
      content: [
        p(
          'Seu cadastro na campanha <strong>{{campanha}}</strong> liberou o curso <strong>Cadê Todo Mundo?</strong>. Seu filho vai acompanhar as aulas e programar um jogo de esconde-esconde, usando um projeto preparado para começar.',
        ),
        p(
          'O curso está disponível até <strong>{{validade}} (horário de Brasília)</strong>: são sete dias contados do cadastro. Separe um computador com internet e um momento para fazer o primeiro acesso com seu filho.',
        ),
        p(DEVICE_SETUP.html),
        ctaButton('Criar minha senha e começar', '{{link}}'),
        p(
          'Depois dos sete dias, vocês continuam podendo ver e jogar no Mural dos Criadores enquanto a conta existir. Publicar, comentar, reagir e fazer a própria versão de jogos do Mural não fazem parte do presente.',
        ),
        p(
          'O presente é gratuito. Não há cobrança automática nem obrigação de assinar a Comunidade dos Criadores.',
        ),
        divider,
        small(
          'O link de senha pode ser usado uma vez e expira em 14 dias. Isso não muda o vencimento do curso. Se precisar, use “Esqueci minha senha” na página de login.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque cadastrou sua família nesta campanha.',
    }),
  },
  {
    key: 'referrals-campaign-existing',
    channel: 'email' as const,
    name: 'Presente de campanha (conta existente)',
    subject: 'Seu presente já está na sua conta, {{nome}}',
    variables: ['nome', 'campanha', 'validade', 'link'],
    body: emailLayout({
      preheader: 'Entre com sua senha de sempre para começar o Cadê Todo Mundo?.',
      title: 'Seu curso está liberado, {{nome}}',
      content: [
        p(
          'Você resgatou o presente da campanha <strong>{{campanha}}</strong>. O curso <strong>Cadê Todo Mundo?</strong> já está na sua conta e fica disponível até <strong>{{validade}} (horário de Brasília)</strong>.',
        ),
        p(
          'Entre com sua senha de sempre. Em um computador com internet, seu filho acompanha as aulas e programa um jogo de esconde-esconde a partir de um projeto preparado para começar. Vocês podem pausar e rever cada explicação dentro dos sete dias de acesso.',
        ),
        p(DEVICE_SETUP.html),
        p(DEVICE_ALREADY_READY),
        ctaButton('Acessar meu presente', '{{link}}'),
        p(
          'Vocês também podem ver e jogar no Mural dos Criadores enquanto a conta existir, mesmo depois do curso. Publicar, comentar, reagir e fazer a própria versão de jogos do Mural não fazem parte do presente.',
        ),
        p(
          'Não há cobrança automática nem obrigação de assinar. Recuperar a senha não reinicia os sete dias, contados do cadastro.',
        ),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque cadastrou sua família nesta campanha.',
    }),
  },
  // Presente do curso, Kids (15/11/2026: o presente é uma OFERTA do catálogo, escolhida pela
  // campanha). Valem para o presente por oferta e para os resgates antigos com participação no
  // Mural; as chaves `-mural-trial` ficaram por compatibilidade. CONTRATO com o referrals:
  // `curso` (título do curso), `prazo` (texto pronto: "por 7 dias, até <data> (horário de
  // Brasília)" ou "sem prazo para terminar"), `mural` (frase pronta, vazia quando o presente não
  // inclui o Mural: o Messaging não tem condicional), `orientacao` (o próximo passo pronto: no
  // curso da criança, preparar o perfil e o aparelho; no curso PARA PAIS, abrir o curso em Cursos
  // para pais; texto puro, porque o Messaging escapa os valores) e `campanha` ou `indicador`. Sem
  // curso nem prazo fixos no texto. ⚠️ `orientacao` é obrigatória: suba o referrals que a envia
  // antes de semear estes templates.
  ...[
    { key: 'referrals-scholarship-welcome-mural-trial', campaign: false, newAccount: true },
    { key: 'referrals-scholarship-existing-mural-trial', campaign: false, newAccount: false },
    { key: 'referrals-campaign-welcome-mural-trial', campaign: true, newAccount: true },
    { key: 'referrals-campaign-existing-mural-trial', campaign: true, newAccount: false },
  ].map(({ key, campaign, newAccount }) => ({
    key,
    channel: 'email' as const,
    name: `Presente do curso (${campaign ? 'campanha' : 'indicação'}, conta ${newAccount ? 'nova' : 'existente'})`,
    subject: 'Seu presente está liberado, {{nome}}',
    variables: campaign
      ? ['nome', 'campanha', 'curso', 'prazo', 'mural', 'orientacao', 'link']
      : ['nome', 'indicador', 'curso', 'prazo', 'mural', 'orientacao', 'link'],
    body: emailLayout({
      preheader: 'O curso {{curso}} já está na sua conta.',
      title: 'Seu presente está pronto, {{nome}}',
      content: [
        p(
          campaign
            ? 'Seu cadastro na campanha <strong>{{campanha}}</strong> liberou o curso <strong>{{curso}}</strong> para sua família.'
            : '<strong>{{indicador}}</strong> indicou sua família para receber o curso <strong>{{curso}}</strong> sem custo.',
        ),
        p('O acesso fica liberado {{prazo}}.'),
        p('{{mural}}'),
        p('{{orientacao}}'),
        ctaButton(newAccount ? 'Criar minha senha e começar' : 'Acessar meu presente', '{{link}}'),
        p(
          'O presente não inclui outros cursos nem ferramentas de criação livre. Não há cobrança automática nem obrigação de assinar a Comunidade dos Criadores.',
        ),
        divider,
        ...(newAccount
          ? [
              small(
                'O link para criar a senha expira em 14 dias e pode ser usado uma vez. Esse prazo é diferente do prazo do presente, que conta do cadastro pelo link. Se precisar, use “Esqueci minha senha” no login.',
              ),
            ]
          : []),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: campaign
        ? 'Você recebeu este e-mail porque cadastrou sua família nesta campanha.'
        : 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  })),
  // ── Presente ADULTO (20/10/2026) — e-mail só, consumer `referrals` ─────────────
  // Copy do Canvas aprovado ("Presente Kids e adulto", quadro E-mails). O adulto faz o próprio
  // cadastro e vai para o app adulto; o presente é a versão adulta do Cadê Todo Mundo e o
  // Mural adulto por 7 dias. CONTRATO: convite `nome`+`indicador`+`link` (link = /bolsa/<código
  // adulto>); boas-vindas (15/11/2026, presente por oferta) por indicação
  // `nome`+`indicador`+`curso`+`prazo`+`mural`+`link` e por campanha com `campanha` no lugar de
  // `indicador` (`prazo` e `mural` chegam prontos do referrals). Link:
  // conta nova = `<app adulto>/redefinir-senha?token=`; conta existente = `<app adulto>/cursos`.
  {
    key: 'referrals-scholarship-invite-adult',
    channel: 'email' as const,
    name: 'Presente adulto: convite do embaixador (e-mail)',
    subject: '{{indicador}} deu a você 7 dias para fazer o seu primeiro jogo',
    variables: ['nome', 'indicador', 'link'],
    body: emailLayout({
      preheader: 'O presente não pede cartão e não cria assinatura. Os 7 dias começam no cadastro.',
      title: '{{indicador}} deu a você 7 dias para fazer o seu primeiro jogo',
      content: [
        p('Oi, {{nome}}.'),
        p(
          '<strong>{{indicador}}</strong> lembrou de você e deu 7 dias no Sistema Zero, sem custo. No <strong>Cadê Todo Mundo</strong>, o jardim e os personagens já estão prontos, e você monta as regras que fazem os esconderijos sumirem e o placar contar cada achado, no navegador do computador.',
        ),
        p(
          'Nesses dias, você também publica o jogo no <strong>Mural adulto</strong> e manda o link para quem quiser. O presente não pede cartão e não cria assinatura. Os 7 dias começam no cadastro.',
        ),
        ctaButton('Ver o meu presente', '{{link}}'),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este convite porque {{indicador}} indicou o seu e-mail. Ele não é reenviado.',
    }),
  },
  // Convites do embaixador por OFERTA (25/11/2026): o presente escolhido na lista do público
  // (que não é o Cadê padrão) e a indicação de uma oferta à venda. CONTRATO:
  // `nome`+`indicador`+`oferta`+`link`; `oferta` é o nome da oferta no catálogo e `link` é o
  // `/i/<código>/<oferta>` do funil, que abre a página da oferta (no modo presente ou de venda).
  {
    key: 'referrals-offer-gift-invite',
    channel: 'email' as const,
    name: 'Presente escolhido pelo embaixador: convite (e-mail)',
    subject: '{{indicador}} deu um presente para a sua família',
    variables: ['nome', 'indicador', 'oferta', 'link'],
    body: emailLayout({
      preheader: 'O presente não pede cartão e não cria assinatura.',
      title: '{{nome}}, {{indicador}} deu um presente para a sua família',
      content: [
        p(
          '<strong>{{indicador}}</strong> lembrou de vocês e deu de presente <strong>{{oferta}}</strong>, do Sistema Zero, sem custo.',
        ),
        p(
          'No link abaixo você vê o que o presente inclui e por quanto tempo ele vale. Para receber, confirme os seus dados de responsável. Não pedimos cartão e não criamos assinatura.',
        ),
        ctaButton('Ver o presente', '{{link}}'),
        divider,
        small(
          'Este é um convite único: {{indicador}} nos passou o seu e-mail só para isso. Se não tiver interesse, pode ignorar, que a gente não escreve de novo.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este convite porque {{indicador}} indicou o seu e-mail. Ele não é reenviado.',
    }),
  },
  {
    key: 'referrals-offer-gift-invite-adult',
    channel: 'email' as const,
    name: 'Presente adulto escolhido pelo embaixador: convite (e-mail)',
    subject: '{{indicador}} deu um presente para você',
    variables: ['nome', 'indicador', 'oferta', 'link'],
    body: emailLayout({
      preheader: 'O presente não pede cartão e não cria assinatura.',
      title: '{{indicador}} deu um presente para você',
      content: [
        p('Oi, {{nome}}.'),
        p(
          '<strong>{{indicador}}</strong> lembrou de você e deu de presente <strong>{{oferta}}</strong>, do Sistema Zero, sem custo.',
        ),
        p(
          'No link abaixo você vê o que o presente inclui e por quanto tempo ele vale. O cadastro é ali mesmo. Não pedimos cartão e não criamos assinatura.',
        ),
        ctaButton('Ver o meu presente', '{{link}}'),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este convite porque {{indicador}} indicou o seu e-mail. Ele não é reenviado.',
    }),
  },
  {
    key: 'referrals-offer-referral-invite',
    channel: 'email' as const,
    name: 'Indicação de oferta pelo embaixador: convite (e-mail)',
    subject: '{{indicador}} indicou {{oferta}} para a sua família',
    variables: ['nome', 'indicador', 'oferta', 'link'],
    body: emailLayout({
      preheader: 'Conheça o curso e veja se ele faz sentido para a sua rotina.',
      title: '{{nome}}, {{indicador}} lembrou da sua família',
      content: [
        p(
          '<strong>{{indicador}}</strong> lembrou de vocês e indicou <strong>{{oferta}}</strong>, do Sistema Zero.',
        ),
        p(
          'Veja o que vai aprender e confira o preço antes de decidir. Este é um curso pago. Quem fez a indicação pode receber um bônus caso você assine o Sistema Zero depois de comprar o curso.',
        ),
        ctaButton('Conhecer o curso', '{{link}}'),
        divider,
        small(
          'Este é um convite único: {{indicador}} nos passou o seu e-mail só para isso. Se não tiver interesse, pode ignorar, que a gente não escreve de novo.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este convite porque {{indicador}} indicou o seu e-mail. Ele não é reenviado.',
    }),
  },
  {
    key: 'referrals-offer-referral-invite-adult',
    channel: 'email' as const,
    name: 'Indicação de oferta adulta pelo embaixador: convite (e-mail)',
    subject: '{{indicador}} indicou {{oferta}} para você',
    variables: ['nome', 'indicador', 'oferta', 'link'],
    body: emailLayout({
      preheader: 'Conheça o curso e veja se ele faz sentido para a sua rotina.',
      title: '{{indicador}} lembrou de você',
      content: [
        p('Oi, {{nome}}.'),
        p(
          '<strong>{{indicador}}</strong> lembrou de você e indicou <strong>{{oferta}}</strong>, do Sistema Zero.',
        ),
        p(
          'No link abaixo você conhece a oferta com calma: o que ela inclui, para quem é e o preço. Comprar ou não é decisão sua.',
        ),
        ctaButton('Conhecer a oferta', '{{link}}'),
        divider,
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este convite porque {{indicador}} indicou o seu e-mail. Ele não é reenviado.',
    }),
  },
  ...[
    { key: 'referrals-scholarship-welcome-adult', campaign: false, newAccount: true },
    { key: 'referrals-scholarship-existing-adult', campaign: false, newAccount: false },
    { key: 'referrals-campaign-welcome-adult', campaign: true, newAccount: true },
    { key: 'referrals-campaign-existing-adult', campaign: true, newAccount: false },
  ].map(({ key, campaign, newAccount }) => ({
    key,
    channel: 'email' as const,
    name: `Presente adulto: boas-vindas (${campaign ? 'campanha' : 'indicação'}, conta ${newAccount ? 'nova' : 'existente'})`,
    subject: newAccount
      ? 'Seu curso está liberado, {{nome}}'
      : 'Um presente novo na sua conta, {{nome}}',
    variables: campaign
      ? ['nome', 'campanha', 'curso', 'prazo', 'mural', 'link']
      : ['nome', 'indicador', 'curso', 'prazo', 'mural', 'link'],
    body: emailLayout({
      preheader: newAccount
        ? 'Crie a sua senha e abra o curso no navegador do computador.'
        : 'Entre com o e-mail e a senha que você já usa.',
      title: newAccount
        ? 'Seu curso está liberado, {{nome}}'
        : 'Um presente novo na sua conta, {{nome}}',
      content: [
        p(
          newAccount
            ? `O presente ${adultGiftOrigin(campaign)} está na sua conta: ${ADULT_GIFT}`
            : `O presente ${adultGiftOrigin(campaign)} entrou na conta que você já tem: ${ADULT_GIFT}`,
        ),
        p('{{mural}}'),
        p(
          newAccount
            ? 'Para entrar pela primeira vez, crie a sua senha pelo botão abaixo. Depois, abra o curso no navegador do computador.'
            : 'Entre com o e-mail e a senha que você já usa e abra o curso no navegador do computador.',
        ),
        ctaButton(newAccount ? 'Criar minha senha' : 'Abrir meus cursos', '{{link}}'),
        divider,
        ...(newAccount
          ? [
              small(
                'Se o botão não abrir, use Esqueci minha senha na tela de entrada, com este mesmo e-mail.',
              ),
            ]
          : []),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: campaign
        ? 'Você recebeu este e-mail porque se cadastrou nesta campanha.'
        : 'Você recebeu este e-mail porque resgatou um presente por indicação.',
    }),
  })),
  {
    key: 'referrals-bonus-eligible',
    channel: 'email' as const,
    name: 'Bônus do embaixador liberado (e-mail)',
    subject: 'Seu bônus de embaixador foi liberado, {{nome}}',
    variables: ['nome', 'valor', 'link'],
    body: emailLayout({
      preheader: 'Confira sua chave Pix no painel para receber o bônus.',
      title: 'Seu bônus foi liberado, {{nome}}',
      content: [
        p(
          'Uma pessoa que você indicou assinou o <strong>Sistema Zero</strong>. A conferência terminou e seu bônus de <strong>{{valor}}</strong> está liberado.',
        ),
        p(
          'Confira sua chave Pix na seção Bônus. Se ainda não cadastrou uma chave, salve-a no painel para que a equipe possa fazer o pagamento.',
        ),
        ctaButton('Conferir minha chave Pix', '{{link}}'),
        divider,
        small(
          'O pagamento é feito pela equipe após a liberação. Guarde este link só para você. Nunca envie sua chave em resposta a este e-mail.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque é embaixador(a) do Sistema Zero e tem um bônus a receber.',
    }),
  },
  // Aviso de resposta do HELPDESK a um chamado aberto no PORTAL da Ajuda. Enviado
  // pelo helpdesk (consumer HMAC `helpdesk`) DEPOIS de a resposta já estar gravada
  // na conversa. CONTRATO de variáveis com `portal-reply-notification.ts` do
  // helpdesk: NÃO renomear sem mudar o chamador. Só o link, sem o texto da
  // resposta: o portal é autenticado e o e-mail não; e o remetente default é a
  // própria caixa contato@, então responder a este e-mail viraria chamado separado.
  {
    key: 'helpdesk-reply',
    channel: 'email' as const,
    name: 'Resposta no chamado da Ajuda (e-mail)',
    subject: 'Respondemos ao seu chamado: {{assunto}}',
    variables: ['saudacao', 'assunto', 'link'],
    body: emailLayout({
      preheader: 'A equipe respondeu ao seu chamado na Ajuda do Sistema Zero.',
      title: '{{saudacao}} Sua resposta chegou 💬',
      content: [
        p(
          'A equipe do <strong>Sistema Zero</strong> respondeu ao seu chamado <strong>{{assunto}}</strong>.',
        ),
        p(
          'A resposta está na área de Ajuda, no mesmo lugar onde você abriu o chamado. Se precisar continuar a conversa, é por lá também.',
        ),
        ctaButton('Ver a resposta', '{{link}}'),
        divider,
        small(
          'Este e-mail é só um aviso. Para falar com a equipe, use a Ajuda pelo botão acima: respostas a este e-mail podem virar um chamado separado.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque abriu um chamado na Ajuda do Sistema Zero.',
    }),
  },
  // P1-14 (02/12/2026): aviso do caso protegido (privacidade e denúncia). Sem assunto e sem trecho:
  // quem lê a caixa de e-mail pode não ser quem abriu o relato. Só o link autenticado da Ajuda.
  // Enviado pelo helpdesk (consumer HMAC `helpdesk`) pela mesma outbox do `helpdesk-reply`.
  {
    key: 'helpdesk-reply-protegido',
    channel: 'email' as const,
    name: 'Resposta no atendimento protegido (e-mail, só o link)',
    subject: 'Há uma resposta no seu atendimento',
    variables: ['saudacao', 'link'],
    body: emailLayout({
      preheader: 'A equipe do Sistema Zero respondeu ao seu atendimento.',
      title: '{{saudacao}} Há uma resposta para você',
      content: [
        p('A equipe do <strong>Sistema Zero</strong> respondeu ao seu atendimento.'),
        p(
          'Para proteger a sua conversa, a resposta fica só na área de Ajuda, com o seu login. Ela não aparece neste e-mail.',
        ),
        ctaButton('Ver a resposta', '{{link}}'),
        divider,
        small(
          'Não responda a este e-mail: a resposta não fica protegida. Para continuar a conversa, use a Ajuda pelo botão acima.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote: 'Você recebeu este e-mail porque abriu um atendimento na Ajuda do Sistema Zero.',
    }),
  },
  // Convite para a equipe de uma instituição (Famílias e Escolas, lote 11, 28/11/2026). Enviado
  // pelo serviço `institutions` (consumer HMAC `institutions`) ao convidar e ao reenviar.
  // CONTRATO de variáveis (docs/familias-e-escolas/contratos/lote-11-api.md): `instituicao`
  // (nome), `papel` (rótulo do papel: Gestão, Coordenação, Professor, Profissional) e `link`
  // (`<COMMUNITY_URL>/convite/instituicao?token=`). Sem artigo antes do nome da instituição
  // ("Colégio" e "Escola" pedem artigos diferentes). O prazo de 14 dias é o do core.
  // ⚠️ PARADO desde 03/12/2026 (proposta Família): a página do link saiu e nada no produto envia
  // este e-mail. Fica com o serviço `institutions` (parado), base do futuro Sistema Zero Escola.
  {
    key: 'institutions-staff-invite',
    channel: 'email' as const,
    name: 'Convite para a equipe de uma instituição (e-mail)',
    subject: '{{instituicao}} convidou você para o Sistema Zero',
    variables: ['instituicao', 'papel', 'link'],
    body: emailLayout({
      preheader: 'Aceite com a conta que você já tem ou crie uma. O convite vale por 14 dias.',
      title: '{{instituicao}} convidou você',
      content: [
        p(
          '<strong>{{instituicao}}</strong> convidou você para fazer parte da equipe dela no <strong>Sistema Zero</strong>.',
        ),
        p(
          'Pela plataforma, você vai acompanhar as crianças que aprendem a criar jogos com a instituição. O seu papel na equipe: <strong>{{papel}}</strong>.',
        ),
        p(
          'Para aceitar, entre com a conta que você já tem no Sistema Zero. Se ainda não tem, crie uma pelo mesmo botão. Use este e-mail nos dois casos.',
        ),
        ctaButton('Aceitar o convite', '{{link}}'),
        divider,
        small(
          'O convite vale por 14 dias. Se não esperava por ele, pode ignorar este e-mail: sem o aceite, nada muda na sua conta.',
        ),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque {{instituicao}} convidou este endereço para a equipe dela no Sistema Zero.',
    }),
  },
  // O plano de cortesia (Famílias e Escolas, lote 16, 29/11/2026). Enviados pelo serviço
  // `institutions` (consumer HMAC `institutions`). CONTRATO de variáveis
  // (docs/familias-e-escolas/contratos/lote-16-cortesia.md, seção 10.4):
  // - indicação: `instituicao` (a FORMA DE SUJEITO, com o artigo: "A Clínica Girassol"),
  //   `crianca` (o nome que a instituição escreveu), `email` (o do responsável) e `link`
  //   (`<KIDS_COMMUNITY_URL>/codigo/<CÓDIGO>`, o código ativo mais antigo);
  // - fim: `de_instituicao` ("da Clínica Girassol"), `crianca`, `data` ("31 de dezembro", o último
  //   dia do mês liberado) e `link` (`<KIDS_COMMUNITY_URL>/login/responsavel?next=%2Fpais%2Fconta%2Fplanos`).
  // "Olá!" sem nome: o serviço não lê o nome da pessoa no auth. A indicação vale 30 dias (o core).
  {
    key: 'institutions-courtesy-invite',
    channel: 'email' as const,
    name: 'Indicação para o plano de cortesia de uma instituição (e-mail)',
    subject: '{{instituicao}} indicou a sua família para um plano de cortesia',
    variables: ['instituicao', 'crianca', 'email', 'link'],
    body: emailLayout({
      preheader: 'Faça a inscrição pelo link, no lugar do pagamento. A indicação vale por 30 dias.',
      title: 'Um plano de cortesia para a sua família',
      content: [
        p(
          'Olá! {{instituicao}} indicou a sua família para um plano de cortesia do <strong>Sistema Zero</strong>, para <strong>{{crianca}}</strong>.',
        ),
        p(
          'A criança aprende a pensar criando os próprios jogos, com o plano da família pelo código, sem pagar.',
        ),
        p(
          'Para usar, abra o link, entre com a sua conta ou crie uma com este e-mail: <strong>{{email}}</strong>. Na inscrição, no lugar do pagamento, aparece a cortesia.',
        ),
        ctaButton('Fazer a inscrição', '{{link}}'),
        divider,
        small('A indicação vale por 30 dias.'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque {{instituicao}} indicou este endereço para um plano de cortesia do Sistema Zero.',
    }),
  },
  {
    key: 'institutions-courtesy-ending',
    channel: 'email' as const,
    name: 'Fim do plano de cortesia de uma instituição (e-mail)',
    subject: 'O plano de cortesia {{de_instituicao}} termina em {{data}}',
    variables: ['de_instituicao', 'crianca', 'data', 'link'],
    body: emailLayout({
      preheader: 'Nada é cobrado, e tudo o que foi criado continua guardado.',
      title: 'O plano de cortesia termina em {{data}}',
      content: [
        p(
          'Olá! O plano de cortesia {{de_instituicao}} vale até <strong>{{data}}</strong> e não será renovado. Nada é cobrado.',
        ),
        p('Tudo o que <strong>{{crianca}}</strong> criou continua guardado.'),
        p(
          'Para continuar com Estúdio, Pinta, Pensa e Molda livres, você pode assinar o plano pelo código em Conta, na tela Planos.',
        ),
        ctaButton('Ver os planos', '{{link}}'),
        fallbackLink('{{link}}'),
      ].join('\n'),
      footerNote:
        'Você recebeu este e-mail porque a sua família usa um plano de cortesia de uma instituição no Sistema Zero.',
    }),
  },
]

// ── Upsert ────────────────────────────────────────────────────────────────────

async function main() {
  const env = loadEnv()
  const connection = createDbConnection(env.DATABASE_URL, { max: 2 })
  const templates = new DrizzleTemplateRepository(connection.db)
  const now = new Date()

  for (const seed of seeds) {
    const existing = await templates.findByChannelAndKey(seed.channel, seed.key)
    if (existing) {
      // Atualiza conteúdo; preserva `active` (não religa template desativado de propósito).
      existing.update(
        {
          name: seed.name,
          subject: seed.subject ?? null,
          body: seed.body,
          variables: seed.variables,
        },
        now,
      )
      await templates.update(existing)
      console.log(`atualizado: ${seed.channel}/${seed.key}`)
      continue
    }
    await templates.create(Template.create({ id: crypto.randomUUID(), ...seed, now }))
    console.log(`criado: ${seed.channel}/${seed.key}`)
  }

  // ── Remetente default (create-if-missing — edições do admin nunca são sobrescritas) ──
  // ⚠️ O endereço precisa estar VERIFICADO na SendGrid (autenticação do domínio
  // sistemazero.com.br) — sem isso o envio falha com 403 "Sender Identity".
  const senders = new DrizzleSenderRepository(connection.db)
  const DEFAULT_SENDER = { fromEmail: 'contato@sistemazero.com.br', fromName: 'Helena e Júlio' }
  const existingSender = await senders.findByEmail(DEFAULT_SENDER.fromEmail)
  if (existingSender) {
    console.log(`remetente já existe: ${DEFAULT_SENDER.fromEmail}`)
  } else {
    await senders.create(
      EmailSender.create({ id: crypto.randomUUID(), ...DEFAULT_SENDER, isDefault: true, now }),
      { clearOtherDefaults: true },
    )
    console.log(
      `remetente default criado: ${DEFAULT_SENDER.fromName} <${DEFAULT_SENDER.fromEmail}>`,
    )
  }

  await connection.close()
}

if (import.meta.main)
  main().catch(() => {
    console.error('Não foi possível concluir o seed de templates.')
    process.exitCode = 1
  })
