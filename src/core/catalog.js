const platforms = Object.freeze({
  xbox: "Xbox",
  playstation: "PlayStation",
  pc: "PC",
  nintendo: "Nintendo"
});

const entry = (name, supported, aliases = []) => Object.freeze({
  name,
  platforms: Object.freeze(supported),
  aliases: Object.freeze(aliases)
});

// Curated discovery catalog. Platform support is intentionally explicit;
// users can still add any title manually if a platform is missing.
export const GAME_CATALOG = Object.freeze([
  entry("Grand Theft Auto V", ["xbox", "playstation", "pc"], ["GTA V", "GTA 5", "GTAV"]),
  entry("Grand Theft Auto VI", ["xbox", "playstation"], ["GTA VI", "GTA 6", "GTAVI"]),
  entry("Grand Theft Auto IV", ["xbox", "pc"], ["GTA IV", "GTA 4", "GTA4"]),
  entry("Red Dead Redemption 2", ["xbox", "playstation", "pc"], ["RDR2", "Red Dead 2"]),
  entry("Red Dead Redemption", ["xbox", "playstation", "pc"], ["RDR1", "Red Dead 1"]),
  entry("Minecraft", ["xbox", "playstation", "pc", "nintendo"], ["MC", "Minecraft Bedrock", "Minecraft Java"]),
  entry("Minecraft Dungeons", ["xbox", "playstation", "pc", "nintendo"], ["Minecraft Dungeon"]),
  entry("Forza Horizon 5", ["xbox", "pc", "playstation"], ["FH5", "Forza 5"]),
  entry("Forza Horizon 4", ["xbox", "pc"], ["FH4", "Forza 4"]),
  entry("Forza Motorsport", ["xbox", "pc"], ["Forza Motorsport 2023"]),
  entry("Call of Duty: Black Ops 7", ["xbox", "playstation", "pc"], ["Black Ops 7", "BO7", "COD BO7"]),
  entry("Call of Duty: Black Ops 6", ["xbox", "playstation", "pc"], ["Black Ops 6", "BO6", "COD BO6"]),
  entry("Call of Duty: Modern Warfare III", ["xbox", "playstation", "pc"], ["Modern Warfare 3", "MW3", "COD MW3"]),
  entry("Call of Duty: Modern Warfare II", ["xbox", "playstation", "pc"], ["Modern Warfare 2", "MW2", "COD MW2"]),
  entry("Call of Duty: Modern Warfare", ["xbox", "playstation", "pc"], ["Modern Warfare 2019", "MW 2019"]),
  entry("Call of Duty: Warzone", ["xbox", "playstation", "pc"], ["Warzone", "COD Warzone"]),
  entry("Call of Duty: Cold War", ["xbox", "playstation", "pc"], ["Black Ops Cold War", "COD Cold War"]),
  entry("Battlefield 6", ["xbox", "playstation", "pc"], ["BF6", "Battlefield Six"]),
  entry("Battlefield 2042", ["xbox", "playstation", "pc"], ["BF2042", "Battlefield 2042"]),
  entry("Battlefield V", ["xbox", "playstation", "pc"], ["Battlefield 5", "BF5"]),
  entry("Battlefield 1", ["xbox", "playstation", "pc"], ["BF1"]),
  entry("Assassin's Creed Shadows", ["xbox", "playstation", "pc"], ["AC Shadows", "Assassins Creed Shadows"]),
  entry("Assassin's Creed Mirage", ["xbox", "playstation", "pc"], ["AC Mirage"]),
  entry("Assassin's Creed Valhalla", ["xbox", "playstation", "pc"], ["AC Valhalla"]),
  entry("Assassin's Creed Odyssey", ["xbox", "playstation", "pc"], ["AC Odyssey"]),
  entry("Assassin's Creed Origins", ["xbox", "playstation", "pc"], ["AC Origins"]),
  entry("Assassin's Creed IV: Black Flag", ["xbox", "playstation", "pc", "nintendo"], ["Black Flag", "AC4", "Assassins Creed 4"]),
  entry("Far Cry 6", ["xbox", "playstation", "pc"], ["FC6"]),
  entry("Far Cry 5", ["xbox", "playstation", "pc"], ["FC5"]),
  entry("Far Cry 4", ["xbox", "playstation", "pc"], ["FC4"]),
  entry("Far Cry Primal", ["xbox", "playstation", "pc"], ["FC Primal"]),
  entry("Far Cry New Dawn", ["xbox", "playstation", "pc"], ["New Dawn"]),
  entry("God of War Ragnarök", ["playstation", "pc"], ["God of War Ragnarok", "GOW Ragnarok", "GOWR"]),
  entry("God of War", ["playstation", "pc"], ["God of War 2018", "GOW 2018"]),
  entry("Resident Evil 4", ["xbox", "playstation", "pc"], ["Resident Evil 4 Remake", "RE4", "RE4 Remake"]),
  entry("Resident Evil Village", ["xbox", "playstation", "pc"], ["Resident Evil 8", "RE8", "Biohazard Village"]),
  entry("Resident Evil 2", ["xbox", "playstation", "pc"], ["Resident Evil 2 Remake", "RE2", "RE2 Remake"]),
  entry("Resident Evil 3", ["xbox", "playstation", "pc"], ["Resident Evil 3 Remake", "RE3", "RE3 Remake"]),
  entry("Resident Evil 7: Biohazard", ["xbox", "playstation", "pc"], ["Resident Evil 7", "RE7", "Biohazard"]),
  entry("Outlast", ["xbox", "playstation", "pc", "nintendo"], ["Outlast 1"]),
  entry("Outlast 2", ["xbox", "playstation", "pc", "nintendo"], ["Outlast II"]),
  entry("The Outlast Trials", ["xbox", "playstation", "pc"], ["Outlast Trials", "Trials"]),
  entry("Pokémon Scarlet", ["nintendo"], ["Pokemon Scarlet"]),
  entry("Pokémon Violet", ["nintendo"], ["Pokemon Violet"]),
  entry("Pokémon Legends: Arceus", ["nintendo"], ["Pokemon Arceus", "Legends Arceus"]),
  entry("Pokémon Sword", ["nintendo"], ["Pokemon Sword"]),
  entry("Pokémon Shield", ["nintendo"], ["Pokemon Shield"]),
  entry("Mario Kart 8 Deluxe", ["nintendo"], ["Mario Kart 8", "MK8 Deluxe", "MK8D"]),
  entry("Animal Crossing: New Horizons", ["nintendo"], ["Animal Crossing", "ACNH"]),
  entry("Super Mario Odyssey", ["nintendo"], ["Mario Odyssey"]),
  entry("The Legend of Zelda: Breath of the Wild", ["nintendo"], ["Zelda BOTW", "BOTW", "Breath of the Wild"]),
  entry("The Legend of Zelda: Tears of the Kingdom", ["nintendo"], ["Zelda TOTK", "TOTK", "Tears of the Kingdom"]),
  entry("Super Mario Bros. Wonder", ["nintendo"], ["Mario Wonder"]),
  entry("Fortnite", ["xbox", "playstation", "pc", "nintendo"], ["Fortnite Battle Royale"]),
  entry("Apex Legends", ["xbox", "playstation", "pc", "nintendo"], ["Apex"]),
  entry("Rocket League", ["xbox", "playstation", "pc", "nintendo"], ["RL"]),
  entry("Overwatch 2", ["xbox", "playstation", "pc", "nintendo"], ["Overwatch", "OW2"]),
  entry("Tom Clancy's Rainbow Six Siege", ["xbox", "playstation", "pc"], ["Rainbow Six Siege", "R6", "R6 Siege"]),
  entry("PUBG: Battlegrounds", ["xbox", "playstation", "pc"], ["PUBG", "PlayerUnknown's Battlegrounds"]),
  entry("EA SPORTS FC 26", ["xbox", "playstation", "pc", "nintendo"], ["EA FC 26", "FC 26", "FIFA 26"]),
  entry("EA SPORTS FC 25", ["xbox", "playstation", "pc", "nintendo"], ["EA FC 25", "FC 25", "FIFA 25"]),
  entry("NBA 2K26", ["xbox", "playstation", "pc"], ["NBA 2K 26"]),
  entry("Starfield", ["xbox", "pc"], ["Star Field"]),
  entry("The Elder Scrolls V: Skyrim", ["xbox", "playstation", "pc", "nintendo"], ["Skyrim", "TES V"]),
  entry("The Witcher 3: Wild Hunt", ["xbox", "playstation", "pc", "nintendo"], ["The Witcher 3", "Witcher 3", "TW3"]),
  entry("Cyberpunk 2077", ["xbox", "playstation", "pc"], ["Cyberpunk", "CP2077"]),
  entry("Elden Ring", ["xbox", "playstation", "pc"], ["Elden Ring Shadow of the Erdtree"]),
  entry("Hogwarts Legacy", ["xbox", "playstation", "pc", "nintendo"], ["Hogwarts"]),
  entry("Baldur's Gate 3", ["xbox", "playstation", "pc"], ["Baldurs Gate 3", "BG3"]),
  entry("Diablo IV", ["xbox", "playstation", "pc"], ["Diablo 4", "D4"]),
  entry("Destiny 2", ["xbox", "playstation", "pc"], ["Destiny"]),
  entry("Sea of Thieves", ["xbox", "playstation", "pc"], ["SOT"]),
  entry("No Man's Sky", ["xbox", "playstation", "pc", "nintendo"], ["No Mans Sky", "NMS"]),
  entry("Stardew Valley", ["xbox", "playstation", "pc", "nintendo"], ["Stardew"]),
  entry("Terraria", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Palworld", ["xbox", "pc"], ["Pal World"]),
  entry("Roblox", ["xbox", "pc"], []),
  entry("Among Us", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Fall Guys", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("The Sims 4", ["xbox", "playstation", "pc"], ["Sims 4", "Sims"]),
  entry("Genshin Impact", ["playstation", "pc"], ["Genshin"]),
  entry("Hades", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Hades II", ["pc", "nintendo"], ["Hades 2"]),
  entry("Dead by Daylight", ["xbox", "playstation", "pc", "nintendo"], ["DBD"]),
  entry("Subnautica", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Microsoft Flight Simulator", ["xbox", "pc"], ["Flight Simulator", "MSFS"]),
  entry("F1 25", ["xbox", "playstation", "pc"], ["Formula 1 25"]),
  entry("Need for Speed Unbound", ["xbox", "playstation", "pc"], ["NFS Unbound"]),
  entry("Gran Turismo 7", ["playstation"], ["GT7"]),
  entry("The Crew Motorfest", ["xbox", "playstation", "pc"], ["Crew Motorfest"]),
  entry("It Takes Two", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("A Way Out", ["xbox", "playstation", "pc"], []),
  entry("Portal 2", ["xbox", "pc"], []),
  entry("Half-Life 2", ["pc"], ["Half Life 2"]),
  entry("Counter-Strike 2", ["pc"], ["CS2", "Counter Strike 2"]),
  entry("Valorant", ["pc", "playstation", "xbox"], ["VAL"]),
  entry("Metal Gear Solid V: The Phantom Pain", ["xbox", "playstation", "pc"], ["MGSV", "Metal Gear Solid 5"]),
  entry("Silent Hill 2", ["playstation", "pc"], ["Silent Hill 2 Remake"]),
  entry("Until Dawn", ["playstation", "pc"], []),
  entry("The Last of Us Part I", ["playstation", "pc"], ["The Last of Us", "TLOU Part 1", "TLOU1"]),
  entry("The Last of Us Part II", ["playstation"], ["TLOU Part 2", "TLOU2"]),
  entry("Ghost of Tsushima", ["playstation", "pc"], ["Ghost of Tsushima Director's Cut"]),
  entry("Marvel's Spider-Man 2", ["playstation", "pc"], ["Spider-Man 2", "Spiderman 2"]),
  entry("Ratchet & Clank: Rift Apart", ["playstation", "pc"], ["Rift Apart"]),
  entry("Sackboy: A Big Adventure", ["playstation", "pc"], ["Sackboy"]),
  entry("Hollow Knight", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Hollow Knight: Silksong", ["xbox", "playstation", "pc", "nintendo"], ["Silksong"]),
  entry("Cuphead", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Ori and the Will of the Wisps", ["xbox", "pc", "nintendo"], ["Ori 2"]),
  entry("Sea of Stars", ["xbox", "playstation", "pc", "nintendo"], []),
  entry("Lies of P", ["xbox", "playstation", "pc"], []),
  entry("Dying Light 2", ["xbox", "playstation", "pc"], ["Dying Light Stay Human"]),
  entry("The Forest", ["playstation", "pc"], []),
  entry("Sons of the Forest", ["pc"], []),
  entry("Phasmophobia", ["xbox", "playstation", "pc"], []),
  entry("Euro Truck Simulator 2", ["pc"], ["ETS2"]),
  entry("American Truck Simulator", ["pc"], ["ATS"]),
  entry("Cities: Skylines II", ["pc"], ["Cities Skylines 2"]),
  entry("Planet Coaster 2", ["xbox", "playstation", "pc"], []),
  entry("Jurassic World Evolution 2", ["xbox", "playstation", "pc"], ["JWE2"])
]);

function normalizeCatalogText(value) {
  if (typeof value !== "string" || value.length > 160) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("de-DE")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function catalogMatchScore(game, query) {
  const values = [game.name, ...game.aliases].map(normalizeCatalogText);
  if (values.some(value => value === query)) return 0;
  if (values.some(value => value.startsWith(query))) return 1;

  const queryTokens = query.split(" ");
  if (values.some(value => {
    const titleTokens = value.split(" ");
    return queryTokens.every(token => titleTokens.some(titleToken => titleToken.startsWith(token)));
  })) return 2;

  if (values.some(value => value.includes(query))) return 3;
  return null;
}

export function searchCatalog(query, limit = 8) {
  const normalized = normalizeCatalogText(query);
  if (!normalized) return [];
  const safeLimit = Number.isInteger(limit) ? Math.min(20, Math.max(1, limit)) : 8;
  return GAME_CATALOG
    .map(game => ({ game, score: catalogMatchScore(game, normalized) }))
    .filter(result => result.score !== null)
    .sort((a, b) => a.score - b.score || a.game.name.localeCompare(b.game.name, "de"))
    .slice(0, safeLimit)
    .map(result => result.game);
}

export function findCatalogGame(name) {
  const normalized = normalizeCatalogText(name);
  if (!normalized) return null;
  return GAME_CATALOG.find(game =>
    [game.name, ...game.aliases].some(value => normalizeCatalogText(value) === normalized)
  ) || null;
}

export { platforms as CATALOG_PLATFORM_LABELS };
