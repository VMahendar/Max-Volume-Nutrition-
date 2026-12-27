// Opt-in provider diagnostic. Never creates or books an order or logs credentials.
export async function probeShiprocketConnection(env=process.env, fetcher=fetch) {
  if (env.STAGING_MODE==='true' || env.SHIPROCKET_PROBE_ENABLED!=='true') return {status:'skipped'};
  if (!env.SHIPROCKET_EMAIL || !env.SHIPROCKET_PASSWORD || !env.SHIPROCKET_PICKUP) return {status:'missing-configuration'};
  let stage='authentication';
  try {
    const base='https://apiv2.shiprocket.in/v1/external/';
    const auth=await fetcher(base+'auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:env.SHIPROCKET_EMAIL,password:env.SHIPROCKET_PASSWORD}),signal:AbortSignal.timeout(15000),redirect:'error'});
    if(!auth.ok) return {status:'failed',stage,httpStatus:auth.status};
    const {token}=await auth.json();
    if(typeof token!=='string'||!token) return {status:'failed',stage};
    stage='serviceability';
    const query=new URLSearchParams({pickup_postcode:'603103',delivery_postcode:'600002',weight:'1',cod:'0'});
    const result=await fetcher(base+'courier/serviceability/?'+query,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000),redirect:'error'});
    if(!result.ok) return {status:'failed',stage,httpStatus:result.status};
    const response=await result.json();
    const couriers=response?.data?.available_courier_companies;
    if(!Array.isArray(couriers)) return {status:'failed',stage};
    return {status:couriers.length?'passed':'no-couriers',authentication:'passed',couriers:couriers.length};
  } catch { return {status:'failed',stage}; }
}
