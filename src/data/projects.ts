export type Status = 'draft' | 'pending' | 'published' | 'rejected' | 'removed';

/** Where an openly licensed build comes from, for builds that we added ourselves. */
export type Credit = {
  /** The people, as they name themselves. */
  people: string;
  licence: string;
  licenceFile: string;
  source: string;
  /** What we changed, which the licences ask us to say. */
  changes: string;
};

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
  /** Screenshots. A name ending in -1600.webp also exists as -640.webp. */
  images?: string[];
  game?: string;
  /** The version of the game it was saved in. */
  version?: string;
  scale?: string;
  /** Set when we added an openly licensed build, not its builder. */
  credit?: Credit;
  mine?: boolean;
  createdAt?: string;
  /** The world or schematic to download. No url while it exists only on the builder's own device. */
  world?: { url?: string; name: string; bytes: number; sha256?: string };
  /** From our server: likes, and where the project stands in review. */
  likes?: number;
  liked?: boolean;
  builderColor?: string;
  status?: Status;
  note?: string;
  /** OpenStreetMap identity of the real place, when known. */
  osm?: string;
};

export const GAMES = ['Minecraft Java', 'Minecraft Bedrock'];
/** The smallest picture that can be a screenshot of the game, in pixels. */
export const MIN_SHOT = { long: 640, short: 360 };
export const MAX_SHOTS = 6;
export const TAGS = ['Landmark', 'City', 'Village', 'Campus', 'Harbor', 'Hometown', 'Nature', 'Street'];

const shots = (name: string, large: number) => Array.from({ length: large }, (_, i) => `/builds/${name}-${i + 1}-1600.webp`);
const REPACKED = 'Screenshots cropped and resized. World repacked without player data.';

// Real Minecraft builds that their builders published under an open licence.
// tools/builds/prepare.py makes the pictures and downloads from the originals.
export const seedProjects: Project[] = [
  {
    id: 'bupt-xitucheng', title: 'BUPT Xitucheng Campus', place: 'Haidian, Beijing', country: 'China', builder: 'MC-BUPT team', lat: 39.9602, lng: 116.3519, osm: 'way/279303636', tag: 'Campus',
    story: 'The Beijing University of Posts and Telecommunications, from its gate to the main building, with the library garden, the dormitories and the gym. Made by a team at the university.',
    images: shots('beijing', 6), game: 'Minecraft Java', version: '1.15.2', world: { url: '/worlds/bupt-xitucheng.zip', name: 'bupt-xitucheng.zip', bytes: 19354758, sha256: '4a7b32e58ab8003905c1c3b0fff2abe7177c633a90a846dbe9e68583c5b5c07a' },
    credit: { people: 'Hu Zhongyu, Qiu Bo, Yao Chenyan, Zhang Wei and Tan Jian', licence: 'GNU GPL v3', licenceFile: '/licences/bupt-xitucheng.txt', source: 'https://github.com/tanjian1998/bupt_minecraft', changes: REPACKED },
  },
  {
    id: 'shenzhen-middle-school', title: 'Shenzhen Middle School', place: 'Luohu, Shenzhen', country: 'China', builder: 'FORMS team', lat: 22.5556, lng: 114.1169, osm: 'relation/7239128', tag: 'Campus',
    story: 'The east campus as it stood in 2010. Students and graduates worked on it from 2013 to 2020: classrooms, dormitories, canteens, the sports hall and the street outside.',
    images: shots('shenzhen', 4), game: 'Minecraft Java', version: '1.9.4', world: { url: '/worlds/shenzhen-middle-school.zip', name: 'shenzhen-middle-school.zip', bytes: 3093264, sha256: '77790146779abe44c00b6813e390d9fb76c4b7846a24c2bfefa562211d8aee69' },
    credit: { people: 'Zicong Su, Yizhou Pan and other contributors', licence: 'MIT licence', licenceFile: '/licences/shenzhen-middle-school.txt', source: 'https://github.com/ethernoy/FORMS', changes: REPACKED },
  },
  {
    id: 'sofia-applied-arts', title: 'School of Applied Arts', place: 'Vazrazhdane, Sofia', country: 'Bulgaria', builder: 'Eduard Georgiev', lat: 42.7049, lng: 23.3129, osm: 'way/267655402', tag: 'Landmark',
    story: 'The red school building on Slivnitsa Boulevard at full size, with its tower, its courtyard and a gallery inside. Paste it into any world of your own.',
    images: [1, 2, 3, 4].map((i) => `/builds/sofia-${i}.webp`), game: 'Minecraft Java', version: '1.21.3', scale: '1:1', world: { url: '/worlds/sofia-applied-arts.schem', name: 'sofia-applied-arts.schem', bytes: 82047, sha256: '5f74519b88e72b87dc19cec9832fe486e7bab07385a62c10b78d738205e58e9d' },
    credit: { people: 'Eduard Georgiev', licence: 'MIT licence', licenceFile: '/licences/sofia-applied-arts.txt', source: 'https://github.com/ergeorgiev/minecraft-schematics-world-structures', changes: 'Screenshots cut out of the builder’s collage. Schematic unchanged.' },
  },
  {
    id: 'southeast-university', title: 'Li Wenzheng Library', place: 'Jiangning, Nanjing', country: 'China', builder: 'SEU Minecraft team', lat: 31.8898, lng: 118.8141, osm: 'way/300030310', tag: 'Landmark',
    story: 'The library of Southeast University, inside and out, with sports courts and the campus laid out around it. The team stopped in September 2020, so some parts are only a frame.',
    images: ['/builds/nanjing-1.webp', ...shots('nanjing', 4).slice(1)], game: 'Minecraft Java', version: '1.12.2', world: { url: '/worlds/southeast-university.zip', name: 'southeast-university.zip', bytes: 13516262, sha256: '057bbce73b022b22159e120ee0c22a38894d8c058147f5412daf7dec159a3ca0' },
    credit: { people: 'SEU Minecraft team', licence: 'Apache License 2.0', licenceFile: '/licences/southeast-university.txt', source: 'https://github.com/Luciferbobo/Minecraft_SEU', changes: 'Screenshots cropped. World repacked without player data and without outer areas that hold only ground.' },
  },
];
