import { sql } from 'drizzle-orm'
import { bigint, check, doublePrecision, integer, timestamp } from 'drizzle-orm/pg-core'
import { multiplayer } from './schema'

/**
 * MP-54: o consumo medido do serviço por hora, somado entre os nós. Cada nó soma o que gastou
 * desde a última gravação na linha da hora (CPU e memória do contêiner, bytes às telas, diário e
 * logs) e cada sala NOVA recusada por capacidade soma um na causa. Agregado sem identificação: nada
 * de sala, pessoa ou nó. O custo em dinheiro sai daqui vezes as tarifas (`observability/cost.ts`).
 * Fica 13 meses (o agregado sem identificação da MP-55); o resto sai na gravação seguinte.
 */
export const capacityUsageHourly = multiplayer.table(
  'capacity_usage_hourly',
  {
    hour: timestamp('hour', { withTimezone: true }).primaryKey(),
    cpuSeconds: doublePrecision('cpu_seconds').notNull().default(0),
    memoryGbSeconds: doublePrecision('memory_gb_seconds').notNull().default(0),
    egressSnapshotBytes: bigint('egress_snapshot_bytes', { mode: 'number' }).notNull().default(0),
    egressArtifactBytes: bigint('egress_artifact_bytes', { mode: 'number' }).notNull().default(0),
    journalBytes: bigint('journal_bytes', { mode: 'number' }).notNull().default(0),
    journalWrites: bigint('journal_writes', { mode: 'number' }).notNull().default(0),
    logBytes: bigint('log_bytes', { mode: 'number' }).notNull().default(0),
    refusedGlobalRooms: integer('refused_global_rooms').notNull().default(0),
    refusedNodeRooms: integer('refused_node_rooms').notNull().default(0),
    refusedNodeMemory: integer('refused_node_memory').notNull().default(0),
    refusedNodeDraining: integer('refused_node_draining').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'capacity_usage_hour_shape',
      sql`(extract(epoch from ${t.hour})::bigint % 3600 = 0) is true`,
    ),
    check(
      'capacity_usage_non_negative',
      sql`(${t.cpuSeconds} >= 0 and ${t.memoryGbSeconds} >= 0 and ${t.egressSnapshotBytes} >= 0 and ${t.egressArtifactBytes} >= 0 and ${t.journalBytes} >= 0 and ${t.journalWrites} >= 0 and ${t.logBytes} >= 0 and ${t.refusedGlobalRooms} >= 0 and ${t.refusedNodeRooms} >= 0 and ${t.refusedNodeMemory} >= 0 and ${t.refusedNodeDraining} >= 0) is true`,
    ),
  ],
)
