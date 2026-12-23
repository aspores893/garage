import type { VehicleId } from '../domain/model';

// The car from above, front at the top, on a 100 × 200 field. One drawing for the wheel strip, the wheel map and the
// service report (owner, 2026-12-23: "can we have a better car svg … wherever we have this").

export type CarPart='body'|'glass'|'lamp'|'line';
export const carField={width:100,height:200} as const;
const mirrorX=(d:string)=>d.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_all,x:string,y:string)=>`${Math.round((100-Number(x))*10)/10} ${y}`);
const both=(part:CarPart,d:string)=>[{part,d},{part,d:mirrorX(d)}];

export const carShapes:Record<VehicleId,readonly {part:CarPart;d:string}[]>={
  // A sedan: tapered nose, long sloping glass front and back, a boot lid.
  camry:[
    ...both('body','M14 69 L6 72 C3 73 3 80 7 80 L14 78'),
    {part:'body',d:'M50 3 C64 3 75 6 80 14 C84 21 86 32 86 46 L86 150 C86 168 85 180 81 188 C77 195 64 197 50 197 C36 197 23 195 19 188 C15 180 14 168 14 150 L14 46 C14 32 16 21 20 14 C25 6 36 3 50 3 Z'},
    {part:'glass',d:'M21 72 C34 61 66 61 79 72 L72 93 C60 88 40 88 28 93 Z'},
    {part:'glass',d:'M29 137 C41 141 59 141 71 137 L77 161 C62 168 38 168 23 161 Z'},
    ...both('glass','M19 79 L25 97 L25 135 L19 154 C18 130 18 104 19 79 Z'),
    ...both('lamp','M19 22 C22 14 28 10 36 8 L33 14 C27 16 23 20 19 28 Z'),
    ...both('lamp','M18 178 C20 186 26 191 35 192 L34 188 C27 187 22 183 19 174 Z'),
    ...both('line','M27 62 C29 44 32 28 37 13'),
    {part:'line',d:'M24 172 C36 178 64 178 76 172'},
  ],
  // An SUV: squarer nose and tail, the roof runs back to a short upright tailgate window, roof rails.
  crv:[
    ...both('body','M12.5 66 L4 69 C1 70 1 78 5 78 L12.5 76'),
    {part:'body',d:'M50 4 C66 4 77 5 82 11 C86 17 88 28 88 42 L88 160 C88 176 87 186 84 191 C80 196 66 197 50 197 C34 197 20 196 16 191 C13 186 12 176 12 160 L12 42 C12 28 14 17 18 11 C23 5 34 4 50 4 Z'},
    {part:'glass',d:'M19 67 C33 57 67 57 81 67 L75 86 C61 81 39 81 25 86 Z'},
    {part:'glass',d:'M25 168 C39 172 61 172 75 168 L79 182 C64 187 36 187 21 182 Z'},
    ...both('glass','M17 74 L22 91 L22 163 L17 174 C16 142 16 106 17 74 Z'),
    ...both('lamp','M17 21 C19 14 25 9 35 8 L33 13 C26 14 21 18 17 27 Z'),
    ...both('lamp','M15 176 C15 186 18 192 28 193 L27 189 C21 188 18 184 18 176 Z'),
    ...both('line','M25 57 C27 40 30 26 34 13'),
    ...both('line','M30 92 L30 162'),
  ],
};
/** Wheels stand slightly proud of the body, so each can carry its corner's color. */
export const carWheel={width:13,height:32,left:7,right:80,front:32,rear:141} as const;
