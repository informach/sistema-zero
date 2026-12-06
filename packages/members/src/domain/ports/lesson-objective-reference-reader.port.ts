/** Private authoring only, after lesson authorization. A missing revision never falls back. */
export interface LessonObjectiveReferenceReader {
  read(input: {
    lessonId: string
    blockId: string
    sectionId: string
    contentRevision: string
  }): Promise<{ registry: unknown } | null>
}
