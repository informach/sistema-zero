import { awaitWithSignal } from '@sistemazero/core/http'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { readVerifiedPintaLessonGzip } from '@sistemazero/member-shell/server/pinta-lesson-file'
import type { CourseObjectVersion, StoredCourseObject } from './course-object-copy'

export interface CoursePintaModelCopyInput {
  source: CourseObjectVersion
  destination: { bucket: string }
  model: PintaLessonModel
}
export interface CoursePintaModelStorage {
  head(bucket: string, key: string): Promise<StoredCourseObject | null>
  read(bucket: string, key: string, etag: string, maxBytes: number): Promise<Uint8Array>
  create(
    input: { bucket: string; key: string; body: Uint8Array; contentType: string },
    signal: AbortSignal,
  ): Promise<boolean>
}

/** Native models retain the content-addressed key across distinct private buckets. The same full file admission is used for upload and transfer. */
export function createCoursePintaModelCopier(storage: CoursePintaModelStorage) {
  return async (
    input: CoursePintaModelCopyInput,
    ownerSignal: AbortSignal,
    options?: { verifyOnly: true },
  ) => {
    const model = PintaLessonModelSchema.parse(input.model),
      { source, destination } = input,
      key = model.storageRef.slice(7)
    if (
      !source.bucket ||
      !destination.bucket ||
      source.bucket === destination.bucket ||
      source.key !== key ||
      source.bytes !== model.bytes ||
      !source.etag ||
      source.etag.length > 256 ||
      /[\r\n]/.test(source.etag)
    )
      throw Error('Origem do modelo didático inválida.')
    const signal = AbortSignal.any([ownerSignal, AbortSignal.timeout(50_000)])
    const owned = <T>(task: () => Promise<T>) => awaitWithSignal(task, signal)
    const expected = {
      bytes: model.bytes,
      sha256: model.sha256,
      rootId: model.root.id,
      name: model.root.name,
      kind: model.root.kind,
      contentFingerprint: model.contentFingerprint,
    }
    const read = async (bucket: string, object: StoredCourseObject) => {
      if (
        object.bytes !== model.bytes ||
        object.contentType !== 'application/gzip' ||
        object.contentEncoding
      )
        throw Error('Arquivo do modelo incompatível.')
      const bytes = await owned(() => storage.read(bucket, key, object.etag, model.bytes))
      return owned(() =>
        readVerifiedPintaLessonGzip(
          {
            body: new Blob([Uint8Array.from(bytes)]).stream(),
            contentLength: bytes.byteLength,
            contentType: object.contentType ?? null,
          },
          expected,
          signal,
        ),
      )
    }
    const original = await owned(() => storage.head(source.bucket, key))
    if (!original || original.etag !== source.etag || original.bytes !== source.bytes)
      throw Error('O modelo de origem mudou desde a preparação.')
    const verified = await read(source.bucket, original)
    let saved = await owned(() => storage.head(destination.bucket, key))
    if (!saved) {
      if (options?.verifyOnly) throw Error('A cópia do modelo ainda não existe.')
      try {
        await owned(() =>
          storage.create(
            {
              bucket: destination.bucket,
              key,
              body: verified.gzip,
              contentType: 'application/gzip',
            },
            signal,
          ),
        )
      } catch (error) {
        signal.throwIfAborted()
        saved = await owned(() => storage.head(destination.bucket, key))
        if (!saved) throw error
      }
      saved ??= await owned(() => storage.head(destination.bucket, key))
    }
    if (!saved) throw Error('A cópia do modelo ainda não foi confirmada.')
    await read(destination.bucket, saved)
    signal.throwIfAborted()
    return { key, etag: saved.etag, bytes: model.bytes }
  }
}
