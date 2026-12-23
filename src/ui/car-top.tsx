import { carShapes,carWheel,type CarPart } from '../content/car-top';
import type { VehicleId } from '../domain/model';
import { corners,type Corner } from '../domain/rotation';

const look:Record<CarPart,{fill:number;stroke:number}>={body:{fill:.14,stroke:.9},glass:{fill:.42,stroke:0},lamp:{fill:.75,stroke:0},line:{fill:0,stroke:.4}};
/** The car's drawing for an SVG with its own field; `wheels` gives a corner its color, the rest stay grey. */
export function CarTop({vehicle,wheels={}}:{vehicle:VehicleId;wheels?:Partial<Record<Corner,string>>}){
  return <g>
    {carShapes[vehicle].map(({part,d})=>{const {fill,stroke}=look[part];return <path key={d} d={d} fill={fill?'currentColor':'none'} fillOpacity={fill}
      stroke={stroke?'currentColor':'none'} strokeOpacity={stroke} strokeWidth={part==='body'?2.2:1.6} strokeLinecap="round" strokeLinejoin="round"/>;})}
    {corners.map(corner=><rect key={corner} x={corner.startsWith('L')?carWheel.left:carWheel.right} y={corner.endsWith('F')?carWheel.front:carWheel.rear}
      width={carWheel.width} height={carWheel.height} rx="4.5" fill={wheels[corner]??'#6d747d'} stroke="var(--mui-palette-background-default)" strokeWidth="2"/>)}
  </g>;
}
