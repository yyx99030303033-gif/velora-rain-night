import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT_PAINT,validatePaint,createPaintSession} from '../src/miami/hi3d-paint-state.js';
test('invalid saved paint never becomes an active configuration',()=>{
 for(const v of [null,{}, {...DEFAULT_PAINT,version:9},{...DEFAULT_PAINT,color:'url(x)'},{...DEFAULT_PAINT,roughness:NaN},{...DEFAULT_PAINT,clearcoat:2},{...DEFAULT_PAINT,iridescence:-.1}])assert.equal(validatePaint(v),null);
 assert.deepEqual(createPaintSession({}).committed,DEFAULT_PAINT);
});
test('cancel restores committed colour and finish after multiple previews',()=>{
 const s=createPaintSession();s.begin();s.preview({...DEFAULT_PAINT,preset:'lavender',color:'#b4a0e6'});s.preview({...s.draft,roughness:.44,clearcoat:.3});assert.deepEqual(s.cancel(),DEFAULT_PAINT);assert.deepEqual(s.committed,DEFAULT_PAINT);
});
test('commit survives another begin/cancel cycle without mutation through returned objects',()=>{
 const s=createPaintSession();const p={...DEFAULT_PAINT,preset:'pearl',color:'#e0e3e8'};s.preview(p);s.commit();const d=s.begin();d.color='#000000';assert.equal(s.draft.color,p.color);s.preview({...p,preset:'custom',color:'#aabbcc'});assert.deepEqual(s.cancel(),p);
});
test('validation strips unrelated storage properties and normalizes colour',()=>{
 const v=validatePaint({...DEFAULT_PAINT,color:'#ABCDEF',unrelated:'ignored'});assert.equal(v.color,'#abcdef');assert.equal('unrelated'in v,false);
});
