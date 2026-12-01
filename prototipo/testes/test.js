// Suíte de testes do protótipo — uso: node test.js <rodada>
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {open}=require('./lib.js');const {core}=require('./core.js');
const ROOT=path.resolve(__dirname,'../..');const ORIG='http://site.test/prototipo/testes/.original/';const OFICIAL='http://site.test/';const PROTO='http://site.test/prototipo/';
const RODADA=process.argv[2]||'x';const OUT=path.join(__dirname,'resultados');fs.mkdirSync(OUT,{recursive:true});
// site anterior (antes desta versão) para comparação: vem do histórico do git
{const dir=path.join(ROOT,'prototipo/testes/.original');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),require('child_process').execSync('git show ae826d4:index.html',{cwd:ROOT,maxBuffer:64e6}))}
const C=core(fs.readFileSync(ROOT+'/index.html','utf8'));
const LIVRO={};for(const m of C.meta){LIVRO[m.id]=[];m.c.forEach((c,ci)=>c.s.forEach((s,si)=>LIVRO[m.id].push(`${m.id}-${ci}-${si}`)))}
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const res=[];let browser;
async function T(nome,fn){const t0=Date.now();try{await fn();res.push({nome,ok:true,ms:Date.now()-t0});process.stdout.write('.')}catch(e){res.push({nome,ok:false,erro:String(e&&e.message||e).slice(0,2500)});process.stdout.write('F')}}
function ok(c,m){if(!c)throw new Error('falhou: '+m)}
function eq(a,b,m){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(`${m}: esperado ${JSON.stringify(b).slice(0,300)} obtido ${JSON.stringify(a).slice(0,300)}`)}
async function ctxCom(seed,opts={}){
  const {ctx}=await open(ROOT,{browser,...opts});
  if(seed)await ctx.addInitScript(s=>{if(!localStorage.getItem('__seeded')){localStorage.clear();for(const[k,v]of Object.entries(s))localStorage.setItem(k,v);localStorage.setItem('__seeded','1')}},seed);
  if(opts.init)await ctx.addInitScript(opts.init);
  return ctx;
}
async function pagina(ctx,url,errs){const p=await ctx.newPage();p.on('pageerror',e=>errs&&errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&errs&&!/net::ERR|Failed to load resource/.test(m.text()))errs.push('console: '+m.text())});p.on('dialog',d=>d.accept());await p.goto(url);await p.waitForFunction(()=>document.querySelectorAll('#shelf .spine').length===5,null,{timeout:15000});return p}
const dump=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const NOVAS=k=>k==='__seeded'||/^leituraEspirita\.(copiaSeguranca|telemetria|visitante|diario|telemetriaOff)$/.test(k);
function semNovas(o){const r={};for(const k of Object.keys(o).sort())if(!NOVAS(k))r[k]=o[k];return r}
const pick=(a,n,off=0)=>a.slice(off,off+n);
// históricos de exemplo
function seedAtual(){const le=pick(LIVRO.le,23,5),ese=pick(LIVRO.ese,60);return{
 'leituraEspirita.prefs':JSON.stringify({theme:'sepia',size:3,sel:['le','ese'],resume:{id:LIVRO.le[40],f:.42},installDismissed:0}),
 'leituraEspirita.progresso.le':JSON.stringify({livro:'O Livro dos Espíritos',read:le,atualizado:'2026-10-01T10:00:00.000Z'}),
 'leituraEspirita.progresso.ese':JSON.stringify({livro:'O Evangelho segundo o Espiritismo',read:ese,atualizado:'2026-11-01T10:00:00.000Z'}),
 'leituraEspirita.recentes':JSON.stringify([LIVRO.le[40],LIVRO.ese[3],LIVRO.ese[1]]),
 'leituraEspirita.dados':'4','leituraEspirita.migrado':'true'}}
function seedLegado(){const ks=Object.keys(C.map);return{
 'evangelhoPassagensProgress_v2':JSON.stringify({read:ks.slice(0,40),recent:ks.slice(10,14)}),
 'evangelhoLeituraPrefs_v1':JSON.stringify({theme:'escuro',size:2,resume:{id:ks[50]}})}}
function seedV3(){const ks=Object.keys(C.v3).filter(k=>k.startsWith('le-'));return{
 'leituraEspirita.prefs':JSON.stringify({theme:'claro',size:1,sel:['le'],resume:{id:ks[30]}}),
 'leituraEspirita.progresso.le':JSON.stringify({livro:'x',read:ks.slice(0,25)}),
 'leituraEspirita.recentes':JSON.stringify(ks.slice(0,3)),'leituraEspirita.migrado':'true','leituraEspirita.dados':'3'}}

