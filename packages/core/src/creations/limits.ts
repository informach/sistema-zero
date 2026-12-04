/** One literal policy for the index and its private BFF request correlation. */
export const CREATION_LIMITS = {
  maxItemBytes: 40 * 1024 * 1024,
  maxTotalBytes: 1024 * 1024 * 1024,
  maxItemsPerTool: 2000,
  maxNameChars: 120,
  maxKindChars: 40,
  maxItemIdChars: 64,
  /** A thumbnail larger than this is discarded by the existing normalizer. */
  maxThumbChars: 12_000,
  maxPartsPerItem: 128,
} as const
