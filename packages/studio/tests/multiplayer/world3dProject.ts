/** Neutral immutable world for the common cross-engine scenarios. */
export const WORLD_FAMILY_SOURCE = `SZWorld3D.setup({ style: 'floresta', world: 120 });
SZWorld3D.terrain(0, 6);
// The cross-engine scene floats at y=0; its entities must not start inside a heightfield.
SZWorld3D.crater(0, 0, 200, 12);
SZWorld3D.clearArea(0, 0, 58);`
