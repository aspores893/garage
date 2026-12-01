import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { normalizeImage,readLimited } from '../src/server/media';
import { renderReport } from '../src/server/report';
import { reportRows } from '../src/server/report-rows';
import { sample } from './sample';

test('JPEG auto-orients, outputs three WebPs, and strips input metadata',async()=>{
  const jpeg=await sharp({create:{width:1050,height:525,channels:3,background:'#146349'}}).jpeg().withMetadata({orientation:6}).toBuffer();
  const converted=await normalizeImage(jpeg);
  assert.equal(converted.width,525);
  assert.equal(converted.height,1050);
  for(const part of [converted.full,converted.medium,converted.thumb]){
    const meta=await sharp(part).metadata();
    assert.equal(meta.format,'webp');
    assert.equal(meta.exif,undefined);
  }
  assert.equal((await sharp(converted.thumb).metadata()).height,480);
  await assert.rejects(normalizeImage(Buffer.from('<svg></svg>')),/JPEG/);
  await assert.rejects(normalizeImage(Buffer.from([0xff,0xd8,0,0,0])));
  await assert.rejects(readLimited(new Request('http://localhost',{method:'POST',body:'123456'}),5),/exceeds/);
});
test('Letter PDF has multiple pages for long text and remains syntactically readable',async()=>{
  const {session,vehicle}=sample();
  assert.ok(reportRows(session).some(row=>row.result.status==='gray'));
  session.work.notes='A multi-page maintenance note describing recorded observations. '.repeat(180);
  const bytes=await renderReport({session,vehicle,id:'sample',revision:1,photos:[],costs:true,detailed:true,sample:true});
  const pdf=await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount()>1);
  assert.deepEqual(pdf.getPage(0).getSize(),{width:612,height:792});
});
