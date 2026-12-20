// Milestone 4: builds src/content/guided-research.json (guided steps, record fields and shop checklists for routine
// maintenance) and src/content/guided-photo-assets.json (reference photo manifest) from research/automotive and
// research/photography. Every research id is asserted to exist, and every number written into owner-facing text must
// appear in the research it cites (the step's research action, its procedure record or a cited specification).
// Usage: node scripts/integrate-guided.mjs [--check]
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {providedGuidePhotos} from './provided-guide-photos.mjs';

const root=new URL('../',import.meta.url);
const json=path=>JSON.parse(readFileSync(new URL(path,root)));
const specs=json('research/automotive/specifications/specifications.json');
const sources=json('research/automotive/sources/sources.json');
const ledger=json('research/automotive/coverage/verification-ledger.json').operations;
const workflows=json('research/automotive/workflows/guided-garage-sessions.json');
const dependencies=json('research/automotive/workflows/dependencies.json');
const references=json('research/photography/photo-references.json');
const primary=json('research/photography/practical/recommended-primary-photographs.json');
const credits=json('src/content/photo-credits.json');
const wheelAssets=json('src/content/wheel-photo-assets.json');
const maintenanceReferences=json('src/content/maintenance-reference-selection.json');
const guideComparisons=json('src/content/guide-comparisons.json');

const procedures={};
// Video-guide records (no ledger entry): the job they guide and the owner-approved video they follow.
const videoGuides={
  'T-BRAKE-FLUID':['camry:brake-fluid','https://www.youtube.com/watch?v=jpiXOBRkZs4'],
  // Brake pads and rotors (owner, 2026-12-14; docs/video-research/brakes.md).
  'T-PADS-FRONT':['camry:pads-front','https://www.youtube.com/watch?v=qcGPRntO2Ws'],
  'T-PADS-REAR':['camry:pads-rear','https://www.youtube.com/watch?v=qcGPRntO2Ws'],
  'H-PADS-FRONT':['crv:pads-front','https://www.youtube.com/watch?v=IKz70RWweg8'],
  'H-PADS-REAR':['crv:pads-rear','https://www.youtube.com/watch?v=4TEQzGaFc0Q'],
};
const procedure=op=>procedures[op]??=(()=>{
  const folder=op.startsWith('T-')?'camry-hybrid':op.startsWith('H-')?'crv-awd':null;
  assert(folder,'Unknown operation '+op);
  const record=json(`research/automotive/procedures/${folder}/${op}.json`);
  assert.equal(record.operation_id,op);
  assert(ledger[op]||videoGuides[op]&&record.crosswalk===videoGuides[op][0]&&record.source===videoGuides[op][1],'Missing mechanical or owner-video crosswalk for '+op);
  return record;
})();
const actionIndex={};
const action=id=>{
  if(actionIndex[id])return actionIndex[id];
  const op=id.replace(/-P\d\d-STEP-.*$/,'');
  const found=procedure(op).guided_steps.find(step=>step.id===id);
  assert(found,'No research action '+id);
  return actionIndex[id]={...found,op};
};
const spec=id=>{
  const rows=specs.filter(row=>row.id===id);
  assert.equal(rows.length,1,'Expected one spec '+id);
  assert(sources.some(source=>source.id===rows[0].source_id),'Unknown source for '+id);
  return rows[0];
};

// ---------- numeric provenance ----------
const numbers=text=>[...String(text).matchAll(/\d+(?:\.\d+)?(?:\/\d+)?/g)].map(match=>match[0]);
const present=(token,corpus)=>new RegExp(`(?<![\\d])(?<!\\d\\.)${token.replace(/[./]/g,c=>'\\'+c)}(?![\\d])(?!\\.\\d)`).test(corpus);
function assertNumbers(text,corpus,where){
  for(const token of numbers(text))assert(present(token,corpus),`${where}: "${token}" in "${text}" is not in the cited research`);
}

// ---------- owner-facing helpers ----------
const fmt=value=>Array.isArray(value)?value.join('–'):String(value);
const cap=text=>text.charAt(0).toUpperCase()+text.slice(1);
// Owner wording for specs whose research name reads as jargon. A string replaces the name; a function gets the value
// with its unit. The value itself always comes from research.
const specWording={
  'T-BRAKE-LEVEL-SPEC-1':()=>'Brake fluid: FMVSS No.116 DOT 3 / SAE J1703 or DOT 4 / SAE J1704',
  'H-BRAKE-LEVEL-SPEC-1':()=>'Brake fluid: Honda Heavy Duty Brake Fluid DOT 3',
  'H-OIL-FILTER-SPEC-1':'Filter torque','T-PLUGS-SPEC-1':'Spark plug torque','H-PLUGS-SPEC-1':'Spark plug torque',
  'T-PLUGS-SPEC-2':'New plug gap','T-PLUGS-SPEC-4':'Used plug gap limit','H-PLUGS-SPEC-3':'Coil bolt torque',
  'H-TRANS-FLUID-SPEC-4':'Routine AWD refill, for reference','H-TRANS-FLUID-SPEC-6':'Level check bolt torque',
  'T-TRANS-FLUID-SPEC-2':value=>`Capacity: ${value}, for reference only. It isn’t how much a full change uses.`,
  'T-TRANS-FLUID-SPEC-9':value=>`Drain and refill cycles: ${value.replace(/ cycles$/,'')}`,
  'T-ENGINE-COOLANT-SPEC-3':()=>'Coolant: Toyota Super Long Life Coolant','T-INVERTER-COOLANT-SPEC-3':()=>'Coolant: Toyota Super Long Life Coolant',
  'T-ENGINE-COOLANT-SPEC-1':'Capacity','T-INVERTER-COOLANT-SPEC-1':'Capacity',
  'T-ENGINE-COOLANT-SPEC-2':'Drain hose inside diameter','T-INVERTER-COOLANT-SPEC-2':'Drain hose inside diameter',
  'T-COOL-LEVEL-SPEC-1':'Leak test pressure','T-INV-LEVEL-SPEC-1':'Leak test pressure',
  'H-ENGINE-COOLANT-SPEC-3':'Refill amount','H-ENGINE-COOLANT-SPEC-4':'Block drain bolt torque',
  'T-CALIPER-SPEC-1':'Caliper bracket bolts','T-CALIPER-SPEC-2':'Caliper slide bolts','T-CALIPER-SPEC-3':'Caliper bracket bolts',
  'T-CALIPER-SPEC-4':value=>`Caliper slide bolts, new: ${value}`,'H-CALIPER-SPEC-2':'Caliper bracket bolts','H-CALIPER-SPEC-1':'Caliper bolts',
  'H-CALIPER-SPEC-4':value=>`Caliper bracket bolts, new: ${value}`,'H-CALIPER-SPEC-3':'Caliper bolts',
};
// Page numbers in the linked US gasoline owner's manual.
const specLocators={
  'H-DIFF-FLUID-SPEC-1':'H-OM: printed p651',
  'H-DIFF-FLUID-SPEC-2':'H-OM: printed p651',
};
function specEntry(item,context=''){
  const [id,text]=Array.isArray(item)?item:[item];
  const row=spec(id);
  const evidence=row.source_evidence?.find(entry=>entry.source_id===row.source_id)??row.source_evidence?.[0];
  const unit=row.unit&&row.unit!=='qualitative'?' '+row.unit:'';
  const wording=specWording[id];
  const shown=text??(typeof wording==='function'?wording(fmt(row.value)+unit):`${wording??cap(row.name)}: ${fmt(row.value)}${unit}`);
  assertNumbers(shown,JSON.stringify(row)+context,'spec '+id);
  return {text:shown,source:id,section:specLocators[id]??(evidence?`${row.source_id}: ${evidence.section}`:row.source_id)};
}
// ---------- reference photos ----------
const locationKinds=/-(LOC|ACCESS|DETAIL\d?|FILL|DRAIN|STAND|FRONT|REAR|CLIP|CLAWS|KEEP-OUT|REINSTALL|RESERVOIR-MARK|PIT|SEAT|CUP)$/;
const specific=/^(Exact vehicle|Verified compatible|Manufacturer diagram|Vehicle-specific diagram|Same-generation diagram)/;
const primaryIds=new Set(primary.flatMap(row=>row.primary_stages.flatMap(stage=>stage.reference_ids)));
// Images cached privately in public/guide/local-guided/ (gitignored). Only iFixit guide images, which iFixit licenses
// under CC BY-NC-SA 3.0 (https://www.ifixit.com/Info/Licensing, checked 2026-12-02), were downloaded; every other
// reference stays link-only. Hashes were taken when the files were cached; the script re-verifies a present file.
const ifixitRights='iFixit guide image, CC BY-NC-SA 3.0 (iFixit licensing page); cached privately with attribution, not redistributed.';
const cached={
  PR0032:['2026-12-03',592,444,'fb87ba22e7e850502b16f3ce01085369d242505e08e42e049990fc1e5722438c','f334f71b8cc431bb584f8aff1519fda34fa1df8f392385d5ee567a36fc6a89e2'],
  PR0033:['2026-12-03',592,444,'3b3ab3de00cbe5ec526a4843166213af7dd41f27718d8bce841579c87fb382d0','23a5da500f45ad6c44694d5423f9c003c84e6a230d4922a207c2a53d9c53ed4c'],
  PR0034:['2026-12-03',592,444,'87162c654e9141e7d5ce22a95cd4234f9ace7498a8ab8616fc7d200a734fca22','11a5876286c8a7dda18e2afdf23c5c9aee36fd485af5cd36f29683973685ef55'],
  PR0350:['2026-12-03',592,444,'9795d0985fc9db9479c7b7c1efb2014913fe811d585a097eb2e32b97eb48806c','037e0c3aa303f5eb1782446517fcb1fa6faa38309a6d26f95aea447ed123d0ca'],
  PR0448:['2026-12-02',592,444,'bed7a6baa192f82c478a66d0b80fc92a418395cb266075aab33ed980bbcbd376','8c4f62476e118d07bcbb1b5ca2bc1f818c25b49d95fd971a0ff32988b9bb579d'],
  PR0449:['2026-12-02',592,444,'d7970bf63b1850d9d34d8f1a52c35ef9bde2e1d57632c873b8888782240b522b','fa11bc98119090ed6e038aa4b9bdbabf0def1bba56f8da2040d69a6d8c80ba1b'],
  PR0450:['2026-12-02',592,444,'b77826bb90912192eaa5d901fe39427b438ee5e3853c531afca6bef49f9fc3b7','fa5bfe6392acd91dea26d5ff8abaec6bad55ae75898c7b2228968b66ceff0436'],
  PR0451:['2026-12-02',592,444,'fa9fcbef172821a3a7b52bd15b56b47aa4aaa6c9109429a073b651cf36352b66','76f1d4d2471135a3c6e389d0bccca0927b9a820a8ef3800095962bce222a5751'],
  PR0052:['2026-12-02',592,444,'ee9f03cae8f0f85a9664aaf0097b4900ec5f88e4f205b83f53b3401d3879085c','902c5cf02dfca9ecb695950c4e8b99dee67c2450c05a9808f436bbb7ff7f0ff2'],
  PR0053:['2026-12-02',592,444,'dd850e652f984f1af3c8b0e7914bf1f4ce8586a20771bdd0d3949b5566377ce9','8ebe1f478d299c76b16caa6b5205eb34e3713251fca060b21977b7fcd819ade0'],
  PR0054:['2026-12-02',592,444,'ad7e091d1c62c988667c765c7faf588ecc2cb549cfc63b99b0c9daca4175e9dd','a1b2eec9961704d1d673aa276b41abcc39407daa7d0a705270c892214fa8e57c'],
  PR0055:['2026-12-02',592,444,'de9dff96f500c43a8eb5fb3e468f1db6db69a8aefe4da6fd176a036ff4e2924b','2f8b2123375ffbe9703e0029c28f03ca79790e92b62b6ee1723b86279677127a'],
  PR0056:['2026-12-02',592,444,'cf7a4d87d3319e79bde3f95b853fff92fcf481ab4e419a9e2ac07598a2190523','610e8da374091c416889fd5de7adb897e51261e8b3bd730844f86fad564e42eb'],
  PR0395:['2026-12-02',592,444,'35446811d11b68c65730d5c09a9ab066f453222cd99c4bbe51a45e9601b324b8','7e0795513afb081357541191acf01c4676a542df03ecdc862bd2a3814fe3e78a'],
  PR0396:['2026-12-02',592,444,'0f9aa7dc0528c40155998fda2653fc387fecaaef00a95ff06b2b26766d8740f5','2db848531c3439cf80203ad1de6eb793e5a7d5ecdb4ad9f3b0016e34edc0d99c'],
  PR0397:['2026-12-02',592,444,'99ae4b800b0ea6808079b1ef2121493976b2d4e661e37cb64e3c2b4262f34afe','768bc59aabe269a8d66edfaefe0986280a63d4bafe2ff3060139d7f65e6cd644'],
  PR0398:['2026-12-02',592,444,'073b2db3ac0e66c90069a1aca89cea6d58b7972ad9b6f6aa8160d67d0d5b1a94','6c04bc935cd60a3a3c0d3ae28f9624c67a1ad9648621fceb17075afb95ea10d1'],
  PR0400:['2026-12-02',592,444,'e312b9bfc5e67e82175284c2f0cc7689cf90da0e12b06c33e66fbbb38c24ca82','d163cedea0d8d3e59bc452e2cb53e8d8ffabb6b2179248c6481affc5c13232cf'],
};
// Every other referenced image, downloaded by scripts/fetch-guided-photos.mjs for the owner's private use on this LAN
// app (owner decision 2026-12-03). Same record shape as above.
// Sources that no longer serve the image (checked 2026-12-03): PR0327's domain now serves an unrelated spam site, PR0362's
// listing was removed, PR0073's host times out. Never link to them.
const deadRefs=new Set(['PR0073','PR0327','PR0362']);
const providedById=Object.fromEntries(providedGuidePhotos.map(photo=>[photo.id,photo]));
const providedCache=json('scripts/provided-guide-cache.json');
const providedViews=Object.fromEntries(providedGuidePhotos.map(({id,view,title,point})=>[view,{
  ref:id,crop:null,marks:point?[{id:'part',x:point[0],y:point[1],label:title}]:[],
}]));
assert.equal(Object.keys(providedById).length,providedGuidePhotos.length,'Duplicate supplied photo id');
assert.equal(Object.keys(providedViews).length,providedGuidePhotos.length,'Duplicate supplied photo view');
const photoViews={...json('src/content/photo-views.json'),...providedViews};
const fetchedCache=existsSync(new URL('scripts/guided-photo-cache.json',root))?JSON.parse(readFileSync(new URL('scripts/guided-photo-cache.json',root),'utf8')):{};
for(const [id,row] of Object.entries(fetchedCache))if(!cached[id])cached[id]=[row.checkedOn,row.width,row.height,row.sourceSha256,row.cachedSha256];
const privateRights=usage=>`${usage} Cached locally for the owner's private use on their own network (owner decision 2026-12-03); not redistributed.`;
// Committed Wikimedia images already credited in src/content/photo-credits.json.
const committed=Object.fromEntries(credits.map(({id})=>['C-'+id,id]));
const committedTitles={
  'C-filter-dust':'Dust trapped in engine air filter pleats',
  'C-filter-pair':'Used and new air filters side by side',
  'C-cabin-debris':'Leaf debris in a cabin air filter',
  'C-cv-split':'Split in a rubber CV-boot fold',
  'C-rotor-scored':'Circular grooves worn into a brake rotor',
  'C-rotor-damage':'Brake rotor with severe material loss',
  'C-steering-joint':'Outer tie rod end and its rubber dust boot',
  'C-chassis':'Exhaust and suspension seen from beneath a vehicle',
};
// Images found after the research closed (owner requests 2026-12-03): on-car photos and manual figures, kept with their
// provenance and cached like the research references (scripts/fetch-guided-photos.mjs --file <id> <image>).
const cckOil='https://www.carcarekiosk.com/video/2017_Honda_CR-V_EX_1.5L_4_Cyl._Turbo/oil/change_oil_and_oil_filter';
const cckVideo='https://d2n97g4vasjwsk.cloudfront.net/2017%20Honda%20CR-V%20EX%201.5L%204%20Cyl.%20Turbo%2FOil%20-%20Change%20Oil%20and%20Oil%20Filter.mp4';
const cckFrame=(title,seconds)=>({title,creator:'CarCareKiosk (Hans Angermeier)',sourcePage:cckOil,directUrl:cckVideo,locator:`Video frame at ${seconds} s`,
  usage:'Link to original source; respect copyright.',limitations:'2017 CR-V EX 1.5L turbo (same generation and engine), from underneath; video frame with the site watermark cropped out.',
  applicability:'Verified compatible assembly'});
const hondaOM=(title,page)=>({title,creator:'American Honda, 2021 CR-V Owner’s Manual',
  sourcePage:`https://content.services.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.PDF#page=${page}`,directUrl:null,locator:`PDF page ${page}`,
  usage:'Manufacturer publication; respect copyright.',limitations:'Owner’s manual drawing.',applicability:'Exact vehicle'});
const hondaSM=(title,section,file,page)=>({title,creator:'American Honda, 2017–2023 CR-V service manual (US)',
  sourcePage:`https://www.jdmfsm.info/Auto/Japan/Honda/Crv/2017-2023%20CR-V%20RW%20RT%20Service%20Manual%20USDM/${file}.pdf`,directUrl:null,
  locator:`${section}, PDF page ${page}`,usage:'Manufacturer service information; respect copyright.',
  limitations:'Service manual drawing covering 2017–2023 CR-V; confirm on your engine.',applicability:'Verified compatible assembly'});
const toyotaOM=(title,index)=>({title,creator:'Toyota, 2021 Camry Hybrid Owner’s Manual',
  sourcePage:`https://www.carmanualsonline.info/toyota-camry-hybrid-2021-owners-manual-in-english/${index}`,
  directUrl:`https://www.carmanualsonline.info/img/14/42473/w960_42473-${index}.png`,locator:`Printed p.${index+1}`,
  usage:'Manufacturer publication; respect copyright.',limitations:'Owner’s manual page; the view crops it to the figure.',applicability:'Exact vehicle'});
const toyotaRM=(title,figure)=>({title,creator:'Toyota repair manual (via Mitchell)',sourcePage:'https://estimate.mymitchell.com/t3Portal/document/rm/RM33B0U/',
  directUrl:`https://estimate.mymitchell.com/t3Portal/document/rm/RM33B0U/images/${figure}.png`,locator:`Figure ${figure}`,
  usage:'Manufacturer service information; respect copyright.',limitations:'Repair manual drawing.',applicability:'Exact vehicle'});
const camryCoolantRM=(title,figure)=>({...toyotaRM(title,figure),applicability:'Manufacturer diagram',
  sourcePage:'https://estimate.mymitchell.com/t3Portal/document/rm/RM33B0U/xhtml/RM1000000015746.html?hashId=RM1000000015746_02_0001&linkId=d1654e445'});
const hondaBeltFigure=(title,figure,section)=>({title,creator:'Honda, U.S.A., Inc.',
  sourcePage:`https://lemon-manuals.org.ua/Honda/2021/CR-V%20EX%2C%20AWD/Repair%20and%20Diagnosis/Engine%20Mechanical/Cooling%20System%20%28Mechanical%29/Engine%20Cooling%20System%20-%20Testing%20%26%20Troubleshooting%20%28Except%20Hybrid%29/Removal%2C%20Installation%20%26%20Inspection/Drive%20Belt%20Removal%2C%20Installation%2C%20and%20Inspection%20%281.5%20L%20Engine%29/${section}/`,
  directUrl:`https://lemon-manuals.org.ua/images25/${figure}/`,locator:`Figure ${figure}`,
  usage:'Manufacturer service information; respect copyright.',limitations:'2021 CR-V 1.5L turbo service manual illustration.',applicability:'Manufacturer diagram'});
const camryFilterFrame=(title,seconds)=>({title,creator:'CarCareKiosk (Hans Angermeier)',
  sourcePage:'https://www.carcarekiosk.com/video/2022_Toyota_Camry_Hybrid_XLE_2.5L_4_Cyl._FHEV/air_filter_engine/replace',
  directUrl:'https://d2n97g4vasjwsk.cloudfront.net/2022%20Toyota%20Camry%20Hybrid%20XLE%202.5L%204%20Cyl.%20FHEV%2FAir%20Filter%20Engine.mp4',
  locator:`Video frame at ${seconds} s`,usage:'Source copyright retained.',
  limitations:'Demonstrated on the 2022 Camry Hybrid XLE. Clip and cover layout matches the 2021 Hybrid LE reference.',
  applicability:'Verified compatible assembly'});
const addedRefs={
  PV0201:toyotaOM('Floor mat retaining hooks',23),
  PV0202:toyotaOM('Wiper service position and lifting the wipers',245),
  PV0203:toyotaOM('Washer fluid',449),
  PV0204:toyotaOM('Tire and loading information label location',469),
  PV0205:toyotaOM('Checking tire pressure',470),
  PV0206:toyotaOM('Air conditioning filter removal',474),
  PV0207:toyotaOM('Light bulb locations',487),
  PV0208:toyotaOM('Loosening the wheel nuts',529),
  PV0209:toyotaOM('Removing the wheel nuts and tire',530),
  PV0221:toyotaRM('Ignition coil connectors and bolts','A406038'),
  PV0222:toyotaRM('Spark plugs','A406039'),
  PV0223:toyotaRM('Engine cover clips','A407597'),
  PV0224:toyotaRM('Lifting off the engine cover','A409241'),
  PV0225:toyotaRM('Spark plug electrode gap','A260264C04'),
  PV0240:camryCoolantRM('Toyota EGR hose retainer release','A406290C02'),
  PV0241:camryCoolantRM('Toyota EGR hose retainer seated','A406292C02'),
  PV0230:{
    title:'Direction-of-rotation arrow molded into a tire sidewall',creator:'Continental Tire',
    sourcePage:'https://continentaltire.zendesk.com/hc/en-us/articles/44339234251668-Mounting-of-Tires-with-Directional-and-Asymmetrical-Tread-Patterns',
    directUrl:'https://continentaltire.zendesk.com/hc/article_attachments/44341019675540',locator:'Figure 5',
    usage:'Manufacturer technical article; source copyright retained.',limitations:'Sample sidewall marking. Read the arrow on the tire fitted to your car.',
    applicability:'General educational example',
  },
  PV0231:camryFilterFrame('Airbox spring clips released',10),
  PV0232:camryFilterFrame('Airbox lid lifted with the filter out',18),
  PV0233:camryFilterFrame('Filter sitting flat in the lower airbox',25),
  PV0234:camryFilterFrame('Airbox lid seated back on the housing',37),
  PV0101:hondaOM('Engine oil drain bolt and washer',581),
  PV0102:hondaOM('Windshield washer reservoir cap',587),
  PV0103:hondaOM('Under-hood fluid caps, dipstick and battery',576),
  PV0104:hondaOM('Front wiper blade release tab',593),
  PV0105:hondaOM('Front wiper rubber, holder and cap',594),
  PV0106:hondaOM('Rear wiper arm',595),
  PV0107:hondaOM('Rear wiper rubber in its holder',596),
  PV0108:hondaOM('Tire and loading information label',598),
  PV0109:hondaOM('Loosening the wheel nuts',622),
  PV0110:hondaOM('Wheel nuts and wheel removed',624),
  PV0111:hondaOM('Maintenance Minder reset screens',575),
  PV0112:hondaOM('12 V battery under the hood',606),
  PV0113:hondaOM('Battery positive terminal',630),
  PV0114:hondaSM('Dust and pollen filter behind the glove box','09 Heating & Air Conditioning','09%20Heating%20%26%20Air%20Conditioning',269),
  PV0115:hondaSM('Spark plug inspection points','05 Starting, Charging, Ignition & Cruise','05%20Starting%2C%20Charging%2C%20Ignition%20%26%20Cruise',575),
  PV0116:hondaSM('Spark plug electrode gap','05 Starting, Charging, Ignition & Cruise','05%20Starting%2C%20Charging%2C%20Ignition%20%26%20Cruise',576),
  PV0117:hondaSM('Ignition coils and spark plugs','05 Starting, Charging, Ignition & Cruise','05%20Starting%2C%20Charging%2C%20Ignition%20%26%20Cruise',580),
  PV0120:{...hondaOM('CR-V front headlights, indicators, running lights and fog lights',12),applicability:'Manufacturer diagram'},
  PV0121:{...hondaOM('CR-V rear brake lights, taillights, reverse and plate lights',12),applicability:'Manufacturer diagram'},
  PV0122:hondaBeltFigure('Honda 1.5T drive belt routing','GHH426706','Removal%20and%20Installation'),
  PV0123:hondaBeltFigure('Honda 1.5T belt tensioner pointer and normal range','GHH426708','Inspection'),
  PV0124:{...hondaOM('Honda tire rotation patterns for tires with and without rotation marks',605),applicability:'Manufacturer diagram'},
  PV0001:cckFrame('CR-V 1.5T engine oil drain bolt on the oil pan',62),
  PV0002:cckFrame('CR-V under cover with the metal lid installed',262),
  PV0003:cckFrame('Phillips screw holding the under cover lid',282),
  PV0004:cckFrame('Slotted quarter-turn fastener on the under cover lid',254),
};
// Superseded by on-car photos (owner: a bolt in a hand or a part on a bench doesn't show where it is).
const supersededRefs=new Set(['PR0409','PR0443']);
const usedRefs=new Set(Object.values(maintenanceReferences).flatMap(tasks=>Object.values(tasks).flatMap(steps=>Object.values(steps).flat())));
function autoRefs(researchIds,op){
  const reqs=researchIds.flatMap(id=>action(id).photo_requirement_ids??[]);
  const picked=[];
  for(const req of reqs){
    const needsSpecific=locationKinds.test(req);
    const candidates=references.filter(ref=>ref.photographic_requirement_ids.includes(req)
      &&(!needsSpecific||specific.test(ref.vehicle_applicability_classification)));
    candidates.sort((a,b)=>score(b,op)-score(a,op)||a.id.localeCompare(b.id));
    if(candidates[0]&&!picked.includes(candidates[0].id))picked.push(candidates[0].id);
  }
  return picked.slice(0,3);
}
function score(ref,op){
  return (cached[ref.id]?4:0)+(primary.some(row=>row.operation_id===op&&row.primary_stages.some(stage=>stage.reference_ids.includes(ref.id)))?2:0)
    +(/^Exact vehicle/.test(ref.vehicle_applicability_classification)?1:0);
}

// ---------- record fields (completion_contract.evidence_fields) ----------
// Owner-readable labels. Synonymous research fields collapse into one app field; the research ids stay listed in `source`.
const evidence={
  oil_grade:['oil-grade','Oil used (grade and brand)','text'],
  quantity_added_l:['amount-added','Amount added','number','L'],added_l:['amount-added'],quantity_l:['amount-added'],
  drained_l:['amount-drained','Amount drained (approximate)','number','L'],
  filter_replaced:['filter-replaced','Oil filter replaced','yes-no'],
  washer_replaced:['washer-replaced','New drain washer fitted','yes-no'],washer:['washer-replaced'],
  drain_torque_nm:['drain-torque','Drain plug torque','number','N·m'],plug_torque:['drain-torque'],
  final_level:['final-level','Final level','text'],dipstick:['final-level'],dipstick_level:['final-level'],
  leak_status:['leak-check','Leak check result','text'],leak:['leak-check'],leak_check:['leak-check'],leaks:['leak-check'],
  reset_status:['reset-status','Maintenance reminder reset','text'],
  part:['filter-part','Part number fitted','text'],filter_part:['filter-part'],new_part:['filter-part'],
  old_seal_removed:['old-gasket-off','Old filter gasket came off','yes-no'],old_gasket_removed:['old-gasket-off'],
  new_seal_oiled:['new-gasket-oiled','New gasket oiled','yes-no'],
  tightening_method:['filter-tightening','Filter tightened by (torque or 3/4 turn)','text'],installation_method:['filter-tightening'],torque_or_turn:['filter-tightening'],
  warm_off_wait:['warm-off-wait','Engine warm, off and waited','yes-no'],
  oil_added_ml:['oil-topped-up','Oil topped up','number','mL'],
  circuit:['reservoir','Reservoir checked','text'],level_state:['level','Level against the marks','text'],
  temperature_condition:['checked-cold','Checked cold','yes-no'],fluid_added:['fluid-added','Fluid added (product and amount)','text'],
  leak_observation:['leak-check'],disposition:['follow-up','Follow-up needed','text'],
  fluid_product:['fluid-added'],volume_added:['fluid-added'],front_spray:['front-spray','Front washer spray reaches the glass','yes-no'],
  rear_spray_if_equipped:['rear-spray','Rear washer spray reaches the glass (if fitted)','yes-no'],
  replaced_or_inspected:['filter-work','Replaced or inspected','text'],media_condition:['media','Filter condition','text'],
  seal_condition:['seal','Seal condition','text'],
  orientation:['orientation','Fitted orientation (UP or airflow mark)','text'],contamination:['contamination','Debris or contamination found','text'],
  blower_check:['blower','Blower airflow normal after','yes-no'],
  chemistry:['battery-type','Battery type (label)','text'],label_rating:['battery-rating','Battery rating (label)','text'],
  temperature:['battery-temp','Battery temperature at test','text'],terminal_condition:['terminals','Terminal condition','text'],
  case_condition:['case','Case condition','text'],hold_down:['hold-down','Hold-down secure','yes-no'],test_result:['battery-test','Tester result','text'],
  blade_position:['blade','Blade checked','text'],edge:['edge','Rubber edge condition','text'],retainer:['retainer','Blade retainer seated','yes-no'],
  wet_test:['wet-test','Wet-glass wipe test','text'],
  lamp_function:['lamp','Lamp and function','text'],side:['side','Side','text'],operates:['operates','All fitted lamps work','yes-no'],
  lens:['lens','Lens condition','text'],condensation:['condensation','Moisture inside a lens','text'],
  grille_condition:['grille','Intake grille condition','text'],filter_condition:['hv-filter','Intake filter condition','text'],
  cleaning:['vacuumed','Vacuumed','yes-no'],warning:['warning','Warning message','text'],
  mat_fit:['mat-fit','Correct mat, single layer','yes-no'],anchor_left:['anchor-left','Left retainer engaged','yes-no'],
  anchor_right:['anchor-right','Right retainer engaged','yes-no'],pedal_clearance:['pedal-clearance','Pedals clear through full travel','yes-no'],
  observed_indicator:['indicator','Reminder or Minder code shown before reset','text'],completed_items:['completed-items','Items completed','text'],
  reset_selection:['reset-selection','Item reset','text'],reset_result:['reset-result','Display after reset','text'],
  cylinder:['cylinders','Cylinders done','text'],removed_plug_condition:['old-plugs','Old plug condition','text'],
  gap_mm:['gap','New plug gap','number','mm'],plug_torque_nm:['plug-torque','Plug torque','number','N·m'],
  coil_torque_nm:['coil-torque','Coil bolt torque','number','N·m'],post_service_running:['running','Runs normally, no warnings','yes-no'],
  tire_id:['tires','Tires moved','text'],original_corner:['from','Original positions','text'],destination:['to','New positions','text'],
  destination_corner:['to'],torque_nm:['wheel-torque','Wheel nut torque','number','N·m'],wheel_torque_nm:['wheel-torque'],
  cold_pressure:['pressure','Cold pressures set','text'],cold_pressure_by_corner:['pressure'],
  initialization:['tpms'],learning:['tpms-learning','TPMS learning finished','text'],tpms:['tpms','TPMS reset or calibration','text'],tpms_status:['tpms'],
  tread_minimum:['tread-min','Lowest tread depth','number','/32 in'],
  floor:['floor','Work surface','text'],jack_rating:['jack','Jack rating','text'],stand_rating:['stands','Stand rating','text'],
  point_id:['points','Support points used','text'],saddle:['saddle','Saddle fit','text'],chocks:['chocks','Chocks set','yes-no'],
  stability:['stable','Stable on stands','yes-no'],
  fluid:['fluid','Fluid used','text'],product:['fluid'],coolant_product:['fluid'],
  drained_volume:['amount-drained'],refill_l:['amount-added'],total_atf_used_l:['amount-added'],
  magnet_condition:['magnet','Drain plug magnet condition','text'],level:['final-level'],cold_level:['final-level'],
  level_mm_below_lip:['final-level'],post_drive_level_mm:['post-drive','Level after the check drive','text'],post_drive_recheck:['post-drive'],
  plug_torques:['plug-torques','Drain and fill plug torque','text'],drain_torque:['plug-torques'],fill_torque:['plug-torques'],check_torque:['plug-torques'],
  bleeder_torque:['plug-torques'],awd_post_test:['awd-test','AWD post-service check, warning off','yes-no'],
  pump_bleed:['pump-bleed','Pump bleed done','yes-no'],pump_check:['pump-bleed'],bleed_complete:['bleed','Air bled, level stable','yes-no'],
  fan_cycles:['bleed'],circulation:['bleed'],pump_noise:['pump-noise','Pump noise after','text'],cooler_valve_body:['cooler-valve','Cooler valve body fitted','text'],
  wheel_sequence:['bleed-order','Bleed order used','text'],bubble_free_by_corner:['bleed'],pedal:['pedal','Pedal firm afterwards','yes-no'],
  interim_cycles_completed:['cycles','Drain and refill cycles done','text'],tilt_degrees:['tilt','Car level within the limit','text'],
  inspection_mode_cycle_seconds:['cycles'],
};
function recordFields(ops){
  const fields=new Map();
  for(const op of ops)for(const name of procedure(op).completion_contract.evidence_fields){
    const entry=evidence[name];
    assert(entry,`No owner label for evidence field ${name} (${op})`);
    const base=entry.length>1?entry:Object.values(evidence).find(row=>row[0]===entry[0]&&row.length>1);
    assert(base,'No base label for '+name);
    const [id,label,kind,unit]=base;
    const field=fields.get(id)??{id,label,kind,unit:unit??'',required:false,source:[]};
    if(kind==='number')field.min=0;
    if(!field.source.includes(op+'.'+name))field.source.push(op+'.'+name);
    fields.set(id,field);
  }
  return [...fields.values()].map(field=>({...field,source:field.source.join(', ')}));
}
const shopPhases=workflows.find(row=>row.id==='WF-SHOP');
assert(shopPhases&&shopPhases.phases.length===3);
const shop=fields=>[
  'Give the shop the list of what’s due. Ask for measured values, not just pass or fail.',
  `Ask for these on the invoice: ${fields.filter(field=>!/^(reservoir|checked-cold|blade|side|warm-off-wait)$/.test(field.id)).map(field=>/^[A-Z][a-z]/.test(field.label)?field.label[0].toLowerCase()+field.label.slice(1):field.label).slice(0,10).join('; ')}.`,
  'Enter only what the paperwork shows. Anything it doesn’t show stays due.',
];

