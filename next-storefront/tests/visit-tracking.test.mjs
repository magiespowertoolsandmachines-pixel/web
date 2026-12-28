import test from 'node:test';import assert from 'node:assert/strict';
import {trafficSource,systemOf,browserOf} from '../lib/traffic-source.mjs';import {cleanEvent,isBot} from '../lib/visit-tracking.mjs';import {countyOf,visitorCounty} from '../lib/kenya-county.mjs';import {COUNTIES} from '../lib/kenya-counties-data.mjs';
const site='https://www.magiespowertoolsandmachines.co.ke/';const src=(q,referrer='',userAgent='')=>trafficSource({url:site+q,referrer,userAgent}).source;
test('names each source',()=>{
  assert.equal(src('?gclid=a'),'Google Ads');assert.equal(src('?ttclid=a'),'TikTok Ads');assert.equal(src('?utm_source=facebook&utm_medium=paid&fbclid=x'),'Facebook Ads');assert.equal(src('?utm_source=tiktok&utm_medium=paid'),'TikTok Ads');
  assert.equal(src('?fbclid=x','https://l.facebook.com/'),'Facebook');assert.equal(src('','https://www.google.com/'),'Google search');assert.equal(src('','https://www.google.co.ke/'),'Google search');assert.equal(src('?srsltid=a','https://www.google.com/'),'Google Shopping (free)');
  assert.equal(src('','https://t.co/x'),'X (Twitter)');assert.equal(src('','https://l.instagram.com/'),'Instagram');assert.equal(src('','https://www.jiji.co.ke/'),'jiji.co.ke');assert.equal(src(''),'Direct or unknown');assert.equal(src('',site+'shop/'),'Direct or unknown');
  assert.equal(trafficSource({url:site+'?gclid=a&gad_campaignid=23412345678'}).campaign,'Google campaign 23412345678');
});
test('reads phone and app',()=>{
  const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',android='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36';
  assert.deepEqual([systemOf(iphone),browserOf(iphone),systemOf(android),browserOf(android)],['iPhone','Safari','Android','Chrome']);assert.equal(browserOf(android+' [FB_IAB/FB4A;FBAV/480]'),'Inside Facebook');assert.equal(systemOf('Mozilla/5.0 (Windows NT 10.0)'),'Windows');
});
test('finds a county without keeping the address',()=>{
  assert.equal(COUNTIES.length,47);assert.equal(countyOf('41.90.0.1'),'Nairobi');assert.equal(countyOf('2.17.161.5'),'Mombasa');assert.equal(countyOf('::ffff:41.90.0.1'),'Nairobi');
  for(const bad of ['','8.8.8.8','127.0.0.1','::1','999.1.1.1','abc','2001:4860:4860::8888'])assert.equal(countyOf(bad),'');
  assert.equal(visitorCounty(new Headers({'cf-ipcountry':'UG','cf-connecting-ip':'41.90.0.1'})),'Outside Kenya');assert.equal(visitorCounty(new Headers({'cf-ipcountry':'KE','cf-connecting-ip':'41.90.0.1'})),'Nairobi');
});
test('cleans events and drops personal details',()=>{
  const id='11111111-1111-4111-8111-111111111111',base={sid:id,vid:id,kind:'whatsapp',path:'/product/a/?x=1',landing:'/',county:'Fake',system:'Fake'};
  const e=cleanEvent({...base,label:'call me 0712 345 678 a@b.co',campaign:'Google campaign 23412345678'},{userAgent:'Android',county:'Kisumu'});
  assert.equal(e.label,'call me');assert.equal(e.path,'/product/a/');assert.equal(e.county,'Kisumu');assert.equal(e.system,'Android');assert.equal(e.campaign,'Google campaign 23412345678');assert.ok(!('ip' in e));
  assert.equal(cleanEvent({...base,path:'/admin/x'}),null);assert.equal(cleanEvent({...base,sid:'x'}),null);assert.equal(cleanEvent({...base,kind:'x'}),null);assert.ok(isBot('Googlebot/2.1'));assert.ok(!isBot('Mozilla/5.0 (iPhone)'));
});
