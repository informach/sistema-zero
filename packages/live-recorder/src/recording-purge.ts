import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  type ListObjectsV2CommandOutput,
  type S3Client,
} from '@aws-sdk/client-s3'

/**
 * Apaga TODOS os arquivos de gravação de um encontro (`live/recordings/<encontro>/`: todos os jobs
 * e gerações), quando o prazo da política termina (o members pede). Repetir é seguro: um prefixo já
 * vazio apaga zero arquivos.
 */
export function recordingOccurrencePrefix(occurrenceId: string): string {
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/.test(occurrenceId))
    throw new RangeError('Invalid occurrence')
  return `live/recordings/${occurrenceId}/`
}

type Storage = Pick<S3Client, 'send'>

export async function purgeRecordingPrefix(
  storage: Storage,
  bucket: string,
  occurrenceId: string,
): Promise<number> {
  const prefix = recordingOccurrencePrefix(occurrenceId)
  let deleted = 0
  let continuationToken: string | undefined
  do {
    const page = (await storage.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      }),
    )) as ListObjectsV2CommandOutput
    const keys = (page.Contents ?? [])
      .map((item) => item.Key)
      .filter((key): key is string => typeof key === 'string' && key.startsWith(prefix))
    if (keys.length > 0) {
      const result = await storage.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
        }),
      )
      const errors = (result as { Errors?: { Key?: string; Code?: string }[] }).Errors ?? []
      if (errors.length > 0)
        throw new Error(
          `Could not delete ${errors.length} recording file(s): ${errors[0]?.Code ?? 'error'}`,
        )
      deleted += keys.length
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (continuationToken)
  return deleted
}
