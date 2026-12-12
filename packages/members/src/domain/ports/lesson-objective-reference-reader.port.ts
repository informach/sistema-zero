/** Private authoring only, after lesson authorization. A missing revision never falls back. */
export interface LessonObjectiveReferenceReader {
  read(input: {
    lessonId: string
    blockId: string
    sectionId: string
    contentRevision: string
  }): Promise<{ registry: unknown; referenceRevision: string } | null>
  /** Scalar revision fence; never reload private snapshots during a transfer. */
  isCurrent(
    input: Parameters<LessonObjectiveReferenceReader['read']>[0] & {
      /** Opaque storage revision, including private-only updates that preserve contentRevision. */
      referenceRevision: string
    },
  ): Promise<boolean>
}
