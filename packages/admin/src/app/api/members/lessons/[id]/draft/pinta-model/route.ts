import {
  createPintaLessonModelPreviewRoute,
  createPintaLessonModelUploadRoutes,
} from '@sistemazero/member-shell/routes/pinta-lesson-model-upload'
import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/server/gateway'
import { requireMediaSession } from '@/server/media'
import { r2PresignPrivatePut, r2PresignTeachingModelGet, r2TeachingModelStorage } from '@/server/r2'

export const { PUT, POST } = createPintaLessonModelUploadRoutes({
  async authorize(lessonId, signal) {
    const user = await requireMediaSession()
    if (user instanceof NextResponse)
      return { ok: false, status: user.status, body: await user.json() }
    const result = await gatewayFetch(
      '/members/admin/lessons/' + encodeURIComponent(lessonId) + '/draft',
      { signal },
    )
    if (result.status !== 200) return { ok: false, status: result.status, body: result.body }
    return { ok: true, userId: user.id }
  },
  async presign(key, bytes) {
    return (
      await r2PresignPrivatePut({
        key,
        contentType: 'application/gzip',
        contentLength: bytes,
        expiresInSeconds: 300,
      })
    ).uploadUrl
  },
  sign: r2PresignTeachingModelGet,
  storage: r2TeachingModelStorage,
})

export const { GET } = createPintaLessonModelPreviewRoute({
  async read(lessonId, source, signal) {
    const user = await requireMediaSession()
    if (user instanceof NextResponse) return { status: user.status, body: await user.json() }
    return gatewayFetch(
      '/members/admin/lessons/' +
        encodeURIComponent(lessonId) +
        '/draft' +
        (source === 'published' ? '/published' : ''),
      { signal },
    )
  },
  sign: r2PresignTeachingModelGet,
})
