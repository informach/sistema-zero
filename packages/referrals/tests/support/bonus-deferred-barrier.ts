import type { IsolatedBonusDatabase } from './isolated-bonus-database'

/** Only for an owned GUID: witnesses the last deferred callback without inspecting query text. */
export async function bonusDeferredBarrier(
  pg: IsolatedBonusDatabase,
  phase: 'payment' | 'source' | 'mature',
) {
  const key =
    new DataView(crypto.getRandomValues(new Uint8Array(4)).buffer).getUint32(0) % 0x7fffffff
  const locker = await pg.sql.reserve()
  const [owner] = await locker<{ pid: number }[]>`select pg_backend_pid() as pid`
  if (!owner) throw new Error('Missing deferred barrier owner')
  const table = phase === 'mature' ? 'conversions' : 'conversion_bonus_reconciliation_entries'
  const event = phase === 'mature' ? 'update' : 'insert'
  const predicate =
    phase === 'mature'
      ? "new.status='eligible' and old.status='pending'"
      : `new.data->>'kind'='${phase}'`
  let unlocked = false
  let pending: Promise<boolean> | undefined
  const release = async () => {
    if (!unlocked) {
      await locker`select pg_advisory_unlock(${key}::bigint)`
      unlocked = true
    }
  }
  await locker`select pg_advisory_lock(${key}::bigint)`
  try {
    // Consuming time in the LAST write distinguishes its old pre-write timeout from the
    // refreshed timeout preceding SET CONSTRAINTS. The original 1.5/2-second lease is unchanged.
    await pg.sql.unsafe(
      `create function referrals.fam58_before_effect() returns trigger language plpgsql as $$ begin if ${predicate} then perform pg_sleep(0.25); end if; return new; end $$;
       create trigger zz_fam58_before_effect before ${event} on referrals.${table} for each row execute function referrals.fam58_before_effect();
       create function referrals.fam58_after_guard() returns trigger language plpgsql as $$ begin if ${predicate} then perform pg_advisory_xact_lock(${key}::bigint); end if; return null; end $$;
       create constraint trigger zz_fam58_after_guard after ${event} on referrals.${table} deferrable initially deferred for each row execute function referrals.fam58_after_guard()`,
    )
  } catch (error) {
    await release()
    locker.release()
    throw error
  }
  return {
    async witnessThroughExpiry(operation: Promise<boolean>, deadline: string) {
      pending = operation
      let finished = false
      void operation.finally(() => {
        finished = true
      })
      let witnessed = false
      // A wall-time bound, never a fixed number of fast polls. Early refusal is NOT a witness.
      while (!finished && Date.now() <= Date.parse(deadline)) {
        const waiting = await pg.sql`
          select 1 from pg_locks l join pg_stat_activity a on a.pid=l.pid
          where l.locktype='advisory' and l.classid=0 and l.objid=${key}::oid
            and l.objsubid=1 and l.mode='ExclusiveLock' and not l.granted
            and a.datname=current_database() and ${owner.pid}=any(pg_blocking_pids(l.pid))`
        if (waiting.length) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      if (witnessed) {
        while (Date.now() <= Date.parse(deadline)) await Bun.sleep(5)
      }
      await release()
      await operation
      return witnessed
    },
    async close() {
      await release()
      await pending
      locker.release()
      await pg.sql.unsafe(
        `drop trigger zz_fam58_after_guard on referrals.${table};
         drop trigger zz_fam58_before_effect on referrals.${table};
         drop function referrals.fam58_after_guard(); drop function referrals.fam58_before_effect()`,
      )
    },
  }
}
