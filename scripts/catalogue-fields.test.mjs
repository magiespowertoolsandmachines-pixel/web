import test from 'node:test';import assert from 'node:assert/strict';import {readGallery,validGallery,packSpecs,recordStatus} from '../src/lib/catalogue-fields.mjs';
test('gallery only accepts approved URL format and max 20 entries',()=>{assert.equal(validGallery(['https://example.com/photo.webp']),true);assert.equal(validGallery(['javascript:alert(1)']),false);assert.equal(validGallery(Array(21).fill('https://example.com/a')),false);assert.deepEqual(readGallery([null,' https://example.com/a ']),['https://example.com/a'])});
test('attributes omit blank entries',()=>assert.deepEqual(packSpecs([[' Color ',' Teal '],['','x']]),{Color:'Teal'}));
test('demo status overrides publication flag',()=>assert.equal(recordStatus({sku:'DEMO-CAT-001',published:true}),'Demo'));