(async()=>{browser=await chromium.launch();const ERR=[];
// ================= A. PRESERVAÇÃO DO HISTÓRICO =================
await T('A1 histórico atual: chaves antigas ficam byte a byte iguais ao abrir',async()=>{
  const s=seedAtual();const ctx=await ctxCom(s);const p=await pagina(ctx,PROTO,ERR);await p.waitForTimeout(400);
  const d=await dump(p);eq(semNovas(d),Object.fromEntries(Object.entries(s).sort()),'chaves alteradas');await ctx.close()});
await T('A2 cópia de segurança criada com os valores exatos e nunca sobrescrita',async()=>{
  const s=seedAtual();const ctx=await ctxCom(s);let p=await pagina(ctx,PROTO,ERR);
  let bk=JSON.parse((await dump(p))['leituraEspirita.copiaSeguranca']);eq(Object.fromEntries(Object.entries(bk.dados).sort()),Object.fromEntries(Object.entries(s).sort()),'cópia difere');
  await p.click('[data-pick="ge"]');await p.click('#startBtn');await p.reload();await p.waitForTimeout(300);
  const bk2=JSON.parse((await dump(p))['leituraEspirita.copiaSeguranca']);eq(bk2,bk,'cópia mudou');await ctx.close()});
await T('A3 histórico atual: números mostrados batem com os dados',async()=>{
  const ctx=await ctxCom(seedAtual());const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');await p.waitForTimeout(300);
  eq(await p.textContent('#stRead'),'83','lidas');eq(await p.textContent('#stLeft'),String(166+206-83),'por ler');
  ok(await p.isVisible('#resumeCard .resume'),'cartão continuar');ok((await p.textContent('#resumeCard')).includes('42%'),'42% do continuar');
  eq(await p.evaluate(()=>document.documentElement.dataset.theme),'sepia','tema');eq(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--rs').trim()),'1.25','tamanho');await ctx.close()});
for(const [nome,seedFn] of [['legado v1/v2 (Evangelho antigo)',seedLegado],['formato v3',seedV3]])
await T('A4 migração '+nome+' idêntica à do site original',async()=>{
  const c1=await ctxCom(seedFn());const p1=await pagina(c1,ORIG);await p1.waitForTimeout(400);const a=semNovas(await dump(p1));await c1.close();
  const c2=await ctxCom(seedFn());const p2=await pagina(c2,PROTO,ERR);await p2.waitForTimeout(400);const b=semNovas(await dump(p2));await c2.close();
  // 'atualizado' carrega horário; compara sem ele
  const norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='atualizado'?'*':v),(k,v)=>v);
  const fix=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>{try{return[k,JSON.stringify(JSON.parse(v),(kk,vv)=>kk==='atualizado'?'*':vv)]}catch(e){return[k,v]}}));
  eq(fix(b),fix(a),'migração diferente');ok(Object.keys(a).length>2,'migrou algo')});
await T('A5 o que o protótipo grava continua legível pelo site original',async()=>{
  const ctx=await ctxCom(seedAtual());const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');
  await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');const pid=await p.getAttribute('#bookText','data-pid');
  await p.click('#readerMark');await p.waitForTimeout(200);const st=await dump(p);
  const p2=await ctx.newPage();await p2.goto(ORIG);await p2.waitForSelector('#shelf .spine');await p2.click('#startBtn');await p2.waitForTimeout(300);
  eq(await p2.textContent('#stRead'),'84','original lê 84');const read=JSON.parse(st['leituraEspirita.progresso.'+pid.split('-')[0]]).read;ok(read.includes(pid),'id gravado');await ctx.close()});
await T('A6 modo demonstração não toca no armazenamento real',async()=>{
  const ctx=await ctxCom(seedAtual());const p=await pagina(ctx,PROTO,ERR);const antes=semNovas(await dump(p));
  await p.click('[data-demo]');await p.waitForSelector('#shelf .spine');await p.click('#startBtn');await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');
  await p.click('#readerMark');await p.click('[data-theme-cycle="full"]');await p.click('#sizeInc');await p.goBack();await p.waitForTimeout(300);
  const meio=semNovas(await dump(p));eq(meio,antes,'demo gravou');
  await p.click('[data-demo]');await p.waitForSelector('#shelf .spine');eq(semNovas(await dump(p)),antes,'após sair');await ctx.close()});
await T('A7 exportar no protótipo → importar no original (e vice-versa)',async()=>{
  const ctx=await ctxCom(seedAtual());const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#exportBtn')]);const fp=await dl.path();const js=JSON.parse(fs.readFileSync(fp,'utf8'));eq(js.version,4,'versão');ok(js.diario,'tem diário');
  const c2=await ctxCom({});const o=await pagina(c2,ORIG);await o.click('[data-pick="le"]');await o.click('#startBtn');await o.evaluate(()=>document.querySelector('[data-view=progress]').click());
  await o.setInputFiles('#importFile',fp);await o.waitForTimeout(400);const d2=await dump(o);eq(JSON.parse(d2['leituraEspirita.progresso.ese']).read.length,60,'original importou');
  const [dl2]=await Promise.all([o.waitForEvent('download'),o.click('#exportBtn')]);const fp2=await dl2.path();
  const c3=await ctxCom({});const q=await pagina(c3,PROTO,ERR);await q.click('[data-pick="le"]');await q.click('#startBtn');await q.evaluate(()=>document.querySelector('[data-view=progress]').click());
  await q.setInputFiles('#importFile',fp2);await q.waitForTimeout(400);eq(JSON.parse((await dump(q))['leituraEspirita.progresso.le']).read.length,23,'protótipo importou');
  await ctx.close();await c2.close();await c3.close()});
await T('A8 restaurar cópia automática devolve o histórico original',async()=>{
  const s=seedAtual();const ctx=await ctxCom(s);const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());
  await p.selectOption('#resetScope','all');await p.click('#resetBtn');await p.waitForTimeout(200);eq(JSON.parse((await dump(p))['leituraEspirita.progresso.le']).read.length,0,'zerou');
  await Promise.all([p.waitForNavigation(),p.click('#restoreBtn')]);await p.waitForSelector('#shelf .spine');const d=semNovas(await dump(p));
  eq(JSON.parse(d['leituraEspirita.progresso.le']).read,JSON.parse(s['leituraEspirita.progresso.le']).read,'restaurou');await ctx.close()});
// ================= B. FUNÇÕES EXISTENTES =================
const ctxB=await ctxCom({});const P=await pagina(ctxB,PROTO,ERR);
await T('B1 estante: escolher, escolher todos, começar',async()=>{
  await P.click('[data-pick="ese"]');eq(await P.getAttribute('[data-pick="ese"]','aria-checked'),'true','marcou');
  await P.click('#allBtn');eq(await P.locator('.spine[aria-checked="true"]').count(),5,'todos');await P.click('#allBtn');eq(await P.locator('.spine[aria-checked="true"]').count(),0,'limpou');
  ok(await P.isDisabled('#startBtn'),'desabilitado sem livro');await P.click('[data-pick="le"]');await P.click('[data-pick="ese"]');await P.click('#startBtn');
  ok(await P.isVisible('#view-home'),'foi ao início');ok((await P.textContent('#selChip')).includes('2 livros'),'chip')});
await T('B2 sortear, ler, marcar e desmarcar',async()=>{
  await P.click('#drawCard [data-draw]');await P.waitForSelector('#bookText p:not(.loading)');ok((await P.textContent('#bookText')).length>100,'texto');
  ok(/min de leitura/.test(await P.textContent('#rTime')),'tempo estimado');await P.click('#readerMark');ok((await P.textContent('#readerMark')).includes('Lida'),'lida');
  ok((await P.textContent('#toast')).includes('Marcada como lida'),'toast');await P.click('#readerMark');ok((await P.textContent('#readerMark')).includes('Marcar'),'desmarcou')});
