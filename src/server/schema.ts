import { pgTable, text, jsonb, uuid, integer, timestamp, primaryKey, index, unique, numeric } from 'drizzle-orm/pg-core';
import type { WheelAction } from '../domain/wheel-demo';
import type { Entry, Photo, Session, TaskSnapshot, Vehicle, Work } from '../domain/model';

export const vehicles=pgTable('vehicles',{
  id:text().primaryKey(), data:jsonb().$type<Vehicle>().notNull(),
});
export const settings=pgTable('garage_setup_revisions',{
  scope:text().notNull(),revision:integer().notNull(),data:jsonb().notNull(),savedAt:timestamp('saved_at',{withTimezone:true}).defaultNow().notNull(),
},t=>[primaryKey({columns:[t.scope,t.revision]})]);
export const sessions=pgTable('service_sessions',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  revision:integer().default(0).notNull(), status:text().$type<Session['status']>().default('draft').notNull(),
  version:text().notNull(), tasks:jsonb().$type<TaskSnapshot[]>().notNull(), work:jsonb().$type<Work>().notNull(),
  updatedAt:timestamp('updated_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('service_vehicle_updated').on(t.vehicleId,t.updatedAt),unique('service_vehicle_identity').on(t.vehicleId,t.id)]);
export const sessionAudit=pgTable('session_audit',{
  id:uuid().references(()=>sessions.id).notNull(), revision:integer().notNull(), data:jsonb().$type<Session>().notNull(),
},t=>[primaryKey({columns:[t.id,t.revision]})]);
export const media=pgTable('media',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(), sessionId:uuid('session_id').references(()=>sessions.id).notNull(),
  task:text().notNull(), step:text().notNull(), position:text().notNull(), instance:text().notNull(),
  data:jsonb().$type<Photo>().notNull(), sha256:text().notNull(), size:integer().notNull(),
},t=>[index('media_lookup').on(t.vehicleId,t.task,t.step,t.position),index('media_session').on(t.sessionId),index('media_vehicle_instance').on(t.vehicleId,t.instance)]);
export const entries=pgTable('entries',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(), kind:text().$type<Entry['kind']>().notNull(),
  revision:integer().default(0).notNull(), data:jsonb().$type<Entry>().notNull(),
},t=>[index('entries_vehicle_kind').on(t.vehicleId,t.kind)]);
export const reports=pgTable('reports',{
  id:uuid().primaryKey(), sessionId:uuid('session_id').references(()=>sessions.id).notNull(),
  revision:integer().notNull(), createdAt:timestamp('created_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
  options:jsonb().$type<{photos:boolean,costs:boolean,detailed:boolean}>().notNull(), data:jsonb().$type<{session:Session,vehicle:Vehicle,photos:Photo[]}>().notNull(),
},t=>[unique('report_revision').on(t.sessionId,t.revision)]);
export const stockMovements=pgTable('stock_movements',{
  id:uuid().primaryKey(),vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  inventoryId:uuid('inventory_id').notNull(),amount:numeric().notNull(),
  createdAt:timestamp('created_at',{withTimezone:true}).defaultNow().notNull(),
},t=>[index('stock_movements_inventory').on(t.vehicleId,t.inventoryId,t.createdAt)]);

export const wheelDemos=pgTable('wheel_rotation_demo',{
  vehicleId:text('vehicle_id').primaryKey().references(()=>vehicles.id),
  revision:integer().default(0).notNull(),
  actions:jsonb().$type<WheelAction[]>().notNull(),
  updatedAt:timestamp('updated_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
});