// ---------- step builder ----------
// S(key, researchIds, label, instruction, options). researchIds[0] is the step's provenance; the others also support it.
const S=(key,research,label,instruction,options={})=>({key,research:[research].flat(),label,instruction,...options});
// Warnings (reports/Concise warnings for Garage.md): name the part, never "it"; end on a safe action, not a bare "stop";
// no sentence over 20 words, about 25 in all.
function assertWarning(text,where){
  if(!text)return;
  assert(!/\b(it|its)\b/i.test(text),`${where}: warning says "it" instead of naming the part: ${text}`);
  assert(!/\bstop\b/i.test(text),`${where}: warning says "stop" instead of the safe action: ${text}`);
  const words=sentence=>sentence.split(/\s+/).filter(Boolean).length;
  for(const sentence of text.split(/(?<=[.!?])\s+/))assert(words(sentence)<=20,`${where}: warning sentence over 20 words: ${sentence}`);
  assert(words(text)<=26,`${where}: warning over 26 words: ${text}`);
}

// Which of the job's own tools and parts a step uses. Matched against the step's text and the research action's tool note;
// never adds anything outside the job's lists. A step may override with item.tools / item.parts.
const toolCues={
  'Floor jack':/\bjack\b(?!\s*stand)|jacking/i,'Jack stands':/\bstands?\b/i,'Wheel chocks':/chock/i,
  'Drain pan':/drain pan|catch pan|position (the )?pan|pan under|drains? into/i,'Six-point drain plug socket':/six-point|6-point|drain (plug|bolt)/i,
  'Torque wrench':/torque|N·m/i,'Filter wrench':/filter wrench|cup wrench|09228|remove the (old )?filter|loosen the filter/i,
  'Funnel':/refill|funnel|add (approved |the )?oil|top.?up|\bpour/i,'Gloves':/gloves?|hot oil/i,'Safety glasses':/glasses|eye protection/i,
  'Under-cover fastener tools':/under ?cover|screws?\b|clips?\b|fasteners?/i,'Phillips screwdriver':/screws?\b|fasteners?/i,'Flat-blade screwdriver':/clips?\b|pry|fasteners?/i,
  '8 mm socket and ratchet':/8 mm|bolts?\b|ratchet/i,'14 mm spark plug socket':/plug socket|(remove|install|thread|tighten)\b.*\bplugs?\b/i,
  'Diagnostic scan tool':/scan tool|techstream|stored codes?|trouble codes?|learned value/i,'Flashlight':/flashlight|torch|look (inside|into|under|behind)/i,
  'Vacuum with nozzle':/vacuum/i,'Tire pressure gauge':/pressure|psi/i,'Tread-depth gauge':/tread/i,'Wheel nut socket':/wheel nuts?|lug/i,
  'Compatible 12V battery tester':/tester|test the battery|voltage/i,'10 mm socket and ratchet':/clamp|J-bolt/i,'Hold-down socket and extension':/hold-down bolt/i,'Rag':/\brag\b|wipe/i,
};
const partCues=[
  [/washer/i,/washer|drain (plug |bolt )?gasket/i],
  [/oil filter/i,/(fit|install|spin on|lubricate)\b[^.]*\bfilter\b(?![\s’']*(s\b)?\s*(wrench|cover))/i,true],
  [/engine oil/i,/refill|add (approved |the )?oil|top.?up|\bpour|lubricate|film of (clean )?oil/i],
  [/air filter/i,/(new|install|fit|insert|replace)\b[^.]*\b(filter|element)\b(?![\s’']*(s\b)?\s*(wrench|cover))/i,true],
  [/spark plugs/i,/(install|new|thread|fit)\b[^.]*\bplugs?/i],[/anti-seize/i,/anti-seize/i],
  [/wiper rubber/i,/rubber|refill|(replace|install|fit)\b[^.]*\bblade/i],
];
function stepNeeds(item,research,definition){
  const text=[item.label,item.instruction,action(research[0]).tool??''].join(' ');
  const tools=item.tools??(definition?.tools??[]).filter(name=>toolCues[name]?.test(text));
  const parts=item.parts??(definition?.supplies??[]).filter(name=>partCues.some(([which,cue,labelOnly])=>which.test(name)&&cue.test(labelOnly?item.label:text)));
  for(const name of [...tools])assert((definition?.tools??[]).includes(name),`${item.key}: tool ${name} is not in the job's list`);
  for(const name of [...parts])assert((definition?.supplies??[]).includes(name),`${item.key}: part ${name} is not in the job's list`);
  return {tools,parts};
}
// Owner-supplied video transcripts, quoted, for numbers a step takes from the video rather than the factory research.
const ownerVideo={
  'camry:oil-filter':'Owner-listed Camry oil videos: 10 mm socket for the under cover screws and a 14 mm socket for the drain plug (videos 1 and 2); video 1 pre-fills the new filter and pours "about four and a half quarts" before checking the dipstick. Owner, 2026-12-18: run the engine for 15 to 30 seconds for the leak check.',
  'crv:oil-filter':'Owner-listed CR-V oil videos: "a 17 mm socket or wrench" for the drain bolt (videos 1 and 2); video 2 puts "a little over three quarts in" ("about three and a quarter", 3 1/4 US qt) before checking, runs the engine for 3 minutes, and tightens the filter to 9 ft-lb.',
  'crv:oil':'Owner-listed CR-V oil videos: "a 17 mm socket or wrench" for the drain bolt; video 2 puts "about three and a quarter" quarts (3 1/4 US qt) in before checking.',
  'crv:brake-fluid':'Spencer’s Garage CR-V brake fluid video (qwxg1R-ndww), 0:16: the presenter identifies his 2017 CR-V.',
  'crv:cvt':'Spencer’s Garage CR-V CVT video, 8:33–8:46: drain bolt 36 foot-pounds. Honda’s 2021 CVT bulletin p. 6 figure independently lists 49 N·m (36 lb-ft).',
  'crv:diff':'Supplied CR-V AWD transcript, preparation: 3/8 inch ratchet. Honda figures GHH423763 and GHH423764 both specify 47 N·m (35 lbf·ft).',
  'crv:battery-replace':'The Battery Shop CR-V (2017 on) battery video (1oENWhvo82A), 0:50: "10 mm wrench" for the negative cable; 1:46: "a 10 mm wrench or deep well socket" for the hold-down.',
  'camry:battery-replace':'Gearmo Auto 2020 Camry Hybrid battery video (RgvZQedgpdY), 2:14 and 7:57: "10 mm" terminal nuts; 3:35: hold-down "12 mm bolt". Toyota Maintenance (JoU1ZKo5pBs) 6:45: "a 14 mm bolt".',
  'camry:brake-fluid':'Owner-listed Car Care Nut brake fluid video (jpiXOBRkZs4), 16:08: "undo the bleeder just two three turns" (2–3 turns).',
  'camry:transaxle':'Owner-supplied Car Care Nut transaxle video: "most of these hybrids will take around three and a half to four and a half so you wanna have at least five quarts at hand" … "fill this transmission until it starts overflowing".',
};
function buildStep(vehicle,taskOps,item,definition){
  const research=item.research;
  research.forEach(id=>assert(taskOps.includes(action(id).op)||item.support,`${item.key}: ${id} is outside the task's operations`));
  const corpus=JSON.stringify(research.map(id=>({action:action(id),procedure:procedure(action(id).op)})))+(ownerVideo[`${vehicle}:${definition?.id}`]??'');
  const specsShown=(item.specs??[]).map(entry=>specEntry(entry,corpus));
  const specCorpus=JSON.stringify((item.specs??[]).map(entry=>spec([entry].flat()[0])));
  assertWarning(item.stop,`${vehicle} ${item.key}.stop`);
  for(const field of ['label','instruction','location','stop','normal','trouble','photo'])
    if(item[field])assertNumbers(item[field],corpus+specCorpus,`${vehicle} ${item.key}.${field}`);
  if(item.fallback)assertNumbers(`${item.fallback.label} ${item.fallback.instruction}`,corpus+specCorpus,`${vehicle} ${item.key}.fallback`);
  (item.checklist??[]).forEach((line,i)=>assertNumbers(typeof line==='string'?line:`${line.label} ${line.detail??''}`,corpus+specCorpus,`${vehicle} ${item.key}.checklist[${i}]`));
  if(item.timer)assertNumbers(item.timer.label,corpus+specCorpus,`${vehicle} ${item.key}.timer`);
  let refs=(item.refs??autoRefs(research,action(research[0]).op)).filter(id=>!deadRefs.has(id)&&!supersededRefs.has(id));
  // An interactive view (src/content/photo-views.json): the step's image, cropped, with the step's part marked.
  const views=[item.view??[]].flat().map(entry=>{
    const [id,mark]=entry.split('#');
    assert(photoViews[id],`${item.key}: unknown view ${id}`);
    assert(!mark||photoViews[id].marks.some(row=>row.id===mark),`${item.key}: view ${id} has no mark ${mark}`);
    return mark?{id,mark}:{id};
  });
  const viewRefs=[...new Set(views.map(view=>photoViews[view.id].ref))];
  refs=[...viewRefs,...refs.filter(ref=>!viewRefs.includes(ref))];
  refs.forEach(id=>usedRefs.add(id));
  const guide={researchId:research[0]};
  // No drawn schematics (owner 2026-12-03): visuals come from real photos and manufacturer figures only.
  guide.refs=refs;
  if(views.length)guide.views=views;
  guide.specs=specsShown;
  for(const field of ['stop','normal','trouble','photo'])if(item[field])guide[field]=item[field];
  if(item.fallback)guide.fallback=item.fallback;
  if(item.checklist?.length)guide.checklist=item.checklist;
  if(item.timer)guide.timer=item.timer;
  Object.assign(guide,stepNeeds(item,research,definition));
  const step={key:item.key,researchId:research[0],supportingResearchIds:research.slice(1),label:item.label,instruction:item.instruction,
    location:item.location??'',guide,measures:item.measures??[]};
  if(item.fitment)step.fitment=item.fitment;
  if(item.support)step.support=item.support;
  if(item.context)step.context=item.context;
  return step;
}
const measure=(id,label,unit,min,max)=>({id,label,unit,min,max,required:false});

const c=(label,detail)=>({label,detail});
// One raise and one lower per car (owner, 2026-12-18): every job that lifts the car uses these lines word for word.
// A job that lifts all four wheels raises the front exactly as a front-only job does, then the rear, and lowers the rear
// first. Each group is one line on screen.
const lifts={
  camry:{
    front:[
      {label:'Chock the rear wheels and shift to N',views:['provided-camry-jack-point#part'],items:['Take anything heavy out of the car.',
        'Put a chock in front of and behind each rear wheel.','With your foot off the brake, press the power button twice. READY stays off.',
        'Press the brake pedal and shift to N.','Release the parking brake.']},
      {label:'Jack up the front',views:['provided-camry-jack-central#part','camry-lift#front-jack','camry-jack-front#contact'],items:[
        c('Center the jack saddle on the front center jack point.','Front center jack point: the metal crossbar with a small round hole, behind the slot in the front under cover. The oil pan is just behind the crossbar.'),
        'Raise the car until the stands fit under the front support points.']},
      {label:'Put the car on stands',views:['provided-camry-jack-side#part','provided-camry-jack-stand#part'],items:[
        c('Put a stand under each front support point, rubber pad up.','Front support points: just behind each front tire.'),
        'Open the jack release slowly until the car rests on both stands.']}],
    rear:[
      {label:'Jack up the rear',views:['camry-jack-rear#contact'],items:[
        c('Center the jack saddle on the rear center jack point.','Rear center jack point: the cup in the cone-shaped piece in the middle of the rear. Don’t use the rear points meant only for a plate lift.'),
        'Raise the car until the stands fit under the rear support points.']},
      {label:'Put the rear on stands',items:[
        c('Put a stand under each rear support point, rubber pad up.','Rear support points: just ahead of each rear tire.'),
        'Open the jack release slowly until the car rests on all four stands.']}],
    lowerRear:{label:'Lower the rear',views:['camry-lift','camry-jack-rear#contact'],items:['Get people and tools out from under the car.',
      'Raise the car at the rear center jack point until the car lifts off both rear stands.','Pull each rear stand out by its side.',
      'Open the jack release slowly until the rear tires are on the ground.']},
    lower:{label:'Lower the car',allViews:['provided-camry-jack-central#part'],items:['Get people and tools out from under the car.','Check that the chocks are still at the rear wheels.',
      'Raise the car at the front center jack point until the car lifts off both stands.','Pull each stand out by its side.',
      'Open the jack release slowly until all four tires are on the ground.','Press the brake pedal and shift to P.','Set the parking brake.','Take away the chocks.']},
    stop:'If the car moves or a stand isn’t carrying weight, lower the car and start over. Never go under a car on the jack alone.',
  },
  crv:{
    front:[
      {label:'Set the parking brake and chock the rear wheels',items:['Shift to P.','Set the parking brake.','Turn the engine off.',
        'Put a chock in front of and behind each rear wheel.']},
      {label:'Jack up the front',views:['provided-crv-jack-central#part','provided-crv-manual-jack','provided-crv-jack-saddle#part'],items:[
        c('Center the jack saddle on the front jacking bracket.','Front jacking bracket: the steel bracket inside the round opening in the undertray.'),
        'Check that only the bracket touches the jack saddle.','Raise the car until the stands fit under the front support points.']},
      {label:'Put the car on stands',views:['provided-crv-jack-side#part','provided-crv-jack-stand#part','provided-crv-jack-side-underneath','crv-lift#stand-front'],items:[
        'Adjust both stands to the same height.',
        c('Put a stand under each front support point.','Front support points: just behind each front wheel.'),
        'Open the jack release slowly until the car rests on both stands.']}],
    rear:[
      {label:'Jack up the rear',views:['provided-crv-jack-hitch'],items:['Center the jack saddle under the trailer hitch.',
        'Raise the car until the stands fit under the rear support points.']},
      {label:'Put the rear on stands',items:['Adjust both rear stands to the same height as the front stands.',
        c('Put a stand under each rear support point.','Rear support points: just ahead of each rear wheel.'),
        'Open the jack release slowly until the car rests on all four stands.']}],
    lowerRear:{label:'Lower the rear',views:['crv-lift','provided-crv-jack-hitch','provided-crv-manual-jack'],items:['Get people and tools out from under the car.',
      'Raise the car at the trailer hitch until the car lifts off both rear stands.','Pull each rear stand out by its side.',
      'Open the jack release slowly until the rear tires are on the ground.']},
    lower:{label:'Lower the car',allViews:['provided-crv-jack-central#part'],items:['Get people and tools out from under the car.','Check that the chocks are still at the rear wheels.',
      'Raise the car at the front jacking bracket until the car lifts off both stands.','Pull each stand out by its side.',
      'Open the jack release slowly until all four tires are on the ground.','Take away the chocks.']},
    stop:'If the car moves or a stand isn’t carrying weight, lower the car and start over. Never go under a car on the jack alone.',
  },
};
const raiseGroups=(car,ends)=>ends==='all'?[...lifts[car].front,...lifts[car].rear]:lifts[car].front;
// Lowering all four: the rear first, then the same lowering as a front-only job (its first line already said).
const lowerGroups=(car,ends)=>ends==='all'?[lifts[car].lowerRear,{...lifts[car].lower,views:lifts[car].lower.allViews,items:lifts[car].lower.items.slice(1)}]:[lifts[car].lower];
const groupItems=groups=>groups.flatMap(group=>group.items);
// Screen lines for the groups, taken from sub-step `key` starting at checklist item `from`.
const groupLines=(groups,key,from=0)=>{
  if(groups.length===1&&!from&&!groups[0].views)return [[groups[0].label,key]];
  let at=from;return groups.map(group=>[group.label,[[key,group.items.map(()=>at++)]],group.views]);};
// The same groups as finished lines, for a job built without a screen plan (CR-V brake fluid).
const groupChecklist=(groups,state)=>groups.map(group=>({label:group.label,items:group.items.map(item=>typeof item==='string'?{label:item}:item),state}));
const liftText=groups=>groupItems(groups).map(item=>typeof item==='string'?item:item.label).join(' ');

// ---------- support (raise and lower) ----------
const support={
  camry:{
    raise:S('raise-support',['T-LIFT-P01-STEP-07','T-LIFT-P01-STEP-01','T-LIFT-P01-STEP-02','T-LIFT-P01-STEP-03','T-LIFT-P01-STEP-04','T-LIFT-P01-STEP-05','T-LIFT-P01-STEP-08','T-LIFT-P01-STEP-11'],
      'Raise and support the front',
      liftText(raiseGroups('camry','front')),
      {location:'Front central jack point; side stand points',support:'raise',
        stop:lifts.camry.stop,
        normal:'Both stands should carry the weight, and the car shouldn’t move.',photo:'Stand under its support point'}),
    raiseAll:S('raise-support-all',['T-LIFT-P01-STEP-06','T-LIFT-P01-STEP-01','T-LIFT-P01-STEP-02','T-LIFT-P01-STEP-03','T-LIFT-P01-STEP-04','T-LIFT-P01-STEP-07','T-LIFT-P01-STEP-08','T-LIFT-P01-STEP-11'],
      'Raise and support all four corners',
      liftText(raiseGroups('camry','all')),
      {location:'Front and rear central jack points; four side stand points',support:'raise',
        stop:lifts.camry.stop,
        normal:'All four stands should carry the weight, and the car should sit level and steady.',photo:'Stands at the side support points'}),
    lower:S('lower-car',['T-LIFT-P01-STEP-10','T-LIFT-P01-STEP-09'],'Lower the car',
      liftText(lowerGroups('camry','front')),
      {location:'Front central jack point',support:'lower',normal:'All four tires should be on the ground, with the car in P and the parking brake on.'}),
    lowerAll:S('lower-car',['T-LIFT-P01-STEP-10','T-LIFT-P01-STEP-09','T-ROTATE-P01-STEP-12'],'Lower the car',
      liftText(lowerGroups('camry','all')),
      {location:'Front and rear central jack points',support:'lower',normal:'All four tires should be on the ground, with the car in P and the parking brake on.'}),
  },
  crv:{
    raise:S('raise-support',['H-LIFT-P01-STEP-07','H-LIFT-P01-STEP-01','H-LIFT-P01-STEP-02','H-LIFT-P01-STEP-03','H-LIFT-P01-STEP-04','H-LIFT-P01-STEP-05','H-LIFT-P01-STEP-06','H-LIFT-P01-STEP-08'],
      'Raise and support the front',
      liftText(raiseGroups('crv','front')),
      {location:'Front central jacking bracket; side stand points behind the front wheels',support:'raise',
        stop:lifts.crv.stop,
        normal:'Both stands should carry the weight, and the car shouldn’t move.',photo:'Stand under its support point'}),
    raiseAll:S('raise-support-all',['H-LIFT-P01-STEP-07','H-LIFT-P01-STEP-01','H-LIFT-P01-STEP-02','H-LIFT-P01-STEP-03','H-LIFT-P01-STEP-04','H-LIFT-P01-STEP-05','H-LIFT-P01-STEP-06','H-LIFT-P01-STEP-08','H-LIFT-P01-STEP-09'],
      'Raise and support all four corners',
      liftText(raiseGroups('crv','all')),
      {location:'Front jacking bracket, rear trailer hitch; four side stand points',support:'raise',
        stop:lifts.crv.stop,
        normal:'All four stands should carry the weight, and the car shouldn’t move.',photo:'Stands at the side support points'}),
    lower:S('lower-car',['H-LIFT-P01-STEP-11','H-LIFT-P01-STEP-10'],'Lower the car',
      liftText(lowerGroups('crv','front')),
      {location:'Front central jacking bracket',support:'lower',normal:'All four tires should be on the ground, with the car in P and the parking brake on.'}),
    lowerAll:S('lower-car',['H-LIFT-P01-STEP-11','H-LIFT-P01-STEP-10','H-ROTATE-P01-STEP-12'],'Lower the car',
      liftText(lowerGroups('crv','all')),
      {location:'Front jacking bracket, rear trailer hitch',support:'lower',normal:'All four tires should be on the ground, with the car in P and the parking brake on.'}),
  },
};

// ---------- tasks ----------
const tasks={};
const task=(vehicle,id,definition)=>{tasks[`${vehicle}:${id}`]={vehicle,id,...definition};};

// Under-hood check: WF-UNDERHOOD order (cold reservoirs, then warm/off/wait oil).
const CAMRY_OIL_TOP='SAE 0W-16 engine oil (only if low)',CRV_OIL_TOP='SAE 0W-20 engine oil (only if low)';
const CAMRY_COOLANT_TOP='Toyota Super Long Life Coolant premix (only if low)',CRV_COOLANT_TOP='Honda Long Life Antifreeze/Coolant Type 2 premix (only if low)';
// Owner (2026-12-14): the washer tank is always just topped up, so washer fluid is a plain supply, not "only if low".
const WASHER_TOP='Washer fluid';
const underhood=dependencies.find(row=>row.workflow_id==='WF-UNDERHOOD');
assert.deepEqual(underhood.sequence,['cold coolant and brake levels','cold visual inspection','filters while OFF','warm/off/wait oil level']);
task('camry','fluids',{title:'Check fluid levels',ops:['T-COOL-LEVEL','T-INV-LEVEL','T-BRAKE-LEVEL','T-WASHER','T-OIL-LEVEL'],mode:'guided',
  reason:'Coolant and brake fluid cold, then the oil warm after a short wait.',
  // T-OIL-LEVEL tool_plan "Rag, light, funnel"; top-ups from T-OIL-LEVEL-P01-STEP-04, T-COOL-LEVEL-P01-STEP-05, T-WASHER-P01-STEP-01-02.
  tools:['Flashlight','Rag','Funnel'],supplies:[CAMRY_OIL_TOP,CAMRY_COOLANT_TOP,WASHER_TOP],
  prep:['Start with the engine cold for the coolant and brake fluid. The oil check comes last, with the engine warm.'],
  stop:'Open a coolant cap only when the engine is cold. Hot coolant can spray out under pressure.',
  final:'Caps on, dipstick all the way in, spills wiped up, each level recorded.',
  steps:[
    S('cold-start','T-COOL-LEVEL-P01-STEP-01','Let the engine cool','Switch the hybrid system fully off. Let the engine cool completely before you open any coolant cap. Keep your hands clear of the fan.',
      {location:'Hood open',parts:[]}),
    S('engine-coolant-level',['T-COOL-LEVEL-P01-STEP-03','T-COOL-LEVEL-P01-STEP-02','T-COOL-LEVEL-P01-STEP-04','T-COOL-LEVEL-P01-STEP-05','T-COOL-LEVEL-P01-STEP-06'],'Read the engine coolant level',
      'Both pink coolant tanks are at the front of the engine bay on the passenger side. The engine coolant reservoir is the one nearest the headlight. The inverter tank beside it is a separate system. Look at the engine reservoir with your eye level with the marks and read where the coolant sits between F and L. Check the tank and hoses for wet spots or crusty residue. If the level is at or below L and nothing leaks, add Toyota Super Long Life Coolant premix up to F.',
      {location:'Engine bay, engine coolant reservoir',tools:['Flashlight'],specs:[['T-COOL-LEVEL-SPEC-2','Fresh Toyota premix protects down to -35 °C. This is for reference only.']],
        normal:'The level should be between F and L, with no residue.',trouble:'The level is at or below L or lower than last time, or there’s crusty residue. Coolant color doesn’t tell you anything.',
        stop:'If the engine coolant reservoir is empty or leaking, or the engine has overheated, don’t drive the car.',photo:'Reservoir level against the marks',
        measures:[measure('freeze','Freezing point (if you have a refractometer)','°C',-60,10)],fitment:'engine-coolant',parts:[CAMRY_COOLANT_TOP]}),
    S('inverter-coolant-level',['T-INV-LEVEL-P01-STEP-03','T-INV-LEVEL-P01-STEP-02','T-INV-LEVEL-P01-STEP-04','T-INV-LEVEL-P01-STEP-05','T-INV-LEVEL-P01-STEP-06'],'Read the inverter coolant level',
      'The inverter coolant tank is the pink tank just inboard of the engine reservoir, at the front of the engine bay on the passenger side. With your eye level with the marks, read where the coolant sits between FULL and LOW. Check around it for wet spots or residue. If the level is at or below LOW and nothing leaks, add Toyota Super Long Life Coolant premix up to FULL.',
      {location:'Engine bay, inverter coolant reservoir',tools:['Flashlight'],specs:[['T-INV-LEVEL-SPEC-2','Fresh Toyota premix protects down to -35 °C. This is for reference only.']],
        normal:'The level should be between FULL and LOW, with no residue.',trouble:'The level is at or below LOW or lower than last time, or there’s crusty residue.',
        stop:'If the inverter coolant tank is empty or leaking, or a hybrid warning is on, don’t drive the car.',photo:'Inverter reservoir level against the marks',
        measures:[measure('freeze','Freezing point (if you have a refractometer)','°C',-60,10)],fitment:'engine-coolant',parts:[CAMRY_COOLANT_TOP]}),
    S('brake-fluid-level',['T-BRAKE-LEVEL-P01-STEP-03','T-BRAKE-LEVEL-P01-STEP-01','T-BRAKE-LEVEL-P01-STEP-02','T-BRAKE-LEVEL-P01-STEP-04','T-BRAKE-LEVEL-P01-STEP-05'],'Read the brake fluid level',
      'Park in P with the parking brake on and the power off. The brake fluid reservoir is the white tank at the back of the engine bay on the driver’s side. Leave the cap closed. Read where the fluid sits between MIN and MAX. Check the tank and lines for wet spots.',
      {location:'Engine bay, rear, near the firewall',tools:['Flashlight'],parts:[],specs:['T-BRAKE-LEVEL-SPEC-1'],
        normal:'The level should be between MIN and MAX, and everything should be dry.',trouble:'The level is lower than last time. On this hybrid the level moves with the brake accumulator, so don’t fill the reservoir to MAX. Color can’t tell you if the fluid has taken on water.',
        stop:'Don’t drive with brake fluid below MIN, a leak, a soft pedal or the brake warning on.',photo:'Brake reservoir level against MIN and MAX'}),
    S('washer-fluid',['T-WASHER-P01-STEP-01','T-WASHER-P01-STEP-01-02'],'Top up washer fluid',
      'The washer cap has a windshield spray symbol on it. Fill the tank with washer fluid rated for freezing weather. Mix it only as its label says. Close the cap and wipe up spills.',
      {location:'Engine bay, front',parts:[WASHER_TOP],stop:'Add washer fluid only with the hybrid system off and the engine cool. Spilled washer fluid can catch fire on a hot engine.'}),
    S('oil-warm-off','T-OIL-LEVEL-P01-STEP-01','Warm up, switch off and wait','Drive the car until the engine is warm. Switch the hybrid system fully off so READY goes out. Then wait more than 5 minutes.',
      {stop:'Reach into the engine bay only after READY goes out. With the power on, the cooling fan can start by itself.'}),
    S('oil-dipstick',['T-OIL-LEVEL-P01-STEP-03','T-OIL-LEVEL-P01-STEP-02'],'Read the dipstick',
      'The dipstick has a yellow loop, just in front of the engine cover. Pull it out with a rag under it and wipe it clean. Push it all the way back in and pull it out again. Read where the oil ends between the low and full marks. If the reading is smeared, do it again. Look for fresh oil on the engine.',
      {location:'Engine bay, dipstick',parts:[],specs:[['T-OIL-LEVEL-SPEC-1','Low to full mark: 1.5 L. Don’t add this much.']],
        normal:'The oil should be between the marks and about where it was last time.',trouble:'The oil is near or below low, or higher than last time. Dark oil alone doesn’t mean a change is due.',
        stop:'Don’t drive with no oil on the dipstick, oil above full, a big leak or the oil pressure warning on.',photo:'Dipstick showing the oil level'}),
    S('oil-top-up',['T-OIL-LEVEL-P01-STEP-04','T-OIL-LEVEL-P01-STEP-05'],'Top up if low, then close up',
      'If the oil is near or below low, pour a little 0W-16 into the oil filler and check again. Repeat until it’s between the marks. Don’t overfill. Push the dipstick all the way in, put the filler cap back on and wipe up spills.',
      {location:'Engine bay, oil filler',specs:[['T-OIL-SPEC-1','Oil: SAE 0W-16']],fitment:'engine-oil',parts:[CAMRY_OIL_TOP]}),
  ]});
task('crv','fluids',{title:'Check fluid levels',ops:['H-COOL-LEVEL','H-BRAKE-LEVEL','H-WASHER','H-OIL-LEVEL'],mode:'guided',
  reason:'Coolant and brake fluid cold, then the oil warm after a short wait.',
  // H-OIL-LEVEL tool_plan "Rag, light, funnel"; top-ups from H-OIL-LEVEL-P01-STEP-04, H-COOL-LEVEL-P01-STEP-05, H-WASHER-P01-STEP-01-02.
  tools:['Flashlight','Rag','Funnel'],supplies:[CRV_OIL_TOP,CRV_COOLANT_TOP,WASHER_TOP],
  prep:['Start with the engine cold for the coolant and brake fluid. The oil check comes last, with the engine warm.'],
  stop:'Open the coolant cap only when the engine is cold. Hot coolant can spray out under pressure.',
  final:'Caps on, dipstick all the way in, spills wiped up, each level recorded.',
  steps:[
    S('cold-start','H-COOL-LEVEL-P01-STEP-01','Let the engine cool','Switch the engine off. Let it cool completely before you open any cap. Keep your hands clear of the fan.',
      {location:'Hood open',parts:[]}),
    S('engine-coolant-level',['H-COOL-LEVEL-P01-STEP-03','H-COOL-LEVEL-P01-STEP-02','H-COOL-LEVEL-P01-STEP-04','H-COOL-LEVEL-P01-STEP-05'],'Read the coolant level',
      'The coolant reserve tank is the see-through tank on the passenger side, near the blue washer cap. With your eye level with the marks, read where the coolant sits between MAX and MIN. Check around the tank for leaks. If the level is at or below MIN and nothing leaks, turn the cap 1/8 turn counterclockwise to let out any pressure. Then push down and turn it to take it off. Slowly add Honda Long Life Antifreeze/Coolant Type 2 premix up to MAX.',
      {location:'Engine bay, coolant reserve tank',tools:['Flashlight'],
        normal:'The level should be between MAX and MIN, with no leaks.',trouble:'The level is at or below MIN or lower than last time, or there’s crusty residue. Never add plain water or additives.',
        stop:'If the coolant tank is empty or leaking, or the engine has overheated, don’t drive the car.',photo:'Reserve tank level against the marks',fitment:'engine-coolant',parts:[CRV_COOLANT_TOP]}),
    S('brake-fluid-level',['H-BRAKE-LEVEL-P01-STEP-03','H-BRAKE-LEVEL-P01-STEP-01','H-BRAKE-LEVEL-P01-STEP-02','H-BRAKE-LEVEL-P01-STEP-04','H-BRAKE-LEVEL-P01-STEP-05'],'Read the brake fluid level',
      'Park in P with the parking brake on and the engine off. The brake fluid tank has a black cap. It’s at the back of the engine bay on the driver’s side. Leave the cap closed. With your eye level with the marks, check the fluid is between MIN and MAX. Look for wet spots.',
      {location:'Engine bay, driver side, near the firewall',tools:['Flashlight'],parts:[],specs:['H-BRAKE-LEVEL-SPEC-1'],
        normal:'The level should be between MIN and MAX, and everything should be dry.',trouble:'The level is lower than last time, which can mean a leak or worn pads. Color can’t tell you if the fluid has taken on water.',
        stop:'Don’t drive with brake fluid at or below MIN, a leak, a soft pedal or the brake warning on.',photo:'Brake tank level against MIN and MAX'}),
    S('washer-fluid',['H-WASHER-P01-STEP-01','H-WASHER-P01-STEP-01-02'],'Top up washer fluid',
      'With the engine off, open the blue washer cap and fill the tank with washer fluid. Don’t let it overflow. Don’t use engine antifreeze or a vinegar mix. Close the cap and wipe up spills.',
      {location:'Engine bay, front',parts:[WASHER_TOP]}),
    S('oil-warm-off','H-OIL-LEVEL-P01-STEP-01','Warm up, switch off and wait','With the engine warm, switch it off and wait about 3 minutes.'),
    S('oil-dipstick',['H-OIL-LEVEL-P01-STEP-03','H-OIL-LEVEL-P01-STEP-02'],'Read the dipstick',
      'Pull the orange dipstick out with a rag under it and wipe it clean. Push it all the way back in and pull it out again. Read where the oil ends between the low and full marks. If the reading is smeared, do it again. Look for fresh oil on the engine.',
      {location:'Engine bay, orange dipstick',parts:[],
        normal:'The oil should be between the marks and about where it was last time.',trouble:'The oil is near or below low, or clearly higher than last time. Dark oil alone doesn’t mean a change is due.',
        stop:'Don’t drive with no oil on the dipstick, oil above full, a big leak or the oil pressure warning on.',photo:'Dipstick showing the oil level'}),
    S('oil-top-up',['H-OIL-LEVEL-P01-STEP-04','H-OIL-LEVEL-P01-STEP-05'],'Top up if low, then close up',
      'If the oil is near or below low, pour a little 0W-20 into the oil filler. Wait 3 minutes and check again. Don’t overfill. Push the dipstick all the way in, put the filler cap back on and wipe up spills.',
      {location:'Engine bay, oil filler',specs:[['H-OIL-SPEC-1','Oil: SAE 0W-20, API certified']],fitment:'engine-oil',parts:[CRV_OIL_TOP]}),
  ]});

// Oil and filter.
const camryOil=[
  S('oil-parts','T-OIL-P01-STEP-01','Get the oil, filter and washer','Before you drain anything, have 0W-16 oil, a new oil filter and a new drain washer for your car. Check that the oil filler cap comes off.',
    {location:'Parts and owner’s manual',specs:[['T-OIL-SPEC-1','Oil: SAE 0W-16'],['T-OIL-SPEC-2','Refill: 4.8 US qt (4.5 L)']],fitment:['engine-oil','oil-filter','drain-washer']}),
  'raiseLevel',
  S('remove-undercover','T-OIL-P01-STEP-03','Remove the center under cover','The small center under cover is the panel in the middle of the big plastic cover under the engine, held by four screws. Toyota calls it the No. 4 engine under cover. Take the four screws out and hold the panel as the last one comes out. The oil pan and filter are behind it.',{location:'Under the engine, center'}),
  S('find-drain','T-OIL-P01-STEP-04','Find the engine oil drain plug','Look up through the opening. The silver pan with ribs across its bottom is the engine oil pan. The drain plug is the one silver bolt pointing down near the edge of the pan. The black oil filter is just beside the pan. Leave the hybrid transaxle plugs alone.',
    {location:'Engine oil pan',stop:'Loosen only the drain plug on the ribbed silver oil pan.',photo:'Drain plug before loosening'}),
  S('drain-oil',['T-OIL-P01-STEP-05','T-OIL-P01-STEP-06'],'Drain the oil','Put the drain pan under the plug, a little to the side the plug faces. Take off the filler cap. Loosen the drain plug with a six-point socket. Unscrew the last turns by hand and pull your hand away fast. When the oil slows to a drip, wipe the plug and the area around the hole. Check the old washer didn’t stick to the pan. Put a new washer on the plug and thread it in by hand.',
    {location:'Engine oil pan',stop:'If the drain plug won’t thread in by hand or the plug threads are damaged, don’t force the plug.',fitment:'drain-washer'}),
  S('torque-drain','T-OIL-P01-STEP-07','Torque the drain plug','Tighten the drain plug to 40 N·m (30 lbf·ft) with a torque wrench. Don’t overtighten.',
    {location:'Engine oil pan',specs:[['T-OIL-SPEC-5','Drain plug: 40 N·m (30 lbf·ft), new washer']]}),
];
const camryFilter=[
  S('remove-filter',['T-OIL-FILTER-P01-STEP-02','T-OIL-FILTER-P01-STEP-01'],'Remove the oil filter','Put the filter wrench on the filter. Toyota’s is 09228-06502, but any wrench that fits will do. Turn it counterclockwise to break the filter loose. Unscrew it the rest of the way by hand, and catch the oil that runs out.',
    {location:'Lower engine, through the service opening',stop:'Keep your face out from under the oil filter.'}),
  S('check-seat','T-OIL-FILTER-P01-STEP-03','Check for the old gasket','Look at the rim of the old filter. Its rubber gasket should be on it. If the gasket stayed on the engine, peel it off. Wipe the flat face where the filter seals. Don’t scratch it.',
    {location:'Filter mounting face',stop:'Don’t fit the new filter over the old gasket.',photo:'Clean sealing face'}),
  S('fit-filter',['T-OIL-FILTER-P01-STEP-06','T-OIL-FILTER-P01-STEP-04','T-OIL-FILTER-P01-STEP-05'],'Fit the new filter','Wipe a thin film of clean engine oil on the new gasket. Screw the filter on by hand until the gasket just touches. Then tighten it to 17.5 N·m. If a torque wrench won’t fit, turn it 3/4 turn instead. Use one method only.',
    {location:'Filter mounting face',specs:['T-OIL-FILTER-SPEC-1'],stop:'If the new filter gets hard to turn before the gasket touches, unscrew the new filter and start again.',fitment:'oil-filter'}),
];
const camryClose=[
  S('refill','T-OIL-P01-STEP-09','Add the new oil','Pour a little less than 4.8 US qt (4.5 L) of 0W-16 into the filler. Put the cap back on.',
    {location:'Engine bay, oil filler',specs:[['T-OIL-SPEC-2','Refill: 4.8 US qt (4.5 L)']],fitment:'engine-oil'}),
  S('leak-check',['T-OIL-P01-STEP-10','T-OIL-FILTER-P01-STEP-07'],'Run the leak check','With Techstream, run the engine in Techstream Inspection Mode (Hybrid Control > Utility > Inspection Mode). Don’t use READY instead. Stay out from under the car while it runs. Exit Inspection Mode and switch the hybrid system fully off. Then check the drain plug and filter for drips. Without Techstream, check for drips now and again after your first short drive.',
    {location:'Driver’s seat, then drain plug and filter',stop:'If a warning light comes on or oil drips from the drain plug or filter, turn the power off.',normal:'The drain plug and filter should be dry, with no warning lights.',photo:'Dry drain plug and filter after the run'}),
  S('refit-undercover','T-OIL-P01-STEP-12','Refit the under cover','Put the center under cover back with its four screws. Take all tools out from under the car.',{location:'Under the engine, center'}),
  'lowerAll',
  S('final-level','T-OIL-P01-STEP-11','Check the final level','With the engine warm, switch the hybrid system fully off and wait more than 5 minutes. Pull the dipstick and wipe it. Push it all the way back in and pull it again to read. Fresh oil is hard to see, so tilt the dipstick toward a light. If the oil is low, add a little and check again.',
    {location:'Engine bay, dipstick',specs:[['T-OIL-LEVEL-SPEC-1','Low to full mark: 1.5 L']],normal:'The oil should be between the marks, not above full.',photo:'Dipstick after the oil change'}),
  S('close-up',['T-OIL-P01-STEP-12','T-OIL-P01-STEP-13'],'Close up and recycle','Check the filler cap is tight and the dipstick is all the way in. Pour the used oil into a sealed container and bag the old filter, then take both for recycling. Wipe up spills. Reset the maintenance reminder once everything due is done.',
    {location:'Engine bay'}),
];
task('camry','oil-filter',{title:'Change oil and filter',ops:['T-OIL','T-OIL-FILTER'],mode:'guided',lift:'all',
  reason:'Scheduled oil and filter change.',
  tools:['Floor jack','Jack stands','Wheel chocks','Under-cover fastener tools','Drain pan','Six-point drain plug socket','Torque wrench','Filter wrench','Funnel','Gloves','Safety glasses'],
  supplies:['SAE 0W-16 engine oil','Oil filter matched to your car','New drain plug washer'],
  prep:['The leak check runs the engine in Techstream Inspection Mode. Without Techstream, you check for drips again after your first short drive.','Have a sealed container for the used oil and a bag for the old filter.'],
  
  final:'No leaks or warnings, cover and caps back on, car on the ground, final dipstick level recorded.',
  steps:[...camryOil,...camryFilter,...camryClose]});
const crvOil=withFilter=>[
  S('oil-parts','H-OIL-P01-STEP-01',withFilter?'Get the oil, filter and washer':'Get the oil and washer',`Before you drain anything, have API-certified 0W-20 oil${withFilter?', a new oil filter with a built-in bypass':''} and a new drain washer for your car. Check that the oil filler cap comes off.`,
    {location:'Parts and owner’s manual',specs:[['H-OIL-SPEC-1','Oil: SAE 0W-20, API certified'],withFilter?['H-OIL-SPEC-2','With filter: 3.7 US qt (3.5 L)']:['H-OIL-SPEC-3','Without filter: 3.4 US qt (3.2 L)']],
      fitment:withFilter?['engine-oil','oil-filter','drain-washer']:['engine-oil','drain-washer']}),
  'raiseLevel',
  S('remove-undercover','H-OIL-P01-STEP-03','Remove the under cover lid','The under cover lid is the ribbed metal panel set into the black plastic under cover, under the front of the engine. Take out the Phillips screws around its edge. Turn each slotted fastener 90° counterclockwise. Lower the lid away and keep the screws and fasteners together.',{location:'Under the front of the engine'}),
  S('find-drain','H-OIL-P01-STEP-04','Find the engine oil drain bolt','Look up through the opening for the woven-metal section of the exhaust pipe. The engine oil drain bolt is the silver hex bolt on the pan right beside it. ENGINE OIL is cast into the pan just below the bolt. Leave the CVT drain bolt alone. It has a square hole and sits further toward the driver’s side.',
    {location:'Engine oil pan',stop:'Loosen only the drain bolt above the ENGINE OIL lettering.',photo:'Drain bolt before loosening'}),
  S('drain-oil',['H-OIL-P01-STEP-05','H-OIL-P01-STEP-06'],'Drain the oil','Break the drain bolt free with a six-point socket. Put the drain pan under the bolt, a little to the side the bolt faces. Unscrew the bolt by hand and pull your hand away fast. Once the oil is flowing, take off the filler cap. When the oil slows to a drip, wipe the bolt and the area around the hole. Check the old washer didn’t stick to the pan. Put a new washer on the bolt and thread it in by hand.',
    {location:'Engine oil pan',stop:'If the drain bolt won’t thread in by hand or the bolt threads are damaged, don’t force the bolt.',fitment:'drain-washer'}),
  S('torque-drain','H-OIL-P01-STEP-07','Torque the drain bolt','Tighten the drain bolt to 40 N·m (30 lbf·ft) with a torque wrench. Don’t overtighten.',
    {location:'Engine oil pan',specs:[['H-OIL-SPEC-4','Drain bolt: 40 N·m (30 lbf·ft), new washer']]}),
  ...(withFilter?[
    S('remove-filter',['H-OIL-FILTER-P01-STEP-02','H-OIL-FILTER-P01-STEP-01'],'Remove the oil filter','The oil filter is the round canister up inside the same opening. Turn it counterclockwise with a filter wrench to break it loose. Unscrew it the rest of the way by hand, and catch the oil that runs out. Leave the threaded pipe the filter screws onto in place.',
      {location:'Lower engine, through the service opening',stop:'Keep your face out from under the oil filter.'}),
    S('check-seat','H-OIL-FILTER-P01-STEP-03','Check for the old gasket','Look at the rim of the old filter. Its rubber gasket should be on it. If the gasket stayed on the engine, peel it off. Wipe the flat face where the filter seals. Don’t scratch it.',
      {location:'Filter mounting face',stop:'Don’t fit the new filter over the old gasket.',photo:'Clean sealing face'}),
    S('fit-filter',['H-OIL-FILTER-P01-STEP-06','H-OIL-FILTER-P01-STEP-04','H-OIL-FILTER-P01-STEP-05'],'Fit the new filter','Wipe a thin film of clean engine oil on the new gasket. Screw the filter on by hand until the gasket just touches. Then tighten it to 12 N·m, or turn it 3/4 turn. If the filter has turn marks, use them for the 3/4 turn. Use one method only.',
      {location:'Filter mounting face',specs:['H-OIL-FILTER-SPEC-1'],stop:'If the new filter gets hard to turn before the gasket touches, unscrew the new filter and start again.',fitment:'oil-filter'}),
  ]:[]),
  S('refill','H-OIL-P01-STEP-09','Add the new oil',`Pour 0W-20 into the filler. Start with a little less than ${withFilter?'3.7 US qt (3.5 L) with a new filter':'3.4 US qt (3.2 L) without a new filter'}. Put the cap back on.`,
    {location:'Engine bay, oil filler',specs:[withFilter?['H-OIL-SPEC-2','With filter: 3.7 US qt (3.5 L)']:['H-OIL-SPEC-3','Without filter: 3.4 US qt (3.2 L)']],fitment:'engine-oil'}),
  S('leak-check',withFilter?['H-OIL-P01-STEP-10','H-OIL-FILTER-P01-STEP-07']:'H-OIL-P01-STEP-10','Run the leak check','Start the engine and stay out from under the car. The low oil pressure light should go out within 5 seconds. If it stays on, switch the engine off. Otherwise let it run more than 3 minutes, then switch it off. Check the drain bolt and filter for drips.',
    {location:'Driver’s seat, then drain bolt and filter',stop:'If a warning light stays on or oil drips from the drain bolt or filter, turn the engine off.',normal:'The oil light should go out within 5 seconds, and the drain bolt and filter should stay dry.',photo:'Dry drain bolt and filter after the run'}),
  S('refit-undercover','H-OIL-P01-STEP-12','Refit the under cover lid','Put the under cover lid back with its screws and fasteners. Take all tools out from under the car.',{location:'Under the front of the engine'}),
  'lowerAll',
  S('final-level','H-OIL-P01-STEP-11','Check the final level','With the engine warm, switch it off and wait about 3 minutes. Pull the orange dipstick and wipe it. Push it all the way back in and pull it again to read. If the oil is low, add a little and check again.',
    {location:'Engine bay, orange dipstick',normal:'The oil should be between the marks, not above full.',photo:'Dipstick after the oil change'}),
  S('close-up',['H-OIL-P01-STEP-12','H-OIL-P01-STEP-13'],'Close up and recycle','Check the filler cap is tight and the dipstick is all the way in. Pour the used oil into a sealed container'+(withFilter?' and bag the old filter':'')+' to take for recycling. Wipe up spills. Note which Minder code this was for, and reset only the items you finished.',
    {location:'Engine bay',context:'minder-code'}),
];
const oilCommon={mode:'guided',lift:'all',
  tools:['Floor jack','Jack stands','Wheel chocks','Phillips screwdriver','Flat-blade screwdriver','Drain pan','Six-point drain plug socket','Torque wrench','Funnel','Gloves','Safety glasses'],
  prep:['Have a sealed container ready for the used oil.'],
  
  final:'No leaks or warnings, cover back on, car on the ground, final dipstick level recorded.'};
task('crv','oil',{...oilCommon,title:'Change engine oil',ops:['H-OIL'],reason:'Maintenance Minder A: oil only.',
  supplies:['SAE 0W-20 engine oil','New drain plug washer'],steps:crvOil(false)});
task('crv','oil-filter',{...oilCommon,title:'Change oil and filter',ops:['H-OIL','H-OIL-FILTER'],reason:'Maintenance Minder B, or any time you choose to change the filter too.',
  tools:[...oilCommon.tools,'Filter wrench'],supplies:['SAE 0W-20 engine oil','Oil filter with built-in bypass, matched to your car','New drain plug washer'],steps:crvOil(true)});

// Tire rotation.
const rotation=(vehicle,p,pattern,torque,tpms)=>[
  S('note-tires',`${p}-ROTATE-P01-STEP-01`,'Note each tire',vehicle==='crv'
    ?'Look on each tire’s sidewall for an arrow and the word ROTATION. A tire with an arrow must keep turning the same way, so it only moves front to rear on the same side.'
    :'Note where each tire is now. Check the sidewalls for a rotation arrow.',{location:'All four tires',photo:'Sidewall markings'}),
  S('measure-before',`${p}-ROTATE-P01-STEP-02`,'Measure before moving','Measure the tread depth and cold pressure of each tire where it is now. Note any uneven wear or damage.',{location:'All four tires',stop:'If a tire is damaged, don’t drive on that tire.'}),
  S('plan-pattern',`${p}-ROTATE-P01-STEP-03`,'Plan the pattern',pattern,{location:'All four tires'}),
  S('loosen-nuts',`${p}-ROTATE-P01-STEP-05`,'Loosen the lug nuts','With all four wheels on the ground, loosen each lug nut with a six-point socket and a breaker bar. Leave the nuts on. If the car has wheel locks, use the key.',{location:'Each wheel',tools:['Wheel nut socket']}),
  'raiseAll',
  S('remove-wheels',[`${p}-ROTATE-P01-STEP-07`,`${p}-ROTATE-P01-STEP-09`],'Remove the wheels and clean the faces','Take the lug nuts off. Hold the wheel’s weight and pull it straight off. Lay it flat and mark where it came from. Wipe the wheel and hub faces where they touch. Check that each nut turns freely by hand. Keep grease and anti-seize off the studs and nuts.',
    {location:'Each hub',tools:['Wheel nut socket'],stop:'If a lug nut binds or a wheel stud is damaged, don’t drive until the nut or stud is fixed.'}),
  S('mount-wheels',[`${p}-ROTATE-P01-STEP-10`,`${p}-ROTATE-P01-STEP-11`],'Mount the wheels in new positions','Put each wheel on at its new position. Start all five lug nuts by hand. Snug them evenly in a star pattern.',{location:'Each hub',tools:['Wheel nut socket'],stop:'If a lug nut won’t start by hand, don’t force the nut with a wrench.'}),
  'lowerAll',
  S('torque-nuts',`${p}-ROTATE-P01-STEP-13`,'Tighten the lug nuts','With the car on the ground, tighten all five lug nuts on each wheel with a torque wrench, in a star pattern.',
    {location:'Each wheel',tools:['Torque wrench'],specs:[[`${p}-ROTATE-SPEC-1`,`Lug nut torque ${torque}`]],photo:'Torque wrench on a wheel nut'}),
  S('set-pressure',`${p}-ROTATE-P01-STEP-14`,'Set cold pressures','Set each tire to the pressure on the label in the driver’s door jamb. Check pressures cold. Let warm tires cool first.',{location:'All four tires'}),
  S('tpms',`${p}-ROTATE-P01-STEP-15`,vehicle==='camry'?'Initialize TPWS':'Calibrate TPMS',tpms.text,{location:'Driver’s seat',tools:[],supportingResearch:tpms.research}),
  S('follow-up',`${p}-ROTATE-P01-STEP-16`,'Note the new positions',vehicle==='camry'?'On the next drive, watch for vibration, noise or warning lights. With aluminum wheels, check the nuts are still tight after 1,000 miles.':'On the next drive, watch for vibration, noise or warning lights.',{location:'All four tires'}),
];
const rotationSteps=(vehicle,p,...args)=>rotation(vehicle,p,...args).map(item=>{
  if(typeof item!=='string'&&item.supportingResearch){item.research=[...item.research,...item.supportingResearch];delete item.supportingResearch;}
  return item;
});
const rotationCommon={mode:'guided',lift:'all',
  tools:['Floor jack','Jack stands','Wheel chocks','Wheel nut socket','Torque wrench','Tire pressure gauge','Tread-depth gauge'],supplies:[],
  
  final:'All four wheels in their new positions, every nut torqued, cold pressures set, tire pressure warning reset started.'};
task('camry','rotate',{...rotationCommon,title:'Rotate tires',ops:['T-ROTATE','T-TPMS'],reason:'Scheduled tire rotation.',prep:[],
  steps:rotationSteps('camry','T','Swap front and rear on each side: left front with left rear, right front with right rear.','103 N·m (76 lbf·ft)',
    {research:['T-TPMS-P01-STEP-02','T-TPMS-P01-STEP-03','T-TPMS-P01-STEP-01'],text:'Set the cold tire pressures first. Leave the car in P with the hybrid system off for at least 20 minutes. Turn the hybrid system on and stay parked. Select Vehicle Settings > TPWS > Set Pressure. Hold OK until the tire pressure light blinks three times. If the display shows each tire’s pressure, drive about 10–30 minutes at 25 mph or more to finish.'})});
task('crv','rotate',{...rotationCommon,title:'Rotate tires',ops:['H-ROTATE','H-TPMS'],reason:'Scheduled tire rotation.',prep:[],
  steps:rotationSteps('crv','H','Tires with no rotation arrow on the sidewall: left front to left rear, right front to right rear, left rear to right front, right rear to left front. Tires with an arrow only swap front and rear on each side.','108 N·m (80 lbf·ft)',
    {research:['H-TPMS-P01-STEP-02','H-TPMS-P01-STEP-03','H-TPMS-P01-STEP-01','H-TPMS-P01-STEP-05'],text:'Set the cold tire pressures first. Park in P with the ignition on. Select Vehicle Settings > TPMS Calibration > Calibrate. With Display Audio, start from Home > Settings > Vehicle. Calibration finishes after about 30 minutes of driving at 30–65 mph.'})});

// Engine air filter.
const camryAirbox=(inspectOnly)=>{
  const p=inspectOnly?'T-AIR-FILTER-INSPECT':'T-AIR-FILTER';
  return [
    S('open-airbox',[`${p}-P01-STEP-01`,`${p}-P01-STEP-02`],'Open the airbox','With the car in P and fully off, open the hood. The airbox is the black box at the front of the engine bay on the driver’s side. Unhook both clamps on its cover by hand. Then free the cover from its two guides. Don’t pull on the intake hose or the wiring.',
      {location:'Engine bay, front left corner',refs:['PV0231'],photo:'Airbox clamps before opening'}),
    S('remove-element',`${p}-P01-STEP-03`,'Lift out the filter','Lift the cover just enough to take the filter out. Note how its rim sits and which side faces the engine. Keep dirt out of the duct.',
      {location:'Airbox',refs:['PV0232'],stop:'Don’t unplug or unclip anything to lift the airbox cover.',photo:'Filter seated in the airbox'}),
    inspectOnly
      ?S('inspect-element',`${p}-P01-STEP-04`,'Inspect the filter','Check the pleats for oil, tears and dirt. You can blow air through an original Toyota filter from the engine side. If you don’t know what kind of filter it is, replace it.',
        {location:'Removed filter',refs:['C-filter-pair','C-filter-dust','PR0400'],normal:'The pleats and seal should be intact, with only light dust.',trouble:'The filter is caked with dust or the pleats are bent. Color alone doesn’t tell you much.',stop:'If the air filter is torn or missing, or the clean side has debris, fit a new filter before driving.',photo:'Both sides of the filter'})
      :S('inspect-element',`${p}-P01-STEP-04`,'Look over the old filter','Look the old filter over for dirt, torn pleats, oil or water, and check its rim. Fit the new filter whatever the old one looks like.',
        {location:'Removed filter',refs:['C-filter-pair','C-filter-dust','PR0400'],normal:'Even dust, with the pleats and rim intact.',trouble:'There’s oil, water or debris on the engine side of the filter. Note it.',photo:'Old filter next to the new one'}),
    S('fit-element',`${p}-P01-STEP-05`,inspectOnly?'Refit or replace the filter':'Fit the new filter',inspectOnly?'Wipe loose debris out of the box with a clean cloth. Keep dirt off the clean side. Put the old filter back only if it passed. Otherwise fit a new one of the same type. Seat the rim all the way around without pinching it.':'Wipe loose debris out of the box with a clean cloth. Keep dirt off the clean side. Fit the new filter and seat its rim evenly all the way around without pinching it. If it doesn’t fit, don’t force it.',
      {location:'Airbox',refs:['PV0233'],fitment:'engine-filter'}),
    S('close-airbox',`${p}-P01-STEP-06`,'Close the airbox','Hook the cover into its two guides, then snap both clamps shut. The cover should sit flush all the way around. Close the hood.',
      {location:'Airbox',refs:['PV0234'],photo:'Closed airbox, both clamps engaged'}),
  ];
};
const filterRecord='Airbox cover flush and fastened, nothing left loose.';
task('camry','engine-filter',{title:'Replace engine air filter',ops:['T-AIR-FILTER'],mode:'guided',reason:'Scheduled engine air filter replacement.',
  tools:['Flashlight'],supplies:['Engine air filter matched to your car'],prep:[],final:filterRecord,steps:camryAirbox(false)});
task('camry','air-check',{title:'Inspect engine air filter',ops:['T-AIR-FILTER-INSPECT'],mode:'guided',reason:'Scheduled air filter check for dusty driving.',
  tools:['Flashlight'],supplies:[],prep:[],final:filterRecord,steps:camryAirbox(true)});
task('crv','engine-filter',{title:'Replace engine air filter',ops:['H-AIR-FILTER'],mode:'guided',reason:'Maintenance Minder 2: engine air filter.',
  tools:['Flashlight','8 mm socket and ratchet'],supplies:['Engine air filter matched to your car'],prep:[],final:filterRecord,
  steps:[
    S('open-airbox',['H-AIR-FILTER-P01-STEP-02','H-AIR-FILTER-P01-STEP-01'],'Loosen the airbox cover','With the engine off, open the hood. The airbox is the black box at the front of the engine bay on the driver’s side, just in front of the battery. Its cover has a screw at each of its four corners. Loosen all four with an 8 mm socket and a hand ratchet. The screws stay in the cover. Leave every other bolt on the box alone.',
      {location:'Engine bay, front left corner',refs:['PR0448','PR0032','PR0449'],stop:'Loosen only the four screws at the corners of the airbox cover.',photo:'Airbox screws before loosening'}),
    S('remove-element','H-AIR-FILTER-P01-STEP-03','Lift out the filter','Lift the cover just enough to pull the filter straight up and out. Note which way its black tab faces. Keep dirt out of the duct.',
      {location:'Airbox',refs:['PR0450','PR0034'],stop:'Don’t unplug or unclip anything to lift the airbox cover.'}),
    S('inspect-element','H-AIR-FILTER-P01-STEP-04','Look over the old filter','Look the old filter over for dirt, torn pleats, oil or water, and check its rim. Fit the new filter whatever the old one looks like. Don’t blow this filter out with compressed air.',
      {location:'Removed filter',refs:['C-filter-pair','C-filter-dust'],normal:'Even dust, with the pleats and rim intact.',trouble:'There’s oil, water or debris on the engine side of the filter. Note it.',photo:'Old filter next to the new one'}),
    S('fit-element','H-AIR-FILTER-P01-STEP-05','Fit the new filter','Wipe loose debris out of the box with a clean cloth, especially the bottom. Keep dirt off the clean side. Drop the new filter in with its tab facing the same way as the old one. It should sit flat, with the rim seated all the way around. If it doesn’t fit, don’t force it.',
      {location:'Airbox',refs:['PR0451'],fitment:'engine-filter'}),
    S('close-airbox','H-AIR-FILTER-P01-STEP-06','Close the airbox','Lower the cover and tighten the four screws evenly until they’re just snug. Turn the ratchet by its head so the plastic doesn’t strip. The cover should sit flush all the way around. Close the hood.',
      {location:'Airbox',refs:['PR0449'],photo:'Closed airbox'}),
  ]});

// Cabin air filter.
task('camry','cabin-filter',{title:'Replace cabin air filter',ops:['T-CABIN-FILTER'],mode:'guided',reason:'Scheduled cabin filter replacement.',
  tools:['Flashlight'],supplies:['Cabin air filter matched to your car'],prep:[],final:'Glove box closes normally and the blower runs with good airflow.',
  steps:[
    S('empty-glovebox','T-CABIN-FILTER-P01-STEP-01','Empty the glove box','Switch the power and the climate control off. Empty the glove box. The whole glove box stays in. Only the small panel inside it comes out.',{location:'Passenger glove box'}),
    S('open-covers','T-CABIN-FILTER-P01-STEP-02','Remove the two covers','Unclip the right side of the inner panel. Slide the panel out of the two guides on the left. Unclip the filter cover behind the panel. Slide the cover sideways off its two guides and pull the cover out.',{location:'Inside the glove box'}),
    S('remove-case','T-CABIN-FILTER-P01-STEP-03','Pull out the filter case','Pull the filter case straight out. Keep it level so the debris stays in it. Note the UP marks. Then unhook the old filter from its four guides.',{location:'Behind the glove box',photo:'Old filter in its case'}),
    S('inspect','T-CABIN-FILTER-P01-STEP-04','Look over the old filter','Check the filter and the opening for leaves, water, torn filter material and droppings. A charcoal filter is dark even when it’s fine.',
      {location:'Removed filter',refs:['C-cabin-debris'],normal:'A little dust and a few leaves is normal.',trouble:'There’s lots of debris or a smell, or the airflow was weak. A wet filter means water is getting in.',stop:'Don’t vacuum or sweep up rodent droppings.',photo:'Old filter condition'}),
    S('fit-new','T-CABIN-FILTER-P01-STEP-05','Fit the new filter','Put the new filter in the case with the UP marks on the filter and the case both pointing up. Hook it into the two guides on the cutout side first, then the other two. Don’t pinch the edges. Slide the case back in with UP at the top.',{location:'Filter case',fitment:'cabin-filter',photo:'UP marks on filter and case'}),
    S('close',['T-CABIN-FILTER-P01-STEP-06'],'Refit the covers','Slide the filter cover onto its two guides and clip it in. Do the same with the inner panel. Both should sit flat. Close the glove box.',{location:'Inside the glove box'}),
    S('airflow','T-CABIN-FILTER-P01-STEP-07','Check the airflow','Run the fan for a moment. The airflow should feel normal, with no new noise and no air leaking around the filter cover.',
      {location:'Dashboard vents',trouble:'The airflow is weak or the windows fog up easily. Have the dealer check it.'}),
  ]});
task('crv','cabin-filter',{title:'Replace cabin air filter',ops:['H-CABIN-FILTER'],mode:'guided',reason:'Maintenance Minder 2: cabin air filter.',
  tools:['Flashlight'],supplies:['Cabin air filter matched to your car'],prep:[],final:'Glove box latches normally and the blower runs with good airflow.',
  steps:[
    S('empty-glovebox','H-CABIN-FILTER-P01-STEP-01','Empty the glove box','Switch the car and the climate control off. Empty the glove box.',{location:'Passenger glove box'}),
    S('lower-glovebox','H-CABIN-FILTER-P01-STEP-02','Lower the glove box and open the lid','Hold the glove box up and unhook the damper arm on its right side. Push both side stops in and let the glove box swing down. The filter lid is the narrow cover behind it. Squeeze the tabs at both ends of the lid and pull it out.',
      {location:'Behind the glove box',refs:['PR0396','PR0398','PR0052'],photo:'Glove box lowered, filter lid visible'}),
    S('remove-filter','H-CABIN-FILTER-P01-STEP-03','Pull out the old filter','Pull the old filter straight out. Keep it level so debris doesn’t spill. Note which way its arrow or UP mark points.',{location:'Filter housing',refs:['PR0056','PR0055']}),
    S('inspect','H-CABIN-FILTER-P01-STEP-04','Look over the old filter','Check the filter and the opening for leaves, water, torn filter material and droppings. A charcoal filter is dark even when it’s fine.',
      {location:'Removed filter',refs:['C-cabin-debris'],normal:'A little dust and a few leaves is normal.',trouble:'There’s lots of debris or a smell, or the airflow was weak. A wet filter means water is getting in.',stop:'Don’t vacuum or sweep up rodent droppings.',photo:'Old filter condition'}),
    S('fit-new','H-CABIN-FILTER-P01-STEP-05','Fit the new filter','Slide the new filter in with its AIR FLOW arrow pointing down. If it’s marked UP instead, keep UP at the top. If neither mark is there, follow the instructions on the filter box.',
      {location:'Filter housing',refs:['PR0054','PR0053'],fitment:'cabin-filter',photo:'Arrow on the new filter'}),
    S('close','H-CABIN-FILTER-P01-STEP-06','Refit the lid and glove box','Snap the lid in with both tabs. Lift the glove box and push both stops back in past the opening. Hook the damper arm back on the right side. The glove box should latch normally.',
      {location:'Behind the glove box',refs:['PR0395','PR0397']}),
    S('airflow','H-CABIN-FILTER-P01-STEP-07','Check the airflow','Run the fan for a moment. The airflow should feel normal, with no new noise and no air leaking around the lid.',
      {location:'Dashboard vents',trouble:'The airflow is weak or the windows fog up easily. Have the dealer check it.'}),
  ]});

// 12 V battery.
task('camry','battery',{title:'Inspect the 12 V battery',ops:['T-BATTERY'],mode:'guided',reason:'Scheduled 12 V battery check.',
  tools:['Flashlight','Safety glasses','Compatible 12V battery tester'],supplies:[],prep:[],
  stop:'Never let a tool touch both 12 V battery terminals. A spark can make the battery explode.',final:'Trunk battery cover back on.',
  steps:[
    S('open-cover','T-BATTERY-P01-STEP-01','Open the battery cover','Switch the power off and keep the key away from the car. Open the trunk. The 12 V battery is under a cover on the right side. Take the cover off.',
      {location:'Trunk, right side',tools:[],stop:'Don’t touch any orange high-voltage part in the trunk.'}),
    S('inspect','T-BATTERY-P01-STEP-01-02','Inspect terminals and case','Check the terminals and the hold-down bracket for corrosion and looseness. Check the case for cracks, swelling, leaks or a loose vent tube. Leave the cable clamps tight. Don’t lean over the battery.',
      {location:'Trunk, right side',normal:'The case should be whole and dry, the clamps tight and the hold-down secure.',trouble:'There’s white or green crust on the terminals, a cracked terminal cover or a weak test result. Plan to deal with it soon.',stop:'Don’t drive with a leaking, swollen, cracked or loose 12 V battery, or a hot terminal.',photo:'Terminals and hold-down'}),
    S('label','T-BATTERY-P01-STEP-01-03','Read the label','Read the battery type, rating and date off its label. Put the trunk cover back on when you’re done.',{location:'Battery label',fitment:'battery-12v',photo:'Battery label'}),
    S('test','T-BATTERY-P01-STEP-02','Test it (optional)','Use a tester made for this battery’s type and rating. Follow its instructions for hookup and temperature. A resting voltage reading alone won’t tell you how healthy the battery is.',
      {location:'Battery terminals',measures:[measure('volts','Resting voltage','V',0,20),measure('cca','Measured CCA','A',0,2000)]}),
  ]});
task('crv','battery',{title:'Inspect the 12 V battery',ops:['H-BATTERY'],mode:'guided',reason:'12 V battery check.',
  tools:['Flashlight','Safety glasses','Compatible 12V battery tester'],supplies:[],prep:[],
  stop:'Never let a tool touch both 12 V battery terminals. A spark can make the battery explode.',final:'Nothing disconnected, hood closed.',
  steps:[
    S('locate','H-BATTERY-P01-STEP-01','Find the battery','With the engine off, open the hood. The battery is on the driver’s side, just behind the airbox. The negative terminal has a sensor clipped on it. Keep sparks and flames away.',
      {location:'Engine bay, driver side'}),
    S('inspect','H-BATTERY-P01-STEP-01-02','Inspect terminals and case','Check the terminals for corrosion and loose connections. Check the case, hold-down bracket and cables for damage. Leave the sensor alone and don’t disconnect anything.',
      {location:'Engine bay, driver side',normal:'The case should be whole and dry, the clamps tight and the hold-down secure.',trouble:'There’s white or green crust on the terminals, a weak test result or a battery sensor warning on the dash. Plan to deal with it soon.',stop:'Don’t drive with a leaking, swollen, cracked or loose 12 V battery, or a hot terminal.',photo:'Terminals and hold-down'}),
    S('label-test','H-BATTERY-P01-STEP-02','Read the label and test (optional)','Read the battery type, rating and date off its label. To test it, use a tester made for this battery and follow its instructions. A resting voltage reading alone won’t tell you how healthy the battery is.',
      {location:'Battery label and terminals',fitment:'battery-12v',photo:'Battery label',measures:[measure('volts','Resting voltage','V',0,20),measure('cca','Measured CCA','A',0,2000)]}),
  ]});

// Wipers and washer spray.
task('camry','wipers',{title:'Check wipers and washers',ops:['T-WIPERS','T-WASHER'],mode:'guided',reason:'Wiper and washer check.',
  tools:[],supplies:['Wiper rubber or blades matched to your car (only if replacing)'],prep:[],
  final:'Blades parked and locked on, clean wipe on wet glass.',
  steps:[
    S('wet-test',['T-WIPERS-P01-STEP-01','T-WASHER-P01-STEP-01-03'],'Spray and wipe','From the driver’s seat, spray the washer and run the wipers. The spray should land in the middle of each blade’s sweep. The blades should clear the glass in one clean pass. Look at the rubber for cracks or splits.',
      {parts:[],location:'Windshield',normal:'The spray should be even and the wipe clean.',trouble:'The blades streak, chatter or miss strips, the rubber is split or hard, or the spray is weak or misses. Chatter on dry glass doesn’t count. Dirt or wax can make a good blade streak.',photo:'Blade rubber close-up'}),
    S('service-position','T-WIPERS-P01-STEP-01-02','If replacing, raise the wipers','Turn the power on, then off. Within about 45 seconds, hold the wiper switch at MIST for 2 seconds or more. The wipers move up the glass and stop. Lift each arm by its hook. Never lift the arms from the low parked position. Never run the wipers while they’re lifted.',{location:'Wiper switch, then windshield'}),
    S('swap-rubber',['T-WIPERS-P01-STEP-02','T-WIPERS-P01-STEP-02-02','T-WIPERS-P01-STEP-02-03'],'If replacing, change the rubber','Lay a towel on the glass under the arm. Lift the holder and unhook the blade from the arm. Slide out the old rubber and take off its two metal backing strips. Fit them to the new rubber with the curve and notches lined up. Slide the blade back on the arm until it locks. Lower the arm slowly.',
      {location:'Windshield',refs:['PR0350'],fitment:['wiper-driver','wiper-passenger']}),
    S('park-retest','T-WIPERS-P01-STEP-03','Park and retest','Turn the power on and use the wiper switch to send the blades back down. Turn the power off. Test again on wet glass. The blades should stay locked on.',{location:'Windshield'}),
  ]});
task('crv','wipers',{title:'Check wipers and washers',ops:['H-WIPERS','H-WASHER'],mode:'guided',reason:'Wiper and washer check.',
  tools:[],supplies:['Wiper rubber matched to your car (only if replacing)'],prep:[],
  final:'Blades locked on, clean wipe on wet glass front and rear.',
  steps:[
    S('wet-test',['H-WIPERS-P01-STEP-01','H-WASHER-P01-STEP-01-03'],'Spray and wipe','From the driver’s seat, spray and wipe the windshield, then the rear window. The spray should reach the glass. The blades should clear it in one clean pass. Look at the rubber for cracks and hard edges. Hard rubber can scratch the glass.',
      {parts:[],location:'Windshield and rear window',normal:'The spray should be even and the wipe clean.',trouble:'The blades streak or chatter, the rubber is split or hard, or the spray is weak.',photo:'Blade rubber close-up'}),
    S('front-rubber',['H-WIPERS-P01-STEP-01-02','H-WIPERS-P01-STEP-01-03','H-WIPERS-P01-STEP-01-04'],'If replacing, change the front rubber','Lay a towel on the glass. Lift the driver’s arm first, then the passenger’s. Hold the release tab and slide the blade holder off the arm. Unhook the rubber from the end cap at the bottom and slide it out. Slide the new rubber in from the bottom and seat its tab. Put the holder back on. Lower the passenger arm first and the driver’s last.',
      {location:'Windshield',fitment:['wiper-driver','wiper-passenger']}),
    S('rear-rubber',['H-WIPERS-P01-STEP-02','H-WIPERS-P01-STEP-02-02'],'If replacing, change the rear rubber','Lift the rear arm. Swing the bottom of the holder out to release it, and slide the blade out. Move the metal strips to the new rubber and slide it into the holder. Clip the holder back on and lower the arm. Test it on wet glass.',
      {location:'Rear window',fitment:'wiper-rear'}),
  ]});

// Exterior lights.
const lights=p=>[
  S('lamps-front',`${p}-LAMPS-P01-STEP-01`,'Check the lights','Park with the parking brake on. Have a helper stand off to the side, or watch the reflection in a window or garage door. Turn the lights on one at a time. Check the low and high beams, parking lights, side markers and tail lights. Check the daytime running lights and fog lights if the car has them. Then each turn signal, and the hazards.',
    {location:'Front, sides and rear',normal:'Each light should work and match the one on the other side.',trouble:'A segment is dark or flickers, a lens is cracked or there’s water inside.',photo:'Any failed or damaged lamp'}),
  S('lamps-brake',`${p}-LAMPS-P01-STEP-01-02`,'Check brake and reverse lights','From the driver’s seat, press the brake. Your helper checks both brake lights, the center brake light and the license plate light. For the reverse lights, keep your foot on the brake and shift to R with nobody behind the car. Don’t drive to test them.',
    {location:'Rear',trouble:'A working tail light doesn’t mean the brake light on that side works.'}),
];
task('camry','lights',{title:'Check exterior lights',ops:['T-LAMPS'],mode:'guided',reason:'Exterior light check.',tools:[],supplies:[],prep:['A helper makes this quicker.'],
  final:'Any dead light is noted by side and by what it does.',steps:lights('T')});
task('crv','lights',{title:'Check exterior lights',ops:['H-LAMPS'],mode:'guided',reason:'Exterior light check.',tools:[],supplies:[],prep:['A helper makes this quicker.'],
  final:'Any dead light is noted by side and by what it does.',steps:lights('H')});

// Camry floor mat.
task('camry','floor',{title:'Check driver’s floor mat',ops:['T-MAT'],mode:'guided',reason:'Floor mat check.',tools:[],supplies:[],prep:[],
  final:'One correct mat, hooked in, pedals clear.',
  steps:[
    S('mat-anchor','T-MAT-P01-STEP-01','Secure the mat','With the car in P and fully off, take out loose items and any extra mat. The mat should be the one made for this car, right side up. Push each hook through its hole in the mat and turn the knob to lock it.',
      {location:'Driver’s footwell',normal:'There should be one mat, with both hooks locked.',photo:'Mat retainers locked'}),
    S('pedal-clearance','T-MAT-P01-STEP-01-02','Check pedal travel','Tug the mat to check both hooks hold. With the car in P, press each pedal all the way down and let it up. Neither pedal should touch the mat.',
      {location:'Driver’s footwell',normal:'Both pedals should go all the way down and come back without touching the mat.',trouble:'A pedal touches the mat, or a hook doesn’t hold.',stop:'If a pedal touches the mat or the mat won’t hook in, take the mat out before driving.'}),
  ]});

// Camry hybrid battery intake.
const hvSteps=scheduled=>{
  const p=scheduled?'T-HV-CLEAN':'T-HV-INTAKE';
  return [
    S('power-off',`${p}-P01-STEP-01`,'Switch fully off','Park in P and switch the hybrid system fully off so READY goes out. The intake grille is low on the right side of the rear seat.',{location:'Rear seat, right side'}),
    S('vacuum-grille',`${p}-P01-STEP-02`,scheduled?'Vacuum the grille':'Check the grille',scheduled?'Look at the grille for dust, lint and hair. Vacuum it even if it looks clean. Never blow air into the grille.':'Look at the grille for dust, lint, hair and anything blocking it. If it’s dusty, vacuum it. Never blow air into the grille.',
      {location:'Intake grille',normal:'The grille should be open and clean.',trouble:'There’s lint, dust or pet hair on the grille. The filter behind a clean grille can still be dirty.',photo:'Intake grille'}),
    S('remove-cover',[`${p}-P01-STEP-03`,`${p}-P01-STEP-04`,`${p}-P01-STEP-05`],'If still dusty, remove the cover and filter','If a warning is showing or dust is left after vacuuming, take out the clip with a Phillips screwdriver. Unclip the cover’s seven claws, starting at the upper right, and slide the cover forward. Unclip three of the filter’s claws, then the other two. Touch only the cover and the filter. Leave the service plug and the wiring alone.',
      {location:'Intake cover',stop:'Don’t touch the service plug or any orange high-voltage part behind the intake cover.'}),
    S('clean-filter',[`${p}-P01-STEP-06`,`${p}-P01-STEP-07`,`${p}-P01-STEP-08`],'If removed, vacuum the filter','Vacuum the filter and the inside of the cover. Don’t use any liquid, a wire brush or compressed air. Look at the mesh again for clogs or damage.',
      {location:'Removed filter',...(scheduled?{normal:'The mesh should be clear and undamaged.',trouble:'The mesh is broken, bent or still clogged, the cover is damaged, or there’s debris inside the blower.'}:{}),stop:'Never run the car without the intake filter and cover in place.'}),
    S('refit-filter',[`${p}-P01-STEP-09`,`${p}-P01-STEP-10`],'If removed, put it back','Clip in two of the filter’s claws first, then the other three. Keep the filter flat. Slide the cover’s tab in, press its seven claws in and put the clip back. The cover should sit flush.',{location:'Intake cover'}),
    S('warning-check',`${p}-P01-STEP-11`,'Check the warning','If a warning was showing, start the car once everything is back together. The message can take up to about 20 minutes of normal driving to go away. If it stays on, call the dealer.',{location:'Instrument cluster'}),
  ];
};
task('camry','hv-inspect',{title:'Inspect hybrid battery cooling intake',ops:['T-HV-INTAKE'],mode:'guided',reason:'Scheduled hybrid battery intake inspection.',
  tools:['Vacuum with nozzle','Flashlight','Phillips screwdriver'],supplies:[],prep:[],
  final:'Cover on, grille clear, any warning recorded.',steps:hvSteps(false)});
task('camry','hv-clean',{title:'Clean hybrid battery intake filter',ops:['T-HV-CLEAN'],mode:'guided',reason:'Scheduled hybrid battery intake cleaning.',
  tools:['Vacuum with nozzle','Flashlight','Phillips screwdriver'],supplies:[],prep:[],
  final:'Cover on, grille clear, any warning recorded.',steps:hvSteps(true)});

// Maintenance reminder resets.
task('camry','reset',{title:'Reset the maintenance reminder',ops:['T-RESET'],mode:'guided',reason:'Reset after the scheduled maintenance is done.',tools:[],supplies:[],prep:[],
  final:'Reset message seen.',
  steps:[
    S('reset-menu','T-RESET-P01-STEP-01','Reset Scheduled Maintenance','Do this once everything due is done. Park and switch the power on. Use the buttons on the steering wheel. On the 4.2-inch display, go to Settings > Vehicle Settings and press OK. On the 7-inch display, go to Settings > the vehicle settings icon and press and hold OK. Then select Scheduled Maintenance, press OK, select Yes and press OK.',
      {location:'Steering-wheel switches and instrument display',photo:'Display before reset'}),
    S('confirm','T-RESET-P01-STEP-02','Confirm it reset','The display should show a reset message. If the menu just closes, try again.',{location:'Instrument display',photo:'Completion message'}),
  ]});
task('crv','reset',{title:'Reset the Maintenance Minder',ops:['H-RESET'],mode:'guided',reason:'Reset the Minder items you completed.',tools:[],supplies:[],prep:[],
  final:'Only the finished items reset, display checked.',
  steps:[
    S('record-display','H-RESET-P01-STEP-01','Check the display before resetting','Check the oil life and Minder codes on the display. They should match what you noted at check-in. If you didn’t note them then, enter the oil life you saw before you started.',
      {location:'Instrument display',context:'minder-code',photo:'Oil life and Minder code',measures:[measure('oil-life','Oil life','%',0,100)]}),
    S('reset-items',['H-RESET-P01-STEP-03','H-RESET-P01-STEP-02'],'Reset the completed items','With the car stopped, turn the ignition on without starting the engine. Press the display/information button until the wrench shows. Press ENTER to show oil life. Then hold ENTER for 10 seconds or more until Maintenance Reset comes up. Pick each item you finished and press ENTER. Choose All Due Items only if you did all of them. If you’re not sure, cancel.',
      {location:'Steering-wheel buttons and display',context:'minder-code'}),
    S('confirm','H-RESET-P01-STEP-06','Confirm it reset','The items you reset should be gone, and any other due items should still show. Oil life goes back to 100% only when you reset the oil item.',{location:'Instrument display',photo:'Display after reset'}),
  ]});

// Spark plugs.
task('camry','plugs',{title:'Replace spark plugs',ops:['T-PLUGS'],mode:'guided',reason:'Scheduled spark plug replacement.',
  tools:['Safety glasses','8 mm socket and ratchet','14 mm spark plug socket','Torque wrench','Diagnostic scan tool'],supplies:['Four spark plugs matched to your car'],
  prep:['Work on a cold engine.','Read the stored trouble codes with your scan tool first. They decide what you do after the job.'],
  stop:'Keep the car fully off, with the key away, until the engine cover is back on.',final:'All coils connected, cover back on, engine runs normally with no warnings.',
  steps:[
    S('plugs-check','T-PLUGS-P01-STEP-01','Check the plugs and codes','With the car fully off, the key away and the engine cool, check you have four Denso FC16HR-Q8 plugs. Use your scan tool to read any stored codes and the fuel-trim learned values.',
      {location:'Parts and scan tool',fitment:'spark-plugs',parts:['Four spark plugs matched to your car']}),
    S('remove-cover','T-PLUGS-P01-STEP-01-02','Remove the engine cover','The engine cover is the big plastic cover with the Toyota logo on top of the engine. Lift it straight up off its clips. The four coils are underneath.',{location:'Top of the engine'}),
    S('remove-coils','T-PLUGS-P01-STEP-02','Remove the coils','Unlock each coil connector and pull it off by its plastic body. Don’t pull on the wires. Take out each coil bolt with an 8 mm socket and lift the coils out. Keep them in order.',
      {location:'Coils on top of the engine',specs:[['T-PLUGS-SPEC-3','Coil bolts: 7.5 N·m when you refit them']]}),
    S('remove-plugs','T-PLUGS-P01-STEP-02-02','Remove the plugs','Clean the dirt from around each plug well first. Fit the spark plug socket and extension straight on. Loosen each plug and lift it out.',{location:'Plug wells',parts:[]}),
    S('inspect-plugs','T-PLUGS-P01-STEP-02-03','Check the old and new plugs','Look at the ceramic, threads and electrodes on the old plugs. Check the gap on the new plugs. Never regap a used plug or bend the fine-wire electrode. Replace any plug that’s been dropped.',
      {location:'Bench',specs:['T-PLUGS-SPEC-2','T-PLUGS-SPEC-4'],trouble:'The old plugs have oil, heavy deposits or fouling on them. Note it and have the cause checked.',photo:'Old plugs in cylinder order',
        measures:[measure('gap','New plug gap','mm',0,3)]}),
    S('install-plugs',['T-PLUGS-P01-STEP-03-02','T-PLUGS-P01-STEP-03'],'Install the new plugs','Lower each new plug into its well in the spark plug socket. Thread it in by hand until it seats. Then torque it to 20 N·m. Don’t add any lubricant unless the plug’s instructions say to.',
      {location:'Plug wells',specs:['T-PLUGS-SPEC-1'],stop:'If a spark plug gets tight before seating, back the plug out.'}),
    S('refit-coils','T-PLUGS-P01-STEP-03-03','Refit the coils','Put the coils back and torque the bolts to 7.5 N·m. Push each connector on until it clicks. Press the engine cover back onto its clips.',{location:'Coils on top of the engine',specs:['T-PLUGS-SPEC-3']}),
    S('run-check','T-PLUGS-P01-STEP-04','Start and check','Start the car. The engine should run smoothly with no new warnings. Do the learning reset and idle learn with your scan tool if a code was stored before the job, a learned value was past ±20%, or the engine starts hard, idles rough or stalls. Disconnecting the battery doesn’t reset the learning.',
      {location:'Driver’s seat',stop:'If a misfire or warning light won’t go away, don’t drive the car until the cause is found.'}),
  ]});
task('crv','plugs',{title:'Replace spark plugs',ops:['H-PLUGS'],mode:'guided',reason:'Maintenance Minder 4: spark plugs.',
  tools:['14 mm spark plug socket','Torque wrench','Safety glasses'],supplies:['Four spark plugs matched to your car','Anti-seize (small amount, original-type plugs)'],
  prep:['Work on a cold engine.'],
  final:'All coils connected, everything you removed back on, engine runs normally with no warnings.',
  steps:[
    S('plugs-check','H-PLUGS-P01-STEP-01','Check the plugs and open up','With the engine off and cool, check you have four NGK ILZKAR8J8SY plugs. Take off the intake resonator and anything else in the way of the coils. Leave everything else in place.',{location:'Top of the engine',fitment:'spark-plugs',parts:['Four spark plugs matched to your car']}),
    S('remove-coils','H-PLUGS-P01-STEP-01-02','Remove the coils','Unlatch each coil connector and pull it off by its body. Don’t pull on the wires. Take out the coil bolts and lift the coils out. Keep them in order.',
      {location:'Coils on top of the engine',specs:[['H-PLUGS-SPEC-3','Coil bolts: 12 N·m when you refit them']]}),
    S('remove-plugs','H-PLUGS-P01-STEP-01-03','Remove the plugs','Clean around each plug well first. Fit the spark plug socket straight on and lift each plug out. Keep dirt from falling into the holes.',{location:'Plug wells',parts:[]}),
    S('inspect-plugs','H-PLUGS-P01-STEP-02','Check the old and new plugs','Look at the insulator, gasket, threads and electrodes on the old plugs. Check the gap on the new plugs. Don’t regap iridium plugs or use a plug cleaner. Replace any plug that’s damaged or out of range.',
      {location:'Bench',specs:['H-PLUGS-SPEC-2'],trouble:'The old plugs have oil, heavy deposits or fouling on them. Note it and have the cause checked.',photo:'Old plugs in cylinder order',
        measures:[measure('gap','New plug gap','mm',0,3)]}),
    S('install-plugs',['H-PLUGS-P01-STEP-03-02','H-PLUGS-P01-STEP-03'],'Install the new plugs','Put a little anti-seize on the threads of original-type plugs. If your plugs come with other instructions, follow those instead. Thread each plug in by hand until it seats. Then torque it to 22 N·m.',
      {location:'Plug wells',specs:['H-PLUGS-SPEC-1'],stop:'If a spark plug gets tight before seating, back the plug out.'}),
    S('refit-coils','H-PLUGS-P01-STEP-03-03','Refit the coils','Put the coils back and torque the bolts to 12 N·m. Push each connector on until it latches. Put the resonator and anything else you took off back on.',{location:'Coils on top of the engine',specs:['H-PLUGS-SPEC-3']}),
    S('run-check','H-PLUGS-P01-STEP-04','Start and check','Start the car. The engine should run smoothly with no warnings. Minder code 4 also covers valve clearance. Reset code 4 only once that’s done too.',
      {location:'Driver’s seat',context:'minder-code',stop:'If a misfire or warning light won’t go away, don’t drive the car until the cause is found.'}),
  ]});

// 12 V battery replacement. Honda's research gives the battery type, its place and the cable order; the actions follow the
// vetted video (owner, 2026-12-12: videos define procedure; docs/video-research/crv.md, The Battery Shop 1oENWhvo82A).
task('crv','battery-replace',{title:'Replace 12 V battery',ops:['H-BATTERY'],mode:'guided',reason:'Replace the 12 V battery.',
  tools:['10 mm socket and ratchet','Safety glasses','Gloves'],supplies:['12 V battery of the specified type and size (Auto Idle Stop type if the car has it)'],
  prep:['Switch the engine off first.'],
  final:'Battery held down, both cables tight, negative connected last.',
  steps:[
    S('locate','H-BATTERY-P01-STEP-01','Find the battery','Open the hood. The battery is on the driver’s side, just behind the airbox. Leave the sensor on the negative cable in place.',
      {location:'Under the hood, driver’s side',stop:'Keep metal tools from touching both battery terminals at once.'}),
    S('disconnect-negative','H-BATTERY-P01-STEP-02-02','Disconnect the negative cable first','Loosen the negative cable clamp and lift the cable off the terminal. Move the cable away from the battery.',{location:'Negative terminal'}),
    S('disconnect-positive','H-BATTERY-P01-STEP-02-02','Disconnect the positive cable','Flip open the red positive terminal cover. Loosen the clamp and lift the positive cable off. Free the cable from its holder.',{location:'Positive terminal'}),
    S('remove-holddown','H-BATTERY-P01-STEP-01','Remove the hold-down','The hold-down is the bar across the top of the battery. Loosen the nuts on the J-bolts at each end and lift the hold-down off.',{location:'Battery hold-down'}),
    S('swap-battery','H-BATTERY-P01-STEP-02-02','Swap the battery','Lift the old battery out. Move the heat shield over to the new battery. Set the new battery in the tray with its terminals the same way round as the old one.',
      {location:'Battery tray',parts:['12 V battery of the specified type and size (Auto Idle Stop type if the car has it)']}),
    S('fit-holddown','H-BATTERY-P01-STEP-01','Refit the hold-down','Hook the J-bolts in at both ends and tighten the hold-down until the battery can’t move.',{location:'Battery hold-down'}),
    S('clean-terminals','H-BATTERY-P01-STEP-02-02','Clean the cable clamps','Clean any corrosion off the inside of both cable clamps.',{location:'Cable clamps'}),
    S('connect-positive','H-BATTERY-P01-STEP-02-02','Connect the positive cable','Press the positive clamp onto the terminal by hand. Don’t hammer it on. Tighten it and close the terminal cover.',{location:'Positive terminal'}),
    S('connect-negative','H-BATTERY-P01-STEP-02-02','Connect the negative cable last','Press the negative clamp, with its sensor, onto the terminal and tighten it.',{location:'Negative terminal'}),
  ]});
// 12 V battery replacement, trunk right side. Toyota's research gives the place, cover, vent and terminals; the actions
// follow the vetted video (owner, 2026-12-12; docs/video-research/camry.md, Gearmo Auto RgvZQedgpdY, 2020 Camry Hybrid).
task('camry','battery-replace',{title:'Replace 12 V battery',ops:['T-BATTERY'],mode:'guided',reason:'Replace the 12 V battery.',
  tools:['10 mm socket and ratchet','Hold-down socket and extension','Safety glasses','Rag'],supplies:['12 V battery matching the type and rating on the old battery’s label'],
  prep:[],final:'Battery held down, both cables tight, vent tube on, cover back on.',
  steps:[
    S('open-cover','T-BATTERY-P01-STEP-01','Open the battery cover','Switch the power off and keep the key away from the car. Open the trunk. The 12 V battery is under a cover in the right corner. Unclip the cover.',
      {location:'Trunk, right side',stop:'Don’t touch any orange high-voltage part in the trunk.'}),
    S('disconnect-vent','T-BATTERY-P01-STEP-01-02','Unplug the vent tube','Pull the vent tube off the top of the battery.',{location:'Top of the battery'}),
    S('disconnect-negative','T-BATTERY-P01-STEP-01','Disconnect the negative cable first','Loosen the negative cable clamp and lift the cable off. Wrap a rag around the clamp so it can’t touch metal.',
      {location:'Negative terminal',stop:'Keep metal tools from touching both battery terminals at once.'}),
    S('disconnect-positive','T-BATTERY-P01-STEP-01','Disconnect the positive cable','Open the terminal cover. Loosen the positive cable clamp and lift the cable off.',{location:'Positive terminal'}),
    S('remove-holddown','T-BATTERY-P01-STEP-01-02','Remove the hold-down','The hold-down bolt is at the base of the battery. Take it out with the socket on the extension. The bolt is 12 mm or 14 mm, so check the size on your car first. Lift the hold-down out.',{location:'Base of the battery'}),
    S('swap-battery','T-BATTERY-P01-STEP-01-03','Swap the battery','Ease the cables aside and lift the old battery out. Set the new battery in the same way round. No cable or vent tube should be under it.',
      {location:'Battery tray',parts:['12 V battery matching the type and rating on the old battery’s label']}),
    S('fit-holddown','T-BATTERY-P01-STEP-01-02','Refit the hold-down','Hook the hold-down in at the back. Start the hold-down bolt by hand and tighten it until the battery can’t move.',{location:'Base of the battery'}),
    S('connect-positive','T-BATTERY-P01-STEP-01','Connect the positive cable','Push the positive cable clamp fully down onto the terminal and tighten it. Close the terminal cover.',{location:'Positive terminal'}),
    S('connect-negative','T-BATTERY-P01-STEP-01','Connect the negative cable last','Push the negative cable clamp fully down and tighten it.',{location:'Negative terminal'}),
    S('connect-vent','T-BATTERY-P01-STEP-01-02','Refit the vent tube','Push the vent tube back onto the battery.',{location:'Top of the battery'}),
    S('close-cover','T-BATTERY-P01-STEP-01-03','Refit the battery cover','Fit the tabs on one side first, then press the cover in. After the first start, you may need to reset the radio and the power windows.',{location:'Trunk, right side'}),
  ]});

// Reference choices the automatic selection can't make: steps whose research action lists no photo requirement, and
// universal conditions (a retained gasket, worn wiper rubber, plug condition) where a generic photo is appropriate.
const refOverrides={
  'camry:oil-filter:check-seat':['PR0148','PR0147'],'crv:oil-filter:check-seat':['PR0148','PR0147'],
  'camry:rotate:note-tires':[],'crv:rotate:plan-pattern':['PV0124'],
  'camry:battery:open-cover':['PR0354'],'camry:battery:inspect':['PR0357'],'crv:battery:locate':['PR0356'],'crv:battery:inspect':['PR0357'],
  'camry:wipers:wet-test':['PR0346','PR0347'],'crv:wipers:wet-test':['PR0346','PR0347'],
  'camry:reset:reset-menu':['PR0370'],'crv:reset:record-display':['PR0373'],
  'camry:plugs:remove-cover':['PR0327'],'camry:plugs:inspect-plugs':['PR0322','PR0323','PR0324'],'crv:plugs:inspect-plugs':['PR0322','PR0323','PR0324'],
  'camry:floor:mat-anchor':['PR0362'],
};
for(const [key,refs] of Object.entries(refOverrides)){
  const [vehicle,taskId,stepKey]=key.split(':');
  const item=tasks[`${vehicle}:${taskId}`].steps.find(step=>typeof step!=='string'&&step.key===stepKey);
  assert(item,'No step for override '+key);
  item.refs=refs;
}
// Fluid jobs stand the car level on all four stands (owner, 2026-12-19: "i want stands for cvt. coolant, any fluids,
// really. best if the car is level"). Their raise step keeps its key, so clips and past records still match.
for(const vehicle of ['camry','crv'])support[vehicle].raiseLevel={...support[vehicle].raiseAll,key:'raise-support'};
for(const vehicle of ['camry','crv'])for(const block of ['raise','raiseAll','raiseLevel'])support[vehicle][block].refs=vehicle==='camry'?['PR0069','PR0071','PR0073']:['PR0072','PR0073'];

const camryBrakeVideo=procedure('T-BRAKE-FLUID');
// Screen titles name the part (owner, 2026-12-12); "Listen to the hybrid precautions" read as an instruction to listen.
const camryBrakeTitles={'hybrid-precautions':'Keep the brake pump from waking',reservoir:'Refresh the brake reservoir',
  'wheel-bleeder':'Draw brake fluid at each wheel','finish-check':'Check the brake pedal and reservoir'};
// The research record narrates the video ("The presenter explains…"); the owner needs the actions (owner review 2026-12-12:
// "Confirm the brake-control procedure" was homework the owner can't do).
const camryBrakeText={
  'prepare-pump':{instruction:'Use fresh brake fluid from a sealed bottle. Cover the paint near the reservoir.',
    checklist:[
      {label:'Check that the pump holds vacuum',detail:'Cover the pump inlet with a finger and squeeze the handle. The gauge needle should rise and hold. Then release the vacuum.',views:[],from:['prepare-pump']},
      {label:'Fit the collection bottle lid',detail:'Press the lid onto the collection bottle before you attach the hoses.',views:[],from:['prepare-pump']},
      {label:'Fit the bleeder tip',detail:'Push the rubber bleeder tip into one of the clear hoses.',views:[],from:['prepare-pump']},
      {label:'Connect the collection bottle',detail:'Run one hose from the marked port on the lid to the pump. Connect the hose with the bleeder tip to the other port.',views:[],from:['prepare-pump']}]},
  'check-fluid':{instruction:'Note the fluid level. Test the fluid with the pen tester and compare it with fresh fluid. Color alone doesn’t show water in the fluid.',
    checklist:[
      {label:'Read the tester',detail:'Note the fluid level first. You’ll set it back to this level at the end. Switch the tester on, dip the tip in the reservoir and read the lights. The reading is a rough guide.',views:[],from:['check-fluid']},
      {label:'Compare with fresh fluid',detail:'Dip the tester in fresh fluid and compare the lights.',views:[],from:['check-fluid']}]},
  'hybrid-precautions':{instruction:'Switch the hybrid system fully off and keep the key away from the car. Keep the driver’s door closed while any bleeder is open. This keeps the brake pump from switching on. Bleed only at the wheels.',
    checklist:[
      {label:'Keep the pump from waking',detail:'Switch the hybrid system fully off and keep the key away from the car. Keep the driver’s door closed while any bleeder is open.',views:[],from:['hybrid-precautions']},
      {label:'Leave the stroke simulator bleeder closed',detail:'This bleeder is on the brake hydraulic unit. Open only the four bleeders at the wheels.',views:[],from:['hybrid-precautions']}]},
  'reservoir':{instruction:'Suck the old fluid out of the reservoir. Fill it to MAX with fresh fluid before you go to the wheels.',
    checklist:[
      {label:'Place the suction hose',detail:'Take the bleeder tip off the hose and feed the clear hose into the reservoir.',views:[],from:['reservoir']},
      {label:'Draw out the old fluid',detail:'Pump the old fluid into the bottle. Release the vacuum before the bottle fills, so no fluid reaches the pump. The level can go below MIN here as long as nobody presses the brake pedal or opens the driver’s door.',views:[],from:['reservoir']},
      {label:'Fill to MAX',detail:'Fill the reservoir to MAX with fresh fluid. Cap the new bottle between fills.',views:[],from:['reservoir']}]},
  'wheel-bleeder':{instruction:'Do the same at all four wheels. Keep the reservoir above MIN the whole time. Keep brake fluid off the wheels. It can damage the finish.',
    checklist:[
      {label:'Remove the dust cap',detail:'Pull the rubber cap off the bleeder. If the cap is damaged or missing, get a new one.',views:[],from:['wheel-bleeder']},
      {label:'Connect the bleeder hose',detail:'Press the rubber tip onto the bleeder. It’s the small nipple at the back of the brake caliper.',views:[],from:['wheel-bleeder']},
      {label:'Open the bleeder',detail:'Open the bleeder 2–3 turns with the wrench. If it won’t turn, don’t force it. Keep pressure on the wrench and tap the bleeder with a hammer.',views:[],from:['wheel-bleeder']},
      {label:'Draw fluid into the bottle',detail:'Squeeze the pump whenever the vacuum drops. Small bubbles in the hose are normal. Top up the reservoir before it reaches MIN. Empty the bottle before it overfills.',views:[],from:['wheel-bleeder']},
      {label:'Remove the bleeder hose',detail:'Put a towel under the caliper and pull the hose off. Let a few drops fall.',views:[],from:['wheel-bleeder']},
      {label:'Close the bleeder',detail:'Close the bleeder with the wrench.',views:[],from:['wheel-bleeder']},
      {label:'Wipe the caliper',detail:'Wipe spilled fluid off the bleeder and caliper.',views:[],from:['wheel-bleeder']},
      {label:'Refit the dust cap',detail:'Press the cap back onto the bleeder.',views:[],from:['wheel-bleeder']}]},
  'finish-check':{instruction:'Pump the brake pedal until it’s firm. Then set the reservoir back to its starting level.',
    checklist:[
      {label:'Pump the brake pedal',detail:'Pump the pedal until it’s firm before you move the car. If the pedal stays soft or sinks, or a brake warning stays on, leave the car parked.',views:[],from:['finish-check']},
      {label:'Set the reservoir level',detail:'Bring the fluid back to the level you noted at the start. Don’t fill to MAX. The level drops as the pads wear.',views:[],from:['finish-check']}]}};
task('camry','brake-fluid',{title:'Replace brake fluid',ops:['T-BRAKE-FLUID'],mode:'guided',
  reason:'Brake fluid replacement.',tools:['Hand vacuum pump','Collection bottle and clear hoses','Box wrench','Gloves'],
  supplies:['Fresh brake fluid'],specs:['T-BRAKE-LEVEL-SPEC-1'],
  prep:[],
  stop:'If the brake pedal stays soft, fluid leaks or a brake warning stays on, leave the car parked.',
  final:'Note the fluid you used and how the pedal, reservoir and leak checks turned out.',
  steps:camryBrakeVideo.guided_steps.map(row=>S(row.key,row.id,camryBrakeTitles[row.key]??row.label,camryBrakeText[row.key]?.instruction??row.instruction,{
    refs:row.key==='check-fluid'||row.key==='reservoir'||row.key==='finish-check'?['PV1307']:[],
    checklist:camryBrakeText[row.key]?.checklist??row.checklist,photo:row.key==='finish-check'?'Final brake fluid level':undefined}))});
const crvBrakeFluid='Honda Heavy Duty Brake Fluid DOT 3';
const crvBrakeSpec=['H-BRAKE-FLUID-SPEC-1',crvBrakeFluid];
const crvBleederTorque=['H-BRAKE-FLUID-SPEC-2','Front and rear bleed screw torque: 8.5 N·m'];
const crvBrakeTube='Clear bleed hose and catch bottle';
const crvBrakeWrench='Bleed screw wrench';
const crvBrakeLine=(step,label,detail)=>({label,detail,from:[step]});
const crvBrakeStop='If the pedal stays soft, fluid leaks or a brake warning stays on, leave the car parked.';
const {raiseAll:crvBrakeRaise,lowerAll:crvBrakeLower}=support.crv;
task('crv','brake-fluid',{title:'Replace brake fluid',ops:['H-BRAKE-FLUID'],mode:'guided',lift:'all',
  reason:'Maintenance Minder 7: replace the brake fluid.',
  tools:['Floor jack','Jack stands','Wheel chocks','Wheel nut socket','Torque wrench','Low-range torque wrench',crvBrakeWrench,crvBrakeTube,'Fluid extractor','Rag','Gloves','Safety glasses'],
  supplies:[crvBrakeFluid],specs:[crvBrakeSpec,crvBleederTorque],
  prep:['You need a helper to work the brake pedal. The clips show a 2017 CR-V.'],
  stop:crvBrakeStop,
  final:'Note the fluid you used, the wheel order, how each wheel bled and how the reservoir, pedal and leak checks turned out.',
  record:recordFields(['H-BRAKE-FLUID']).map(field=>{
    if(field.id==='plug-torques')return {...field,label:'Bleed screw torque'};
    if(field.id==='bleed')return {...field,label:'Fresh fluid without bubbles at each wheel'};
    return field;
  }),
  steps:[
    S('brake-reservoir','H-BRAKE-FLUID-P01-STEP-01-02','Refresh the brake reservoir',
      'The brake fluid reservoir has a black cap, at the back of the engine bay on the driver’s side. Wipe around the cap and cover the paint nearby. Take off the cap and lift out the strainer. If you suck out old fluid, keep the bottom of the reservoir covered. Put the clean strainer back and fill to MAX with fresh brake fluid.',
      {view:'crv-bay#brake',specs:[crvBrakeSpec],parts:[crvBrakeFluid],tools:['Fluid extractor','Rag','Gloves','Safety glasses'],
        checklist:[
          crvBrakeLine('brake-reservoir','Open the reservoir','Wipe around the cap, then turn it and lift it off.'),
          crvBrakeLine('brake-reservoir','Lift out the strainer','Look for debris in the strainer and clean it out. Put the strainer back before you fill.'),
          crvBrakeLine('brake-reservoir','Draw out old reservoir fluid','With an extractor, take out only enough fluid to leave the bottom of the reservoir covered.'),
          crvBrakeLine('brake-reservoir','Fill to MAX','Pour slowly through the strainer. Watch the MAX mark on the side of the reservoir.'),
        ]}),
    S('brake-loosen-wheels','H-BRAKE-FLUID-P01-STEP-01','Loosen the wheel nuts',
      'Switch the engine off. With the tires on the ground, loosen each wheel nut a little. The wheels come off once the car is on stands.'),
    {...crvBrakeRaise,checklist:[{label:crvBrakeRaise.label,detail:crvBrakeRaise.instruction,state:'raise'}]},
    S('brake-connect','H-BRAKE-FLUID-P01-STEP-02','Connect the bleed hose',
      'Take the wheels off. Work in this order: left front, right front, right rear, left rear. The bleed screw is the small nipple at the back of each brake caliper. Fit the wrench on it, then push the clear hose on. If your hose has no one-way valve, keep its other end under clean brake fluid in the catch bottle.',
      {location:'Bleed screw at each caliper',refs:[],tools:[crvBrakeWrench,crvBrakeTube,'Wheel nut socket'],
        checklist:[
          crvBrakeLine('brake-connect','Follow the wheel order','Start at the left front, then right front, right rear and left rear.'),
          crvBrakeLine('brake-connect','Remove the dust cap','Pull the rubber cap off the bleed screw and put it somewhere safe.'),
          crvBrakeLine('brake-connect','Seat the wrench','Fit the wrench squarely on the flats of the bleed screw.'),
          crvBrakeLine('brake-connect','Push the hose onto the screw','Push the clear hose all the way on.'),
        ]}),
    S('brake-bleed',['H-BRAKE-FLUID-P01-STEP-02-02','H-BRAKE-FLUID-P01-STEP-02-03'],'Exchange fluid at each wheel',
      'Have your helper pump the pedal slowly, then hold it down. Open the bleed screw slowly and watch the clear hose. Close the screw before your helper lets the pedal up. Repeat until clean fluid flows with no bubbles. Top the reservoir back up to MAX after each wheel.',
      {refs:[],tools:[crvBrakeWrench,crvBrakeTube],parts:[crvBrakeFluid],
        stop:'If the reservoir runs dry, leave the car parked until the brake system is bled and the pedal is firm.',
        checklist:[
          crvBrakeLine('brake-bleed','Pump and hold the pedal','Your helper pumps the pedal a few times, then holds steady pressure while the screw is open.'),
          crvBrakeLine('brake-bleed','Open the screw and watch the hose','With the pedal held down, open the screw a little. Watch the fluid and any air bubbles in the clear hose.'),
          crvBrakeLine('brake-bleed','Close the screw before releasing the pedal','When the pedal reaches the floor, your helper holds it there. Tighten the screw and say “closed”. Then they can let the pedal up.'),
          crvBrakeLine('brake-bleed','Top up after each wheel','Fill the reservoir back to MAX before you move to the next wheel. Never let it run low enough to uncover the bottom.'),
        ]}),
    S('brake-close-bleeder','H-BRAKE-FLUID-P01-STEP-02-03','Torque and cap the bleed screw',
      'With the bleed screw closed, pull the hose off. Torque the screw, wipe up spilled fluid and put the dust cap back on. Repeat at each wheel in order.',
      {refs:[],tools:['Low-range torque wrench','Rag'],specs:[crvBleederTorque],
        checklist:[
          crvBrakeLine('brake-close-bleeder','Remove the hose','Pinch the hose and pull it off the closed bleed screw. Hold the hose up so the fluid in it runs into the bottle.'),
          {label:'Torque the bleed screw',detail:'Use the low-range torque wrench. The same torque applies front and rear.'},
          crvBrakeLine('brake-close-bleeder','Wipe the caliper','Wipe spilled fluid off the bleed screw and caliper.'),
          crvBrakeLine('brake-close-bleeder','Refit the dust cap','Press the rubber cap back onto the bleed screw.'),
        ]}),
    S('brake-refit-wheels','H-BRAKE-FLUID-P01-STEP-04','Refit the wheels',
      'Put each wheel on flat against the hub. Start the nuts by hand and snug them in a star pattern. You torque them after the car is down.'),
    {...crvBrakeLower,checklist:[{label:crvBrakeLower.label,detail:crvBrakeLower.instruction,state:'lower'}]},
    S('brake-final-check','H-BRAKE-FLUID-P01-STEP-04','Check the brake fluid and pedal',
      'Torque the wheel nuts in a star pattern. Check the reservoir level and close the cap. Before you move the car, check for leaks and a firm pedal, and make sure no brake warning is on.',
      {view:'crv-bay#brake',specs:['H-ROTATE-SPEC-1'],stop:crvBrakeStop,photo:'Final brake fluid level',
        checklist:[
          crvBrakeLine('brake-final-check','Set the level and secure the cap','Leave the strainer in. Check the fluid against the marks on the reservoir. Turn the cap until it’s tight.'),
          {label:'Check the pedal and look for leaks',detail:'Before you move the car, the pedal should feel firm, the bleed screws should be dry, and no brake warning should be on.'},
        ]}),
  ]});

// Brake pads and rotors (owner #12, 2026-12-14: "Replace pads or rotors is completely useless. There are no steps").
// Video-guide records (research/automotive/procedures/*/[TH]-PADS-*.json) give the screens and lines; the raise and
// lower lines take the car's own support text. Torque comes from the manufacturer specs, never the videos.
const padSpecs={
  camry:{front:{'fit-brake':['T-CALIPER-SPEC-1','T-CALIPER-SPEC-2']},rear:{'fit-brake':['T-CALIPER-SPEC-3','T-CALIPER-SPEC-4']},wheel:'T-ROTATE-SPEC-1'},
  crv:{front:{'fit-brake':['H-CALIPER-SPEC-2','H-CALIPER-SPEC-1']},rear:{'fit-rotor':['H-CALIPER-SPEC-4'],'fit-caliper':['H-CALIPER-SPEC-3']},wheel:'H-ROTATE-SPEC-1'},
};
const padTools={
  camry:['Floor jack','Jack stands','Wheel chocks','Wheel nut socket','Socket set and ratchet','Torque wrench','Thin open-end wrench','Brake caliper piston tool','Hook or wire to hang the caliper','Hand wire brush','Fluid extractor','Rag','Gloves','Safety glasses'],
  crv:['Floor jack','Jack stands','Wheel chocks','Wheel nut socket','Socket set and ratchet','Torque wrench','Impact screwdriver and hammer','Brake caliper piston tool','Hook or wire to hang the caliper','Hand wire brush','Brake cleaner','Fluid extractor','Rag','Gloves','Safety glasses'],
};
// The jack-point photos the oil change and rotation raise screens show, for the same lift.
const padLiftViews={
  camry:{loosen:['camry-om-loosen'],
    front:['provided-camry-jack-point#part','provided-camry-jack-central#part','camry-lift#front-jack','camry-jack-front#contact','provided-camry-jack-side#part','provided-camry-jack-stand#part'],
    rear:['provided-camry-jack-point#part','provided-camry-jack-central#part','camry-lift','camry-jack-front#contact','camry-jack-rear#contact','provided-camry-jack-side#part','provided-camry-jack-stand#part']},
  crv:{loosen:['crv-om-loosen'],
    front:['provided-crv-jack-central#part','provided-crv-manual-jack','provided-crv-jack-saddle#part','provided-crv-jack-side#part','provided-crv-jack-stand#part','provided-crv-jack-side-underneath','crv-lift#stand-front'],
    rear:['provided-crv-jack-central#part','provided-crv-jack-hitch','provided-crv-manual-jack','crv-lift','provided-crv-jack-saddle#part','provided-crv-jack-side#part','provided-crv-jack-stand#part','provided-crv-jack-side-underneath']},
};
const padStop='If the pedal stays soft, fluid leaks or a brake warning stays on, leave the car parked.';
function padJob(vehicle,axle){
  const id=`pads-${axle}`,op=`${vehicle==='camry'?'T':'H'}-PADS-${axle.toUpperCase()}`;
  const record=procedure(op),block=support[vehicle],all=axle==='rear';
  const raise=all?block.raiseAll:block.raise,lower=all?block.lowerAll:block.lower;
  const stepSpecs=padSpecs[vehicle][axle];
  const tools=[...padTools[vehicle],...vehicle==='camry'&&axle==='rear'?['Large channel-lock pliers']:[],...vehicle==='crv'&&axle==='rear'?['T45 Torx bit','5 mm hex key']:[]];
  const supplies=vehicle==='camry'
    ?[`${cap(axle)} brake pads with new shims and wear indicators`,`A pair of ${axle} brake rotors`,'Brake grease and shim grease',...axle==='rear'?['New rear caliper slide bolts']:[],'Brake fluid']
    :[`${cap(axle)} brake pads`,`A pair of ${axle} brake rotors`,'New pad retainers','New rotor screws','Silicone grease and brake lube',...axle==='rear'?['New rear caliper bracket bolts','Blue thread locker']:[],'Honda Heavy Duty Brake Fluid DOT 3'];
  task(vehicle,id,{title:`Replace ${axle} brake pads and rotors`,ops:[op],mode:'guided',lift:all?'all':'front',
    reason:`Replace the ${axle} brake pads and rotors.`,tools,supplies,
    specs:[...Object.values(stepSpecs).flat(),padSpecs[vehicle].wheel],
    prep:[vehicle==='camry'?'The clips show a 2015 Lexus ES350 with the same brake layout. Use the torque values on screen.':'The clips show a 2017 CR-V. Use the torque values on screen.'],
    stop:padStop,
    final:'Note the pads and rotors you fitted and how the pedal and fluid checks turned out.',
    record:recordFields([op]).map(field=>field.id==='filter-part'?{...field,label:'Pads and rotors fitted'}:field.id==='final-level'?{...field,label:'Brake fluid level'}:field),
    steps:record.guided_steps.map(row=>{
      const lifting=row.checklist.find(line=>line.state==='raise'||line.state==='lower');
      const lift=lifting?.state==='raise'?raise:lifting?.state==='lower'?lower:null;
      const checklist=row.checklist.map(line=>line.state==='raise'?{...line,detail:lift.instruction,views:padLiftViews[vehicle][axle]}
        :line.state==='lower'?{...line,detail:lift.instruction}:/^Loosen the/.test(line.label)?{...line,views:padLiftViews[vehicle].loosen}:line);
      const lineViews=checklist.flatMap(line=>line.views);
      const specs=[...stepSpecs[row.key]??[],...row.key==='lower-car'?[padSpecs[vehicle].wheel]:[]];
      const reservoir=row.key==='brake-control'||row.key==='restore'||vehicle==='crv'&&row.key==='lower-car';
      return S(row.key,lift?[row.id,...lift.research]:row.id,row.label,row.instruction,{checklist,specs,stop:row.stop,trouble:row.trouble,
        support:lift?lift.support:undefined,location:lift?lift.location:undefined,refs:[],
        view:reservoir?`${vehicle}-bay#brake`:lineViews.length?lineViews:undefined,
        photo:row.key==='fit-brake'||row.key==='fit-caliper'?'New pads and rotor fitted':undefined});
    })});
}
for(const vehicle of ['camry','crv'])for(const axle of ['front','rear'])padJob(vehicle,axle);

const diffLift='Level vehicle lift';
const diffDrive='3/8 in square-drive ratchet';
const diffPump='Dedicated fluid pump and hose';
const diffDrainSeal='New differential drain plug washer';
const diffFillSeal='New differential fill plug washer';
const diffFluid=['H-DIFF-FLUID-SPEC-1','Honda DPSF-II rear differential fluid'];
const diffDrainTorque=['H-DIFF-FLUID-SPEC-3','Drain plug: 47 N·m (35 lbf·ft)'];
const diffFillTorque=['H-DIFF-FLUID-SPEC-5','Fill plug: 47 N·m (35 lbf·ft)'];
task('crv','diff',{title:'Replace rear differential fluid',ops:['H-DIFF-FLUID'],mode:'guided',
  reason:'Maintenance Minder 6: replace the AWD rear differential fluid.',
  tools:[diffLift,diffDrive,diffPump,'Drain pan','Torque wrench','Rag','Gloves','Safety glasses','Wheel chocks'],
  supplies:['Honda DPSF-II',diffDrainSeal,diffFillSeal],
  prep:['The car has to sit level on four stands. Have both new washers ready, and a clean pump you use only for DPSF-II.'],
  
  final:'DPSF-II comes up to the bottom of the fill hole. Both plugs are torqued and dry. The AWD check is done with the car on the ground, and the AWD warning stays off.',
  steps:[
    S('diff-parts','H-DIFF-FLUID-P01-STEP-01','Gather the fluid and washers',
      'Set out a new washer for each plug. Have a clean pump you use only for DPSF-II, and a torque wrench that reaches the plug torque.',
      {specs:[diffFluid],tools:[diffDrive,diffPump,'Drain pan','Torque wrench','Gloves','Safety glasses'],parts:['Honda DPSF-II',diffDrainSeal,diffFillSeal],fitment:['diff-fluid','diff-drain-washer','diff-fill-washer']}),
    S('diff-lift','H-DIFF-FLUID-P01-STEP-01','Raise and support the car level',
      'Check that the AWD warning is off. '+liftText(raiseGroups('crv','all')),
      {location:'Honda lift and support points',refs:['PR0072'],tools:[diffLift],stop:lifts.crv.stop}),
    S('diff-locate','H-DIFF-FLUID-P01-STEP-01','Find the fill and drain plugs',
      'Go under the back of the car. The rear differential is the gray metal case in the middle, where both rear axles come out. It has two round plugs with a square hole in the center, on opposite sides of the case. The fill plug is the higher one, just below where an axle comes out. The drain plug is lower down on the other side, under a black plastic bracket. Push the 3/8-inch ratchet into each square hole. It should go in all the way.',
      {location:'Rear differential between the rear axles',refs:[],tools:[],stop:'Loosen only the two square-hole plugs on the rear differential case.'}),
    S('diff-open-fill','H-DIFF-FLUID-P01-STEP-01-02','Open the fill plug first',
      'Wipe around the fill plug and put the pan below it. Push the ratchet all the way into the square hole. Loosen the plug, then unscrew it by hand and take off the old washer. A little fluid may drip out.',
      {location:'Rear differential fill opening',refs:[],tools:[diffDrive,'Drain pan','Rag','Gloves'],stop:'If the fill plug won’t come out, leave the drain plug in, or the differential can’t be refilled.'}),
    S('diff-drain','H-DIFF-FLUID-P01-STEP-02','Drain the old fluid',
      'Move the pan under the drain plug. Loosen it with the ratchet. Unscrew it the rest of the way by hand and let the fluid drain until it slows to a drip.',
      {location:'Rear differential drain opening',refs:[],tools:[diffDrive,'Drain pan','Gloves','Safety glasses'],photo:'Drained fluid in the pan',
        measures:[{id:'amount-drained',label:'Fluid drained',unit:'L',required:false}]}),
    S('diff-clean-magnet','H-DIFF-FLUID-P01-STEP-02','Wipe the drain plug magnet',
      'The end of the drain plug is a magnet. Wipe it off and look at what comes away. Take off the old washer. Wipe the plug threads and the face where the washer sits. Note what you found on the magnet.',
      {location:'Drain plug and washer seat',refs:[],tools:['Rag','Gloves'],normal:'A fine paste on the magnet is normal.',stop:'If the magnet holds large metal pieces or the drain plug threads are damaged, don’t drive the car.',photo:'Drain plug magnet before wiping'}),
    S('diff-seal-drain','H-DIFF-FLUID-P01-STEP-02','Install the drain plug',
      'Put the new washer on the drain plug and thread it in by hand until the washer touches. Tighten it with a torque wrench. Don’t use an impact gun. Wipe the case dry around the plug so any new leak shows.',
      {location:'Rear differential drain opening',refs:[],specs:[diffDrainTorque],tools:[diffDrive,'Torque wrench','Rag'],parts:[diffDrainSeal],stop:'If the drain plug binds before the washer seats, back the plug out and start again by hand.',fitment:'diff-drain-washer'}),
    S('diff-fill','H-DIFF-FLUID-P01-STEP-02-02','Pump in DPSF-II to the fill opening',
      'Keep the pan under the fill hole. Push the pump hose into the hole and pump in DPSF-II until it starts running back out. Pull the hose out and let the extra run off. The level is right when the fluid is up to the bottom edge of the hole.',
      {location:'Rear differential fill opening',refs:['PR0313'],tools:[diffPump,'Drain pan','Gloves'],parts:['Honda DPSF-II'],fitment:'diff-fluid',
        specs:[['H-DIFF-FLUID-SPEC-2','Owner’s manual amount, for reference: 1.32 US qt (1.247 L)'],['H-DIFF-FLUID-SPEC-7','Service manual amount, for reference: 1.2 L']],
        measures:[{id:'amount-added',label:'Fluid added',unit:'L',required:false}],stop:'If the drain plug leaks or the fluid never reaches the fill hole, don’t drive the car.'}),
    S('diff-seal-fill','H-DIFF-FLUID-P01-STEP-02-02','Install the fill plug',
      'Put the new washer on the fill plug. Thread it in by hand until the washer touches, then tighten it with a torque wrench. Wipe both plugs dry and look for fresh seepage.',
      {location:'Rear differential fill opening',refs:[],specs:[diffFillTorque],tools:[diffDrive,'Torque wrench','Rag',diffLift],parts:[diffFillSeal],fitment:'diff-fill-washer',photo:'Both plug areas after wiping'}),
    S('diff-awd-check','H-DIFF-FLUID-P01-STEP-03','Run Honda’s AWD check',
      [
        'Do this outdoors or with the garage door open, with all four wheels on the ground. Set the parking brake, chock all four wheels and keep everyone away from the car.',
        'Start the engine, let it idle for more than 6 seconds and switch it off. Do this four times.',
        'Start the engine again and press the brake pedal hard. Keep it pressed and shift to D. Press the accelerator for 2 seconds, then let it go and let the engine idle. Do this four times.',
        'The AWD warning should stay off. Shift to P and switch the engine off.',
        'If you can’t run the check this way, write “Not inspected” in the step notes.',
      ].join('\n\n'),
      {location:'Driver’s seat, vehicle fully grounded',refs:[],tools:['Wheel chocks'],
        stop:'If the car moves, a plug leaks or the AWD warning comes on, shift to P and switch off.'}),
    S('diff-finish','H-DIFF-FLUID-P01-STEP-04','Record the result and reset Minder 6',
      'Note the fluid you used, how much went in if you measured it, the plug torques, any leaks and the AWD check result. Write “Not inspected” for anything you skipped. If the dash showed item 6, reset it now. If you changed the fluid before item 6 came up, the dealer resets it with the Honda Diagnostic System.',
      {location:'Service record and driver’s display',refs:[],tools:[],context:'minder-code'}),
  ]});

// Honda routine drain and refill. The donor video shows a FWD car. Use Honda's AWD service procedures and level check.
const cvtDrainSeal='New CVT drain bolt washer';
const cvtCheckSeal='Replacement CVT check bolt seal';
const cvtLift='Level vehicle lift';
const cvtSquareDrive='Square-drive tool for the CVT drain bolt';
const cvtCheckSocket='Socket for the CVT check bolt';
const cvtSpecs=[['H-TRANS-FLUID-SPEC-1','Honda HCF-2 CVT fluid'],
  ['H-TRANS-FLUID-SPEC-2','Owner’s manual AWD amount, for reference: 4.5 US qt (4.3 L)'],
  ['H-TRANS-FLUID-SPEC-4','Service manual AWD amount, for reference: 4.2 L']];
const cvtDrainTorque=['H-TRANS-FLUID-SPEC-3','CVT drain bolt: 49 N·m (36 lbf·ft)'];
const cvtCheckTorque=['H-TRANS-FLUID-SPEC-6','CVT check bolt with separate washer: 20 N·m'];
task('crv','cvt',{title:'Replace CVT fluid',ops:['H-TRANS-FLUID'],mode:'guided',
  reason:'Maintenance Minder 3: replace the CVT fluid.',
  tools:[cvtLift,'Under-cover fastener tools',cvtSquareDrive,cvtCheckSocket,'Drain pan','Funnel','Torque wrench','Rag','Gloves','Safety glasses'],
  supplies:['Honda HCF-2',cvtDrainSeal,cvtCheckSeal],
  prep:['The car has to sit level on four stands for the drain and the level check.','Look at the CVT check bolt before you buy seals. Some have a separate washer and some have the seal built in.','Have a clean long funnel and a drain pan.'],
  
  final:'HCF-2 drips slowly from the check hole. Both bolts are dry, the access panel is back on, and the pump run and level recheck are done.',
  steps:[
    S('cvt-parts','H-TRANS-FLUID-P01-STEP-01','Gather the fluid and seals',
      'Use Honda HCF-2 only. Keep dirt and other fluids out of the CVT. Get a new drain bolt washer and a check bolt seal that fit your car.',
      {location:'Parts and vehicle controls',specs:[cvtSpecs[0]],tools:[],parts:['Honda HCF-2',cvtDrainSeal,cvtCheckSeal],fitment:'cvt-fluid'}),
    S('locate-filler',['H-TRANS-FLUID-P01-STEP-01','H-TRANS-FLUID-P01-STEP-07'],'Locate the filler cap',
      'Before you drain anything, open the hood and look down just behind the air box. The CVT filler cap is a white cap marked HCF-2, low down among the hoses on top of the transmission. It has a small lever on top that you turn to take it out.',
      {location:'Engine bay, top of CVT',refs:['PR0309'],tools:[],stop:'If you can’t find or reach the CVT filler cap, don’t drain the CVT fluid.'}),
    S('open-undercover',['H-TRANS-FLUID-P01-STEP-02','H-TRANS-FLUID-P01-STEP-03'],'Raise level and remove the access panel',
      liftText(raiseGroups('crv','all'))+' Hold up the lower access panel and remove its screws and slotted fasteners. Slide the access panel out.',
      {location:'Lower front access panel',tools:[cvtLift,'Under-cover fastener tools'],stop:lifts.crv.stop}),
    S('identify-bolts','H-TRANS-FLUID-P01-STEP-01','Identify the drain and check bolts',
      'Find the engine oil pan in the opening and follow it toward the driver’s side. The CVT drain bolt is on the transmission pan: a silver plug with a square hole in the middle. The 12 mm level check bolt sits just above it. Leave the engine oil drain bolt and the other bolts alone.',
      {location:'CVT case, behind the lower access panel',refs:['PR0308','PR0310'],tools:[],stop:'If you can’t find the square-hole drain bolt and the check bolt, don’t loosen anything.'}),
    S('warm-and-shut-off','H-TRANS-FLUID-P01-STEP-04','Warm the engine and switch it off',
      'Run the engine at about 3000 rpm until the cooling fan comes on, then switch it off. Do this outside or with the garage door open, with everyone away from the car. Let it cool before you open the drain. The exhaust stays hot for a while.',
      {location:'Driver’s seat',tools:[],stop:'Keep hands and tools clear of the cooling fan.'}),
    S('drain-cvt','H-TRANS-FLUID-P01-STEP-05','Drain the CVT',
      'Put the drain pan under the CVT drain bolt. Push the square-drive tool all the way into the bolt and loosen it. Unscrew the last turns by hand, then pull your hand out of the stream. Let the fluid drain for at least 5 minutes.',
      {location:'CVT drain bolt',specs:[['H-TRANS-FLUID-SPEC-5','Drain time: at least 5 minutes']],tools:[cvtSquareDrive,'Drain pan','Gloves','Safety glasses'],photo:'Drained fluid in the pan'}),
    S('clean-magnet','H-TRANS-FLUID-P01-STEP-06','Clean the drain bolt magnet',
      'Take the old washer off the drain bolt if it’s still on. Wipe the magnet on the end of the bolt with a clean, light-colored rag and look at what comes off. Check the bolt threads and the washer seat for damage.',
      {location:'Removed drain bolt',tools:['Rag'],stop:'If there are metal pieces on the magnet, or the threads or washer seat are damaged, don’t drive the car.',photo:'Drain magnet and material wiped off'}),
    S('seal-drain','H-TRANS-FLUID-P01-STEP-06','Install the drain bolt',
      'Put a new washer on the CVT drain bolt and thread it in by hand. Tighten it with a torque wrench. Wipe the area dry so you can spot leaks later.',
      {location:'CVT drain opening',specs:[cvtDrainTorque],tools:[cvtSquareDrive,'Torque wrench','Rag'],parts:[cvtDrainSeal],stop:'If the drain bolt binds before the washer seats, back the bolt out and start again by hand.'}),
    S('fill-cvt',['H-TRANS-FLUID-P01-STEP-07','H-TRANS-FLUID-P01-STEP-08','H-TRANS-FLUID-P01-STEP-09'],'Fill through the top opening',
      'Wipe around the white filler cap and take it out. Pour HCF-2 in through a clean long funnel. Pour in about the amount shown. You set the exact level at the check bolt next. Put the filler cap back with its lever facing forward.',
      {location:'Engine bay, CVT filler',refs:['PR0309'],specs:cvtSpecs.slice(1),tools:['Funnel','Rag'],parts:['Honda HCF-2'],fitment:'cvt-fluid'}),
    S('cycle-selector',['H-TRANS-FLUID-P01-STEP-12','H-TRANS-FLUID-P01-STEP-13'],'Cycle the selector and open the check port',
      [
        'Put the pan under the check bolt. With everyone away from the car, start the engine and hold the brake pedal down firmly.',
        'Move the shifter through the sequence for your car. Wait at least 3 seconds in each position.',
        'P/R/N/D/S/L shifter: P → R → N → D → S → L → S → D → N → R → P.',
        'Paddles and SPORT switch: P → R → N → D → SPORT on and off → D → N → R → P.',
        'Switch the engine off. Right away, take out the check bolt and watch the hole.',
        'If your shifter matches neither layout, don’t guess. Look up Honda’s sequence for it first.',
      ].join('\n\n'),
      {location:'Driver’s seat, then CVT check opening',tools:[cvtLift,cvtCheckSocket,'Drain pan','Gloves'],refs:['PR0310'],
        stop:'Keep everyone out from under the car while the engine runs and the selector moves.'}),
    S('read-level',['H-TRANS-FLUID-P01-STEP-14','H-TRANS-FLUID-P01-STEP-15','H-TRANS-FLUID-P01-STEP-16'],'Read the level at the check opening',
      [
        'A slow, steady drip from the hole means the level is right.',
        'If fluid pours out, wait for it to slow to a drip.',
        'If nothing comes out, look for leaks on the CVT case, pan, hoses and lines, and fix any you find. Put the check bolt and seal back in for now. Add HCF-2 through the filler cap and put the cap back with the lever forward. Repeat the shifter sequence and the check.',
      ].join('\n\n'),
      {location:'CVT check opening',refs:['PR0310'],tools:[cvtCheckSocket,'Drain pan','Gloves'],normal:'HCF-2 should drip slowly from the check hole.',stop:'If the CVT leaks or you can’t get a drip at the check hole, don’t drive the car.'}),
    S('seal-check','H-TRANS-FLUID-P01-STEP-17','Seal the check opening',
      'If the check bolt has a separate washer, put a new washer on it. Thread the bolt in by hand and tighten it to the torque shown. If the seal is built into the bolt, this torque may not apply. Get the right bolt and torque from a Honda parts counter. Wipe the check bolt and drain bolt dry.',
      {location:'CVT check opening',refs:['PR0310'],specs:[cvtCheckTorque],tools:[cvtCheckSocket,'Torque wrench','Rag'],parts:[cvtCheckSeal]}),
    S('bleed-auxiliary-pump',['H-TRANS-FLUID-P01-STEP-10','H-TRANS-FLUID-P01-STEP-11'],'Run the auxiliary transmission pump',
      [
        'Do this after the first level check, with the filler cap and check bolt tight. Put the access panel back and lower the car. In P, hold the engine at about 3000 rpm until the cooling fan comes on.',
        'Drive normally with Auto Idle Stop on. At a safe stop in D, hold the brake and let Auto Idle Stop shut the engine off for at least 15 seconds in a row. If the engine restarts early, drive and stop again.',
        'Then raise the car level onto the stands again and take the access panel off. Repeat the shifter sequence and the level check. Put the check bolt back as in “Seal the check opening”.',
      ].join('\n\n'),
      {location:'Driver’s seat and CVT check opening',tools:[],
        fallback:{label:'If Auto Idle Stop doesn’t work',instruction:'Drive and stop again with Auto Idle Stop on. If the engine still won’t stay off for 15 seconds, leave this step open until the pump can run. A Honda Diagnostic System (HDS) or a scan tool that can run the auxiliary pump also works. Warm the engine at about 3000 rpm until the cooling fan comes on, then switch it off. In HDS, go to A/T System > Function Test. Run the pump for at least 15 seconds and no more than 160 seconds at a time.'}}),
    S('finish-cvt','H-TRANS-FLUID-P01-STEP-18','Refit the panel and check for leaks',
      'Check the filler cap, drain bolt and check bolt are tight and dry. Put the access panel back and lower the car. Start the car. It should run normally with no leaks or warning lights. Note the fluid and the level check result. If the dash showed Minder item 3, reset it now. If you changed the fluid before item 3 came up, the dealer resets it with the Honda Diagnostic System.',
      {location:'CVT case, then driver’s seat',tools:['Under-cover fastener tools',cvtLift],context:'minder-code',photo:'Dry drain and check bolt areas'}),
  ]});

// Hybrid transaxle fluid (owner decision 2026-12-04: guided single drain and fill, following the owner's Car Care Nut video).
task('camry','transaxle',{title:'Replace hybrid transaxle fluid',ops:['T-TRANS-FLUID'],mode:'guided',lift:'all',
  reason:'Hybrid transaxle fluid drain and fill.',specs:['T-TRANS-FLUID-SPEC-1','T-TRANS-FLUID-SPEC-2','T-TRANS-FLUID-SPEC-5','T-TRANS-FLUID-SPEC-3'],
  tools:['Floor jack','Jack stands','Wheel chocks','Under-cover fastener tools','10 mm hex socket','Torque wrench','Fluid pump with hose','Drain pan','Rag','Gloves','Safety glasses'],
  supplies:['Toyota ATF WS','New drain plug gasket','New fill plug gasket'],
  prep:['Have at least five quarts of Toyota ATF WS.','The car has to sit level on four stands for the level to be right.'],
  
  final:'Both plugs are in with new gaskets at 50 N·m, the level is set at the fill hole, the covers are back on and nothing leaks.',
  steps:[
    S('trans-parts','T-TRANS-FLUID-P01-STEP-01-02','Get the fluid, gaskets and pump','Have Toyota ATF WS, two new plug gaskets, a 10 mm hex socket and a fluid pump with a hose. Use only ATF WS. This transaxle isn’t a CVT, so CVT fluid is wrong for it. The drain and fill plugs take the same gasket.',
      {location:'Parts',specs:['T-TRANS-FLUID-SPEC-1','T-TRANS-FLUID-SPEC-6'],fitment:'transaxle-fluid'}),
    'raiseAll',
    S('remove-covers','T-TRANS-FLUID-P01-STEP-01-02','Remove the under covers','Take off the No. 1 and No. 2 engine under covers, the big plastic panels under the front of the car. If your car has extension pads at the front wheel openings, take those off too.',
      {location:'Under the front of the car',tools:['Under-cover fastener tools']}),
    S('find-plugs','T-TRANS-FLUID-P01-STEP-01-02','Find the fill and drain plugs','The transaxle is the bare metal case bolted to the end of the engine, where an axle comes out. It has no pan and no filter. The fill plug is right next to where the axle comes out of the case. The drain plug is lower on the same case, sunk into a small pocket. Both take a 10 mm hex socket. Leave the engine oil drain plug alone.',
      {location:'Hybrid transaxle case',tools:[],refs:['PR0303','PR0304'],stop:'Loosen only the two 10 mm hex plugs on the transaxle case.',photo:'Fill and drain plugs before loosening'}),
    S('open-fill','T-TRANS-FLUID-P01-STEP-02','Take out the fill plug first','Take the fill plug out before you touch the drain plug. If the fill plug won’t come out, you can’t refill the transaxle.',
      {location:'Fill plug, next to the axle',tools:['10 mm hex socket'],stop:'If the fill plug won’t come out, leave the drain plug in, or the transaxle can’t be refilled.'}),
    S('drain','T-TRANS-FLUID-P01-STEP-02','Drain the fluid','Put the pan under the drain plug. Loosen it with the 10 mm hex, then unscrew the last turns by hand. A hiss of air is normal. The fluid comes out fast and splashes. Let it drain until it’s down to a drip.',
      {location:'Drain plug',tools:['10 mm hex socket','Drain pan','Gloves','Rag'],photo:'Drained fluid in the pan'}),
    S('drain-plug','T-TRANS-FLUID-P01-STEP-03-02','Refit the drain plug','Take the old gasket off the drain plug and put a new one on. Thread the plug in by hand, then tighten it to 50 N·m.',
      {location:'Drain plug',specs:['T-TRANS-FLUID-SPEC-3'],tools:['10 mm hex socket','Torque wrench'],parts:['New drain plug gasket']}),
    S('fill','T-TRANS-FLUID-P01-STEP-04','Fill until it overflows','Push the pump hose a little way into the fill hole. A hose resting at the edge can give a false reading. Pump ATF WS in slowly until it overflows in a steady stream. A few drips that stop are only trapped air pushing fluid out. Keep filling. Pull the hose and let the extra run out until it’s down to a slow drip. That sets the level, 0–10 mm below the hole. Too much fluid leaks at the axle seals, and too little makes the transaxle run hot.',
      {location:'Fill hole',specs:['T-TRANS-FLUID-SPEC-5','T-TRANS-FLUID-SPEC-2'],refs:['PR0305'],tools:['Fluid pump with hose','Drain pan'],parts:['Toyota ATF WS'],normal:'The fluid should overflow in a steady stream, then slow to a drip.'}),
    S('fill-plug','T-TRANS-FLUID-P01-STEP-04-02','Refit the fill plug','Put a new gasket on the fill plug. Thread it in by hand and tighten it to 50 N·m. Wipe both plugs clean so any leak will show.',
      {location:'Fill plug',specs:['T-TRANS-FLUID-SPEC-4'],tools:['10 mm hex socket','Torque wrench','Rag'],parts:['New fill plug gasket']}),
    S('refit-covers','T-TRANS-FLUID-P01-STEP-04-02','Refit the under covers','Put the under covers and pads back. Take all tools out from under the car.',{location:'Under the front of the car'}),
    'lowerAll',
  ]});

// Coolant replacement (owner decision 2026-12-03: guided like the oil change; the shop stays a choice).
const coolantJack=['Floor jack','Jack stands','Wheel chocks'];
task('camry','engine-coolant',{title:'Replace engine coolant',ops:['T-ENGINE-COOLANT'],mode:'guided',lift:'all',
  reason:'Scheduled engine coolant replacement.',specs:['T-ENGINE-COOLANT-SPEC-3','T-ENGINE-COOLANT-SPEC-1'],
  tools:[...coolantJack,'Under-cover fastener tools','Drain hose, 8.3 mm inside diameter','Drain pan','Pliers','Spill-free funnel','Small catch container','Paper towels','Techstream','Gloves','Safety glasses'],
  supplies:['Toyota Super Long Life Coolant'],
  prep:['Start with the engine cold and the hybrid system fully off. Have Techstream ready for Inspection Mode.','Have a container for the old coolant.'],
  stop:'Open the radiator cap and drain cock only on a cold engine. Hot coolant can spray out under pressure.',
  final:'Air bled out, cold level between F and L, caps and cover back on.',
  // Order and method follow The Car Care Nut's hybrid coolant video (owner, 2026-12-14), with Toyota's locations and numbers.
  steps:[
    S('coolant-parts','T-ENGINE-COOLANT-P01-STEP-01','Get the coolant, hose and pan','You need Toyota Super Long Life Coolant, a drain hose with an 8.3 mm inside diameter and a drain pan that holds more than 6.1 L. Both pink coolant tanks are at the front of the engine bay on the passenger side. The engine reservoir is the one nearest the headlight. The taller tank just inboard is the inverter tank. Leave that one alone. The engine radiator cap is the metal cap low at the front of the bay.',
      {location:'Parts, then engine bay',specs:['T-ENGINE-COOLANT-SPEC-3','T-ENGINE-COOLANT-SPEC-2'],refs:['PR0262','PR0292']}),
    S('open-caps','T-ENGINE-COOLANT-P01-STEP-01-03','Take off the radiator and reservoir caps','With the engine cold, take off the radiator cap and the engine reservoir cap. The radiator cap is the metal cap low at the front of the engine bay. The engine reservoir is the pink tank nearest the headlight. The coolant drains faster with the caps off.',
      {location:'Engine bay, radiator cap and engine reservoir',tools:[],refs:['PR0292','PR0293']}),
    'raiseLevel',
    S('remove-undercover','T-ENGINE-COOLANT-P01-STEP-01-02','Lower the front under cover','The No. 1 engine under cover is the big plastic panel under the front of the car, just behind the bumper. Take out its two screws and the clip. Let the panel hang down far enough to reach the bottom of the radiator.',{location:'Under the front of the car',tools:['Under-cover fastener tools']}),
    S('attach-hose','T-ENGINE-COOLANT-P01-STEP-01-02','Attach the drain hose','Look up at the bottom of the radiator, at one end. There are two drain cocks there, one above the other. Each is a plastic valve with a wing-shaped knob and a short spout. The upper one drains the engine coolant. Slip the 8.3 mm hose onto the spout of the upper drain cock. Run the hose down into the pan with no kinks.',
      {location:'Bottom of the engine radiator',refs:['PR0291'],stop:'Open only the upper drain cock at the bottom of the radiator. The lower one drains the inverter coolant.'}),
    S('drain','T-ENGINE-COOLANT-P01-STEP-01-03','Drain the coolant','Turn the wing knob on the upper drain cock until coolant flows. If the knob is too stiff to turn by hand, turn it gently with pliers. Let the coolant drain until nothing more comes out. Then close the drain cock by hand and pull off the hose.',
      {location:'Engine radiator drain cock',tools:['Drain pan','Pliers'],refs:['PR0291'],photo:'Drained coolant in the pan'}),
    S('refit-undercover','T-ENGINE-COOLANT-P01-STEP-01-03','Put the under cover back','Push the No. 1 engine under cover back up. Refit the two screws and the clip. Clear all tools from under the car.',{location:'Under the front of the car'}),
    S('egr-hose','T-ENGINE-COOLANT-P01-STEP-02','Disconnect the EGR hose','The EGR valve is on top of the engine, just in front of the plastic engine cover. A short black coolant hose loops down beside the valve onto a metal pipe, held by a spring clamp. Tuck paper towels under the hose end. Squeeze the clamp with pliers and slide it back along the hose. Twist the hose to free it and pull it off the pipe. Leave the hose off while you fill so air can escape.',
      {location:'Engine, EGR coolant hose',tools:['Pliers','Paper towels'],refs:[],stop:'Pull off only the short coolant hose at the EGR valve.'}),
    S('fill','T-ENGINE-COOLANT-P01-STEP-02-02','Fill the radiator and engine reservoir','Fit the spill-free funnel to the radiator filler. Pour Toyota Super Long Life Coolant slowly into the funnel. When coolant runs out of the EGR pipe, plug the funnel with its stopper. Push the hose back on and slide the spring clamp back over the pipe end. Take away the paper towels and unplug the funnel. Keep pouring until the level stops dropping and the funnel is at least half full. Then fill the engine reservoir to F. The 6.4 US qt (6.1 L) capacity is for reference only.',
      {location:'Radiator filler, EGR connector and engine reservoir',tools:['Spill-free funnel'],fitment:'engine-coolant',specs:['T-ENGINE-COOLANT-SPEC-1'],refs:['PR0292','PR0293']}),
    S('squeeze-hoses','T-ENGINE-COOLANT-P01-STEP-02-03','Squeeze the radiator hoses','Squeeze the No. 1 and No. 2 radiator hoses several times. These are the two big rubber hoses on the radiator. If the level in the funnel drops, top it up. Leave the funnel on the radiator for the bleed.',
      {location:'Radiator hoses',refs:['PR0292']}),
    S('bleed',['T-ENGINE-COOLANT-P01-STEP-03','T-ENGINE-COOLANT-P01-STEP-03-02'],'Bleed the air','Do this outdoors with the car in P and the funnel on the radiator. Turn the heater and air conditioning off. Put the car in maintenance mode: with your foot off the brake, press the power button twice. READY stays off. In P, press the accelerator to the floor twice. Press the brake, shift to N and press the accelerator to the floor twice. Press the brake, shift to P and press the accelerator to the floor twice. Then press the brake and start the engine. In maintenance mode the engine runs the whole time. Don’t drive in maintenance mode. With Techstream, check that Electric Water Pump Speed in the Engine Data List rises when you raise the engine speed to 2500 rpm. Keep the funnel and the engine reservoir topped up while the engine runs. Let it run until the cooling fan has come on and gone off twice. Watch the temperature gauge, and keep your hands clear of the fan. Then switch the hybrid system fully off.',
      {location:'Driver’s seat, engine bay',tools:['Spill-free funnel'],stop:'If the engine overheats or the coolant drops out of sight, switch the hybrid system fully off.'}),
    S('caps-on','T-ENGINE-COOLANT-P01-STEP-04','Close the caps','With the hybrid system off, plug the funnel with its stopper and lift it off. Top up the engine reservoir to F. Put the radiator cap and the engine reservoir cap back on.',
      {location:'Radiator filler and engine reservoir',refs:['PR0292','PR0293']}),
    'lowerAll',
    S('check-level','T-ENGINE-COOLANT-P01-STEP-04','Read the cold level','With the engine cold, read the engine reservoir. If the level is below L, fill to F. If it’s above F, take out the extra. Check it again cold after your next drive. If it has dropped below L, fill to F and bleed the air again. Take the old coolant to a disposal site.',
      {location:'Engine reservoir',refs:['PR0293'],normal:'The cold level should be between F and L.',photo:'Reservoir level after the change'}),
  ]});
task('camry','inverter',{title:'Replace inverter coolant',ops:['T-INVERTER-COOLANT'],mode:'guided',lift:'all',
  reason:'Scheduled inverter coolant replacement.',specs:['T-INVERTER-COOLANT-SPEC-3','T-INVERTER-COOLANT-SPEC-1'],
  tools:[...coolantJack,'Under-cover fastener tools','Drain hose, 9 mm inside diameter','Clean drain pan','Pliers','Measuring container','Funnel','Gloves','Safety glasses'],
  supplies:['Toyota Super Long Life Coolant'],
  prep:['Use a clean pan and funnel kept just for this coolant.','Techstream runs the inverter pump to bleed the air out. Without Techstream, you bleed the air by switching between READY and off.'],
  final:'Air bled out, coolant swirling, level at FULL, cap and cover back on.',
  // Order and method follow The Car Care Nut's hybrid coolant video (owner, 2026-12-14), with Toyota's locations and numbers.
  steps:[
    S('coolant-parts','T-INVERTER-COOLANT-P01-STEP-01','Get the coolant, hose and pan','You need Toyota Super Long Life Coolant, a drain hose with a 9 mm inside diameter and a clean pan. Switch the hybrid system fully off and let the coolant cool. The inverter tank is the taller pink tank at the front of the engine bay on the passenger side. The engine reservoir is the shorter tank beside it, nearer the headlight. Leave that one alone.',
      {location:'Parts, then engine bay',specs:['T-INVERTER-COOLANT-SPEC-3','T-INVERTER-COOLANT-SPEC-2'],refs:['PR0270','PR0298']}),
    S('open-cap','T-INVERTER-COOLANT-P01-STEP-01-02','Take off the inverter reservoir cap','With the coolant cold, take the black cap off the inverter tank.',{location:'Engine bay, inverter reservoir',refs:['PR0298']}),
    'raiseLevel',
    S('remove-undercover','T-INVERTER-COOLANT-P01-STEP-01-02','Lower the front under cover','The No. 1 engine under cover is the big plastic panel under the front of the car, just behind the bumper. Take out its two screws and the clip. Let the panel hang down far enough to reach the bottom of the radiator.',{location:'Under the front of the car',refs:['PR0297']}),
    S('attach-hose','T-INVERTER-COOLANT-P01-STEP-01-02','Connect the hose to the inverter drain','Look up at the bottom of the radiator, at one end. The inverter drain cock at the lower radiator is the lower of the two drain cocks there. Each has a wing-shaped knob and a short spout. Push the 9 mm hose onto the spout of the lower one and run the hose into the clean pan. Leave the plugs on the transaxle case alone.',
      {location:'Lower radiator, inverter drain cock',refs:['PR0296','PR0297'],stop:'Open only the lower drain cock at the bottom of the radiator. The upper one drains the engine coolant.'}),
    S('drain','T-INVERTER-COOLANT-P01-STEP-01-03','Drain and measure','Turn the wing knob on the lower drain cock and let the coolant run into the pan. If the knob is too stiff to turn by hand, turn it gently with pliers. When nothing more comes out, close the drain cock by hand and pull off the hose. Measure how much came out. Don’t reuse the old coolant.',
      {location:'Inverter drain cock',tools:['Clean drain pan','Pliers','Measuring container'],refs:['PR0296'],photo:'Drained coolant measured'}),
    S('refit-undercover','T-INVERTER-COOLANT-P01-STEP-01-03','Put the under cover back','Push the No. 1 engine under cover back up. Refit the two screws and the clip. Clear all tools from under the car.',{location:'Under the front of the car'}),
    S('fill','T-INVERTER-COOLANT-P01-STEP-02','Fill the inverter reservoir to FULL','With the car fully off, pour fresh Toyota Super Long Life Coolant slowly through a clean funnel. Stop at FULL. Keep track of how much you pour. Keep the coolant and funnel at hand. The level drops fast when the pump starts. The 1.9 US qt (1.8 L) capacity is for reference only.',
      {location:'Engine bay, inverter reservoir',specs:['T-INVERTER-COOLANT-SPEC-1'],refs:['PR0298','PR0272']}),
    S('bleed',['T-INVERTER-COOLANT-P01-STEP-03','T-INVERTER-COOLANT-P01-STEP-03-02'],'Circulate the inverter coolant','Do this outdoors with the car in P. Switch to READY. If you’re also bleeding the engine coolant, do this while the engine runs in maintenance mode. As soon as the inverter pump starts, the level drops fast. Top up to FULL right away. Keep the tank at FULL until the pump gets quieter and the coolant moves more freely.',
      {location:'Driver’s seat, inverter reservoir',refs:['PR0298'],stop:'Keep your hands clear of the cooling fan. With the power on, the fan can start by itself.'}),
    S('finish-bleed','T-INVERTER-COOLANT-P01-STEP-04','Check the swirl and close the cap','Before you close the cap, look into the inverter tank while the pump runs. The coolant should swirl, and the pump should get quieter as the air clears. If it doesn’t swirl, keep bleeding. Then switch the car fully off. Set the level to FULL and close the cap. You should have added more than drained out. If not, check the level and bleed again. After a short drive, and again after a few days, check the cold level and top up to FULL. Take the old coolant to a disposal site.',
      {location:'Inverter reservoir',refs:['PR0272'],stop:'Don’t drive if the inverter pump stays noisy, the coolant isn’t circulating, a warning comes on or coolant leaks.',normal:'The coolant swirls, the pump is quieter and the level stays at FULL.',photo:'Reservoir at FULL after the change'}),
    'lowerAll',
  ]});
task('crv','coolant-drain-fill',{title:'Replace engine coolant',ops:['H-ENGINE-COOLANT','H-COOL-LEVEL'],mode:'guided',lift:'all',
  reason:'Maintenance Minder 5: engine coolant.',
  tools:[...coolantJack,'Drain pan','Flashlight','Funnel','Rag','Gloves','Safety glasses','Long-nose pliers (if needed)'],
  supplies:['Honda Long Life Antifreeze/Coolant Type 2 (premix)'],
  prep:['Use a wide, low drain pan. Expect just under a US gallon to come out. Keep extra premix on hand for topping up.',
    'Draining the radiator leaves some old coolant in the engine block.'],
  stop:'Open the coolant tank cap only when the engine and radiator are cold. Hot coolant can spray out under pressure.',
  final:'Cap secure, cold level at MAX and drain dry.',
  record:recordFields(['H-ENGINE-COOLANT']).filter(field=>field.id==='fluid'),
  // The car stays level on four stands from the drain through the leak check (owner, 2026-12-19).
  steps:[
    'raiseLevel',
    S('locate-drain',['H-ENGINE-COOLANT-P01-STEP-01','H-COOL-LEVEL-P01-STEP-01'],'Find the radiator drain',
      'Let the engine cool completely. Go under the front of the car on the driver’s side, just behind the bumper. Look up through the small square opening in the undertray. Inside is the black plastic drain plug with a ridged tab. The round spout with a small hole, on the side of the plug, is where the coolant comes out. Leave the undertray in place.',
      {location:'Front undertray',tools:['Flashlight']}),
    S('open-tank',['H-COOL-LEVEL-P01-STEP-05','H-COOL-LEVEL-P01-STEP-04'],'Open the coolant tank',
      'The coolant tank is the see-through tank on the passenger side, near the blue washer cap. With the engine cold, turn the tank cap 1/8 turn counterclockwise to let out any pressure. Then push down and turn the cap counterclockwise to take it off. The radiator drains faster with the cap off.',
      {location:'Engine bay, coolant expansion tank',tools:[],stop:'If the coolant tank is already empty or the coolant looks oily, leave the drain closed and find the cause.'}),
    S('drain-radiator','H-ENGINE-COOLANT-P01-STEP-01-02','Drain, then close the drain plug',
      'Slide the pan under the spout and keep rags handy. The coolant splashes when it starts. Turn the plastic tab counterclockwise just until coolant flows. Don’t take the plug all the way out. Let the tank drain down with the radiator, leaving the tank and hoses installed. When the flow slows to a drip, turn the tab clockwise by hand until it seats.',
      {location:'Radiator drain outlet',tools:['Drain pan','Gloves','Safety glasses','Rag','Long-nose pliers (if needed)'],
        stop:'If the petcock tab flexes or stays stuck after a light nudge with pliers, don’t force the tab.',photo:'Radiator drain after closing'}),
    S('fill-to-max','H-ENGINE-COOLANT-P01-STEP-02','Fill the tank to MAX',
      'Pour Honda Type 2 premix slowly into the coolant tank. Shine a light through the side of the tank to see the marks. Air bubbles out slowly and the level keeps dropping. It can take several fills. Wait for the bubbles to stop, then add more until the level holds at MAX.',
      {location:'Engine bay, expansion tank',tools:['Funnel','Flashlight'],fitment:'engine-coolant',
        parts:['Honda Long Life Antifreeze/Coolant Type 2 (premix)'],specs:[['H-ENGINE-COOLANT-SPEC-1','Honda Long Life Antifreeze/Coolant Type 2 premix']]}),
    S('bleed-air','H-ENGINE-COOLANT-P01-STEP-03','Bleed the air',
      'Take out the funnel and loosely install the tank cap. Outdoors, idle in P with the A/C off until the cooling fan comes on, stops, and comes on again. Keep your hands clear of the fans. Watch the temperature gauge. Switch the engine off after the fan has come on twice.',
      {location:'Driver’s seat',stop:'Switch the engine off if the temperature rises above normal, a warning appears or you see steam.'}),
    S('check-leaks','H-ENGINE-COOLANT-P01-STEP-03-02','Top up and check for leaks',
      'Let the engine cool completely. If the level dropped, open the cap and top up to MAX. Tighten the cap fully. Start the engine and look for drips under the radiator and around the tank. Then switch off and let the engine cool again.',
      {location:'Expansion tank and radiator drain',tools:['Flashlight','Funnel'],
        parts:['Honda Long Life Antifreeze/Coolant Type 2 (premix)'],photo:'Expansion tank after bleeding'}),
    'lowerAll',
    S('final-cold-check',['H-COOL-LEVEL-P01-STEP-06','H-ENGINE-COOLANT-P01-STEP-04'],'Check the cold level',
      'The cold level should be at MAX and the drain should be dry. Check again before your next drive. Wipe up any spills. Take the old coolant to a disposal site in a closed, labeled container.',
      {location:'Expansion tank and radiator drain',tools:['Flashlight','Rag'],trouble:'If the cold level keeps dropping, look for a leak.',photo:'Cold coolant level against the marks'}),
  ]});
// Oil service steps whose text names a tool it doesn't use ("check the drain plug for drips") list their tools by hand.
// The parts check lists every part of the job.
const oilStepTools={'oil-parts':[],'warm-and-off':[],'find-drain':[],'drain-oil':['Drain pan','Six-point drain plug socket','Gloves'],
  'remove-filter':['Drain pan','Filter wrench','Gloves'],'check-seat':[],'fit-filter':['Torque wrench','Filter wrench'],'leak-check':[]};
function oilService(item,definition){
  if(!definition.ops.some(op=>op==='T-OIL'||op==='H-OIL')||!Object.hasOwn(oilStepTools,item.key))return item;
  const tools=item.tools??oilStepTools[item.key].filter(name=>definition.tools.includes(name));
  return {...item,tools,...(item.key==='oil-parts'&&!item.parts?{parts:definition.supplies}:{})};
}

// ---------- interactive views per step (src/content/photo-views.json; "#mark" rings that part) ----------
const camryLift=['camry-lift','camry-jack-front#contact','camry-jack-rear#contact'];
const camryFrontLift=['camry-lift#front-jack','camry-jack-front#contact'];
const crvLift='crv-lift';
const crvFrontLift='crv-lift#stand-front';
const stepViews={
  'camry:transaxle:raise-support-all':camryLift,'camry:transaxle:lower-car':camryLift,
  'crv:cvt:open-undercover':crvLift,'crv:cvt:finish-cvt':'crv-lid-car#lid',
  'crv:oil:raise-support':crvFrontLift,'crv:oil-filter:raise-support':crvFrontLift,'crv:rotate:raise-support-all':crvLift,
  'crv:oil:lower-car':crvLift,'crv:oil-filter:lower-car':crvLift,'crv:rotate:lower-car':crvLift,
  ...Object.fromEntries(['oil','oil-filter'].flatMap(task=>[[`crv:${task}:remove-undercover`,['crv-lid-car#lid','crv-lid-screw#screw','crv-lid-turn#fastener']],
    [`crv:${task}:refit-undercover`,['crv-lid-car#lid','crv-lid-screw','crv-lid-turn']],
    [`crv:${task}:drain-oil`,'crv-drain-car#bolt'],[`crv:${task}:torque-drain`,'crv-drain-car#bolt']])),
  'crv:oil:find-drain':'crv-drain-car#bolt','crv:oil-filter:find-drain':'crv-drain-car#bolt',
  'camry:oil-filter:remove-filter':'camry-filter','crv:oil-filter:remove-filter':['crv-filter','crv-filter-access'],
  'camry:oil-filter:check-seat':'filter-seat','crv:oil-filter:check-seat':'filter-seat',
  'camry:oil-filter:fit-filter':'filter-cup','crv:oil-filter:fit-filter':'filter-cup',
  'camry:plugs:remove-cover':'camry-bay#engine-cover','crv:plugs:remove-coils':'crv-bay#engine-cover',
  'camry:plugs:inspect-plugs':'plug-conditions','crv:plugs:inspect-plugs':'plug-conditions',
  'camry:wipers:wet-test':['wiper-cracked','wiper-torn'],'crv:wipers:wet-test':['wiper-cracked','wiper-torn'],
  'camry:battery:open-cover':'camry-trunk-battery','camry:battery-replace:open-cover':'camry-trunk-battery','camry:battery:label':'camry-trunk-battery#label','camry:battery:inspect':'battery-corrosion','crv:battery:inspect':'battery-corrosion',
  'crv:rotate:tpms':['crv-tpms-color','crv-tpms-display'],
  'camry:reset:reset-menu':'camry-mid','crv:reset:record-display':'crv-oil-life',
  'camry:cabin-filter:open-covers':'camry-glovebox-panel#claw','camry:cabin-filter:remove-case':'camry-glovebox-covers#case',
  'camry:fluids:engine-coolant-level':['camry-coolant-engine','camry-bay#coolant'],
  'camry:fluids:inverter-coolant-level':['camry-coolant-pcu','camry-bay#coolant'],
  'camry:fluids:brake-fluid-level':'camry-bay#brake',
  'camry:fluids:oil-dipstick':['camry-bay#dipstick','camry-dipstick-pull','camry-dipstick-marks'],
  'camry:fluids:oil-top-up':'camry-bay#oil-filler',
  'crv:fluids:engine-coolant-level':'crv-bay#coolant',
  'crv:fluids:brake-fluid-level':'crv-bay#brake',
  'crv:brake-fluid:raise-support-all':crvLift,'crv:brake-fluid:lower-car':crvLift,
  'crv:fluids:oil-dipstick':['crv-oil#dipstick','crv-bay#dipstick'],
  'crv:fluids:oil-top-up':['crv-oil#oil-filler','crv-bay#oil-filler'],
  'camry:oil-filter:raise-support':camryFrontLift,
  'camry:oil-filter:remove-undercover':'camry-undercover',
  'camry:oil-filter:refill':'camry-bay#oil-filler',
  'camry:oil-filter:lower-car':'camry-lift',
  'camry:oil-filter:final-level':['camry-bay#dipstick','camry-dipstick-marks'],
  'crv:oil:refill':'crv-oil#oil-filler','crv:oil:final-level':'crv-oil#dipstick',
  'crv:oil-filter:refill':'crv-oil#oil-filler','crv:oil-filter:final-level':'crv-oil#dipstick',
  'camry:rotate:plan-pattern':'camry-rotation',
  'camry:rotate:mount-wheels':'star-pattern','crv:rotate:mount-wheels':'star-pattern','camry:rotate:torque-nuts':'star-pattern','crv:rotate:torque-nuts':'star-pattern',
  'camry:rotate:raise-support-all':camryLift,
  'camry:rotate:lower-car':'camry-lift',
  'camry:rotate:tpms':'camry-tpms',
  'camry:engine-filter:open-airbox':'camry-bay#airbox',
  'camry:air-check:open-airbox':'camry-bay#airbox',
  'crv:engine-filter:open-airbox':'crv-bay#airbox',
  'camry:cabin-filter:fit-new':'camry-cabin-up',
  'crv:battery:locate':'crv-bay#battery',
  'camry:hv-inspect:vacuum-grille':'camry-hv-vacuum',
  'camry:hv-inspect:remove-cover':['camry-hv-clip','camry-hv-cover'],
  'camry:hv-inspect:clean-filter':'camry-hv-filter',
  'camry:hv-inspect:refit-filter':['camry-hv-refit-filter','camry-hv-refit-cover','camry-hv-refit-clip'],
  'camry:hv-clean:vacuum-grille':'camry-hv-vacuum',
  'camry:hv-clean:remove-cover':['camry-hv-clip','camry-hv-cover'],
  'camry:hv-clean:clean-filter':'camry-hv-filter',
  'camry:hv-clean:refit-filter':['camry-hv-refit-filter','camry-hv-refit-cover','camry-hv-refit-clip'],
};

const camryFrontPhotos=['provided-camry-jack-point#part','provided-camry-jack-central#part','provided-camry-jack-side#part','provided-camry-jack-stand#part'];
const crvFrontPhotos=['provided-crv-jack-central#part','provided-crv-jack-saddle#part','provided-crv-jack-side#part','provided-crv-jack-stand#part','provided-crv-jack-side-underneath'];
const camryCoverOff=['provided-camry-splash-overview','provided-camry-cover-bolts','provided-camry-cover-clip','provided-camry-cover-clip-second','provided-camry-cover-off'];
const providedViewsByStep={
  'crv:diff:diff-locate':['provided-crv-diff-housing#part','provided-crv-diff-fill-plug#part','provided-crv-diff-manual-fill','provided-crv-diff-drain-plug#part','provided-crv-diff-manual-drain'],
  'crv:diff:diff-open-fill':['provided-crv-diff-fill-loosen','provided-crv-diff-fill-remove','provided-crv-diff-fill-drips','provided-crv-diff-manual-fill'],
  'crv:diff:diff-drain':['provided-crv-diff-drain-loosen','provided-crv-diff-drain-remove','provided-crv-diff-drain-flow'],
  'crv:diff:diff-clean-magnet':['provided-crv-diff-manual-drain'],
  'crv:diff:diff-seal-drain':['provided-crv-diff-drain-start','provided-crv-diff-drain-tighten','provided-crv-diff-manual-drain'],
  'crv:diff:diff-fill':['provided-crv-diff-pump','provided-crv-diff-overflow'],
  'crv:diff:diff-seal-fill':['provided-crv-diff-fill-start','provided-crv-diff-fill-tighten','provided-crv-diff-manual-fill'],
  'crv:cvt:locate-filler':['provided-crv-cvt-cap-motion','provided-crv-cvt-cap-off'],
  'crv:cvt:open-undercover':['provided-crv-cvt-lid'],
  'crv:cvt:identify-bolts':['provided-crv-cvt-drain#part','provided-crv-cvt-check#part'],
  'crv:cvt:drain-cvt':['provided-crv-cvt-drain-loosen','provided-crv-cvt-drain-hand','provided-crv-cvt-drain-flow'],
  'crv:cvt:clean-magnet':['provided-crv-cvt-magnet','provided-crv-cvt-magnet-wipe','provided-crv-cvt-magnet-clean','provided-crv-cvt-washer-off'],
  'crv:cvt:seal-drain':['provided-crv-cvt-washer-new','provided-crv-cvt-drain-refit','provided-crv-cvt-drain-tighten'],
  'crv:cvt:fill-cvt':['provided-crv-cvt-funnel','provided-crv-cvt-fill','provided-crv-cvt-cap-off'],
  'crv:cvt:cycle-selector':['provided-crv-cvt-selector','provided-crv-cvt-check-again'],
  'crv:cvt:read-level':['provided-crv-cvt-check-again'],
  'crv:cvt:finish-cvt':['provided-crv-cvt-lid'],
  'camry:transaxle:raise-support-all':camryFrontPhotos,
  'camry:transaxle:remove-covers':camryCoverOff,
  'camry:transaxle:find-plugs':['provided-camry-trans-fill','provided-camry-trans-case','provided-camry-trans-drain-loosen'],
  'camry:transaxle:open-fill':['provided-camry-trans-fill-loosen','provided-camry-trans-fill'],
  'camry:transaxle:drain':['provided-camry-trans-drain-loosen','provided-camry-trans-drain-hand','provided-camry-trans-draining'],
  'camry:transaxle:drain-plug':['provided-camry-trans-plug','provided-camry-trans-washer','provided-camry-trans-new-washer','provided-camry-trans-drain-refit'],
  'camry:transaxle:fill':['provided-camry-trans-hose','provided-camry-trans-hose-in','provided-camry-trans-overflow'],
  'camry:transaxle:fill-plug':['provided-camry-trans-fill-refit','provided-camry-trans-fill-tighten'],
  'camry:rotate:raise-support-all':camryFrontPhotos,
  'camry:rotate:lower-car':['provided-camry-jack-central#part'],
  'crv:rotate:raise-support-all':[...crvFrontPhotos,'provided-crv-jack-hitch','provided-crv-manual-jack'],
  'crv:rotate:lower-car':['provided-crv-jack-central#part','provided-crv-jack-hitch','provided-crv-manual-jack'],
  'camry:oil-filter:oil-parts':['provided-camry-oil-filler#part'],
  'camry:oil-filter:remove-undercover':['provided-camry-oil-cover#part'],
  'camry:oil-filter:refit-undercover':['provided-camry-oil-cover#part'],
  'camry:oil-filter:find-drain':['provided-camry-oil-bolt#part'],
  'camry:oil-filter:drain-oil':['provided-camry-oil-stream','provided-camry-oil-drip','provided-camry-oil-wipe','provided-camry-oil-start-plug','provided-camry-oil-threads#part'],
  'camry:oil-filter:torque-drain':['provided-camry-oil-start-plug','provided-camry-oil-threads#part'],
  'camry:oil-filter:fit-filter':['provided-camry-oil-prefill'],
  'camry:oil-filter:remove-filter':['provided-camry-oil-filter#part','provided-camry-oil-filter-drip'],
  'camry:oil-filter:refill':['provided-camry-oil-filler#part'],
  'camry:oil-filter:leak-check':['provided-camry-oil-bolt#part','provided-camry-oil-filter#part'],
  'crv:oil-filter:remove-filter':['provided-crv-oil-filter#part','provided-crv-oil-filter-drip'],
  ...Object.fromEntries(['oil','oil-filter'].flatMap(task=>Object.entries({
    'oil-parts':['provided-crv-oil-filler#part'],
    'remove-undercover':['provided-crv-oil-cover#part'],
    'refit-undercover':['provided-crv-oil-cover#part'],
    'find-drain':['provided-crv-oil-bolt#part'],
    'drain-oil':['provided-crv-oil-socket#part','provided-crv-oil-hand','provided-crv-oil-stream'],
    'torque-drain':['provided-crv-oil-bolt#part'],
    'refill':['provided-crv-oil-filler#part'],
    'final-level':['provided-crv-oil-dipstick'],
  }).map(([step,views])=>[`crv:${task}:${step}`,views]))),
  'camry:engine-coolant:coolant-parts':['provided-camry-coolant-cap#part','provided-camry-inverter-tank#part','provided-camry-coolant-bottle'],
  'camry:engine-coolant:remove-undercover':camryCoverOff,
  'camry:engine-coolant:open-caps':['provided-camry-own-radiator-cap#part','provided-camry-coolant-cap#part'],
  'camry:engine-coolant:caps-on':['provided-camry-own-radiator-cap#part','provided-camry-coolant-cap#part'],
  'camry:engine-coolant:check-level':['provided-camry-coolant-cap#part'],
  'camry:engine-coolant:egr-hose':['provided-camry-egr-connector#part'],
  'camry:engine-coolant:refit-undercover':['provided-camry-cover-lip','provided-camry-cover-bumper','provided-camry-cover-start','provided-camry-cover-piece','provided-camry-cover-fastener'],
  'camry:engine-coolant:fill':['provided-camry-coolant-cap#part','provided-camry-egr-connector#part'],
  'camry:engine-coolant:squeeze-hoses':['provided-camry-coolant-cap#part'],
  'camry:inverter:remove-undercover':camryCoverOff,
  'camry:inverter:refit-undercover':['provided-camry-cover-lip','provided-camry-cover-bumper','provided-camry-cover-start','provided-camry-cover-piece','provided-camry-cover-fastener'],
  'camry:inverter:coolant-parts':['provided-camry-inverter-tank#part','provided-camry-coolant-cap#part','provided-camry-coolant-bottle'],
  'camry:inverter:open-cap':['provided-camry-inverter-tank#part'],
  'camry:inverter:fill':['provided-camry-inverter-tank#part'],
  'camry:inverter:finish-bleed':['provided-camry-inverter-tank#part'],
  'crv:coolant-drain-fill:locate-drain':['provided-crv-coolant-window#part','provided-crv-coolant-valve#part','provided-crv-coolant-outlet#part','provided-crv-manual-petcock'],
  'crv:coolant-drain-fill:open-tank':['provided-crv-coolant-tank#part','provided-crv-coolant-capoff'],
  'crv:coolant-drain-fill:drain-radiator':['provided-crv-coolant-valve#part','provided-crv-coolant-pliers','provided-crv-coolant-stream','provided-crv-coolant-outlet#part'],
  'crv:coolant-drain-fill:fill-to-max':['provided-crv-coolant-fill','provided-crv-coolant-lit','provided-crv-coolant-level','provided-crv-coolant-bottle','provided-crv-manual-level'],
  'crv:coolant-drain-fill:bleed-air':['provided-crv-coolant-fan'],
  'crv:coolant-drain-fill:check-leaks':['provided-crv-coolant-level','provided-crv-coolant-outlet#part'],
  'crv:coolant-drain-fill:final-cold-check':['provided-crv-coolant-level','provided-crv-manual-level'],
};
for(const task of ['camry:oil-filter','camry:engine-coolant','camry:inverter']){
  providedViewsByStep[`${task}:raise-support`]=camryFrontPhotos;
  providedViewsByStep[`${task}:lower-car`]=[camryFrontPhotos[0]];
  stepViews[`${task}:raise-support`]=camryFrontLift;
  stepViews[`${task}:lower-car`]=camryFrontLift;
}
for(const task of ['crv:oil','crv:oil-filter']){
  providedViewsByStep[`${task}:raise-support`]=[...crvFrontPhotos,'provided-crv-manual-jack'];
  providedViewsByStep[`${task}:lower-car`]=[crvFrontPhotos[0],'provided-crv-manual-jack'];
  stepViews[`${task}:raise-support`]=crvFrontLift;
}
for(const [key,list] of Object.entries(providedViewsByStep))stepViews[key]=[...list,...[stepViews[key]??[]].flat()];

// Supporting factory illustrations follow the real photos.
const manualViews={
  'camry:engine-coolant:attach-hose':['camry-rm-engine-fill-points#drain','camry-rm-cool-drain'],
  'camry:inverter:attach-hose':['camry-rm-inv-drain#drain','camry-rm-inv-hose'],
  'camry:engine-coolant:remove-undercover':'camry-rm-cool-drain','camry:engine-coolant:refit-undercover':'camry-rm-cool-drain',
  'camry:engine-coolant:open-caps':'camry-rm-engine-fill-points#cap','camry:engine-coolant:drain':'camry-rm-cool-drain',
  'camry:inverter:refit-undercover':'camry-rm-cool-drain',
  'camry:engine-coolant:coolant-parts':'camry-rm-engine-fill-points#cap','camry:engine-coolant:fill':'camry-rm-engine-fill-points#cap',
  'camry:engine-coolant:egr-hose':'camry-rm-engine-fill-points#connector',
  ...Object.fromEntries(['oil','oil-filter'].flatMap(task=>['find-drain','drain-oil','torque-drain'].map(step=>[`crv:${task}:${step}`,'crv-om-drain']))),
  'crv:fluids:washer-fluid':['crv-om-washer','crv-om-underhood'],
  'crv:wipers:front-rubber':['crv-om-wiper-tab','crv-om-wiper-rubber'],'crv:wipers:rear-rubber':['crv-om-rear-arm','crv-om-rear-holder'],
  'crv:rotate:set-pressure':'crv-om-tire-label','crv:rotate:loosen-nuts':'crv-om-loosen','crv:rotate:remove-wheels':'crv-om-remove',
  'crv:reset:reset-items':'crv-om-reset',
  'crv:battery:locate':'crv-om-battery','crv:battery:label-test':['crv-om-battery','crv-om-terminal'],
  'crv:cabin-filter:remove-filter':'crv-sm-cabin','crv:cabin-filter:fit-new':'crv-sm-cabin',
  'crv:plugs:inspect-plugs':'crv-sm-plug-check','crv:plugs:install-plugs':'crv-sm-plug-gap',
  'crv:plugs:remove-coils':'crv-sm-coils','crv:plugs:remove-plugs':'crv-sm-coils','crv:plugs:refit-coils':'crv-sm-coils',
  'camry:floor:mat-anchor':'camry-om-floor-mat','camry:wipers:service-position':['camry-om-wiper-service','camry-om-wiper-lift'],
  'camry:fluids:washer-fluid':'camry-om-washer','camry:rotate:set-pressure':['camry-om-tire-label','camry-om-gauge'],
  'camry:cabin-filter:empty-glovebox':'camry-om-glovebox','camry:cabin-filter:open-covers':'camry-om-filter-cover',
  'camry:cabin-filter:remove-case':'camry-om-filter-case','camry:cabin-filter:close':['camry-om-filter-cover','camry-om-glovebox'],
  'camry:lights:lamps-front':'camry-om-bulbs-front','camry:lights:lamps-brake':'camry-om-bulbs-rear',
  'camry:rotate:loosen-nuts':'camry-om-loosen','camry:rotate:remove-wheels':'camry-om-remove',
  'camry:oil-filter:refit-undercover':'camry-undercover',
  'camry:plugs:remove-cover':['camry-rm-cover','camry-rm-cover-lift'],'camry:plugs:refit-coils':'camry-rm-coils',
  'camry:plugs:remove-coils':'camry-rm-coils','camry:plugs:remove-plugs':'camry-rm-plugs','camry:plugs:install-plugs':['camry-rm-plugs','camry-rm-plug-gap'],
};
for(const [key,list] of Object.entries(manualViews))stepViews[key]=[...[stepViews[key]??[]].flat(),...[list].flat()];

// The owner's own photos of their car lead every step whose images already show the same part (owner, 2026-12-07);
// the older images stay after them.
const ownFirst={
  'camry-bay#oil-filler':['provided-camry-own-oil-cap#part','camry-own-bay#oil-filler'],
  'camry-bay#dipstick':['provided-camry-own-dipstick#part','camry-own-bay#dipstick'],
  'camry-bay#brake':['provided-camry-own-brake#part','camry-own-bay#brake'],
  'camry-bay#airbox':['provided-camry-own-airbox#part','camry-own-bay#airbox'],
  'camry-bay#coolant':['camry-own-bay#coolant'],
  'camry-bay#engine-cover':['camry-own-bay#engine-cover'],
  'camry-bay':['camry-own-bay'],
  'provided-camry-oil-filler#part':['provided-camry-own-oil-cap#part'],
  'provided-camry-coolant-cap#part':['provided-camry-own-radiator-cap#part'],
  'provided-camry-inverter-tank#part':['provided-camry-own-inverter-cap#part'],
  'camry-coolant-pcu':['provided-camry-own-inverter-cap#part'],
  'camry-coolant-engine':['camry-own-bay#coolant'],
  'camry-om-washer':['provided-camry-own-washer#part'],
};
for(const [key,value] of Object.entries(stepViews)){
  const list=[value].flat();
  if(!list.some(view=>ownFirst[view]))continue;
  // Each owner photo goes just ahead of the older image of the same part, so the step's subject keeps its place.
  const out=[];
  for(const view of list)for(const item of [...(ownFirst[view]??[]),view])if(!out.includes(item))out.push(item);
  stepViews[key]=out;
}

// ---------- checklists and timers (oil change and rotation; every number traced to the step's research) ----------
const both=(keys,value)=>Object.fromEntries(keys.map(id=>[id,value]));
const crvOilSteps=step=>[`crv:oil:${step}`,`crv:oil-filter:${step}`];
// Numbered substeps (owner, 2026-12-18; reports/Concrete wording for repair steps.md): each number starts with the verb
// and the part's full name and holds one instruction. A condition comes first, on its own number. A place is a landmark
// or a car direction. Amounts are numbers or an end state you can see or feel. Specs sit on their own line as the
// detail. A trailing ", …ing" clause may only hold a visible state ("leaving the cap closed"), never an action,
// a condition or a list.


// The drain plug (Camry) or drain bolt (CR-V) back in with a new washer.
const refitDrain=plug=>[`If the old washer stuck to the oil pan, peel it off.`,`Put a new washer on the drain ${plug}.`,
  `Screw the drain ${plug} in by hand.`,`If the drain ${plug} gets hard to turn before the washer touches the pan, unscrew the drain ${plug} and start again.`];
const torqueDrain=plug=>[`Tighten the drain ${plug} with a torque wrench.`];
// The Camry's oil falls straight down from the plug; the CR-V's arcs out sideways from the bolt (owner videos).
const camryDrain=['Put the drain pan under the drain plug.',c('Remove the oil filler cap.','Turn the oil filler cap on top of the engine counterclockwise and lift it off.'),
  'Loosen the drain plug with a 14 mm six-point socket until it turns by hand.','Unscrew the drain plug by hand.',
  'As the last thread lets go, pull the drain plug away fast.','Let the oil drain until it only drips.',
  'Wipe the drain plug and the pan around the drain hole with a rag.',...refitDrain('plug')];
// The CR-V video breaks the bolt free, puts the pan under it, then opens the filler cap once the oil runs.
const crvDrain=['Loosen the drain bolt with a 17 mm six-point socket until it turns by hand.','Leave the drain bolt in for now.',
  'Put the drain pan under the drain bolt.','Unscrew the drain bolt by hand.','As the last thread lets go, pull the drain bolt away fast.',
  'Move the drain pan to keep it under the stream.','Turn the oil filler cap on top of the engine counterclockwise and lift it off.',
  'Let the oil drain until it only drips.','Wipe the drain bolt and the pan around the drain hole with a rag.',...refitDrain('bolt')];
const filterSeat=['Look for the rubber gasket on the rim of the old filter.','If the gasket stayed on the engine, peel it off.',
  'Wipe the round metal face where the filter seals with a clean rag.'];
// Pre-fill (owner, 2026-12-18: always), as in the Camry oil video.
const fitFilter=(oil,crv)=>[
  ...crv?['If the new filter has a plastic seal over its center hole, pull the seal off or cut it out.','Don’t push the plastic seal into the center hole.']:[],
  `Pour new ${oil} into the new filter until it’s about full.`,'Wipe new oil around the new filter’s rubber gasket with a fingertip.',
  'Screw the new filter on by hand until the gasket just touches.',
  ...crv?['If the filter has numbered marks, use them to count the 3/4 turn.']:[],
  c('Tighten the oil filter 3/4 turn more by hand.','Or tighten the oil filter with a torque wrench.')];
const camryOilLists={
  'remove-undercover':[c('Remove three of the four screws from the center under cover with a 10 mm socket.',
    'Center under cover: the small panel in the middle of the large plastic cover under the engine.'),'Hold the center under cover and remove the last screw.'],
  'find-drain':['Look up through the opening.','Find the engine oil pan, the silver pan with ribs across its bottom.',
    'Find the drain plug, the silver bolt pointing straight down from the oil pan.','Find the black oil filter beside the oil pan.'],
  'remove-filter':['Move the drain pan under the oil filter.',c('Fit the filter wrench on the oil filter.','Filter wrench: Toyota 09228-06502 or any that fits.'),
    'Turn the oil filter counterclockwise with the wrench until it turns by hand.','Unscrew the oil filter by hand.'],
  'check-seat':filterSeat,
  'fit-filter':fitFilter('0W-16',false),
  'refill':['Pour about 4.5 US qt of 0W-16 into the oil filler.','Turn the oil filler cap clockwise until it’s tight.'],
  // Run time: owner, 2026-12-18 ("15 to 30 seconds"); Toyota's leak check gives none.
  'leak-check':['In Techstream, open Hybrid Control > Utility > Inspection Mode.',
    'Press the brake pedal and the power button. The engine should start and keep running.','Let the engine run for 15 to 30 seconds.',
    'Exit Inspection Mode.','Press the power button to turn the power off.',
    'Look at the drain plug and the edge of the oil filter gasket. There should be no drips.',
    'If you don’t have Techstream, check for drips with the power off.','Check again after your first short drive.'],
  'refit-undercover':['Hold the center under cover in place.','Refit the four screws with a 10 mm socket.'],
  'final-level':['Wait at least 5 minutes with the power off.','Hold a rag under the end and pull the dipstick out.','Wipe the dipstick clean.',
    'Push the dipstick all the way back in.','Pull the dipstick out again.','Tilt the dipstick toward a light to see the fresh oil.',
    'The oil should be between the low and full marks.','If the oil is near or below the low mark, add a small amount of 0W-16.','Check the dipstick again.'],
  'close-up':['Check that the oil filler cap is tight and the dipstick is all the way in.','Pour the used oil into a sealed container for recycling.',
    'Bag the old filter for recycling.','Wipe up any spills.','If everything due is done, reset the maintenance reminder.'],
};
const crvOilLists=withFilter=>({
  'remove-undercover':[c('Remove the Phillips screws around the edge of the under cover lid.',
    'Under cover lid: the ribbed metal panel set into the black plastic under cover, under the front of the engine.'),
    'Turn each slotted fastener 90° counterclockwise with a flat-blade screwdriver.','Lower the under cover lid.'],
  'find-drain':['Look up through the opening for the woven-metal section of the exhaust pipe.',
    'Find the engine oil drain bolt, the silver hex bolt on the oil pan beside the woven section, above the cast ENGINE OIL lettering.',
    ...withFilter?['Find the oil filter, the round canister up inside the same opening.']:[],
    'Don’t loosen the CVT drain bolt, the bolt with a square hole further toward the driver’s side.'],
  ...withFilter&&{
    'remove-filter':['Move the drain pan under the oil filter.','Turn the oil filter counterclockwise with a filter wrench until it turns by hand.',
      'Unscrew the oil filter by hand.','Check that the threaded pipe in the center of the filter mount stayed on the engine.'],
    'check-seat':filterSeat,
    'fit-filter':fitFilter('0W-20',true)},
  // First pour: the CR-V video puts in about 3 1/4 US qt and checks the dipstick before adding the rest.
  'refill':['Pour about 3 1/4 US qt of 0W-20 into the oil filler.','Turn the oil filler cap clockwise until it’s tight.'],
  'leak-check':['Start the engine.',
    'The low oil pressure light should go off within 5 seconds. If it stays on, turn the engine off and check the drain bolt and filter.',
    'Let the engine run for more than 3 minutes.','Turn the engine off.',
    c('Check for drips',withFilter?'Look at the drain bolt and the edge of the oil filter gasket. There should be no drips.':'Look at the drain bolt. There should be no drips.')],
  'refit-undercover':['Hold the under cover lid in place.','Turn each slotted fastener 90° clockwise.','Refit the Phillips screws.'],
  'final-level':['Wait about 3 minutes with the engine off.','Pull the orange dipstick out.','Wipe the dipstick clean.',
    'Push the dipstick all the way back in.','Pull the dipstick out again.',
    'The oil should be between the upper and lower marks.','If the oil is near or below the lower mark, add a small amount of 0W-20.','Check the dipstick again.'],
  'close-up':['Check that the oil filler cap is tight and the dipstick is all the way in.','Pour the used oil into a sealed container for recycling.',
    ...withFilter?['Bag the old filter for recycling.']:[],'Wipe up any spills.','Reset only the Minder items you finished.'],
});
const wheelsOff=['Take off the lug nuts. Hold the wheel’s weight and pull it straight off.',
  'Mark where each wheel came from and lay it flat.','Wipe the faces where the wheel and hub meet.',
  'Spin each nut on by hand to check it turns freely.','Don’t put grease or anti-seize on the studs or nuts.'];
// The AWD check and the CVT close-up, numbered after the shared lowering lines.
const diffAwdCheck=['Do this outdoors or with the garage door open.','Set the parking brake.',
  'Put a chock in front of and behind each of the four wheels.','Keep everyone away from the car.',
  c('Start the engine, let it idle for more than 6 seconds and turn it off.','Do this four times.'),
  'Start the engine again and press the brake pedal hard.','Keep the brake pedal pressed and shift to D.',
  c('Press the accelerator for 2 seconds, then let it go and let the engine idle.','Do this four times.'),
  'The AWD warning should stay off.','Shift to P and turn the engine off.',
  'If you can’t run the check this way, write “Not inspected” in the step notes.'];
const cvtFinish=['Start the engine.','The engine should run normally, with no leaks or warning lights.','Note the fluid and the level check result.',
  'If the dash showed Minder item 3, reset it now.','If you changed the fluid before item 3 came up, the dealer resets it with the Honda Diagnostic System.'];
const stepChecklists={
  'camry:cabin-filter:open-covers':['Unclip the right side of the inner panel. Slide the panel out of the two guides on the left.',
    'Unclip the filter cover behind the panel. Slide the cover sideways off its two guides and pull the cover out.'],
  // The shared raise and lower lines (lifts), by job.
  ...both(['camry:oil-filter:raise-support','camry:engine-coolant:raise-support','camry:inverter:raise-support'],groupItems(raiseGroups('camry','all'))),
  ...both(['camry:oil-filter:lower-car','camry:engine-coolant:lower-car','camry:inverter:lower-car'],groupItems(lowerGroups('camry','all'))),
  ...both(['camry:rotate:raise-support-all','camry:transaxle:raise-support-all'],groupItems(raiseGroups('camry','all'))),
  ...both(['camry:rotate:lower-car','camry:transaxle:lower-car'],groupItems(lowerGroups('camry','all'))),
  ...both([...crvOilSteps('raise-support'),'crv:coolant-drain-fill:raise-support'],groupItems(raiseGroups('crv','all'))),
  ...both([...crvOilSteps('lower-car'),'crv:coolant-drain-fill:lower-car'],groupItems(lowerGroups('crv','all'))),
  'crv:rotate:raise-support-all':groupItems(raiseGroups('crv','all')),
  'crv:rotate:lower-car':groupItems(lowerGroups('crv','all')),
  'crv:brake-fluid:raise-support-all':groupChecklist(raiseGroups('crv','all'),'raise'),
  'crv:brake-fluid:lower-car':groupChecklist(lowerGroups('crv','all'),'lower'),
  'crv:diff:diff-lift':['Check that the AWD warning is off.',...groupItems(raiseGroups('crv','all'))],
  'crv:diff:diff-awd-check':[...groupItems(lowerGroups('crv','all')),...diffAwdCheck],
  'crv:cvt:open-undercover':[...groupItems(raiseGroups('crv','all')),'Hold up the lower access panel and remove its screws and slotted fasteners.','Slide the access panel out.'],
  'crv:cvt:finish-cvt':['Check that the filler cap, drain bolt and check bolt are tight and dry.','Refit the access panel.',...groupItems(lowerGroups('crv','all')),...cvtFinish],
  'camry:oil-filter:drain-oil':camryDrain,
  ...both(crvOilSteps('drain-oil'),crvDrain),
  'camry:oil-filter:torque-drain':torqueDrain('plug'),
  ...both(crvOilSteps('torque-drain'),torqueDrain('bolt')),
  ...Object.fromEntries(Object.entries(camryOilLists).map(([step,list])=>['camry:oil-filter:'+step,list])),
  ...Object.fromEntries(Object.entries(crvOilLists(true)).map(([step,list])=>['crv:oil-filter:'+step,list])),
  ...Object.fromEntries(Object.entries(crvOilLists(false)).map(([step,list])=>['crv:oil:'+step,list])),
  ...both(['camry:rotate:loosen-nuts','crv:rotate:loosen-nuts'],['With all four wheels on the ground, set the parking brake.','If a wheel has a locking nut, use the lock key.',
    c('Loosen each lug nut with a six-point socket and a breaker bar.','Leave the nuts on.')]),
  ...both(['camry:rotate:remove-wheels','crv:rotate:remove-wheels'],wheelsOff),
  ...both(['camry:rotate:mount-wheels','crv:rotate:mount-wheels'],['Fit each wheel at its new position','Start all five lug nuts by hand','Snug the nuts evenly in a star pattern']),
  'camry:rotate:tpms':['With the cold pressures set, leave the car in P with the hybrid system off for at least 20 minutes.','Turn the hybrid system on. Stay parked.',
    c('Go to Vehicle Settings > TPWS > Set Pressure.','Hold OK until the tire pressure light blinks three times.'),
    'If your display shows each tire’s pressure, drive for about 10–30 minutes at 25 mph or more.'],
  'camry:engine-coolant:open-caps':[c('Take off the radiator cap.','The radiator cap is the metal cap low at the front of the engine bay.'),
    c('Take off the engine reservoir cap.','The engine reservoir is the pink tank nearest the headlight. The taller tank is the inverter reservoir.')],
  'camry:engine-coolant:remove-undercover':[c('Lower the No. 1 under cover','Take out the two screws and the clip. Let the panel hang down far enough to reach the bottom of the radiator.')],
  'camry:engine-coolant:attach-hose':[c('Find the two drain cocks at one end of the bottom of the radiator.','The upper one drains the engine coolant. The lower one is for the inverter.'),
    c('Slip the 8.3 mm inside-diameter hose over the spout of the upper drain cock.','Run the hose down into the pan with no kinks.')],
  'camry:engine-coolant:drain':[c('Turn the wing knob on the upper drain cock until coolant flows.','If the knob is too stiff to turn by hand, turn it gently with pliers.'),
    'Let the coolant drain until nothing more comes out.',
    'Close the drain cock by hand and pull off the hose.'],
  'camry:engine-coolant:egr-hose':[c('Find the short black coolant hose on the metal pipe at the EGR valve.','The valve is on top of the engine, just in front of the plastic engine cover. A spring clamp holds the hose on.'),
    'Tuck paper towels under the hose end.',
    'Squeeze the spring clamp with pliers and slide it back along the hose.',
    c('Twist the hose to free it and pull it off the pipe.','Leave the hose off while you fill so air can escape.')],
  'camry:engine-coolant:refit-undercover':[c('Refit the No. 1 under cover.','Refit its two screws and the clip.')],
  'camry:engine-coolant:fill':['Fit the spill-free funnel to the radiator filler.',
    'Pour Toyota Super Long Life Coolant slowly into the funnel.',
    c('When coolant runs out of the EGR pipe, plug the funnel and push the hose back on.','Slide the spring clamp back over the pipe end. Take away the paper towels and unplug the funnel.'),
    'Keep pouring until the level stops dropping and the funnel is at least half full.',
    c('Fill the engine reservoir to F.','The F and L marks are on the side of the tank.')],
  'camry:engine-coolant:squeeze-hoses':[c('Squeeze the No. 1 and No. 2 radiator hoses several times.','If the level in the funnel drops, top it up.'),
    'Leave the funnel on for the bleed.'],
  'camry:engine-coolant:bleed':['Turn the heater and air conditioning off.',
    c('Put the car in maintenance mode.','With your foot off the brake, press the power button twice. READY stays off. In P, press the accelerator to the floor twice. Press the brake, shift to N and press the accelerator to the floor twice. Press the brake, shift to P and press the accelerator to the floor twice.'),
    c('Press the brake and start the engine.','Outdoors and in P. In maintenance mode the engine runs the whole time. Don’t drive in maintenance mode.'),
    c('With Techstream, check the electric water pump.','In Powertrain > Engine > Data List, Electric Water Pump Speed should rise when you raise the engine speed to 2500 rpm.'),
    'Keep the funnel and the engine reservoir topped up.',
    c('Let the engine run until the cooling fan has come on and gone off twice.','Watch the temperature gauge. Keep your hands clear of the fan.'),
    'Switch the hybrid system fully off.'],
  'camry:engine-coolant:caps-on':['Plug the funnel with its stopper and lift it off.','Top up the engine reservoir to F.','Put the radiator cap and the engine reservoir cap back on.'],
  'camry:engine-coolant:check-level':[c('With the engine cold, read the engine reservoir.','The coolant should be between F and L. If it’s below L, fill to F. If it’s above F, take out the extra.'),
    c('Check it again cold after your next drive.','If it has dropped below L, fill to F and bleed the air again.'),
    'Take the old coolant to a disposal site.'],
  'camry:inverter:open-cap':[c('Find the inverter tank','With the hybrid system fully off and the coolant cool, take off the black cap on the inverter tank. The inverter tank is the taller pink tank, just inboard of the engine reservoir.')],
  'camry:inverter:remove-undercover':[c('Lower the No. 1 under cover','Take out both screws and the clip. Let the panel hang down far enough to reach the drain.')],
  'camry:inverter:attach-hose':[c('Find the two drain cocks at one end of the bottom of the radiator.','The lower one drains the inverter. The upper one is for the engine coolant.'),
    c('Push a 9 mm inside-diameter hose onto the spout of the lower drain cock.','Put the free end in a clean pan.')],
  'camry:inverter:drain':[c('Turn the wing knob on the lower drain cock until coolant flows.','If the knob is too stiff to turn by hand, turn it gently with pliers.'),
    'When nothing more comes out, close the drain cock by hand and pull off the hose.',
    c('Measure how much drained out and write it down.','You’ll compare it with the refill.')],
  'camry:inverter:refit-undercover':[c('Refit the No. 1 under cover.','Refit its two screws and the clip.')],
  'camry:inverter:fill':['With the car fully off, pour Toyota Super Long Life Coolant slowly into the inverter tank through a clean funnel.',
    c('Fill to FULL, not over, and keep track of how much you add.','Keep the coolant and funnel at hand. The level drops fast when the pump starts.')],
  'camry:inverter:bleed':[c('Switch to READY.','Outdoors and in P. If you’re also bleeding the engine coolant, do this while the engine runs in maintenance mode.'),
    c('As soon as the inverter pump starts, top up the tank to FULL.','The level drops fast. Keep your hands clear of the cooling fan.'),
    'Keep the tank at FULL until the pump gets quieter.'],
  'camry:inverter:finish-bleed':[c('Watch the coolant in the inverter tank while the pump runs.','The coolant should swirl, and the pump should get quieter as the air clears. If it doesn’t swirl, keep bleeding.'),
    c('Switch the hybrid system fully off, top up to FULL and close the cap.','If you haven’t added more than drained out, bleed again.'),
    c('Check the cold level after a short drive and again after a few days.','Top up to FULL if it has dropped. Take the old coolant to a disposal site.')],
  'crv:rotate:tpms':['With the tire pressures set, park in P with the ignition on.',
    c('Go to Vehicle Settings > TPMS Calibration > Calibrate.','With Display Audio, start from Home > Settings > Vehicle.'),
    'Calibration finishes by itself after about 30 minutes of driving at 30–65 mph.'],
};
const stepTimers={
  'crv:cvt:drain-cvt':{seconds:300,label:'Drain for at least 5 minutes'},
  'camry:fluids:oil-warm-off':{seconds:300,label:'Off for more than 5 minutes'},
  'camry:oil-filter:final-level':{seconds:300,label:'Off for more than 5 minutes'},
  'crv:fluids:oil-warm-off':{seconds:180,label:'Off for about 3 minutes'},
  'crv:fluids:oil-top-up':{seconds:180,label:'Wait 3 minutes, then recheck'},
  ...both(crvOilSteps('leak-check'),{seconds:180,label:'Run more than 3 minutes'}),
  ...both(crvOilSteps('final-level'),{seconds:180,label:'Off for about 3 minutes'}),
  'camry:rotate:tpms':{seconds:1200,label:'In P, off for at least 20 minutes'},
};

// ---------- assemble ----------
const usedKeys={};
const result={};
for(const [key,definition] of Object.entries(tasks)){
  const {vehicle,ops}=definition;
  ops.forEach(procedure);
  const withViews=item=>{
    const id=`${key}:${item.key}`;
    // The oil jobs' numbered lists are their text; the paragraph (Library and record views) is the same sentences.
    const list=stepChecklists[id];
    const prose=/^(camry:oil-filter|crv:oil|crv:oil-filter):/.test(id)&&list?.every(row=>typeof row==='string'||!row.items)
      ?{instruction:list.map(row=>typeof row==='string'?row:(/[.!?]$/.test(row.label)?`${row.label} ${row.detail}`:row.detail).replace(/([^.!?])$/,'$1.')).join(' ')}:{};
    return {...item,...prose,...(stepViews[id]&&{view:stepViews[id]}),...(list&&{checklist:list}),...(stepTimers[id]&&{timer:stepTimers[id]})};
  };
  const steps=definition.steps.map(item=>{
    if(typeof item==='string')return buildStep(vehicle,ops,withViews(support[vehicle][item]),definition);
    return buildStep(vehicle,ops,withViews(oilService(item,definition)),definition);
  });
  for(const view of [...Object.keys(stepViews),...Object.keys(stepChecklists),...Object.keys(stepTimers)].filter(id=>id.startsWith(key+':')))
    assert(steps.some(step=>`${key}:${step.key}`===view),'Step view for a missing step: '+view);
  const keys=steps.map(step=>step.key);
  assert.equal(new Set(keys).size,keys.length,'Duplicate step key in '+key);
  usedKeys[key]=keys;
  const corpus=JSON.stringify(ops.map(procedure))+(ownerVideo[key]??'');
  for(const field of ['reason','stop','final'])if(definition[field])assertNumbers(definition[field],corpus,`${key}.${field}`);
  assertWarning(definition.stop,key+'.stop');
  for(const text of [...(definition.prep??[]),...(definition.notes??[]),...(definition.tools??[]),...(definition.supplies??[])])assertNumbers(text,corpus,key);
  (definition.noteResearch??[]).forEach(action);
  // Owner 2026-12-03: no oil quantity entry ("just that I added oil"); finishing the step records it.
  const record=definition.record??recordFields(ops).filter(field=>!(['amount-added','amount-drained'].includes(field.id)&&/OIL/.test(ops.join(' '))));
  result[key]={vehicle,taskId:definition.id,title:definition.title,researchOperationIds:ops,mode:definition.mode,modeReason:definition.reason,
    lift:definition.lift??null,tools:definition.tools??[],supplies:definition.supplies??[],prep:definition.prep??[],stop:definition.stop??'',final:definition.final??'',
    specs:(definition.specs??[]).map(id=>specEntry(id,corpus)),notes:definition.notes??[],steps,record,shop:shop(record)};
}

// Retired catalog step ids (src/content/catalog.ts before Milestone 4). New keys must not reuse them with another meaning.
const retired={fluids:['levels'],wipers:['wipe'],lights:['lights'],floor:['mat'],battery:['battery'],'air-check':['element'],'hv-inspect':['vent'],
  'hv-clean':['vent','filter','refit'],reset:['display'],rotate:['rotation-map'],'engine-filter':['work'],'cabin-filter':['work','access','remove','install'],
  plugs:['work'],'battery-replace':['work'],'engine-coolant':['bleed-start','bleed-cycle','pressure-test'],inverter:['pressure-test'],oil:['prepare','access','drain','filter','fill','verify'],'oil-filter':['prepare','access','drain','filter','fill','verify']};
for(const [key,keys] of Object.entries(usedKeys)){
  const taskId=key.split(':')[1];
  for(const old of retired[taskId]??[])assert(!keys.includes(old),`${key}: step key ${old} was used before with another meaning`);
}

// ---------- photo manifest ----------
for(const [key,group] of Object.entries(guideComparisons)){
  const [vehicle,task,step]=key.split(':');
  const guide=result[`${vehicle}:${task}`]?.steps.find(row=>row.key===step)?.guide;
  assert(guide,'Photo sequence has no step '+key);
  assert(group.refs.length>0&&new Set(group.refs).size===group.refs.length,'Duplicate reference in '+key);
  const available=new Set([...guide.refs,...group.refs]);
  assert(new Set(group.order).size===group.order.length&&group.order.every(id=>available.has(id)), 'Invalid slide order in '+key);
  assert(group.refs.every(id=>group.order.includes(id)), 'Missing supplied frame from slide order in '+key);
  group.refs.forEach(id=>usedRefs.add(id));
}
for(const photo of providedGuidePhotos)if(photo.archive)assert(usedRefs.has(photo.id),'Assign the supplied frame to a maintenance step: '+photo.file);
const assets={};
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
for(const id of [...usedRefs].sort()){
  if(committed[id]){
    const credit=credits.find(row=>row.id===committed[id]);
    assert(credit,'No credit for '+id);
    assert(existsSync(new URL(`public/guide/${committed[id]}.webp`,root)),'Missing committed image '+id);
    const title=committedTitles[id]??credit.title;
    assets[id]={id,title,creator:credit.author,sourcePage:credit.source,directUrl:null,locator:credit.title,rights:credit.license,
      limitations:'Generic condition example; not your vehicle.',applicability:'General educational example',status:'committed',
      path:`/guide/${committed[id]}.webp`,width:null,height:null,sourceSha256:null,cachedSha256:null,checkedOn:null,fallback:title};
    continue;
  }
  const wheel=wheelAssets[id];
  if(wheel?.path){
    const file=new URL(`public${wheel.path}`,root);
    if(existsSync(file))assert.equal(sha(readFileSync(file)),wheel.cachedSha256,'Cached file changed: '+id);
    assets[id]={id,title:wheel.subject,creator:wheel.creator,sourcePage:wheel.sourcePage,directUrl:wheel.directUrl,locator:wheel.locator,
      rights:wheel.rights,limitations:wheel.limitations,applicability:'General educational example',status:'cached',
      path:wheel.path,width:wheel.width,height:wheel.height,sourceSha256:wheel.sourceSha256,cachedSha256:wheel.cachedSha256,
      checkedOn:wheel.checked,fallback:wheel.subject};
    continue;
  }
  if(providedById[id]){
    const photo=providedById[id], cache=providedCache[id];
    assert(cache,'Import the supplied guide image first: '+id);
    const path=`/guide/local-guided/${id.toLowerCase()}.webp`;
    const file=new URL(`public${path}`,root);
    if(existsSync(file))assert.equal(sha(readFileSync(file)),cache.cachedSha256,'Cached file changed: '+id);
    assets[id]={id,title:photo.title,creator:photo.creator??(photo.sourcePage?'Honda, U.S.A., Inc.':'Owner-supplied reference frame'),
      sourcePage:photo.sourcePage??photo.videoPage??null,directUrl:photo.directUrl??null,
      locator:photo.archive?`${photo.archive} / ${photo.archiveEntry}`:photo.file,
      rights:privateRights(photo.sourcePage?'Manufacturer service information.':'Supplied for private instructional use; original video rights retained.'),
      limitations:photo.sourceNote,applicability:photo.applicability,status:'cached',path,...cache,checkedOn:'2026-12-04',
      fallback:photo.title};
    continue;
  }
  if(addedRefs[id]){
    const row=addedRefs[id],cache=cached[id];
    assert(cache,'Cache the added image first: '+id);
    const path=`/guide/local-guided/${id.toLowerCase()}.webp`;
    if(existsSync(new URL(`public${path}`,root)))assert.equal(sha(readFileSync(new URL(`public${path}`,root))),cache[4],'Cached file changed: '+id);
    assets[id]={id,title:row.title,creator:row.creator,sourcePage:row.sourcePage,directUrl:row.directUrl,locator:row.locator,rights:privateRights(row.usage),
      limitations:row.limitations,applicability:row.applicability,status:'cached',path,width:cache[1],height:cache[2],sourceSha256:cache[3],cachedSha256:cache[4],
      checkedOn:cache[0],fallback:`${row.title}. Open the source to view it.`};
    continue;
  }
  const ref=references.find(row=>row.id===id);
  assert(ref,'Unknown reference '+id);
  const cache=cached[id];
  const entry={id,title:ref.photographic_subject,creator:ref.source_organization_or_creator,sourcePage:ref.original_source_page_url||null,
    directUrl:ref.direct_image_url||null,locator:ref.caption_or_retrieval_locator||null,
    rights:!cache?ref.usage_information:fetchedCache[id]?privateRights(ref.usage_information):ifixitRights,limitations:ref.limitations,applicability:ref.vehicle_applicability_classification,
    status:cache?'cached':(ref.original_source_page_url||ref.direct_image_url)?'link-only':'unavailable',
    path:cache?`/guide/local-guided/${id.toLowerCase()}.webp`:null,width:cache?cache[1]:null,height:cache?cache[2]:null,
    sourceSha256:cache?cache[3]:null,cachedSha256:cache?cache[4]:null,checkedOn:cache?cache[0]:ref.date_checked||null,
    fallback:`${ref.photographic_subject}. Open the source to view it.`};
  if(cache){
    const file=new URL(`public${entry.path}`,root);
    if(existsSync(file))assert.equal(sha(readFileSync(file)),cache[4],'Cached file changed: '+id);
  }
  assets[id]=entry;
}

// ---------- screens ----------
// A screen is one place and one sub-goal (reports/Guided step granularity for Garage.md). Each line is a researched
// sub-step, or some of its checklist items, written as the state to reach; its full method expands under it. Order follows
// the owner's videos. A screen keeps one of its sub-step keys; the others are listed in guide.from.
// Line: [label, sources, views?]. A source is 'key' (the whole sub-step) or ['key', itemIndexes] (some of its checklist).
// views (view ids, optionally #mark) set the line's photos; a whole sub-step brings its own when omitted.
// Warnings (reports/Concise warnings for Garage.md): each sub-step's stop sits on the first line that uses it, or on the
// line whose options name it ({stop:'key'}) when the hazardous action is there. The screen leads with its most serious one:
// plan.warn, else the main sub-step's, else the first line's, never a pinned one. It shows without opening a line, so the line drops it.
const screenPlans={
  'camry:oil-filter':[
    {key:'raise-support',label:'Raise the car',lines:groupLines(raiseGroups('camry','all'),'raise-support')},
    {key:'remove-undercover',label:'Open the under cover',lines:[
      ['Remove the center under cover','remove-undercover'],
      ['Find the drain plug and filter','find-drain']]},
    {key:'drain-oil',label:'Drain the oil',lines:[
      ['Put the drain pan under the drain plug',[['drain-oil',[0]]],['provided-camry-oil-stream']],
      ['Remove the oil filler cap',[['drain-oil',[1]]],['provided-camry-own-oil-cap#part']],
      // Named for the wait: the visit organizer fills the drain time after this line (visit-rules.ts).
      ['Remove the drain plug',[['drain-oil',[2,3,4,5,6]]],['provided-camry-oil-drip','provided-camry-oil-wipe']]]},
    {key:'fit-filter',label:'Change the oil filter and refit the drain plug',warn:'remove-filter',lines:[
      ['Remove the old filter','remove-filter'],
      ['Check for the old gasket','check-seat'],
      ['Fit the new filter','fit-filter'],
      ['Refit the drain plug with a new washer',[['drain-oil',[7,8,9,10]],'torque-drain'],undefined,{stop:'drain-oil'}]]},
    {key:'refill',label:'Refill and check for oil leaks',absorb:['oil-parts'],lines:[
      ['Add the new oil','refill'],
      ['Run the engine in Inspection Mode',[['leak-check',[0,1,2,3,4]]],['provided-camry-oil-bolt#part']],
      ['Check the drain plug and filter for drips',[['leak-check',[5,6,7]]],['provided-camry-oil-filter#part']]]},
    {key:'final-level',label:'Close up and check the oil level',lines:[
      ['Refit the center under cover','refit-undercover'],
      ...groupLines(lowerGroups('camry','all'),'lower-car'),
      ['Read the dipstick','final-level'],
      ['Clean up','close-up']]},
  ],
};
// CR-V oil (report: same grouping as the Camry). Oil only drops the filter screen and refits the bolt on the drain screen.
const crvRaise={key:'raise-support',label:'Raise the car',lines:groupLines(raiseGroups('crv','all'),'raise-support')};
// The video's order (owner, 2026-12-14): crack the bolt loose, set the pan and pull the bolt, then the filler cap once the oil runs.
const crvDrainLines=[
  ['Loosen the drain bolt',[['drain-oil',[0,1]]],['provided-crv-oil-socket#part']],
  ['Remove the drain bolt',[['drain-oil',[2,3,4,5]]],['crv-drain-car#bolt','crv-om-drain','provided-crv-oil-hand','provided-crv-oil-stream']],
  // Named for the wait: the visit organizer fills the drain time after this line (visit-rules.ts /let the oil drain/).
  ['Remove the filler cap and let the oil drain',[['drain-oil',[6,7,8]]],['provided-crv-oil-filler#part']]];
const crvRefit=['Refit the drain bolt with a new washer',[['drain-oil',[9,10,11,12]],'torque-drain'],undefined,{stop:'drain-oil'}];
const crvClose={key:'final-level',label:'Close up and check the oil level',lines:[
  ['Refit the under cover lid','refit-undercover'],
  ...groupLines(lowerGroups('crv','all'),'lower-car'),
  ['Read the dipstick','final-level'],
  ['Clean up','close-up']]};
const crvRefill=drips=>({key:'refill',label:'Refill and check for oil leaks',absorb:['oil-parts'],lines:[
  ['Add the new oil','refill'],
  ['Start the engine and let it run',[['leak-check',[0,1,2,3]]]],
  [drips,[['leak-check',[4]]]]]});
screenPlans['crv:oil-filter']=[crvRaise,
  {key:'remove-undercover',label:'Open the under cover',lines:[['Remove the under cover lid','remove-undercover'],['Find the drain bolt and filter','find-drain']]},
  {key:'drain-oil',label:'Drain the oil',lines:crvDrainLines},
  {key:'fit-filter',label:'Change the oil filter and refit the drain bolt',warn:'remove-filter',lines:[
    ['Remove the old filter','remove-filter'],
    ['Check for the old gasket','check-seat'],
    ['Fit the new filter','fit-filter'],
    crvRefit]},
  crvRefill('Check the drain bolt and filter for drips'),crvClose];
// Tire rotation (report: 12 → 6). The wheel map and per-wheel controls stay on the screens that save them (rotation.tsx).
const rotatePlans=vehicle=>[
  // Only what decides the pattern (owner, 2026-12-14): the CR-V's sidewall arrow, then the moves. Tread and pressure are
  // read on the tire check, and the Camry's front-to-rear pattern suits tires with or without an arrow.
  {key:'plan-pattern',label:'Check the rotation pattern',absorb:vehicle==='camry'?['note-tires','measure-before']:['measure-before'],lines:[
    ...vehicle==='crv'?[['Look for a rotation arrow','note-tires']]:[],
    ['Check the pattern','plan-pattern']]},
  {key:'raise-support-all',label:'Loosen the nuts and raise',lines:[
    ['Loosen the nuts on the ground','loosen-nuts'],
    ...groupLines(raiseGroups(vehicle,'all'),'raise-support-all')]},
  {key:'remove-wheels',label:'Remove the wheels',lines:[
    ['Remove each wheel, mark its position',[['remove-wheels',[0,1]]],[`${vehicle}-om-remove`]],
    ['Wipe the wheel and hub faces clean',[['remove-wheels',[2]]]],
    ['Check the nuts turn freely, keep them dry',[['remove-wheels',[3,4]]]]]},
  {key:'mount-wheels',label:'Mount the wheels in new positions',lines:[
    ['Fit each wheel at its new position',[['mount-wheels',[0]]]],
    ['Start all five nuts by hand',[['mount-wheels',[1]]]],
    ['Snug the nuts in a star pattern',[['mount-wheels',[2]]],['star-pattern']]]},
  {key:'torque-nuts',label:'Lower and torque the wheel nuts',lines:[
    ...groupLines(lowerGroups(vehicle,'all'),'lower-car'),
    ['Torque each wheel','torque-nuts']]},
  {key:'set-pressure',label:vehicle==='camry'?'Set pressures and initialize TPWS':'Set pressures and calibrate TPMS',lines:[
    ['Set cold pressures','set-pressure'],
    [vehicle==='camry'?'Initialize TPWS':'Calibrate TPMS','tpms'],
    ['Note the new positions','follow-up']]},
];
// Fluid changes (report: coolant, transmission and differential). Parts steps are absorbed where their specs matter.
screenPlans['crv:coolant-drain-fill']=[
  {key:'raise-support',label:'Raise the car',lines:groupLines(raiseGroups('crv','all'),'raise-support')},
  {key:'drain-radiator',label:'Drain the radiator',job:true,lines:[
    ['Find the radiator drain','locate-drain'],
    ['Open the coolant tank','open-tank'],
    ['Drain, then close the drain plug','drain-radiator']]},
  {key:'fill-to-max',label:'Fill and bleed the coolant',lines:[
    ['Fill the tank to MAX','fill-to-max'],
    ['Run until the fan comes on twice','bleed-air']]},
  {key:'check-leaks',label:'Check for coolant leaks',job:true,lines:[
    ['Top up and check for leaks','check-leaks']]},
  {key:'lower-car',label:'Lower the car',lines:groupLines(lowerGroups('crv','all'),'lower-car')},
  {key:'final-cold-check',label:'Check the cold level',job:true,lines:[
    ['Check the cold level','final-cold-check']]},
];
screenPlans['crv:diff']=[
  {key:'diff-lift',label:'Raise level and find the differential plugs',lines:[
    ['Check that the AWD warning is off',[['diff-lift',[0]]]],
    ...groupLines(raiseGroups('crv','all'),'diff-lift',1),
    ['Find the fill and drain plugs','diff-locate']]},
  {key:'diff-drain',label:'Drain the differential',lines:[
    ['Open the fill plug first','diff-open-fill'],
    ['Drain the old fluid','diff-drain'],
    ['Wipe the drain plug magnet','diff-clean-magnet'],
    ['Install the drain plug','diff-seal-drain']]},
  {key:'diff-fill',label:'Fill the differential',absorb:['diff-parts'],lines:[
    ['Pump in DPSF-II to the fill opening','diff-fill'],
    ['Install the fill plug','diff-seal-fill']]},
  {key:'diff-awd-check',label:'Lower the car and run the AWD check',lines:[
    ...groupLines(lowerGroups('crv','all'),'diff-awd-check'),
    ['Run Honda’s AWD check',[['diff-awd-check',diffAwdCheck.map((_,i)=>groupItems(lowerGroups('crv','all')).length+i)]]],
    ['Record the result','diff-finish']]},
];
screenPlans['crv:cvt']=[
  {key:'open-undercover',label:'Raise and find the CVT bolts',lines:[
    ['Find the CVT filler cap','locate-filler'],
    ...groupLines(raiseGroups('crv','all'),'open-undercover'),
    ['Remove the access panel',[['open-undercover',[0,1].map(i=>groupItems(raiseGroups('crv','all')).length+i)]],['provided-crv-cvt-lid',...[crvLift].flat()]],
    ['Find the drain and check bolts','identify-bolts']]},
  {key:'drain-cvt',label:'Warm up and drain the CVT',lines:[
    ['Warm up the engine, then switch it off','warm-and-shut-off'],
    ['Drain the CVT fluid','drain-cvt'],
    ['Clean the drain bolt magnet','clean-magnet'],
    ['Put the drain bolt back in','seal-drain']]},
  {key:'fill-cvt',label:'Fill and set the CVT level',absorb:['cvt-parts'],lines:[
    ['Fill through the top opening','fill-cvt'],
    ['Cycle the selector, open the check port','cycle-selector'],
    ['Read the level','read-level'],
    ['Seal the check opening','seal-check']]},
  {key:'bleed-auxiliary-pump',label:'Run the pump and close up',lines:[
    ['Run the auxiliary pump','bleed-auxiliary-pump'],
    ['Refit the access panel',[['finish-cvt',[0,1]]],['crv-lid-car#lid','provided-crv-cvt-lid']],
    ...groupLines(lowerGroups('crv','all'),'finish-cvt',2),
    ['Check for leaks',[['finish-cvt',cvtFinish.map((_,i)=>2+groupItems(lowerGroups('crv','all')).length+i)]]]]},
];
screenPlans['camry:transaxle']=[
  {key:'raise-support-all',label:'Raise and remove the covers',lines:[
    ...groupLines(raiseGroups('camry','all'),'raise-support-all'),
    ['Remove the under covers','remove-covers']]},
  {key:'drain',label:'Drain the transaxle',lines:[
    ['Find the fill and drain plugs','find-plugs'],
    ['Take out the fill plug first','open-fill'],
    ['Drain the fluid','drain'],
    ['Refit the drain plug','drain-plug']]},
  {key:'fill',label:'Fill and close up',absorb:['trans-parts'],lines:[
    ['Fill until the fluid overflows','fill'],
    ['Refit the fill plug','fill-plug'],
    ['Refit the under covers','refit-covers'],
    ...groupLines(lowerGroups('camry','all'),'lower-car')]},
];
// The Car Care Nut's order (owner, 2026-12-14): caps off cold, drain, cover back, fill, bleed, caps on, recheck after a
// drive. One screen per place. The car stays level on four stands from the drain through the bleed (owner, 2026-12-19).
screenPlans['camry:inverter']=[
  {key:'open-cap',label:'Open the inverter reservoir',lines:[['Take off the inverter reservoir cap','open-cap']]},
  {key:'raise-support',label:'Raise the car and lower the under cover',lines:[
    ...groupLines(raiseGroups('camry','all'),'raise-support'),
    ['Lower the No. 1 under cover','remove-undercover']]},
  {key:'drain',label:'Drain the inverter coolant',absorb:['coolant-parts'],lines:[
    ['Attach the hose to the lower drain cock','attach-hose'],
    ['Drain the coolant and measure it','drain']]},
  {key:'refit-undercover',label:'Refit the under cover',lines:[
    ['Refit the No. 1 under cover','refit-undercover']]},
  {key:'fill',label:'Fill the inverter reservoir',lines:[
    ['Fill the inverter reservoir to FULL','fill',['provided-camry-own-inverter-cap#part','provided-camry-inverter-tank#part','provided-camry-own-radiator-cap#part',
      'provided-camry-coolant-cap#part','provided-camry-coolant-bottle']]]},
  {key:'bleed',label:'Bleed the inverter coolant',lines:[
    ['Circulate the inverter coolant','bleed'],
    ['Check the swirl and close the cap','finish-bleed']]},
  {key:'lower-car',label:'Lower the car',lines:groupLines(lowerGroups('camry','all'),'lower-car')},
];
screenPlans['camry:engine-coolant']=[
  {key:'open-caps',label:'Open the coolant caps',job:true,lines:[['Take off the radiator and reservoir caps','open-caps',
    ['provided-camry-own-radiator-cap#part','provided-camry-coolant-cap#part','camry-rm-engine-fill-points#cap','provided-camry-own-inverter-cap#part','provided-camry-inverter-tank#part']]]},
  {key:'raise-support',label:'Raise the car and lower the under cover',lines:[
    ...groupLines(raiseGroups('camry','all'),'raise-support'),
    ['Lower the No. 1 under cover','remove-undercover']]},
  {key:'drain',label:'Drain the engine coolant',absorb:['coolant-parts'],lines:[
    ['Attach the hose to the upper drain cock','attach-hose'],
    ['Drain the engine coolant','drain']]},
  {key:'refit-undercover',label:'Refit the under cover',lines:[
    ['Refit the No. 1 under cover','refit-undercover']]},
  {key:'fill',label:'Fill with new coolant',lines:[
    ['Disconnect the EGR hose','egr-hose'],
    ['Fill the radiator and reservoir','fill',['provided-camry-own-radiator-cap#part','provided-camry-coolant-cap#part','camry-rm-engine-fill-points#cap','provided-camry-egr-connector#part','provided-camry-coolant-bottle']],
    ['Squeeze the radiator hoses','squeeze-hoses']]},
  {key:'bleed',label:'Bleed the air',lines:[
    ['Start in maintenance mode',[['bleed',[0,1,2]]]],
    ['Keep it topped up until the fan cycles twice',[['bleed',[3,4,5]]]],
    ['Switch fully off',[['bleed',[6]]]],
    ['Close the caps','caps-on']]},
  {key:'lower-car',label:'Lower the car',lines:groupLines(lowerGroups('camry','all'),'lower-car')},
  {key:'check-level',label:'Read the cold level',lines:[
    ['Read the cold level','check-level']]},
];
// Fluid checks (report: each recorded reading keeps a screen to itself).
const coolantCheck={key:'engine-coolant-level',label:'Engine coolant',job:true,lines:[
  ['Let the engine cool','cold-start'],
  ['Read the engine coolant level','engine-coolant-level']]};
screenPlans['camry:fluids']=[coolantCheck,
  {key:'inverter-coolant-level',label:'Inverter coolant',job:true,lines:[['Read the inverter coolant level','inverter-coolant-level']]},
  {key:'brake-fluid-level',label:'Brake and washer fluid',warn:'washer-fluid',lines:[
    ['Read the brake fluid level','brake-fluid-level'],
    ['Top up washer fluid','washer-fluid']]},
  {key:'oil-dipstick',label:'Engine oil',warn:'oil-warm-off',lines:[
    ['Warm up, switch off and wait','oil-warm-off'],
    ['Read the dipstick','oil-dipstick'],
    ['Top up if low, then close up','oil-top-up']]},
];
// The CR-V's top-up has its own 3-minute recheck, so it keeps a screen (one timer per screen).
screenPlans['crv:fluids']=[coolantCheck,
  {key:'brake-fluid-level',label:'Brake and washer fluid',lines:[
    ['Read the brake fluid level','brake-fluid-level'],
    ['Top up washer fluid','washer-fluid']]},
  {key:'oil-dipstick',label:'Engine oil',lines:[
    ['Warm up, switch off and wait','oil-warm-off'],
    ['Read the dipstick','oil-dipstick']]},
  {key:'oil-top-up',label:'Top up the oil if low',lines:[['Top up if low, then close up','oil-top-up']]},
];
// Short jobs (report). Two recorded observations never share a screen, so lights and the floor mat keep two each.
const airFilter=inspectOnly=>[
  ...inspectOnly?[{key:'remove-element',label:'Remove the engine air filter',lines:['open-airbox','remove-element']},
    {key:'inspect-element',label:'Inspect the filter',lines:['inspect-element']}]
    :[{key:'remove-element',label:'Remove the engine air filter',lines:['open-airbox','remove-element','inspect-element']}],
  {key:'fit-element',label:inspectOnly?'Refit or replace and close':'Fit the new engine air filter',lines:['fit-element','close-airbox']}];
screenPlans['camry:engine-filter']=airFilter(false);
screenPlans['crv:engine-filter']=airFilter(false);
screenPlans['camry:air-check']=airFilter(true);
screenPlans['camry:cabin-filter']=[
  {key:'open-covers',label:'Open the cabin filter cover',lines:['empty-glovebox','open-covers']},
  {key:'remove-case',label:'Remove the cabin filter case',lines:['remove-case','inspect']},
  {key:'fit-new',label:'Fit the new cabin filter',lines:['fit-new','close','airflow']}];
screenPlans['crv:cabin-filter']=[
  {key:'lower-glovebox',label:'Lower the glove box',lines:['empty-glovebox','lower-glovebox']},
  {key:'remove-filter',label:'Remove the old cabin filter',lines:['remove-filter','inspect']},
  {key:'fit-new',label:'Fit the new cabin filter',lines:['fit-new','close','airflow']}];
const hybridIntake=[
  {key:'vacuum-grille',label:'Clear the grille',lines:['power-off','vacuum-grille']},
  {key:'clean-filter',label:'Clean the filter, if still dusty',warn:'remove-cover',lines:['remove-cover','clean-filter']},
  {key:'refit-filter',label:'Refit and check',lines:['refit-filter','warning-check']}];
screenPlans['camry:hv-inspect']=hybridIntake;
screenPlans['camry:hv-clean']=hybridIntake;
// Camry plugs: the power-off warning holds until the engine cover is back on (the last screen).
screenPlans['camry:plugs']=[
  {key:'remove-coils',label:'Open up and remove the coils',job:true,lines:['plugs-check','remove-cover','remove-coils']},
  {key:'remove-plugs',label:'Remove and check the plugs',job:true,lines:['remove-plugs','inspect-plugs']},
  {key:'install-plugs',label:'Install and check',job:true,lines:['install-plugs','refit-coils','run-check']}];
screenPlans['camry:battery-replace']=[
  {key:'disconnect-negative',label:'Disconnect the battery',lines:['open-cover','disconnect-vent','disconnect-negative','disconnect-positive']},
  {key:'swap-battery',label:'Swap the battery',lines:['remove-holddown','swap-battery','fit-holddown']},
  {key:'connect-negative',label:'Reconnect the battery',lines:['connect-positive','connect-negative','connect-vent','close-cover']}];
screenPlans['crv:battery-replace']=[
  {key:'disconnect-negative',label:'Disconnect the battery',lines:['locate','disconnect-negative','disconnect-positive']},
  {key:'swap-battery',label:'Swap the battery',lines:['remove-holddown','swap-battery']},
  {key:'fit-holddown',label:'Secure the new battery',lines:['fit-holddown','clean-terminals']},
  {key:'connect-negative',label:'Reconnect the battery',lines:['connect-positive','connect-negative']}];
screenPlans['crv:plugs']=[
  {key:'remove-coils',label:'Open up and remove the coils',lines:['plugs-check','remove-coils']},
  {key:'remove-plugs',label:'Remove and check the plugs',lines:['remove-plugs','inspect-plugs']},
  {key:'install-plugs',label:'Install and check',lines:['install-plugs','refit-coils','run-check']}];
// 12 V battery: the terminal-spark warning leads the test screens; on the Camry the trunk's high-voltage parts lead the first.
screenPlans['camry:battery']=[
  {key:'inspect',label:'Open and inspect',warn:'open-cover',lines:['open-cover','inspect']},
  {key:'test',label:'Read the label and test',job:true,lines:['label','test']}];
screenPlans['crv:battery']=[
  {key:'inspect',label:'Open and inspect',job:true,lines:['locate','inspect']},
  {key:'label-test',label:'Read the label and test',job:true,lines:['label-test']}];
screenPlans['camry:wipers']=[
  {key:'wet-test',label:'Spray and wipe',lines:['wet-test']},
  {key:'swap-rubber',label:'Change the rubber, if needed',lines:['service-position','swap-rubber','park-retest']}];
screenPlans['crv:wipers']=[
  {key:'wet-test',label:'Spray and wipe',lines:['wet-test']},
  {key:'front-rubber',label:'Change the rubber, if needed',lines:['front-rubber','rear-rubber']}];
screenPlans['camry:reset']=[{key:'reset-menu',label:'Reset the reminder',lines:['reset-menu','confirm']}];
// The Minder record stays first: reading the code before the reset is the one step that can't be redone.
screenPlans['crv:reset']=[{key:'reset-items',label:'Reset the Minder',lines:['record-display','reset-items','confirm']}];
screenPlans['camry:rotate']=rotatePlans('camry');
screenPlans['crv:rotate']=rotatePlans('crv');
screenPlans['crv:oil']=[crvRaise,
  {key:'remove-undercover',label:'Open the under cover',lines:[['Remove the under cover lid','remove-undercover'],['Find the drain bolt','find-drain']]},
  {key:'drain-oil',label:'Drain the oil',lines:[...crvDrainLines,crvRefit]},
  crvRefill('Check the drain bolt for drips'),crvClose];
const viewKey=view=>view.mark?`${view.id}#${view.mark}`:view.id;
const parseView=entry=>{const [id,mark]=entry.split('#');return mark?{id,mark}:{id};};
const joinText=texts=>[...new Set(texts.filter(Boolean))].join(' ');
function buildScreens(taskKey,steps,plans,jobStop=''){
  const byKey=Object.fromEntries(steps.map(step=>[step.key,step]));
  const sub=key=>{assert(byKey[key],`${taskKey}: no sub-step ${key}`);return byKey[key];};
  // A line given as a bare key is that whole sub-step under its own label.
  plans=plans.map(plan=>({...plan,lines:plan.lines.map(line=>typeof line==='string'?[sub(line).label,line]:line)}));
  const placed=new Set(),shownViews=new Set(),owner={};
  for(const plan of plans)for(const [label,,,options] of plan.lines)if(options?.stop){
    assert(!owner[options.stop],`${taskKey}: two lines carry the ${options.stop} warning`);
    owner[options.stop]=`${plan.key}|${label}`;
  }
  const screens=plans.map(plan=>{
    const whole=[],all=[],kit={tools:[],parts:[]},warned=new Set(),warnings=[];
    const lines=plan.lines.map(([label,sources,views],index)=>{
      const parts=(typeof sources==='string'?[sources]:sources).map(source=>typeof source==='string'?{step:sub(source),items:null}:{step:sub(source[0]),items:source[1]});
      for(const {step,items} of parts){all.push(step);if(!items)whole.push(step);placed.add(step.key);}
      assertNumbers(label,JSON.stringify(parts.map(part=>part.step)),`${taskKey} ${plan.key} line "${label}"`);
      const items=parts.flatMap(({step,items})=>{
        const checklist=(step.guide.checklist??[]).map(item=>typeof item==='string'?{label:item}:item);
        if(items){items.forEach(i=>assert(checklist[i],`${taskKey} ${step.key}: no checklist item ${i}`));return items.map(i=>checklist[i]);}
        return checklist.length?checklist:[{label:step.instruction,whole:true}];
      });
      // A line that takes some checklist items uses only the tools and parts those items name.
      const lineKit={tools:[],parts:[]};
      for(const {step,items:picked} of parts){
        const text=picked?JSON.stringify(picked.map(i=>(step.guide.checklist??[])[i]))+(action(step.researchId).tool??''):null;
        lineKit.tools.push(...(text?step.guide.tools.filter(name=>toolCues[name]?.test(text)):step.guide.tools));
        lineKit.parts.push(...(text?step.guide.parts.filter(name=>partCues.some(([which,cue])=>which.test(name)&&cue.test(text))):step.guide.parts));
      }
      kit.tools.push(...lineKit.tools);kit.parts.push(...lineKit.parts);
      const lineViews=views?views.map(parseView):parts.filter(part=>!part.items).flatMap(part=>part.step.guide.views??[]);
      for(const view of lineViews){
        assert(photoViews[view.id]&&(!view.mark||photoViews[view.id].marks.some(row=>row.id===view.mark)),`${taskKey} ${plan.key}: unknown view ${viewKey(view)}`);
        shownViews.add(viewKey(view));
      }
      const line={label};
      // The sub-steps behind this line: Watch step starts their clip from this line's photos.
      line.from=[...new Set(parts.map(part=>part.step.key))];
      for(const {step} of parts)if(step.guide.stop&&!warned.has(step.key)&&(owner[step.key]??`${plan.key}|${label}`)===`${plan.key}|${label}`){
        warned.add(step.key);warnings.push({key:step.key,index,text:step.guide.stop});
      }
      // One action: its method is the detail (its own name would repeat the line's).
      // Never repeat the line's own title under it (owner, 2026-12-14): a lone short checklist action is the title itself,
      // and an item named like the line shows only its method.
      const same=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()===label.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
      if(items.length===1){
        const only=items[0],detail=only.detail??(only.whole?only.label:undefined);
        if(detail&&!same(detail))line.detail=detail;
      }else line.items=items.map(item=>same(item.label)&&item.detail?{label:item.detail}:{label:item.label,...(item.detail&&{detail:item.detail})});
      if(lineViews.length)line.views=[...new Set(lineViews.map(viewKey))];
      // Its own kit, for screens the visit organizer rebuilds from some of these lines (src/domain/visit-plan.ts).
      line.tools=[...new Set(lineKit.tools)];line.parts=[...new Set(lineKit.parts)];
      // Its own photos and figures, so a visit screen built from some lines shows only theirs (owner, 2026-12-14: jack
      // photos on the inverter cap screen). Research figures without a view come with their whole sub-step.
      line.refs=[...new Set([...lineViews.map(view=>photoViews[view.id].ref),
        ...parts.filter(part=>!part.items).flatMap(({step})=>step.guide.refs.filter(ref=>!(step.guide.views??[]).some(view=>photoViews[view.id].ref===ref)))])];
      return {line,views:lineViews,support:parts.map(part=>part.step.support).find(Boolean)};
    });
    for(const key of plan.absorb??[]){const step=sub(key);all.push(step);placed.add(key);}
    if(plan.warn)assert(warnings.some(row=>row.key===plan.warn),`${taskKey} ${plan.key}: no ${plan.warn} warning on this screen`);
    // A warning pinned to its line ({stop:'key'}) stays on that line unless plan.warn names it.
    const free=warnings.filter(row=>!owner[row.key]);
    // plan.job: the job-wide hazard (task stop) is live on this screen, so it takes the slot and every line keeps its own.
    if(plan.job)assert(jobStop,`${taskKey} ${plan.key}: job:true but the task has no stop`);
    const lead=plan.job?{key:'(job)',index:-1,text:jobStop}:warnings.find(row=>row.key===plan.warn)??free.find(row=>row.key===plan.key)??free[0];
    lines.forEach(({line},index)=>{
      const stop=joinText(warnings.filter(row=>row.index===index&&row!==lead).map(row=>row.text));
      if(stop)line.stop=stop;
    });
    const absorbed=(plan.absorb??[]).map(sub);
    const unique=[...new Set(all)];
    const main=sub(plan.key);
    assert(unique.includes(main),`${taskKey}: screen ${plan.key} must use its own sub-step`);
    const views=[];
    for(const {views:list} of lines)for(const view of list)if(!views.some(row=>viewKey(row)===viewKey(view)))views.push(view);
    const viewRefs=[...new Set(views.map(view=>photoViews[view.id].ref))];
    // Research photos without a view come with their whole sub-step.
    const otherRefs=[...whole,...absorbed].flatMap(step=>step.guide.refs.filter(ref=>!(step.guide.views??[]).some(view=>photoViews[view.id].ref===ref)));
    const timers=unique.map(step=>step.guide.timer).filter(Boolean);
    assert(timers.length<=1,`${taskKey} ${plan.key}: more than one timer`);
    const fallbacks=unique.map(step=>step.guide.fallback).filter(Boolean);
    assert(fallbacks.length<=1,`${taskKey} ${plan.key}: more than one fallback`);
    const supports=[...new Set(unique.map(step=>step.support).filter(Boolean))];
    assert(supports.length<=1,`${taskKey} ${plan.key}: raises and lowers on one screen`);
    const measures=unique.flatMap(step=>step.measures);
    assert.equal(new Set(measures.map(row=>row.id)).size,measures.length,`${taskKey} ${plan.key}: duplicate measure`);
    const specs=[];
    for(const spec of unique.flatMap(step=>step.guide.specs))if(!specs.some(row=>row.text===spec.text))specs.push(spec);
    const pick=field=>main.guide[field]??unique.map(step=>step.guide[field]).find(Boolean);
    const guide={researchId:main.researchId,from:unique.map(step=>step.key),refs:[...new Set([...viewRefs,...otherRefs])]};
    if(views.length)guide.views=views;
    guide.specs=specs;
    if(lead)guide.stop=lead.text;
    for(const field of ['normal','trouble']){const text=joinText(unique.map(step=>step.guide[field]));if(text)guide[field]=text;}
    if(pick('photo'))guide.photo=pick('photo');
    if(fallbacks[0])guide.fallback=fallbacks[0];
    // The car's state for each line of a raise or lower screen (on the ground first, then raised; or raised, lowered, then
    // on the ground), so a service with several lift jobs can raise and lower the car once (owner, 2026-12-07).
    if(supports[0]){
      const first=lines.findIndex(row=>row.support===supports[0]);
      lines.forEach((row,index)=>{
        row.line.state=row.support===supports[0]?supports[0]:supports[0]==='raise'?(index<first?'ground':'raised'):(index<first?'raised':'ground');
      });
    }
    // Each number sits on the line that uses it (round 4 frame B3): a sub-step's spec goes on the last line built from it.
    for(const step of unique)for(const spec of step.guide.specs??[]){
      const at=lines.findLastIndex(row=>row.line.from.includes(step.key));
      if(at>=0)lines[at].line.specs=[...new Set([...lines[at].line.specs??[],spec.text])];
    }
    // An absorbed step's figures (the parts list) go with the screen's main line.
    const absorbedRefs=absorbed.flatMap(step=>step.guide.refs.filter(ref=>!(step.guide.views??[]).some(view=>photoViews[view.id].ref===ref)));
    if(absorbedRefs.length){
      const at=Math.max(0,lines.findIndex(row=>row.line.from.includes(plan.key)));
      lines[at].line.refs=[...new Set([...lines[at].line.refs,...absorbedRefs])];
    }
    guide.checklist=lines.map(row=>row.line);
    if(timers[0])guide.timer={...timers[0],from:unique.find(step=>step.guide.timer===timers[0]).key};
    // An absorbed step (the parts list, covered by Prepare) brings its specs and photos, not its kit.
    guide.tools=[...new Set(kit.tools)];
    guide.parts=[...new Set(kit.parts)];
    const step={key:plan.key,researchId:main.researchId,
      supportingResearchIds:[...new Set(unique.flatMap(step=>[step.researchId,...step.supportingResearchIds]).filter(id=>id!==main.researchId))],
      label:plan.label,instruction:joinText(unique.filter(step=>!absorbed.includes(step)).map(step=>step.instruction)),location:main.location,guide,measures};
    const fitment=[...new Set(unique.flatMap(step=>step.fitment===undefined?[]:[step.fitment].flat()))];
    if(fitment.length)step.fitment=fitment.length===1?fitment[0]:fitment;
    if(supports[0])step.support=supports[0];
    const context=unique.map(step=>step.context).find(Boolean);
    if(context)step.context=context;
    return step;
  });
  assert.equal(new Set(screens.map(step=>step.key)).size,screens.length,`${taskKey}: duplicate screen key`);
  for(const step of steps){
    assert(placed.has(step.key),`${taskKey}: sub-step ${step.key} is on no screen`);
    for(const view of step.guide.views??[])assert(shownViews.has(viewKey(view)),`${taskKey}: ${step.key} photo ${viewKey(view)} is on no screen`);
  }
  return screens;
}
for(const [key,plans] of Object.entries(screenPlans)){
  assert(result[key],'Screens for an unknown task '+key);
  result[key].steps=buildScreens(key,result[key].steps,plans,result[key].stop);
}

// Owner (2026-12-14): no safety-glasses reminders, so no "Safety glasses" tool row on Prepare or a step either.
const noReminderTools=value=>Array.isArray(value)?value.filter(item=>item!=='Safety glasses').map(noReminderTools)
  :value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,noReminderTools(item)])):value;
for(const key of Object.keys(result))result[key]=noReminderTools(result[key]);
const guided=JSON.stringify({generatedFrom:'scripts/integrate-guided.mjs',support:Object.fromEntries(Object.entries(support).map(([vehicle,block])=>[vehicle,{
  raise:buildStep(vehicle,[],block.raise),raiseAll:buildStep(vehicle,[],block.raiseAll),lower:buildStep(vehicle,[],block.lower)}])),ownerVideo,tasks:result},null,2)+'\n';
const photos=JSON.stringify(assets,null,2)+'\n';
const targets=[['src/content/guided-research.json',guided],['src/content/guided-photo-assets.json',photos],
  ['src/content/provided-guide-views.json',JSON.stringify(providedViews,null,2)+'\n']];
for(const [path,content] of targets){
  const url=new URL(path,root);
  if(process.argv.includes('--check'))assert.equal(existsSync(url)?readFileSync(url,'utf8'):'',content,`Regenerate ${path} with node scripts/integrate-guided.mjs`);
  else writeFileSync(url,content);
}
