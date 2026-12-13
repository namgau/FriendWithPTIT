import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeLatest,prependPage,imageUrl,escapeHtml} from './core.js';
import {matchPhotoState,profilePhotoState,DISCOVER_PHOTO,PROFILE_PHOTO} from './core.js';
import {readFileSync} from 'node:fs';
const rows=(...ids)=>ids.map(id=>({id,text:id}));
test('latest polling keeps loaded history and server tie ordering',()=>{
  const result=mergeLatest(rows('old','c','b','a'),rows('b','a','new'));
  assert.deepEqual(result.items.map(r=>r.id),['old','c','b','a','new']);
  assert.equal(result.disjoint,false);
});
test('disjoint refresh resets history rather than leaving an unseen gap',()=>{
  const result=mergeLatest(rows('old1','old2'),rows('new1','new2'));
  assert.deepEqual(result.items,rows('new1','new2'));assert.equal(result.disjoint,true);
});
test('overlapping pagination deduplicates without sorting coarse timestamps',()=>{
  assert.deepEqual(prependPage(rows('z','a'),rows('a','q')).map(r=>r.id),['z','a','q']);
});
test('user markup is escaped and executable/insecure image URLs are rejected',()=>{
  assert.equal(escapeHtml('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  for(const value of ['javascript:alert(1)','data:image/svg+xml,test','http://unsafe.test/p.png'])assert.equal(imageUrl(value),'');
  assert.equal(imageUrl('/profiles/photos/x.webp'),'/profiles/photos/x.webp');
  assert.equal(imageUrl('https://example.com/x.png'),'https://example.com/x.png');
});
const blurFixtures=JSON.parse(readFileSync(new URL('../tests/fixtures/m2_blur_cases.json',import.meta.url),'utf8'));
for(const fixture of blurFixtures)test(`photo blur matches shared Android/Python case: ${fixture.name}`,()=>{
  const effective=2*Math.min(fixture.viewer,fixture.partner);
  const serverEligible=fixture.opt_in&&effective>=30;
  const state=matchPhotoState({effectiveMessageCount:effective,revealEligible:serverEligible,anonymous:false});
  assert.equal(state.blurLevel,fixture.blur);
  assert.equal(state.revealed,serverEligible);
});
test('score, total count and client consent flags do not grant reveal without server eligibility',()=>{
  assert.deepEqual(matchPhotoState({compatibilityScore:100,messageCount:100,effectiveMessageCount:30,revealOptInMe:true,revealOptInThem:true,revealEligible:false}),{blurLevel:0.15,revealed:false});
  assert.equal(matchPhotoState({revealEligible:true,anonymous:true,effectiveMessageCount:30}).revealed,false);
  assert.equal(matchPhotoState({revealEligible:true,other:{anonymous:true},effectiveMessageCount:30}).revealed,false);
});
test('withdrawal masks photos again, missing progress stays conservatively blurred',()=>{
  const match={revealEligible:true,effectiveMessageCount:30,anonymous:false};
  assert.equal(matchPhotoState(match).blurLevel,0);
  assert.equal(matchPhotoState({...match,revealEligible:false}).blurLevel,0.15);
  for(const value of [undefined,NaN,Infinity,-5])assert.equal(matchPhotoState({effectiveMessageCount:value}).blurLevel,0.95);
  assert.equal(DISCOVER_PHOTO.blurLevel,0.45);
  assert.equal(PROFILE_PHOTO.blurLevel,0.86);
});
test('an already revealed profile stays clear across preview and detail contexts',()=>{
  const profile={id:'profile2',userId:'user2'};
  const matches=[{id:'match1',other:profile,effectiveMessageCount:30,revealEligible:true,anonymous:false}];
  for(const fallback of [DISCOVER_PHOTO,PROFILE_PHOTO])assert.deepEqual(profilePhotoState(profile,matches,fallback),{blurLevel:0,revealed:true});
  assert.deepEqual(profilePhotoState(profile,[{...matches[0],revealEligible:false}],PROFILE_PHOTO),{blurLevel:0.15,revealed:false});
});
test('unrelated or masked match cannot unlock a discover/profile image',()=>{
  const profile={id:'profile2',userId:'user2'};
  const match={other:{id:'profile3',userId:'user3'},effectiveMessageCount:30,revealEligible:true};
  assert.deepEqual(profilePhotoState(profile,[match],DISCOVER_PHOTO),DISCOVER_PHOTO);
  assert.deepEqual(profilePhotoState(profile,[{...match,other:profile,anonymous:true}],PROFILE_PHOTO),PROFILE_PHOTO);
});
