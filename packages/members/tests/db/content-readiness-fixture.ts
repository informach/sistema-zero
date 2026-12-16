import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { addColumnsWithDefaults } from './additive-columns'

/** Additive union for the shared SQL test database; no production database is selected here. */
export async function prepareContentReadinessTables(conn: DbConnection): Promise<void> {
  await conn.sql`create schema if not exists members`
  const definitions: Record<string, string[]> = {
    courses: [
      'id uuid primary key',
      'version integer not null default 0',
      "slug text not null default ''",
      "title text not null default ''",
      'subtitle text',
      'description text',
      'cover_image_url text',
      'presenter_name varchar(80)',
      'presenter_photo_url text',
      "status text not null default 'draft'",
      "audience text not null default 'kids'",
      "level text not null default 'iniciante'",
      "track text not null default '2d'",
      'career_slot smallint',
      "journey_role text not null default 'reward'",
      'sequential_lock boolean not null default true',
      'video_before_activity boolean not null default false',
      'workload_hours smallint not null default 1',
      "modality text not null default 'recorded'",
      "learner text not null default 'child'",
      'metadata jsonb',
      'created_at timestamptz not null default now()',
      'updated_at timestamptz not null default now()',
    ],
    modules: [
      'id uuid primary key',
      'course_id uuid',
      "title text not null default ''",
      'summary text',
      'animation jsonb',
      'archived_at timestamptz',
      'rive_url text',
      'sort_order integer not null default 0',
      'created_at timestamptz not null default now()',
      'updated_at timestamptz not null default now()',
    ],
    lessons: [
      'id uuid primary key',
      'module_id uuid',
      'course_id uuid',
      "slug text not null default ''",
      "title text not null default ''",
      'sort_order integer not null default 0',
      'estimated_minutes integer',
      'is_published boolean not null default true',
      'archived_at timestamptz',
      'created_at timestamptz not null default now()',
      'updated_at timestamptz not null default now()',
    ],
    lesson_blocks: [
      'id uuid primary key',
      'lesson_id uuid',
      'kind text',
      'sort_order integer not null default 0',
      'content jsonb',
      "content_revision varchar(32) not null default 'x'",
    ],
    lesson_structures: [
      'lesson_id uuid primary key',
      'revision uuid not null default gen_random_uuid()',
      "sections jsonb not null default '[]'::jsonb",
    ],
    lesson_completions: ['user_id uuid', 'lesson_id uuid', 'course_id uuid', 'subject_kind text'],
  }
  for (const [table, columns] of Object.entries(definitions)) {
    await conn.sql.unsafe(`create table if not exists members.${table} (${columns.join(', ')})`)
    await addColumnsWithDefaults(conn, table, columns.slice(1))
  }
}
