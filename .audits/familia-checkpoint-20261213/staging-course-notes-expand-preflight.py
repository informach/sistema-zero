"""Read-only size and constraint inventory for the first course-note migration wave."""
from pathlib import Path
import importlib.util
import json

directory = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('staging_read', directory / 'renewal-inventory.py')
reader = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reader)
query = '''select
  (select count(*)::int from members.adult_course_next_steps) as existing_notes,
  (select count(*)::int from members.adult_course_next_steps
     where account_id is null or course_id is null
        or char_length(btrim(text)) not between 1 and 280) as incompatible_notes,
  (select pg_total_relation_size('members.adult_course_next_steps')::bigint) as relation_bytes,
  (select count(*)::int from pg_constraint
     where conrelid='members.adult_course_next_steps'::regclass and contype='p') as existing_primary_keys,
  (select count(*)::int from information_schema.columns
     where table_schema='members' and table_name='adult_course_next_steps'
       and column_name in ('subject_kind','subject_id','profile_id','profile_auth_created_at_utc6')) as expanded_columns'''
result = reader.read(('members', 'aa282801-ffba-477c-af6d-394b2f4f9af9', query))
directory.joinpath('staging-course-notes-expand-preflight-observation.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result))