await T('B3 navegação entre passagens (botões e setas) e voltar do navegador',async()=>{
  const a=await P.getAttribute('#bookText','data-pid');await P.keyboard.press('ArrowRight');await P.waitForFunction(x=>document.querySelector('#bookText').dataset.pid!==x,a);
  const b=await P.getAttribute('#bookText','data-pid');await P.click('.pn button:first-child');await P.waitForFunction(x=>document.querySelector('#bookText').dataset.pid!==x,b);
  eq(await P.getAttribute('#bookText','data-pid'),a,'voltou');await P.goBack();await P.waitForFunction(x=>document.querySelector('#bookText').dataset.pid===x,b)});
await T('B4 letra, tema (4 temas) e tela cheia',async()=>{
  await P.click('#sizeInc');eq(await P.textContent('#sizeLabel'),'112%','tamanho');await P.click('#sizeDec');
  const temas=[];for(let i=0;i<4;i++){await P.click('[data-theme-cycle="full"]');temas.push(await P.evaluate(()=>document.documentElement.dataset.theme))}
  eq([...new Set(temas)].length,4,'4 temas');await P.click('.rbar [data-focus]');ok(await P.evaluate(()=>document.body.classList.contains('focus-mode')),'foco');
  await P.keyboard.press('Escape');ok(!(await P.evaluate(()=>document.body.classList.contains('focus-mode'))),'saiu do foco')});
await T('B5 imagem para compartilhar desenha no canvas e troca formato',async()=>{
  await P.click('.r-tools [data-share]');await P.waitForSelector('#shareSheet:not([hidden])');await P.click('[data-fmt="story"]');await P.waitForTimeout(150);
  const info=await P.evaluate(()=>{const c=document.getElementById('shareCv');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let v=new Set();for(let i=0;i<d.length;i+=4003)v.add(d[i]+','+d[i+1]);return{h:c.height,cores:v.size}});
  eq(info.h,1920,'story');ok(info.cores>3,'desenhou');const [dl]=await Promise.all([P.waitForEvent('download'),P.click('#shareSave')]);ok(dl.suggestedFilename().endsWith('.png'),'png');await P.click('#shareClose')});
await T('B6 remissão clicável abre e leva ao trecho',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=progress]').click());await P.click(`#bookProg [data-open="${LIVRO.ese[3]}"]`);await P.waitForSelector('#bookText p:not(.loading)');
  ok(await P.locator('#bookText .ref').count()>0,'achou remissão');await P.locator('#bookText .ref').first().click();await P.waitForSelector('#refSheet:not([hidden]) h2');await P.click('#refOpen');await P.waitForSelector('#refSheet[hidden]',{state:'attached'});await P.waitForSelector('#bookText p:not(.loading)');
  await P.waitForTimeout(700);const ev=await P.evaluate(()=>JSON.parse(localStorage.getItem('leituraEspirita.telemetria')).filter(e=>e.e==='abrir').map(e=>e.d.via));ok(ev.includes('remissao')&&ev.includes('mosaico'),'via registrada')});
await T('B7 lista de passagens: busca, filtros, livro e ordenação',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=passages]').click());await P.fill('#search','');await P.waitForTimeout(250);const tot=+(await P.textContent('#passCount')).split(' ')[0];eq(tot,372,'total');
  await P.fill('#search','caridade');await P.waitForTimeout(1300);const n=+(await P.textContent('#passCount')).split(' ')[0];ok(n>0&&n<tot,'busca');
  await P.fill('#search','xyzwq');await P.waitForTimeout(1300);ok((await P.textContent('#passageList')).includes('Nenhuma'),'vazio');await P.fill('#search','');
  await P.click('[data-filter="read"]');await P.waitForTimeout(150);const lidas=await P.locator('#passageList .row').count();await P.click('[data-filter="all"]');
  await P.selectOption('#bookFilter','le');await P.waitForTimeout(150);eq(+(await P.textContent('#passCount')).split(' ')[0],166,'filtro livro');
  await P.selectOption('#sortFilter','title');await P.waitForTimeout(150);const t=await P.$$eval('#passageList .row h3',h=>h.slice(0,5).map(x=>x.firstChild.textContent));
  eq(t,[...t].sort((a,b)=>a.localeCompare(b,'pt-BR',{sensitivity:'base'})),'ordenado');await P.selectOption('#sortFilter','book');await P.selectOption('#bookFilter','all');
  await P.locator('#passageList [data-mark]').first().click();await P.click('[data-filter="read"]');await P.waitForTimeout(150);eq(await P.locator('#passageList .row').count(),lidas+1,'marcar na lista');await P.click('[data-filter="all"]')});
await T('B8 capítulos: expandir e abrir',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=chapters]').click());await P.locator('[data-expand]').nth(3).click();ok(await P.locator('.chap .items:not([hidden]) [data-open]').count()>0,'expandiu');
  await P.locator('.chap .items:not([hidden]) [data-open]').first().click();await P.waitForSelector('#bookText p:not(.loading)');await P.click('.r-meta [data-chapter]');ok(await P.isVisible('#view-chapters'),'link do capítulo')});
await T('B9 continuar de onde parou',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=home]').click());await P.click('#drawCard [data-draw]');await P.waitForSelector('#bookText p:not(.loading)');const pid=await P.getAttribute('#bookText','data-pid');
  await P.evaluate(()=>window.scrollTo(0,document.body.scrollHeight*0.4));await P.waitForTimeout(900);await P.evaluate(()=>document.querySelector('.brand').click());await P.click('#startBtn');
  ok(await P.isVisible('#resumeCard [data-resume]'),'cartão');await P.click('#resumeCard [data-resume]');await P.waitForSelector('#bookText p:not(.loading)');eq(await P.getAttribute('#bookText','data-pid'),pid,'mesma passagem')});
await T('B10 zerar um livro e importar arquivo inválido',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=progress]').click());await P.selectOption('#resetScope','le');await P.click('#resetBtn');await P.waitForTimeout(200);
  eq(JSON.parse((await dump(P))['leituraEspirita.progresso.le']).read.length,0,'zerou');const f=path.join(OUT,'invalido.json');fs.writeFileSync(f,'{"x":1}');await P.setInputFiles('#importFile',f);await P.waitForTimeout(300);
  ok((await P.textContent('#toast')).includes('não é um progresso válido'),'recusou')});
