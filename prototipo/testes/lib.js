const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
// Abre um contexto que serve os arquivos do repositório em http://site.test/
// opts.endpoint: injeta um endpoint de telemetria falso; opts.posts: array que recebe os lotes enviados
// opts.supabase: {eventos:[...]} responde login e consulta do painel
async function open(root,opts={}){
  const b=opts.browser||await chromium.launch();
  const ctx=await b.newContext({viewport:opts.vp||{width:1280,height:860},serviceWorkers:'block',...(opts.ctx||{})});
  await ctx.route('**/*',async r=>{const req=r.request();const u=new URL(req.url());
    if(u.hostname==='fake.supabase.test'){
      if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
      const H={'access-control-allow-origin':'*','content-type':'application/json'};
      if(u.pathname==='/rest/v1/eventos'&&req.method()==='POST'){opts.posts&&opts.posts.push({headers:req.headers(),body:JSON.parse(req.postData()||'[]')});return r.fulfill({status:201,headers:H,body:''})}
      if(u.pathname==='/auth/v1/token'){const j=JSON.parse(req.postData()||'{}');return j.password==='certa'?r.fulfill({status:200,headers:H,body:JSON.stringify({access_token:'tok123'})}):r.fulfill({status:400,headers:H,body:JSON.stringify({error_description:'Invalid login credentials'})})}
      if(u.pathname==='/rest/v1/eventos'&&req.method()==='GET'){if(req.headers()['authorization']!=='Bearer tok123')return r.fulfill({status:401,headers:H,body:'[]'});return r.fulfill({status:200,headers:H,body:JSON.stringify((opts.supabase&&opts.supabase.eventos)||[])})}
      return r.fulfill({status:404,headers:H,body:'{}'});
    }
    if(u.hostname!=='site.test'){ if(/fonts\.(googleapis|gstatic)/.test(u.hostname)) return r.continue().catch(()=>{}); return r.abort();}
    let f=decodeURIComponent(u.pathname);if(f.endsWith('/'))f+='index.html';const fp=path.join(root,f);
    if(!fs.existsSync(fp))return r.fulfill({status:404,body:'nf'});
    let body=fs.readFileSync(fp);
    if(opts.endpoint&&fp.endsWith('index.html')&&f.includes('prototipo'))body=Buffer.from(body.toString('latin1').replace('endpoint:"",chave:""','endpoint:"https://fake.supabase.test",chave:"pub_teste"'),'latin1');
    r.fulfill({status:200,body,headers:{'content-type':TYPES[path.extname(fp)]||'application/octet-stream'}});});
  return {b,ctx};
}
module.exports={open};
