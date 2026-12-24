import { pgTable, customType, text, jsonb, uuid, integer, timestamp, primaryKey, index, unique, numeric, date } from 'drizzle-orm/pg-core';
import type { WheelAction } from '../domain/wheel-demo';
import type { ProductDocumentData } from '../domain/documents';
import type { UsageEvent } from '../domain/usage';
import type { Entry, Photo, ReadingPhoto, Session, ToolPhoto, TaskSnapshot, Vehicle, Work } from '../domain/model';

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

// Migration 006: planning journey and imported history.
export const odometerReadings=pgTable('odometer_readings',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  observedOn:date('observed_on',{mode:'string'}).notNull(), miles:integer().notNull(),
  source:text().$type<'owner'|'session'|'record'|'import'|'backfill'>().notNull(),
  sessionId:uuid('session_id'), note:text().default('').notNull(), supersededBy:uuid('superseded_by'),
  recordedAt:timestamp('recorded_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('odometer_vehicle_date').on(t.vehicleId,t.observedOn,t.miles)]);
// Migration 007: a photo of the dashboard saved with an odometer reading.
export const readingMedia=pgTable('reading_media',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  readingId:uuid('reading_id').references(()=>odometerReadings.id).notNull(),
  data:jsonb().$type<ReadingPhoto>().notNull(), sha256:text().notNull(), size:integer().notNull(),
  createdAt:timestamp('created_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('reading_media_reading').on(t.vehicleId,t.readingId)]);
// Migration 008: the owner's photo of one of their tools, shared by both vehicles.
export const toolMedia=pgTable('tool_media',{
  id:uuid().primaryKey(), tool:text().notNull(), data:jsonb().$type<ToolPhoto>().notNull(), sha256:text().notNull(), size:integer().notNull(),
  createdAt:timestamp('created_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('tool_media_tool').on(t.tool)]);
// Migration 009: documentation for catalog products; the cached PDF is media <id>.pdf.
export const productDocuments=pgTable('product_documents',{
  id:uuid().primaryKey(), productKey:text('product_key').notNull(), data:jsonb().$type<ProductDocumentData>().notNull(),
  revision:integer().default(0).notNull(), sha256:text(), size:integer(),
  createdAt:timestamp('created_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('product_documents_product').on(t.productKey)]);
export const minderObservations=pgTable('minder_observations',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  observedOn:date('observed_on',{mode:'string'}).notNull(), miles:integer(),
  rawCode:text('raw_code').default('').notNull(), mainCode:text('main_code').$type<'A'|'B'>(),
  subCodes:text('sub_codes').array().default([]).notNull(), oilLifePct:integer('oil_life_pct'),
  sessionId:uuid('session_id'),
  recordedAt:timestamp('recorded_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('minder_vehicle_date').on(t.vehicleId,t.observedOn,t.recordedAt)]);
export const deferrals=pgTable('deferrals',{
  id:uuid().primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  taskId:text('task_id').notNull(), requirementKey:text('requirement_key'), reason:text().notNull(),
  deferredOn:date('deferred_on',{mode:'string'}).notNull(), miles:integer(), untilDate:date('until_date',{mode:'string'}), untilMiles:integer('until_miles'),
  sessionId:uuid('session_id'), status:text().$type<'open'|'resolved'|'withdrawn'>().default('open').notNull(),
  resolvedSessionId:uuid('resolved_session_id'), resolvedOn:date('resolved_on',{mode:'string'}),
  revision:integer().default(0).notNull(),
  createdAt:timestamp('created_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
});
export const historyImports=pgTable('history_imports',{
  importKey:text('import_key').primaryKey(), vehicleId:text('vehicle_id').references(()=>vehicles.id).notNull(),
  sourceId:text('source_id').notNull(), kind:text().$type<'service'|'administrative'>().notNull(),
  eventDate:date('event_date',{mode:'string'}).notNull(), miles:integer(), provider:text().notNull(),
  descriptions:jsonb().$type<string[]>().notNull(), sessionId:uuid('session_id'), sourceHash:text('source_hash').notNull(),
  importedAt:timestamp('imported_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[index('history_imports_vehicle').on(t.vehicleId,t.eventDate)]);
// Migration 011: how the owner uses the app. A run is one opening of the app; seq orders its events.
export const usageEvents=pgTable('usage_events',{
  run:uuid().notNull(), seq:integer().notNull(), at:timestamp({withTimezone:true,mode:'string'}).notNull(),
  kind:text().$type<UsageEvent['kind']>().notNull(), label:text().default('').notNull(), data:jsonb().$type<UsageEvent['data']>().default({}).notNull(),
  receivedAt:timestamp('received_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[primaryKey({columns:[t.run,t.seq]}),index('usage_events_at').on(t.at)]);
const bytea=customType<{data:Buffer}>({dataType:()=>'bytea'});
// Migration 012: gzipped rrweb events of a run, in parts.
export const usageReplays=pgTable('usage_replays',{
  run:uuid().notNull(), part:integer().notNull(), fromAt:timestamp('from_at',{withTimezone:true,mode:'string'}).notNull(), toAt:timestamp('to_at',{withTimezone:true,mode:'string'}).notNull(),
  data:bytea().notNull(), receivedAt:timestamp('received_at',{withTimezone:true,mode:'string'}).defaultNow().notNull(),
},t=>[primaryKey({columns:[t.run,t.part]})]);
