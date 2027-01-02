import { validateProfile } from "./validation.js";

/**
 * Builds a normalized local profile after validating user input.
 * Persistence is intentionally handled by the caller.
 */
export function buildProfile(input = {}, updatedAt = new Date().toISOString()) {
  const validation = validateProfile(input);
  if (!validation.valid) return validation;
  if (typeof updatedAt !== "string" || updatedAt.length > 64 || !Number.isFinite(Date.parse(updatedAt))) {
    return { valid: false, message: "Der Profil-Zeitstempel ist ungültig." };
  }
  const normalizedUpdatedAt = new Date(updatedAt).toISOString();
  return {
    valid: true,
    value: {
      name: validation.value.name,
      bio: validation.value.bio,
      avatarStyle: validation.value.avatarStyle,
      avatarData: validation.value.avatarData,
      background: validation.value.background,
      updatedAt: normalizedUpdatedAt
    }
  };
}


/** Normalize a profile read from local storage before rendering it. */
export function normalizeStoredProfile(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const result = buildProfile(input, input.updatedAt);
  return result.valid ? result.value : null;
}
