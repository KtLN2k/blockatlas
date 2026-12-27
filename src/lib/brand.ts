// The product's name and words. This is the only place that holds them.
// After a change run `npm run brand`: it makes the share picture again and lists
// what is left to do. The two halves are the dark and the green part of the logo.
const [dark, green] = ['Vox', 'ely'];
const name = dark + green;

export const BRAND = {
  dark, green, name,
  tagline: 'The world, built together',
  slogan: `They build the world. ${name} discovers the world being built.`,
};
/** Names nobody may take as a builder name: ours, now and earlier. */
export const OWN_NAMES = [name, 'BlockAtlas', 'Voxely', 'Mapwove'];