// ================= C. PROGRESSÃO =================
await T('C1 diário registra a marcação de hoje e a data',async()=>{
  await P.evaluate(()=>document.querySelector('[data-view=home]').click());await P.click('#drawCard [data-draw]');await P.waitForSelector('#bookText p:not(.loading)');const pid=await P.getAttribute('#bookText','data-pid');await P.click('#readerMark');
  const di=JSON.parse((await dump(P))['leituraEspirita.diario']);const hoje=await P.evaluate(()=>{const x=new Date();return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10)});
  ok(di.dias[hoje].l.includes(pid),'na lista de hoje');ok(di.quando[pid]>Date.now()-6e4,'data');await P.click('#readerMark');const d2=JSON.parse((await dump(P))['leituraEspirita.diario']);ok(!d2.dias[hoje].l.includes(pid)&&!d2.quando[pid],'desmarcar remove')});
await T('C2 tempo de leitura é contado só com o leitor ativo',async()=>{
  for(let i=0;i<12;i++){await P.mouse.wheel(0,60);await P.waitForTimeout(1000)}await P.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  const di=JSON.parse((await dump(P))['leituraEspirita.diario']);const hoje=Object.keys(di.dias).sort().at(-1);ok(di.dias[hoje].s>=5,'contou '+di.dias[hoje].s)});
await T('C3 sequência de dias, calendário, semana, mapa e marcos',async()=>{
  const dias={};const hoje=new Date();for(let n=0;n<4;n++){const x=new Date(hoje-n*864e5);dias[new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10)]={s:600,l:[],a:1}}
  const s=seedAtual();s['leituraEspirita.diario']=JSON.stringify({v:1,inicio:'2026-01-01',dias,quando:{}});const ctx=await ctxCom(s);const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');
  eq(await p.textContent('#stStreak'),'4','sequência');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());
  ok(await p.locator('#heatmap .heat i[data-l]:not([data-l="0"])').count()===4,'4 dias no calendário');ok(await p.locator('#heatmap .heat i.today').count()===1,'hoje marcado');
  eq(await p.locator('#bookProg .mosaic button').count(),639,'mosaico 639');eq(await p.locator('#bookProg .mosaic button.r').count(),83,'83 lidas no mapa');
  ok((await p.textContent('#journeyHero')).includes('83 de 639'),'cabeçalho');ok(await p.locator('.marco.got').count()>=3,'marcos');
  ok((await p.textContent('#heatmap')).includes('83 passagens lidas antes do calendário'),'lidas antes do calendário');
  await p.locator('#bookProg .mosaic button').nth(2).click();await p.waitForSelector('#bookText p:not(.loading)');eq(await p.getAttribute('#bookText','data-pid'),LIVRO.le[2],'mosaico abre');
  await p.goBack();await p.click('#nextStep [data-open]');await p.waitForSelector('#bookText p:not(.loading)');await ctx.close()});
await T('C4 diário corrompido não quebra o site',async()=>{
  const s=seedAtual();s['leituraEspirita.diario']='{"lixo":';const ctx=await ctxCom(s);const errs=[];const p=await pagina(ctx,PROTO,errs);await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());
  ok(await p.isVisible('#journeyHero .ring'),'renderizou');eq(errs,[],'sem erros');await ctx.close()});
// ================= D. TELEMETRIA =================
await T('D1 eventos locais: sessão, pronto, telas, abrir, marcar, leitura',async()=>{
  const ev=JSON.parse((await dump(P))['leituraEspirita.telemetria']);const tipos=new Set(ev.map(e=>e.e));
  for(const t of ['sessao','pronto','tela','abrir','marcar','leitura','busca_vazia','busca','sortear','tema','compartilhar'])ok(tipos.has(t),'falta '+t);
  ok(ev.every(e=>e.u&&e.s&&e.t),'ids');ok(!JSON.stringify(ev).includes('@'),'sem e-mail');ok(ev.find(e=>e.e==='abrir'&&e.d.via==='sorteio'),'via sorteio')});
await T('D2 detecta erro de JavaScript e cliques repetidos',async()=>{
  await P.evaluate(()=>setTimeout(()=>{throw new Error('erro de teste')},0));await P.waitForTimeout(100);
  const box=await P.locator('.brand').boundingBox();await P.evaluate(()=>document.querySelector('[data-view=progress]').click());const h=await P.locator('#journeyHero h2').boundingBox();
  for(let i=0;i<3;i++)await P.mouse.click(h.x+10,h.y+10,{delay:20});await P.waitForTimeout(600);
  const ev=JSON.parse((await dump(P))['leituraEspirita.telemetria']).filter(e=>e.e==='problema').map(e=>e.d.tipo);ok(ev.includes('erro_js'),'erro_js');ok(ev.includes('cliques_repetidos'),'cliques')});
await T('D3 desativar apaga e para o registro; reativar volta',async()=>{
  await P.uncheck('#telemetriaOpt');let d=await dump(P);ok(!d['leituraEspirita.telemetria'],'apagou');eq(d['leituraEspirita.telemetriaOff'],'1','flag');
  await P.click('.brand');await P.waitForTimeout(600);ok(!(await dump(P))['leituraEspirita.telemetria'],'nada novo');await P.click('#startBtn');await P.evaluate(()=>document.querySelector('[data-view=progress]').click());
  await P.check('#telemetriaOpt');await P.click('.brand');await P.waitForTimeout(600);ok((await dump(P))['leituraEspirita.telemetria'],'voltou')});
await T('D4 respeita "Não rastrear" do navegador',async()=>{
  const ctx=await ctxCom({},{init:()=>Object.defineProperty(Navigator.prototype,'doNotTrack',{get:()=>'1'})});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="le"]');await p.click('#startBtn');await p.waitForTimeout(600);
  const d=await dump(p);ok(!d['leituraEspirita.telemetria']&&!d['leituraEspirita.visitante'],'não registrou');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());ok(await p.isDisabled('#telemetriaOpt'),'opção travada');await ctx.close()});
