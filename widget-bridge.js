'use strict';
(() => {
 const api='https://wendy-life-tracker-api.wendyampadu.workers.dev';
 const routes=new Set(['POST /devices/redeem','GET /life-tracker','PUT /life-tracker','POST /logout']);
 // This page is a genuine HTTPS client of the existing approved web origin.
 // Credentials and response data are only held in this page's memory, never in URLs or web storage.
 let payload='', result=null;
 window.bridgeReset=()=>{payload='';result=null;return true;};
 window.bridgeAppend=part=>{if(typeof part!=='string'||payload.length+part.length>16000000)throw Error('Request too large');payload+=part;return true;};
 window.bridgeStart=async(path,method,token)=>{
  const body=payload;payload='';
  if(!routes.has(method+' '+path)){result=JSON.stringify({status:0,error:'Unsupported route'});return;}
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),18000);
  try{
   const response=await fetch(api+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body}:{}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
   const text=await response.text();
   if(text.length>16000000)throw Error('Response too large');
   result=JSON.stringify({status:response.status,body:text});
  }catch(e){result=JSON.stringify({status:0,error:'Connection unavailable. Check network and retry.'});}
  finally{clearTimeout(timer);}
 };
 window.bridgeLength=()=>result===null?-1:result.length;
 window.bridgeRead=(start,end)=>result===null?'':result.slice(start,end);
})();