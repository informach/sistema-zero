import { aiSettingsSchema } from '@sistemazero/ai-contracts'
import { NextResponse } from 'next/server'
import { getAiSettings, saveAiSettings } from '@/server/ai-providers'
import { forwardUpstream } from '@/server/forward'

export async function GET() {
  return forwardUpstream(await getAiSettings())
}

/** Confere a forma antes de ir ao gateway (o serviço de IA valida de novo). */
export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as { settings?: unknown } | null
  const parsed = aiSettingsSchema.safeParse(body?.settings)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json(
      {
        error: {
          code: 'AI_SETTINGS_INVALID',
          message: `Configuração inválida${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}.`,
        },
      },
      { status: 400 },
    )
  }
  return forwardUpstream(await saveAiSettings(parsed.data))
}
