/**
 * Presentation resource budget for limits v1: 128 roots + 128 owner markers + 512 colliders.
 * This lightweight metadata also reaches the editor. Keep Core validators out of that path;
 * the integration test checks the formula against MULTIPLAYER_LIMITS_V1 and the real kernel.
 */
export const MULTIPLAYER_PRESENTATION_MAX_OBJECTS = 768
