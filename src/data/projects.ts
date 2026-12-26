export type ArtName = 'windmill' | 'prague' | 'jaffa' | 'hallstatt';

export type Status = 'draft' | 'pending' | 'published' | 'rejected' | 'removed';

export type Project = {
  id: string;
  title: string;
  place: string;
  country: string;
  builder: string;
  lat: number;
  lng: number;
  tag: string;
  story: string;
  /** Voxely's own artwork, for the example projects. */
  art?: ArtName;
  /** Builder screenshots. */
  images?: string[];
  downloadUrl?: string;
  game?: string;
  scale?: string;
  /** An example made by Voxely, not a real builder's upload. */
  demo?: boolean;
  mine?: boolean;
  createdAt?: string;
  /** From our server: a world file, likes, and where the project stands in review. */
  world?: { url: string; name: string; bytes: number };
  likes?: number;
  liked?: boolean;
  builderColor?: string;
  status?: Status;
  note?: string;
  /** OpenStreetMap identity of the real place, when known. */
  osm?: string;
};

export const GAMES = ['Minecraft Java', 'Minecraft Bedrock', 'Luanti', 'Other voxel game'];
export const TAGS = ['Landmark', 'City', 'Village', 'Harbor', 'Hometown', 'Nature', 'Street'];

// Example projects that show how Voxely works. Labelled as examples in the UI.
export const seedProjects: Project[] = [
  { id: 'kinderdijk', title: 'Windmills of Kinderdijk', place: 'Kinderdijk', country: 'Netherlands', builder: 'Voxely', lat: 51.883, lng: 4.633, tag: 'Landmark', story: 'Tall mills, a quiet canal and a field of golden wheat, rebuilt block by block.', art: 'windmill', scale: '1:2', demo: true },
  { id: 'prague', title: 'Prague Castle Hill', place: 'Prague', country: 'Czechia', builder: 'Voxely', lat: 50.091, lng: 14.401, tag: 'City', story: 'Spires, red roofs and the old town climbing up from the river.', art: 'prague', scale: '1:3', demo: true },
  { id: 'jaffa', title: 'Jaffa Old Port', place: 'Jaffa, Tel Aviv', country: 'Israel', builder: 'Voxely', lat: 32.054, lng: 34.751, tag: 'Harbor', story: 'Stone houses, fishing boats and sunset over the Mediterranean.', art: 'jaffa', scale: '1:1', demo: true },
  { id: 'hallstatt', title: 'Hallstatt Lakeside', place: 'Hallstatt', country: 'Austria', builder: 'Voxely', lat: 47.562, lng: 13.649, tag: 'Village', story: 'A tiny village between a green mountain and a still lake.', art: 'hallstatt', scale: '1:2', demo: true },
];
