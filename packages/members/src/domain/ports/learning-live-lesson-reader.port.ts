/** Actual per-session seat facts. A course or Journey license never substitutes these rows. */
export interface LearningLiveLessonReader {
  open(input: {
    profileId: string
    courseId: string
    now: Date
  }): Promise<readonly { lessonId: string; endsAt: Date }[]>
}
