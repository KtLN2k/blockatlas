import { describe, expect, it } from 'vitest';
import { seedProjects as builds, type Project } from '../../src/data/projects';
import { isSamePlace, knownPlaces, lookAround, placeFromQuery, placePath, type PlaceResult } from '../../src/lib/geo';

// The opening builds plus a few made-up entries, so the rules are tried on several kinds of name.
const extra = (id: string, title: string, place: string, lat: number, lng: number): Project => ({ ...builds[0], osm: undefined, id, title, place, lat, lng });
const seedProjects = [...builds, extra('prague', 'Prague Castle Hill', 'Prague', 50.091, 14.401), extra('jaffa', 'Jaffa Old Port', 'Jaffa, Tel Aviv', 32.054, 34.751), extra('netanya', 'Netanya Promenade at Sunset', 'Netanya', 32.321, 34.853), extra('louise', 'Lake Louise', 'Banff, Alberta', 51.425, -116.177), extra('amsterdam', 'Amsterdam Canal Ring', 'Amsterdam', 52.367, 4.904)];

const at = (name: string, lat: number, lng: number, extra: Partial<PlaceResult> = {}): PlaceResult => ({ name, displayName: name, lat, lng, ...extra });

describe('built or open', () => {
  it('Central Park is open while nobody built it', () => {
    expect(lookAround(knownPlaces[0], seedProjects).exact).toEqual([]);
  });
  it('a neighbour does not make a place built', () => {
    for (const p of [at('Ramat Gan', 32.0684, 34.8248), at('Tel Aviv University', 32.1133, 34.8044), at('Schiphol Airport', 52.3105, 4.7683)])
      expect(lookAround(p, seedProjects).exact, p.name).toEqual([]);
  });
  it('finds the build of the place itself', () => {
    expect(lookAround(at('Jaffa', 32.0504, 34.7522), seedProjects).exact.map((p) => p.id)).toEqual(['jaffa']);
    expect(lookAround(at('Netanya', 32.3286, 34.8567), seedProjects).exact.map((p) => p.id)).toEqual(['netanya']);
    expect(lookAround(at('Lake Louise', 51.4254, -116.1773), seedProjects).exact.map((p) => p.id)).toEqual(['louise']);
    expect(lookAround(at('Prague Castle', 50.0911, 14.4016), seedProjects).exact.map((p) => p.id)).toEqual(['prague']);
  });
  it('a school is not its whole city', () => {
    expect(lookAround(at('Shenzhen Middle School', 22.5556, 114.1168), seedProjects).exact.map((p) => p.id)).toEqual(['shenzhen-middle-school']);
    for (const p of [at('Shenzhen', 22.5445, 114.0545), at('Beijing', 39.9057, 116.3913), at('Sofia', 42.6977, 23.3217)]) expect(lookAround(p, seedProjects).exact, p.name).toEqual([]);
  });
  it('the same name on another continent is another place', () => {
    expect(isSamePlace(at('Amsterdam', 42.9387, -74.1882), seedProjects.find((p) => p.id === 'amsterdam')!)).toBe(false);
  });
  it('the same OpenStreetMap object is the same place whatever it is called', () => {
    const p = { ...seedProjects[0], osm: 'way/1' };
    expect(isSamePlace(at('גן', p.lat, p.lng, { osm: 'way/1' }), p)).toBe(true);
    expect(isSamePlace(at('גן', p.lat, p.lng, { osm: 'way/2' }), p)).toBe(false);
  });
  it('lists builds inside a city apart from builds of the city', () => {
    const telAviv = at('Tel Aviv', 32.0853, 34.7818, { bbox: [32.03, 32.15, 34.74, 34.85] });
    const r = lookAround(telAviv, seedProjects);
    expect(r.exact).toEqual([]);
    expect(r.inside.map((x) => x.p.id)).toEqual(['jaffa']);
    expect(r.nearby.map((x) => x.p.id)).not.toContain('jaffa');
  });
});

describe('place links', () => {
  it('survive a round trip with awkward names', () => {
    const p = at('100% Rock & Roll / "Café"', 1.5, -2.25, { country: 'Côte d’Ivoire', osm: 'way/12', bbox: [1, 2, -3, -2] });
    expect(placeFromQuery(placePath(p).slice('place?'.length))).toMatchObject({ ...p, displayName: p.displayName });
  });
  it.each(['', 'name=x', 'name=x&lat=&lng=', 'name=x&lat=91&lng=0', 'name=x&lat=0&lng=181', 'name=x&lat=a&lng=b', 'lat=1&lng=1'])('refuses %j', (q) => {
    expect(placeFromQuery(q)).toBeNull();
  });
  it('drops a malformed OpenStreetMap id', () => {
    expect(placeFromQuery('name=x&lat=1&lng=1&osm=javascript:alert(1)')!.osm).toBeUndefined();
  });
});
