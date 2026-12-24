import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {schoolLitterBinsLayout} from '../src/neighborhood/schoolLitterBinsLayout.ts';
import {LITTER_BIN_DIMENSIONS} from '../src/neighborhood/litterBinLayout.ts';
import {sportsSideFixturesLayout} from '../src/neighborhood/sportsSideFixturesLayout.ts';
const root='public/neighborhood/halle-oebisfelder/';
const data=JSON.parse(fs.readFileSync(root+'scene.json'));
const anchors=JSON.parse(fs.readFileSync('.private/neighborhood/references/school-litter-bin-marker-anchors.json'));
fs.writeFileSync('.private/neighborhood/references/school-litter-bins-registration.json',JSON.stringify({
  source:'orthophoto.jpg',sha256:createHash('sha256').update(fs.readFileSync(root+'orthophoto.jpg')).digest('hex'),
  userReference:'Seven numbered user comments on Google Maps, supplied 1218x1280 screenshot; 845x889 annotation viewport',
  referenceUrl:'https://www.google.com/maps/@51.4741055,11.9174909,215a,35y,2.24h/data=!3m1!1e3',
  registration:'Initial affine plan registration from three interpreted building corners; final ground placements follow DOP20, entrance and bench clearances. Coordinates are estimates, not surveys.',
  markerAnchors:anchors,sharedModel:'src/neighborhood/LitterBin.tsx',dimensions:LITTER_BIN_DIMENSIONS,
  bins:schoolLitterBinsLayout(data),retainedSportsBin:sportsSideFixturesLayout(data).bin,
  totalBins:8,addedBins:7,
  grade:'Original terrain triangle height at each post; no new platform or terrain edit',
  limitations:'Three plan ties establish approximate registration, not an independent accuracy measure. South-front markers refined outside wall and door apertures. Marker 5 follows the explicit bench-side instruction, west of the existing bench and clear of the car gate; its foliage-obscured raw marker is not a surveyed point. Original bin geometry/materials retained; no Google image pixels embedded.',
},null,2));
console.log('Registered seven new bins and the retained sports bin.');
