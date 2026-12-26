export type SceneKind = 'windmill' | 'castle' | 'harbor' | 'village' | 'park' | 'tower' | 'canal' | 'beach' | 'mountain' | 'street';

export type Project = {
  id: string;
  title: string;
  place: string;
  country: string;
  builder: string;
  lat: number;
  lng: number;
  likes: number;
  tag: string;
  story: string;
  hue: number;
  scene: SceneKind;
  /** Builder-uploaded screenshots (data URLs locally, hosted URLs in production). */
  images?: string[];
  /** Builder-provided world / schematic download link, when they share one. */
  downloadUrl?: string;
  worldFileName?: string;
  game?: string;
  scale?: string;
  demo?: boolean;
  mine?: boolean;
  /** OpenStreetMap identity of the real place, when known. */
  osm?: string;
  createdAt?: string;
};

// Seed projects are demo content that shows how BlockAtlas works until real
// builders upload. They are labelled as demo in the UI.
export const seedProjects: Project[] = [
  { id: 'kinderdijk', title: 'Windmills of Kinderdijk', place: 'Kinderdijk', country: 'Netherlands', builder: 'MayaBuilds', lat: 51.883, lng: 4.633, likes: 1284, tag: 'Landmark', story: 'Nineteen windmills, canals and a golden wheat field rebuilt block by block. Every mill turns, and the polder paths follow the real map.', hue: 42, scene: 'windmill', game: 'Minecraft Java', scale: '1:2', demo: true },
  { id: 'prague', title: 'Prague Castle Hill', place: 'Prague', country: 'Czechia', builder: 'StoneFox', lat: 50.091, lng: 14.401, likes: 986, tag: 'City', story: 'Towers, tiled roofs and the old town rising above the river. Built from holiday photos, street by street.', hue: 265, scene: 'castle', game: 'Minecraft Java', scale: '1:3', demo: true },
  { id: 'jaffa', title: 'Jaffa Old Port', place: 'Jaffa, Tel Aviv', country: 'Israel', builder: 'BenK', lat: 32.054, lng: 34.751, likes: 743, tag: 'Harbor', story: 'Stone lanes, fishing boats and sunset over the Mediterranean. The clock tower is placed exactly where it stands.', hue: 18, scene: 'harbor', game: 'Minecraft Java', scale: '1:1', demo: true },
  { id: 'hallstatt', title: 'Hallstatt Lakeside', place: 'Hallstatt', country: 'Austria', builder: 'AlpineCube', lat: 47.562, lng: 13.649, likes: 1102, tag: 'Village', story: 'A tiny lakeside village tucked under steep green mountains, with the church spire reflected in the water.', hue: 150, scene: 'village', game: 'Minecraft Bedrock', scale: '1:2', demo: true },
  { id: 'netanya', title: 'Netanya Promenade at Sunset', place: 'Netanya', country: 'Israel', builder: 'BenK', lat: 32.321, lng: 34.853, likes: 512, tag: 'Hometown', story: 'The cliff promenade, the beach elevator and the kites over the sand. My hometown, the way it looks on a Friday evening.', hue: 32, scene: 'beach', game: 'Minecraft Java', scale: '1:1', demo: true },
  { id: 'amsterdam', title: 'Amsterdam Canal Ring', place: 'Amsterdam', country: 'Netherlands', builder: 'MayaBuilds', lat: 52.367, lng: 4.904, likes: 891, tag: 'City', story: 'Leaning canal houses, arched bridges and houseboats. Each facade is a different colour, just like the real ring.', hue: 205, scene: 'canal', game: 'Minecraft Java', scale: '1:2', demo: true },
  { id: 'oia', title: 'Oia, Santorini', place: 'Oia, Santorini', country: 'Greece', builder: 'AegeanBlocks', lat: 36.461, lng: 25.375, likes: 1340, tag: 'Village', story: 'White cubes and blue domes stacked over the caldera. Best visited at in-game sunset.', hue: 212, scene: 'village', game: 'Minecraft Java', scale: '1:2', demo: true },
  { id: 'louise', title: 'Lake Louise', place: 'Banff, Alberta', country: 'Canada', builder: 'AlpineCube', lat: 51.425, lng: -116.177, likes: 764, tag: 'Nature', story: 'Turquoise water, pine forest and a glacier at the far end. Terrain shaped from the real valley contours.', hue: 174, scene: 'mountain', game: 'Minecraft Java', scale: '1:4', demo: true },
];

export type BuilderInfo = { name: string; bio: string; location: string; color: string; since: string };

export const seedBuilders: Record<string, BuilderInfo> = {
  MayaBuilds: { name: 'MayaBuilds', bio: 'Dutch builder. Windmills, canals and anything with water.', location: 'Rotterdam, Netherlands', color: '#e8590c', since: '2026' },
  StoneFox: { name: 'StoneFox', bio: 'Old towns and castles, one roof tile at a time.', location: 'Prague, Czechia', color: '#7048e8', since: '2026' },
  BenK: { name: 'BenK', bio: 'Builder from Netanya. Hometowns and harbours on the Mediterranean.', location: 'Netanya, Israel', color: '#2f9e44', since: '2026' },
  AlpineCube: { name: 'AlpineCube', bio: 'Mountains, lakes and tiny villages under big peaks.', location: 'Innsbruck, Austria', color: '#1971c2', since: '2026' },
  AegeanBlocks: { name: 'AegeanBlocks', bio: 'Island villages and blue domes.', location: 'Athens, Greece', color: '#0c8599', since: '2026' },
};
