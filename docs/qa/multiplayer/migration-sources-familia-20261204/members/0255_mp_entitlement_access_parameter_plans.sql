-- A plan cached while the immutable history is small can retain a sequential scan after a
-- bulk import. Each cursor then scans the whole relation, multiplying otherwise bounded work.
-- Parameter-specific plans preserve the composite (definition_hash, starts_at) index seeks.
-- This setting belongs to this function only; it never changes a session/global planner or data.
ALTER FUNCTION members.entitlement_access_definition_component(text[],timestamptz)
  SET plan_cache_mode='force_custom_plan';
