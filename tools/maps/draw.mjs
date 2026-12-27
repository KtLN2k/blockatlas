// Draws src/art/world.svg and src/art/globe.svg from Natural Earth coastlines
// (public domain). Run: npm i --no-save world-atlas topojson-client d3-geo && node tools/maps/draw.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoGraticule10, geoMercator, geoOrthographic, geoPath } from 'd3-geo';

const world = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/land-110m.json')));
const land = feature(world, world.objects.land);

// Mercator between 76° north and 56° south: the same bounds as MAP in src/pages/Home.tsx.
const [W, NORTH, SOUTH] = [1000, 76, -56];
const y = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * W) / (2 * Math.PI);
const H = Math.round(y(NORTH) - y(SOUTH));
const flat = geoPath(geoMercator().scale(W / (2 * Math.PI)).translate([W / 2, y(NORTH)]).clipExtent([[0, 0], [W, H]])).digits(1);
writeFileSync('src/art/world.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#cfe6ea"/><path fill="#a8cf8e" stroke="#8dbb72" stroke-width=".8" stroke-linejoin="round" d="${flat(land)}"/></svg>`);

const globe = geoPath(geoOrthographic().rotate([-70, -28]).scale(196).translate([200, 200])).digits(1);
writeFileSync('src/art/globe.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="s" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#e4f2f2"/><stop offset="1" stop-color="#b3d6dc"/></radialGradient></defs><circle cx="200" cy="200" r="196" fill="url(#s)"/><path fill="none" stroke="#fff" stroke-opacity=".55" d="${globe(geoGraticule10())}"/><path fill="#8dc26f" stroke="#6fa953" stroke-width="1" stroke-linejoin="round" d="${globe(land)}"/><circle cx="200" cy="200" r="196" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".7"/></svg>`);
console.log(W, H);
