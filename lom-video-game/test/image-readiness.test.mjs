import {test} from 'node:test';
import assert from 'node:assert/strict';
import {imageReady,artFallback} from '../public/image-readiness.js';
const image=(decode)=>Object.assign(new EventTarget(),{decode,naturalWidth:500,dataset:{}});
test('readiness waits for the displayed node decode and is bounded for stalled art',async()=>{
  let finish;
  const node=image(()=>new Promise(resolve=>finish=resolve));
  let ready=false;
  const wait=imageReady(node).then(ok=>{ready=ok;});
  await Promise.resolve();assert.equal(ready,false);assert.equal(node.loading,'eager');assert.equal(node.fetchPriority,'high');
  finish();await wait;assert.equal(ready,true);
  assert.equal(await imageReady(image(()=>new Promise(()=>{})),{timeout:5}),false);
  assert.equal(await imageReady(image(()=>Promise.reject(Error('decode')))),false);
});
test('navigation can cancel a pending decode without waiting for its timeout',async()=>{
  const controller=new AbortController();
  const wait=imageReady(image(()=>new Promise(()=>{})),{signal:controller.signal});
  controller.abort();assert.equal(await wait,false);
  assert.equal(await imageReady(image(()=>{throw Error('must not decode');}),{signal:controller.signal}),false);
});
test('a bounded failure has a readable named face without trusting card text as SVG markup',()=>{
  const node=image();artFallback(node,'Blade <script> & "Light"');
  const svg=decodeURIComponent(node.src.split(',')[1]);
  assert.ok(node.alt.includes('Blade <script> & "Light"'));assert.ok(node.alt.endsWith('art unavailable'));
  assert.ok(svg.includes('Art unavailable'));assert.ok(svg.includes('&lt;script&gt;'));assert.ok(!svg.includes('<script>'));
  assert.equal(node.dataset.artFallback,'');
});
