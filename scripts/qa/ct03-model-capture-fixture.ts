import type { LessonDraft } from '../../packages/core/src/learning'
import { LessonDraftSession } from '../../packages/admin/src/lib/lesson-draft-session'
import { PintaLessonModelCapture } from '../../packages/admin/src/lib/pinta-lesson-model-capture'
import {pintaLessonModelFixture,createPintaLessonModelUploader} from '../../packages/member-shell/tests/fixtures/pinta-lesson-model'
import { PintaLessonModelSourceService } from '../../packages/members/src/application/learning/pinta-lesson-model-source.service'
import { readDraft } from '../../packages/members/tests/draft-authoring-helpers'
import { galleryLesson } from '../../packages/members/tests/fakes/gallery-lesson'
import { readPintaLessonDocument } from '../../packages/pinta/src/assets/lesson'
const {preparePintaLessonModelCommand}=await import('../../packages/member-shell/src/routes/pinta-lesson-model-upload')

export async function createPintaCaptureFixture() {
  let reader: PintaLessonModelSourceService | undefined
  const env = galleryLesson('pinta', {
    pintaLessonModelSource: {
      load: (...args) => {
        if (!reader) throw Error('Reader not ready')
        return reader.load(...args)
      },
    },
  })
  const block = env.courses.blocks.find((item) => item.id === env.blockId)
  if (!block) throw Error('Missing block fixture')
  block.content = { kind: 'pinta', initialAsset: null }
  const f = await pintaLessonModelFixture({ lessonId: env.lessonId })
  reader = new PintaLessonModelSourceService({ storageBaseURL: f.base, allowLoopbackHttp: true })
  const recoveries: unknown[] = [],
    commands: unknown[] = []
  const session = new LessonDraftSession({
    read: () => readDraft(env.app, env.lessonId),
    readLocal: async () => null,
    writeLocal: async (value) => {
      recoveries.push(structuredClone(value))
    },
    archiveLocal: async () => {},
    send: async (command, signal) => {
      commands.push(structuredClone(command))
      const body =
        command.change.type === 'pinta-model'
          ? await preparePintaLessonModelCommand(
              command,
              async (key) => {
                f.signed.push(key)
                return new URL(key, f.base).href + '?get=signed'
              },
              signal,
            )
          : command
      const response = await env.app.handle(
        new Request('http://localhost/members/admin/lessons/' + env.lessonId + '/draft', {
          method: 'PATCH',
          signal,
          headers: {
            'content-type': 'application/json',
            'x-auth-user-id': f.userId,
            'x-auth-user-role': 'admin',
            'x-auth-user-status': 'active',
          },
          body: JSON.stringify(body),
        }),
      )
      const result = await response.json()
      if (response.status !== 200)
        throw Object.assign(Error('Draft refused: ' + response.status), {
          status: response.status,
          code: result.error?.code,
        })
      return result as Pick<LessonDraft, 'revision' | 'updatedAt'>
    },
  })
  await session.load()
  let json = f.json,
    current = true,
    tools = ['pencil']
  const snapshot = async () => {
    const document = await readPintaLessonDocument(json)
    if (!document.ok) throw Error(document.reason)
    return { json, root: document.root, assets: document.assets }
  }
  const captureControls=()=>{
      const block = session
        .getSnapshot()
        .draft?.document.blocks.find((item) => item.id === env.blockId)
      if (!block) throw Error('Missing current block')
      return session.enqueue(
        {
          type: 'block',
          block: { ...block, content: { ...block.content, allowTools: [...tools] } },
        },
        true,
      )
  }
  const capture = new PintaLessonModelCapture({
    blockId: env.blockId,
    session,
    uploader: createPintaLessonModelUploader(f),
    assertCurrent() {
      if (!current) throw Error('opening-retired')
    },
    captureDocument: snapshot,
    captureUnsavedDocument: snapshot,
    captureControls,
  })
  return {
    ...f,
    env,
    session,
    capture,
    captureControls,
    recoveries,
    commands,
    setJSON(value: string) {
      json = value
    },
    setTools(value: string[]) {
      tools = value
    },
    retire() {
      current = false
      capture.retire()
    },
    async closeCapture() {
      capture.retire()
      await session.dispose()
      f.close()
    },
  }
}
