import 'server-only'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { isSameOriginRequest } from '../lib/csrf'
import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from '../lib/guardian-review-document'
import { forwardUpstream } from './forward'
import { confirmAdminStepUp, requestAdminStepUpCode } from './session-step-up'

/** Mesmo limite para clientes com e sem Content-Length; a prova nunca é repetida pelo BFF. */
export async function handleAdminStepUp(request: Request, kind: 'confirm' | 'request') {
  let result: Response
  try {
    request.signal.throwIfAborted()
    if (
      !isSameOriginRequest({
        secFetchSite: request.headers.get('sec-fetch-site'),
        origin: request.headers.get('origin'),
        host:
          request.headers.get('x-forwarded-host') ??
          request.headers.get('host') ??
          new URL(request.url).host,
      })
    )
      result = NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Origem não permitida.' } },
        { status: 403 },
      )
    else {
      const marker = request.headers.get(GUARDIAN_REVIEW_DOCUMENT_HEADER)
      result = forwardUpstream(
        kind === 'confirm'
          ? await confirmAdminStepUp(
              await readJsonBodyWithLimit(request, 8192, request.signal),
              marker,
            )
          : await requestAdminStepUpCode(marker),
      )
    }
  } catch (cause) {
    request.signal.throwIfAborted()
    if (cause instanceof InvalidJsonBodyError)
      result = NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Informe a senha ou o código.' } },
        { status: 400 },
      )
    else if (cause instanceof RequestBodyTooLargeError)
      result = NextResponse.json(
        {
          error: { code: 'PAYLOAD_TOO_LARGE', message: 'O pedido ultrapassa o limite permitido.' },
        },
        { status: 413 },
      )
    else throw cause
  }
  result.headers.set('cache-control', 'private, no-store')
  return result
}