await T('D5 envio em lote para o servidor (Supabase) no formato da tabela',async()=>{
  const posts=[];const ctx=await ctxCom({},{endpoint:true,posts});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="le"]');await p.click('#startBtn');
  for(let i=0;i<9;i++){await p.click('#drawCard [data-draw]').catch(()=>{});await p.waitForSelector('#bookText p:not(.loading)');await p.evaluate(()=>document.querySelector('.brand').click());await p.click('#startBtn')}
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(800);
  ok(posts.length>=1,'enviou');const row=posts[0].body[0];for(const k of ['criado_em','evento','tela','sessao','visitante','dispositivo','dados'])ok(k in row,'campo '+k);eq(posts[0].headers.apikey,'pub_teste','chave');await ctx.close()});
// ================= E. PAINEL =================
await T('E1 painel: demonstração, este aparelho, períodos e CSV',async()=>{
  const errs=[];const p=await ctxB.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(PROTO+'painel.html');await p.waitForSelector('.kpis');
  ok(+(await p.locator('.kpi strong').first().textContent()).replace(/\D/g,'')>100,'kpi demo');ok(await p.locator('.probs tbody tr').count()>=5,'problemas');
  await p.click('[data-dias="7"]');await p.waitForSelector('.kpis');await p.click('[data-src="local"]');await p.waitForSelector('.kpis');ok((await p.textContent('#srcNote')).includes('Somente este aparelho'),'local');
  ok(await p.locator('#hTelas .r').count()>=1,'telas locais');const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#baixar')]);ok(dl.suggestedFilename().endsWith('.csv'),'csv');
  await p.hover('#cDia svg',{position:{x:300,y:80}});ok(await p.isVisible('#tip.on'),'tooltip');eq(errs,[],'erros');await p.close()});
await T('E2 painel: login no servidor (senha errada e certa) e leitura dos eventos',async()=>{
  const ev=[{criado_em:new Date().toISOString(),evento:'sessao',tela:'shelf',sessao:'a',visitante:'u1',dispositivo:'celular',dados:{novo:true}},{criado_em:new Date().toISOString(),evento:'abrir',tela:'leitor',sessao:'a',visitante:'u1',dispositivo:'celular',dados:{p:'le-0-0',b:'le',via:'sorteio',tt:'Teste'}},{criado_em:new Date().toISOString(),evento:'problema',tela:'leitor',sessao:'a',visitante:'u1',dispositivo:'celular',dados:{tipo:'erro_js',msg:'x'}}];
  const {ctx}=await open(ROOT,{browser,supabase:{eventos:ev}});const p=await ctx.newPage();await p.goto(PROTO+'painel.html');await p.waitForSelector('.kpis');await p.click('[data-src="servidor"]');
  await p.fill('#sUrl','https://fake.supabase.test');await p.fill('#sKey','pub');await p.fill('#sMail','adm@exemplo.org');await p.fill('#sPw','errada');await p.click('#sForm button');await p.waitForTimeout(400);
  ok((await p.textContent('#sMsg')).includes('Não foi possível'),'senha errada');await p.fill('#sPw','certa');await p.click('#sForm button');await p.waitForSelector('.kpis');
  eq((await p.locator('.kpi strong').first().textContent()).trim(),'1','1 visitante');ok((await p.textContent('.probs')).includes('Erro de programação'),'problema');await ctx.close()});
// ================= F. VISUAL, RESPONSIVO, ACESSIBILIDADE =================
await T('F1 sem rolagem horizontal em 360/390/768/1280 px, 4 temas, todas as telas',async()=>{
  const prob=[];for(const w of [360,390,768,1280]){const {ctx}=await open(ROOT,{browser,vp:{width:w,height:800}});await ctx.addInitScript(()=>{try{sessionStorage.setItem('leituraEspirita.demo','1')}catch(e){}});
    const p=await ctx.newPage();p.on('pageerror',e=>ERR.push(e.message));await p.goto(PROTO);await p.waitForSelector('#shelf .spine');
    for(const tema of ['claro','sepia','escuro','noturno']){await p.evaluate(t=>{document.documentElement.dataset.theme=t},tema);
      for(const v of ['shelf','home','passages','chapters','study','progress','reader']){
        if(v==='reader'){await p.evaluate(()=>document.querySelector('[data-view=home]').click());await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)')}
        else if(v==='shelf')await p.evaluate(()=>document.querySelector('.brand').click());
        else{if(v==='home'){await p.click('#startBtn')}await p.evaluate(x=>document.querySelector(`[data-view=${x}]`).click(),v)}
        await p.waitForTimeout(80);const sw=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);if(sw>1)prob.push(`${w}px ${tema} ${v}: +${sw}px`)}}
    await ctx.close()}
  eq(prob,[],'transbordou')});
