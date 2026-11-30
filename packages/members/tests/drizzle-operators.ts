/**
 * Cross-package SQL fixtures must use Members' own ORM expressions with its connection.
 * Drizzle's privately branded SQL types differ across the workspace's installed versions.
 * This test-only boundary preserves those types; it does not cast or change production imports.
 */
export { eq, sql } from 'drizzle-orm'
