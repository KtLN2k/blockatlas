// A tiny map service for the tests: it knows two places by number, and that
// anything typed by hand near latitude 50 is in Czechia, otherwise in Fiji.
import { createServer } from 'node:http';

const PLACES = {
  W427818536: { osm_type: 'way', osm_id: 427818536, name: 'Central Park', display_name: 'Central Park, New York, United States', lat: '40.7825', lon: '-73.9655', boundingbox: ['40.7644', '40.8003', '-73.9816', '-73.9493'], address: { country: 'United States' } },
  R435514: { osm_type: 'relation', osm_id: 435514, name: 'Prague', display_name: 'Prague, Czechia', lat: '50.0874', lon: '14.4212', boundingbox: ['49.9419', '50.1774', '14.2244', '14.7067'], address: { country: 'Czechia' } },
};
let last = [];
createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (body) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (url.pathname === '/lookup' && url.searchParams.get('osm_ids') === 'N1') return send(last);
  if (url.pathname === '/lookup') return send([PLACES[url.searchParams.get('osm_ids')]].filter(Boolean));
  if (url.pathname === '/reverse') {
    const country = Math.abs(Number(url.searchParams.get('lat')) - 50) < 2 ? 'Czechia' : 'Fiji';
    last = [{ osm_type: 'node', osm_id: 1, name: 'Somewhere', display_name: `Somewhere, ${country}`, lat: url.searchParams.get('lat'), lon: url.searchParams.get('lon'), address: { country } }];
    return send(last[0]);
  }
  return send({ ok: true });
}).listen(8799, '127.0.0.1');
