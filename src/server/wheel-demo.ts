import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { applyWheelAction, wheelAction, wheelProgress, type WheelAction } from '../domain/wheel-demo';
import type { VehicleId } from '../domain/model';
import { db } from './db';
import { wheelDemos } from './schema';
import { RequestError } from './store';

export const wheelDemoEnabled=()=>process.env.NODE_ENV==='development'&&process.env.GARAGE_WHEEL_DEMO==='1';
export const demoCommand=z.object({
  revision:z.number().int().nonnegative(),
  action:z.union([wheelAction,z.object({type:z.literal('restart')})]),
});

export async function getWheelDemo(vehicleId:VehicleId){
  const [saved]=await db().select().from(wheelDemos).where(eq(wheelDemos.vehicleId,vehicleId));
  return saved??null;
}

export async function startWheelDemo(vehicleId:VehicleId){
  await db().insert(wheelDemos).values({vehicleId,actions:[]}).onConflictDoNothing();
  return getWheelDemo(vehicleId);
}

export async function saveWheelDemo(vehicleId:VehicleId,{revision,action}:z.infer<typeof demoCommand>){
  return db().transaction(async tx=>{
    const [saved]=await tx.select().from(wheelDemos).where(eq(wheelDemos.vehicleId,vehicleId)).for('update');
    if(!saved||saved.revision!==revision)throw new RequestError('The demo changed in another tab. Reload its saved progress.',409);
    let actions:WheelAction[];
    try{
      if(action.type==='restart'){
        if(wheelProgress(vehicleId,saved.actions).phase!=='complete')throw new Error('Finish this practice session before starting another.');
        actions=[];
      }else actions=applyWheelAction(vehicleId,saved.actions,action);
    }catch(error){throw new RequestError(error instanceof Error?error.message:'This action is unavailable.');}
    const [updated]=await tx.update(wheelDemos).set({actions,revision:revision+1,updatedAt:new Date().toISOString()})
      .where(eq(wheelDemos.vehicleId,vehicleId)).returning();
    return updated;
  });
}