await T('F2 painel sem rolagem horizontal no celular',async()=>{const {ctx}=await open(ROOT,{browser,vp:{width:360,height:800}});const p=await ctx.newPage();await p.goto(PROTO+'painel.html');await p.waitForSelector('.kpis');
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(sw<=1,'+'+sw+'px');await ctx.close()});
await T('F3 acessibilidade (axe): sem violações graves em estante, início, progresso, leitor e painel',async()=>{
  const viol=[];const {ctx}=await open(ROOT,{browser});await ctx.addInitScript(()=>{try{sessionStorage.setItem('leituraEspirita.demo','1')}catch(e){}});const p=await ctx.newPage();await p.goto(PROTO);await p.waitForSelector('#shelf .spine');await p.waitForTimeout(400);
  const run=async(nome)=>{await p.addScriptTag({content:AXE});const r=await p.evaluate(async()=>{const r=await axe.run(document,{resultTypes:['violations'],runOnly:['wcag2a','wcag2aa']});return r.violations.filter(v=>v.impact==='critical'||v.impact==='serious').map(v=>v.id+'('+v.nodes.length+'): '+v.nodes.slice(0,4).map(n=>n.target.join(' ')+' '+(n.any[0]&&n.any[0].data&&n.any[0].data.contrastRatio||'')).join(', '))});r.forEach(x=>viol.push(nome+' → '+x))};
  for(const tema of ['claro','escuro']){await p.evaluate(t=>{document.documentElement.dataset.theme=t},tema);await p.evaluate(()=>document.querySelector('.brand').click());await p.waitForTimeout(500);await run(tema+' estante');await p.click('#startBtn');await p.waitForTimeout(500);await run(tema+' início');
  await p.evaluate(()=>document.querySelector('[data-view=progress]').click());await p.waitForTimeout(500);await run(tema+' progresso');await p.evaluate(()=>document.querySelector('[data-view=home]').click());await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');await p.waitForTimeout(500);await run(tema+' leitor')}
  await p.goto(PROTO+'painel.html');await p.waitForSelector('.kpis');await run('painel');await ctx.close();eq(viol,[],'violações')});
await T('F4 nenhum erro de JavaScript em toda a rodada',async()=>{eq(ERR.filter(e=>!e.includes('erro de teste')),[],'erros')});
await T('F5 textos dos livros idênticos ao site oficial',async()=>{
  const a=fs.readFileSync(ROOT+'/index.html','latin1'),b=fs.readFileSync(ROOT+'/prototipo/index.html','latin1');
  const o=fs.readFileSync(ROOT+'/prototipo/testes/.original/index.html','latin1');
  for(const id of ['z-core','z-le','z-lm','z-ese','z-ci','z-ge']){const re=new RegExp(`<script type="text/plain" id="${id}"[^>]*>[\\s\\S]*?</script>`);eq(a.match(re)[0]===b.match(re)[0],true,id);eq(o.match(re)[0]===a.match(re)[0],true,'oficial×anterior '+id)}});
// ================= G. CASOS-LIMITE =================
await T('G1 leitor que terminou tudo (639/639): conclusão, marcos e sorteio',async()=>{
  const s={'leituraEspirita.prefs':JSON.stringify({sel:['le','lm','ese','ci','ge']}),'leituraEspirita.dados':'4','leituraEspirita.migrado':'true'};
  for(const b of Object.keys(LIVRO))s['leituraEspirita.progresso.'+b]=JSON.stringify({livro:b,read:LIVRO[b]});
  const ctx=await ctxCom(s);const errs=[];const p=await pagina(ctx,PROTO,errs);await p.click('#startBtn');
  ok((await p.textContent('#drawCard')).includes('Você leu todas'),'fim do sorteio');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());
  ok((await p.textContent('#journeyHero')).includes('639 de 639'),'639');eq(await p.locator('.marco.got').count(),await p.locator('.marco').count()-2,'marcos (sem sequências)');
  ok((await p.textContent('#nextStep')).includes('leu tudo'),'próximo passo');eq(errs,[],'erros');await ctx.close()});
await T('G2 progresso corrompido não derruba o site e não é apagado',async()=>{
  const s={'leituraEspirita.prefs':'{quebrado','leituraEspirita.progresso.le':'nada','leituraEspirita.recentes':'[1,2'};
  const ctx=await ctxCom(s);const errs=[];const p=await pagina(ctx,PROTO,errs);await p.click('[data-pick="le"]');await p.click('#startBtn');ok(await p.isVisible('#view-home'),'abriu');
  eq(errs,[],'erros');eq((await dump(p))['leituraEspirita.progresso.le'],'nada','não apagou');const bk=JSON.parse((await dump(p))['leituraEspirita.copiaSeguranca']);eq(bk.dados['leituraEspirita.progresso.le'],'nada','na cópia');await ctx.close()});
await T('G3 armazenamento cheio: avisa o leitor e registra o problema',async()=>{
  const ctx=await ctxCom({});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="ese"]');await p.click('#startBtn');await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');
  await p.evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).includes('progresso'))throw new DOMException('cheio','QuotaExceededError');return o.call(this,k,v)}});
  await p.click('#readerMark');await p.waitForTimeout(700);ok((await p.textContent('#toast')).includes('Exporte o progresso'),'aviso');
  const ev=await p.evaluate(()=>JSON.parse(localStorage.getItem('leituraEspirita.telemetria')||'[]').filter(e=>e.e==='problema').map(e=>e.d.tipo));ok(ev.includes('armazenamento'),'registrou');await ctx.close()});
await T('G4 iPhone emulado: estante, leitura e progresso sem erros',async()=>{
  const {devices}=require('playwright');const {ctx}=await open(ROOT,{browser,ctx:{...devices['iPhone 13'],serviceWorkers:'block'}});const errs=[];const p=await pagina(ctx,PROTO,errs);
  await p.tap('[data-pick="ese"]');await p.tap('#startBtn');await p.tap('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');await p.tap('#readerMark');
  await p.evaluate(()=>history.back());await p.waitForTimeout(300);await p.tap('.tabbar [data-view=progress]');ok(await p.isVisible('#journeyHero .ring'),'progresso');
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(sw<=1,'transborda '+sw);eq(errs,[],'erros');await ctx.close()});
// ================= H. ANIMAÇÃO, MARCAÇÕES E VERSÃO OFICIAL =================
async function selecionar(p,ini,fim,par){return p.evaluate(([ini,fim,par])=>{const ps=[...document.querySelectorAll('#bookText > p')];const el=par!=null?document.querySelector('#bookText').children[par]:ps.find(x=>x.textContent.length>ini+fim+20);
  const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,n,sN,sO,eN,eO;while((n=tw.nextNode())){const L=n.data.length;if(sN==null&&pos+L>ini){sN=n;sO=ini-pos}if(pos+L>=fim){eN=n;eO=fim-pos;break}pos+=L}
  const r=document.createRange();r.setStart(sN,sO);r.setEnd(eN,eO);const s=getSelection();s.removeAllRanges();s.addRange(r);document.dispatchEvent(new Event('selectionchange'));
  return {par:[...document.querySelector('#bookText').children].indexOf(el),texto:String(s)}},[ini,fim,par])}
