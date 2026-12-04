/** Cross-service SQL fixtures must use the ORM installed by the database owner. */
export { eq } from 'drizzle-orm'
export { migrate } from 'drizzle-orm/postgres-js/migrator'
