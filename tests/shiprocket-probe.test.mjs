import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probeShiprocketConnection} from '../shiprocket-probe.mjs';
const env={SHIPROCKET_PROBE_ENABLED:'true',SHIPROCKET_EMAIL:'test@example.com',SHIPROCKET_PASSWORD:'test-secret',SHIPROCKET_PICKUP:'Home'};
test('probe does not connect unless explicitly enabled and non-staging',async()=>{
  const deny=()=>{throw Error('unexpected request')};
  assert.deepEqual(await probeShiprocketConnection({...env,STAGING_MODE:'true'},deny),{status:'skipped'});
  assert.deepEqual(await probeShiprocketConnection({...env,SHIPROCKET_PROBE_ENABLED:'false'},deny),{status:'skipped'});
  assert.deepEqual(await probeShiprocketConnection({...env,SHIPROCKET_PASSWORD:''},deny),{status:'missing-configuration'});
});
test('probe only authenticates and queries courier availability, returning safe counters',async()=>{
  const calls=[];
  const result=await probeShiprocketConnection(env,async(url,opts)=>{
    calls.push([url,opts]);
    return calls.length===1?{ok:true,json:async()=>({token:'test-token'})}:{ok:true,json:async()=>({data:{available_courier_companies:[{name:'A'},{name:'B'}]}})};
  });
  assert.equal(calls.length,2);
  assert.equal(calls[0][0],'https://apiv2.shiprocket.in/v1/external/auth/login');
  assert.equal(calls[0][1].method,'POST');
  assert.match(calls[1][0],/courier\/serviceability\/\?pickup_postcode=603103&delivery_postcode=600002/);
  assert.equal(calls[1][1].headers.Authorization,'Bearer test-token');
  assert.deepEqual(result,{status:'passed',authentication:'passed',couriers:2});
});
test('provider errors do not expose tokens or credentials',async()=>{
  assert.deepEqual(await probeShiprocketConnection(env,async()=>{throw Error('test-secret')}),{status:'failed',stage:'authentication'});
  assert.deepEqual(await probeShiprocketConnection(env,async()=>({ok:false,status:401})),{status:'failed',stage:'authentication',httpStatus:401});
});