await T('H1 animação ao escolher e desescolher um livro (e respeita "reduzir movimento")',async()=>{
  const ctx=await ctxCom({});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="le"]');eq(await p.getAttribute('[data-pick="le"]','data-anim'),'in','anima entrada');
  const ani=await p.evaluate(()=>document.querySelector('[data-pick="le"] .art').getAnimations().length);ok(ani>0,'capa animando');await p.waitForTimeout(1700);
  ok(!(await p.getAttribute('[data-pick="le"]','data-anim')),'limpou');eq(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-pick="le"] .art')).opacity),'1','capa visível');
  await p.click('[data-pick="le"]');eq(await p.getAttribute('[data-pick="le"]','data-anim'),'out','anima saída');await ctx.close();
  const c2=await ctxCom({},{ctx:{reducedMotion:'reduce'}});const q=await pagina(c2,PROTO,ERR);await q.click('[data-pick="ge"]');await q.waitForTimeout(50);eq(await q.evaluate(()=>getComputedStyle(document.querySelector('[data-pick="ge"] .art')).opacity),'1','sem animação');await c2.close()});
await T('H2 destacar trecho: barra aparece, cria marcação, salva e reaparece ao reabrir',async()=>{
  const ctx=await ctxCom(seedAtual());const p=await pagina(ctx,PROTO,ERR);await p.click('#startBtn');await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');const pid=await p.getAttribute('#bookText','data-pid');
  const sel=await selecionar(p,4,70);await p.waitForSelector('#selPill:not([hidden])');const box=await p.locator('#selPill').boundingBox();ok(box.x>=0&&box.x+box.width<=1280,'barra dentro da tela');
  await p.click('[data-hl-cor="azul"]');await p.waitForTimeout(200);eq(await p.locator('#bookText mark.hl[data-cor="azul"]').count()>0,true,'marcou');
  const txt=await p.evaluate(()=>[...document.querySelectorAll('#bookText mark.hl')].map(m=>m.textContent).join(''));eq(txt.replace(/\s+/g,' ').trim(),sel.texto.replace(/\s+/g,' ').trim(),'texto exato');
  const mk=JSON.parse((await dump(p))['leituraEspirita.marcacoes']);eq(mk.itens.length,1,'gravou');eq(mk.itens[0].pid,pid,'passagem');ok((await p.textContent('#rMarks')).includes('1 marcação'),'contador');
  await p.reload();await p.waitForSelector('#shelf .spine');await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=study]').click());await p.click('[data-mk-abrir]');await p.waitForSelector('#bookText mark.hl');
  eq((await p.evaluate(()=>[...document.querySelectorAll('#bookText mark.hl')].map(m=>m.textContent).join(''))).replace(/\s+/g,' ').trim(),sel.texto.replace(/\s+/g,' ').trim(),'reaplicou igual');
  // histórico antigo intacto
  const d=await dump(p);eq(JSON.parse(d['leituraEspirita.progresso.le']).read.length,23,'progresso intacto');await ctx.close()});
await T('H3 nota, temas, cor, filtros do caderno, exclusão em dois passos',async()=>{
  const ctx=await ctxCom({});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="ese"]');await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=study]').click());
  ok((await p.textContent('#mkList')).includes('caderno ainda está vazio'),'estado vazio');await p.evaluate(()=>document.querySelector('[data-view=home]').click());
  await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');await selecionar(p,2,40);await p.click('[data-hl-nota]');await p.waitForSelector('#mkSheet:not([hidden])');
  await p.fill('#mkNota','Minha nota de estudo');await p.fill('#mkTemas','caridade,  Caridade , fé');await p.click('[data-mk-cor="rosa"]');await p.click('#mkSalvar');
  const x=JSON.parse((await dump(p))['leituraEspirita.marcacoes']).itens[0];eq(x.temas,['caridade','fé'],'temas sem repetição');eq(x.cor,'rosa','cor');eq(x.nota,'Minha nota de estudo','nota');
  ok(await p.locator('#bookText mark.hl[data-nota]').count()>0,'sublinhado de nota');
  await selecionar(p,60,120);await p.click('[data-hl-cor="verde"]');await p.evaluate(()=>document.querySelector('[data-view=study]').click());await p.waitForSelector('.mk-item');eq(await p.locator('.mk-item').count(),2,'2 no caderno');
  await p.click('[data-mk-filtro-cor="verde"]');eq(await p.locator('.mk-item').count(),1,'filtro cor');await p.click('[data-mk-filtro-cor=""]');
  await p.click('.mk-temas [data-mk-tema="fé"]');eq(await p.locator('.mk-item').count(),1,'filtro tema');await p.selectOption('#mkTema','');
  await p.fill('#mkSearch','nota de estudo');await p.waitForTimeout(300);eq(await p.locator('.mk-item').count(),1,'busca');await p.fill('#mkSearch','');await p.waitForTimeout(300);
  await p.locator('[data-mk-edit]').first().click();await p.click('#mkExcluir');await p.waitForTimeout(200);ok(await p.isHidden('#mkSheet'),'fechou');eq(await p.locator('.mk-item').count(),1,'removeu');
  await p.click('#toast [data-desfazer]');await p.waitForTimeout(200);eq(await p.locator('.mk-item').count(),2,'desfez');
  await p.locator('[data-mk-del]').first().click();await p.waitForTimeout(200);eq(await p.locator('.mk-item').count(),1,'removeu pelo caderno');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#mkExport')]);const tx=fs.readFileSync(await dl.path(),'utf8');ok(tx.includes('CADERNO DE ESTUDO'),'caderno exportado');await ctx.close()});
await T('H3b celular: remover destaque pela janela (botão visível) e pela seleção',async()=>{
  const {devices}=require('playwright');const {ctx}=await open(ROOT,{browser,ctx:{...devices['Pixel 7'],serviceWorkers:'block'}});const errs=[];const p=await pagina(ctx,PROTO,errs);
  await p.tap('[data-pick="ese"]');await p.tap('#startBtn');await p.tap('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');
  const s1=await selecionar(p,3,40);await p.tap('[data-hl-cor="ouro"]');await p.waitForTimeout(300);await p.locator('#bookText mark.hl').first().scrollIntoViewIfNeeded();await p.locator('#bookText mark.hl').first().tap();await p.waitForSelector('#mkSheet:not([hidden])');
  const vh=p.viewportSize().height;for(const id of ['mkExcluir','mkSalvar','mkFechar']){const bb=await p.locator('#'+id).boundingBox();ok(bb&&bb.y>=0&&bb.y+bb.height<=vh,id+' visível sem rolar')}
  await p.tap('#mkExcluir');await p.waitForTimeout(200);eq(await p.locator('#bookText mark.hl').count(),0,'removeu');ok(await p.isVisible('#toast [data-desfazer]'),'oferece desfazer');
  await p.tap('#toast [data-desfazer]');await p.waitForTimeout(200);ok(await p.locator('#bookText mark.hl').count()>0,'restaurou');
  await selecionar(p,10,20,s1.par);await p.waitForSelector('#selRemover:not([hidden])');const pb=await p.locator('#selPill').boundingBox();ok(pb.x>=0&&pb.x+pb.width<=p.viewportSize().width,'barra cabe na tela');
  await p.tap('#selRemover');await p.waitForTimeout(200);eq(await p.locator('#bookText mark.hl').count(),0,'removeu pela seleção');eq(JSON.parse((await dump(p))['leituraEspirita.marcacoes']).itens.length,0,'gravou remoção');
  await selecionar(p,50,70,s1.par);await p.waitForSelector('#selPill:not([hidden])');ok(await p.isHidden('#selRemover'),'sem destaque, sem botão remover');eq(errs,[],'erros');await ctx.close()});
