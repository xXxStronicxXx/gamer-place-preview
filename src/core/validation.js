const PLATFORMS = new Set(["xbox", "playstation", "pc", "nintendo", "other"]);

export function validateProfile(input = {}) {
  input = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const rawName = typeof input.name === "string" ? input.name : "";
  const rawBio = typeof input.bio === "string" ? input.bio : "";
  if (rawName.length > 40) return { valid: false, message: "Der Spielername muss zwischen 1 und 40 Zeichen lang sein." };
  if (rawBio.length > 300) return { valid: false, message: "Deine Bio darf höchstens 300 Zeichen enthalten." };
  const name = rawName.trim();
  const bio = rawBio.trim();
  if (name.length < 1 || name.length > 40) {
    return { valid: false, message: "Der Spielername muss zwischen 1 und 40 Zeichen lang sein." };
  }
  const avatarStyle = ["initials", "pilot", "ghost", "crown", "bolt", "orbit"].includes(input.avatarStyle) ? input.avatarStyle : "initials";
  if (bio.length > 300) {
    return { valid: false, message: "Deine Bio darf höchstens 300 Zeichen enthalten." };
  }
  const background = ["graphite", "arena", "forest", "sunset"].includes(input.background) ? input.background : "graphite";
  const avatarWithinLimit = typeof input.avatarData === "string" && input.avatarData.length <= 700000;
  const allowedImagePrefix = avatarWithinLimit && ["data:image/png;base64,", "data:image/jpeg;base64,", "data:image/webp;base64,"].some(prefix => input.avatarData.startsWith(prefix));
  const avatarPayload = allowedImagePrefix ? input.avatarData.slice(input.avatarData.indexOf(",") + 1) : "";
  const validAvatarPayload = avatarPayload.length > 0 && avatarPayload.length % 4 === 0 &&
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(avatarPayload);
  const avatarData = allowedImagePrefix && validAvatarPayload ? input.avatarData : "";
  const hasAvatarData = input.avatarData !== undefined && input.avatarData !== null && input.avatarData !== "";
  if (hasAvatarData && !avatarData) return { valid: false, message: "Das Profilbild ist ungültig oder zu groß." };
  return { valid: true, value: { name, bio, avatarStyle, avatarData, background } };
}

export function validateGame(input = {}) {
  input = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const rawName = typeof input.name === "string" ? input.name : "";
  if (rawName.length > 100) return { valid: false, message: "Der Spielname muss zwischen 1 und 100 Zeichen lang sein." };
  const name = rawName.trim();
  const platform = typeof input.platform === "string" ? input.platform : "";
  if (name.length < 1 || name.length > 100) {
    return { valid: false, message: "Der Spielname muss zwischen 1 und 100 Zeichen lang sein." };
  }
  if (!PLATFORMS.has(platform)) {
    return { valid: false, message: "Bitte wähle eine gültige Plattform aus." };
  }
  return { valid: true, value: { name, platform } };
}


/** Validates a compact, locally stored game-cover image data URL. */
export function validateGameCover(input = "") {
  if (input === "" || input === null || input === undefined) return { valid: true, value: "" };
  if (typeof input !== "string") return { valid: false, message: "Das Game-Cover ist ungültig." };
  if (input.length > 477868) {
    return { valid: false, message: "Bitte ein gültiges JPG-, PNG- oder WebP-Cover bis 350 KB wählen." };
  }
  const allowed = ["data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,"]
    .some(prefix => input.startsWith(prefix));
  const payload = input.slice(input.indexOf(",") + 1);
  const validBase64 = payload.length > 0 && payload.length % 4 === 0 &&
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(payload);
  if (!allowed || !validBase64) {
    return { valid: false, message: "Bitte ein gültiges JPG-, PNG- oder WebP-Cover bis 350 KB wählen." };
  }
  return { valid: true, value: input };
}
