export const sources = {
  CCN: {publisher:'The Car Care Nut',title:'Toyota brake fluid replacement video',url:'https://www.youtube.com/watch?v=jpiXOBRkZs4',sections:'2013 Corolla demonstration, hybrid precautions at 11:04'},
  SG: {publisher:'Spencer’s Garage',title:'CR-V brake fluid replacement video',url:'https://www.youtube.com/watch?v=qwxg1R-ndww',sections:'2017 CR-V demonstration'},
  H: {publisher:'American Honda', title:'2021 CR-V Owner’s Manual / US gasoline', url:'https://cdn.dealereprocess.org/cdn/servicemanuals/honda/2021-crv.pdf', sections:'Maintenance pp. 567–624, Maintenance Minder pp. 570–574, Specifications pp. 650–653'},
  T: {publisher:'Toyota Motor Sales, U.S.A.', title:'2021 Camry Hybrid Warranty & Maintenance Guide', url:'https://www.carmanualsonline.info/toyota-camry-hybrid-2021-warranties-maintenance-guides-in-english-2/', sections:'Maintenance log pp. 40–55 and explanations pp. 56–59'},
  O: {publisher:'Toyota Motor Sales, U.S.A.',title:'2021 Camry Hybrid Owner’s Manual / US',url:'https://www.carmanualsonline.info/toyota-camry-hybrid-2021-owners-manual-in-english/',sections:'Hybrid system, Maintenance and care, Specifications'},
  F: {publisher:'Toyota via Mitchell',title:'2021 Camry HV oil/filter replacement / Oct 2020–Aug 2021 build',url:'https://estimate.mymitchell.com/t3Portal/document/rm/RM33B0U/xhtml/RM100000001T90K.html',sections:'Replacement, standard capacity, oil grade and final checks'},
  L: {publisher:'Toyota via Mitchell',title:'Camry HV factory lifting and support locations',url:'https://estimate.mymitchell.com/t3Portal/document/rm/RM33B0U/xhtml/RM1000000015150.html',sections:'Vehicle lift and support locations; confirm build applicability'},
  HT: {publisher:'American Honda',title:'Honda Service Information',url:'https://techinfo.honda.com/',sections:'Vehicle- and build-specific repair procedures; subscription may be required'},
  HC: {publisher:'American Honda',title:'2021 CR-V AWD complete coolant replacement (factory procedure)',
    url:'https://lemon-manuals.org.ua/Honda/2021/CR-V%20EX%2C%20AWD/Repair%20and%20Diagnosis%20%28Single%20Page%29/Engine%20Mechanical/Cooling%20System%20%28Mechanical%29/Engine%20Cooling%20System%20-%20Testing%20%26%20Troubleshooting%20%28Except%20Hybrid%29/Replacement/Coolant%20Replacement%20%281.5%20L%20Engine%29/Replacement/',
    sections:'Complete 1.5 L replacement, including the radiator, block and expansion tank'},
  TT: {publisher:'Toyota',title:'Toyota Technical Information System',url:'https://techinfo.toyota.com/',sections:'Vehicle- and build-specific repair procedures; subscription may be required'},
  D: {publisher:'Honda service information via LEMON Manuals',title:'2021 CR-V Touring AWD / rear differential fluid replacement',url:'https://lemon-manuals.la/Honda/2021/CR-V%20Touring%2C%20AWD/Repair%20and%20Diagnosis%20%28Single%20Page%29/Drivelines%20%26%20Axles/Differentials%20%26%20Drive%20Axles/Differential%20-%20Testing%20%26%20Troubleshooting%20%28Except%20Hybrid%29/Inspection%20Replacement/Rear%20Differential%20Fluid%20Inspection%20and%20Replacement%20%28AWD%29/Replacement/',sections:'Cross-check only until fitment and procedure are confirmed'},
} as const;
export type SourceId = keyof typeof sources;
export const accessedOn = '2026-11-30';
export const contentVersion = '2026.12.04-6';