await T('H4 marcações vão no exportar e voltam no importar (somando, sem duplicar)',async()=>{
  const ctx=await ctxCom({});const p=await pagina(ctx,PROTO,ERR);await p.click('[data-pick="le"]');await p.click('#startBtn');await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');
  await selecionar(p,0,30);await p.click('[data-hl-cor="ouro"]');await p.evaluate(()=>document.querySelector('[data-view=progress]').click());const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#exportBtn')]);const fp=await dl.path();
  ok(JSON.parse(fs.readFileSync(fp,'utf8')).marcacoes.itens.length===1,'no arquivo');
  const c2=await ctxCom({});const q=await pagina(c2,PROTO,ERR);await q.click('[data-pick="le"]');await q.click('#startBtn');await q.evaluate(()=>document.querySelector('[data-view=progress]').click());
  await q.setInputFiles('#importFile',fp);await q.waitForTimeout(300);await q.setInputFiles('#importFile',fp);await q.waitForTimeout(300);eq(JSON.parse((await dump(q))['leituraEspirita.marcacoes']).itens.length,1,'sem duplicar');
  const c3=await ctxCom({});const o=await pagina(c3,ORIG);await o.click('[data-pick="le"]');await o.click('#startBtn');await o.evaluate(()=>document.querySelector('[data-view=progress]').click());await o.setInputFiles('#importFile',fp);await o.waitForTimeout(300);
  ok((await o.textContent('#toast')).includes('importado'),'site anterior aceita o arquivo novo');await ctx.close();await c2.close();await c3.close()});
await T('H5 marcação inválida no armazenamento é preservada e ignorada',async()=>{
  const s=seedAtual();s['leituraEspirita.marcacoes']=JSON.stringify({v:1,itens:[{id:'x',pid:'nao-existe',a:[0,0],b:[0,5],texto:'x',cor:'ouro'},{lixo:1}]});
  const ctx=await ctxCom(s);const errs=[];const p=await pagina(ctx,PROTO,errs);await p.click('#startBtn');await p.evaluate(()=>document.querySelector('[data-view=study]').click());ok((await p.textContent('#mkList')).includes('vazio'),'ignorou');
  await p.evaluate(()=>document.querySelector('[data-view=home]').click());await p.click('#drawCard [data-draw]');await p.waitForSelector('#bookText p:not(.loading)');await selecionar(p,0,20);await p.click('[data-hl-cor="ouro"]');
  eq(JSON.parse((await dump(p))['leituraEspirita.marcacoes']).itens.length,3,'manteve as 2 inválidas + nova');eq(errs,[],'erros');await ctx.close()});
await T('H6 versão oficial: sem faixa de protótipo, com app instalável, mesmo histórico',async()=>{
  const s=seedAtual();const ctx=await ctxCom(s);const errs=[];const p=await pagina(ctx,OFICIAL,errs);ok(!(await p.locator('.proto-flag').count()),'sem faixa');
  ok(await p.locator('link[rel=manifest]').count()===1,'manifest');eq(await p.evaluate(()=>window.LE_PROTO),false,'modo oficial');await p.click('#startBtn');eq(await p.textContent('#stRead'),'83','histórico');
  eq(semNovas(await dump(p)),Object.fromEntries(Object.entries(s).sort()),'chaves intactas');const sw=fs.readFileSync(ROOT+'/sw.js','utf8');ok(/leitura-espirita-v1[2-9]/.test(sw),'cache novo');eq(errs,[],'erros');await ctx.close()});
await T('H7 acessibilidade (axe) do caderno e da janela de nota, claro e escuro',async()=>{
  const viol=[];const {ctx}=await open(ROOT,{browser});await ctx.addInitScript(()=>{try{sessionStorage.setItem('leituraEspirita.demo','1')}catch(e){}});const p=await ctx.newPage();await p.goto(PROTO);await p.waitForSelector('#shelf .spine');await p.click('#startBtn');await p.waitForTimeout(1200);
  const run=async(nome)=>{await p.waitForTimeout(700);await p.addScriptTag({content:AXE});const r=await p.evaluate(async()=>{const r=await axe.run(document,{resultTypes:['violations'],runOnly:['wcag2a','wcag2aa']});return r.violations.filter(v=>v.impact==='critical'||v.impact==='serious').map(v=>v.id+'('+v.nodes.length+'): '+v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(', '))});r.forEach(x=>viol.push(nome+' → '+x))};
  for(const tema of ['claro','escuro']){await p.evaluate(t=>{document.documentElement.dataset.theme=t},tema);await p.evaluate(()=>document.querySelector('[data-view=study]').click());await p.waitForSelector('.mk-item');await run(tema+' caderno');
    await p.locator('[data-mk-edit]').first().click();await p.waitForSelector('#mkSheet:not([hidden])');await run(tema+' nota');await p.click('#mkFechar')}
  await ctx.close();eq(viol,[],'violações')});
await browser.close();
const f=res.filter(r=>!r.ok);fs.writeFileSync(path.join(OUT,`rodada-${RODADA}.json`),JSON.stringify(res,null,1));
console.log(`\nRodada ${RODADA}: ${res.length-f.length}/${res.length} passaram`);f.forEach(r=>console.log(' ✗ '+r.nome+'\n    '+r.erro));
})();
