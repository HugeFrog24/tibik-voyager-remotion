import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {SPORTS_SIDE_FIXTURES} from '../src/neighborhood/sportsSideFixturesLayout.ts';
const root='public/neighborhood/halle-oebisfelder/';
const fixtures=Object.fromEntries(Object.entries(SPORTS_SIDE_FIXTURES).map(([id,f])=>[id,{...f,aerialPixel:f.center.map(v=>1250+v*5)}]));
fs.writeFileSync('.private/neighborhood/references/sports-side-fixtures-registration.json',JSON.stringify({
  source:'orthophoto.jpg',sha256:createHash('sha256').update(fs.readFileSync(root+'orthophoto.jpg')).digest('hex'),
  imageSize:[2500,2500],metersPerPixel:.2,registration:'local X/Z=(pixel-1250)*0.2; north-up',fixtures,
  annotationReferences:{
    binBench:{composition:'HalleSchoolSportsTable',viewport:[845,889],rectangle:[535.3334,222.6667,66.6666,14.6667],groundRayNearOriginalCenter:[49.74,7.94],ordering:'bench faces east, long axis north-south; bin beside south end, on the left in the SportsTable view; bench moved 0.2 m south for wall clearance'},
    cover:{composition:'HalleSchoolSports',viewport:[845,889],rectangle:[344.6667,320,43.3333,25.3333],groundRayNearCenter:[80.30,5.42],placement:'refined eastward within marked rectangle onto the faint round source patch in gravel'}
  },
  interpretation:'User-corrected school-side bench faces east toward the sports field; bin sits beside its south end. Cover is flush inside the red gravel apron, clear of the table pad, court markings and track.',
  limitations:'Positions are image/user-mark interpretations. The retained 20 cm aerial is too coarse to confirm bin/bench construction or an exact cover diameter; colors, dimensions and fittings are conservative estimates, not surveys. No independent accuracy residual is claimed.',
  preserved:'Existing table, two table benches, sports surfaces, source terrain and survey rasters unchanged.'
},null,2));
console.log('Saved sports-side fixture source registration.');
