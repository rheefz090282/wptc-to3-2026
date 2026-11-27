import { getStore } from '@netlify/blobs';
const store=getStore('wptc-to3-2026');
export default async (req)=>{
 const headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'*'};
 if(req.method!=='GET') return {statusCode:405,headers,body:JSON.stringify({error:'Method not allowed'})};
 const secret=process.env.TO3_ADMIN_SECRET;
 if(!secret||req.headers.get('authorization')!==`Bearer ${secret}`) return {statusCode:401,headers,body:JSON.stringify({error:'Unauthorized'})};
 const code=new URL(req.url).searchParams.get('code');
 if(!code) return {statusCode:400,headers,body:JSON.stringify({error:'Kode hasil wajib diisi.'})};
 const result=await store.get('result:'+code,{type:'json'});
 if(!result) return {statusCode:404,headers,body:JSON.stringify({error:'Kode hasil tidak ditemukan.'})};
 return {statusCode:200,headers,body:JSON.stringify({ok:true,result})};
};
