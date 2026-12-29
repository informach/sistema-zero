import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { type SubstituteInvoiceBody, substituteInvoice } from '@/server/nfse'

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = (await req.json().catch(() => null)) as Record<string, unknown> | null

  if (payload?.adjustToNetPaid !== undefined && typeof payload.adjustToNetPaid !== 'boolean') {
    return NextResponse.json(
      { error: { code: 'INVALID_ADJUSTMENT', message: 'Confirme a opção de ajuste do valor.' } },
      { status: 400 },
    )
  }
  const body: SubstituteInvoiceBody = {}
  if (payload?.adjustToNetPaid === true) body.adjustToNetPaid = true
  const customerName = str(payload?.customerName)
  if (customerName) body.customerName = customerName
  const customerDocument = str(payload?.customerDocument)
  if (customerDocument) body.customerDocument = customerDocument
  const serviceDescription = str(payload?.serviceDescription)
  if (serviceDescription) body.serviceDescription = serviceDescription

  if (Object.keys(body).length === 0) {
    return NextResponse.json(
      {
        error: {
          code: 'NO_FIELDS',
          message: 'Informe um campo a corrigir ou confirme o ajuste do valor líquido.',
        },
      },
      { status: 400 },
    )
  }

  const { status, body: result } = await substituteInvoice(id, body)
  return forwardUpstream({ status, body: result })
}
