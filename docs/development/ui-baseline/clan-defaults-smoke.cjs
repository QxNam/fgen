// Run against a local production preview. Playwright is only a QA dependency.
// No remote calls, no real data; separate disposable contexts for each config.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.FGEN_URL || 'http://127.0.0.1:4173';
const base = {patriarchName:'Synthetic ancestor',hallOfFameTitle:'Synthetic hall',historySummary:'Synthetic history'};
const a={...base,clanName:'Fixture A',ancestorOrigin:'Origin A',memberDefaults:{lastName:'MauA',middleName:'DemA',branch:'Chi A',initialGeneration:3},defaultEventLocation:'Venue A'};
const b={...base,clanName:'Fixture B',ancestorOrigin:'Origin B',memberDefaults:{lastName:'MauB',middleName:'DemB',branch:'Chi B',initialGeneration:7},defaultEventLocation:'Venue B'};
const existing={id:'synthetic-b-root',lastName:'OtherB',middleName:'Existing',firstName:'Root',fullName:'OtherB Existing Root',gender:'Nam',generation:9,branch:'Existing B branch',isDeceased:false,fatherId:null,motherId:null,spouseId:null};
const button=(p,n)=>p.getByRole('button',{name:n,exact:true});
const formFields=p=>({
  last:p.getByPlaceholder('Họ (e.g. Nguyễn)'),
  middle:p.getByPlaceholder('e.g. Huy, Thị'),
  first:p.getByPlaceholder('Tên gọi (e.g. Thông)'),
  generation:p.locator('input[type="number"]').first(),
  branch:p.getByPlaceholder('Ví dụ: Ngành Trưởng, Chi thứ nhị...'),
});
async function defaults(p,expect){
  const f=formFields(p);
  for(const [k,v] of Object.entries(expect))assert.equal(await f[k].inputValue(),String(v),k+' default');
}
const stored=(p,k)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),k);
const waitCount=(p,k,v)=>p.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)||'[]').length===n,[k,v]);
async function addEvent(p,title,expected,override){
  await button(p,'Thêm sự kiện / lễ tế mới').click();
  await p.getByPlaceholder('Ví dụ: Lễ dâng hương sửa sang cổng từ đường').fill(title);
  const venue=p.locator('form input[type="text"]').last();
  assert.equal(await venue.getAttribute('placeholder'),expected);
  if(override) await venue.fill(override);
  await button(p,'Ghi sổ tộc ký').click();
  await p.waitForFunction(([t,v])=>JSON.parse(localStorage.getItem('giapha_events')||'[]').some(e=>e.title===t&&e.location===v),[title,override||expected]);
  console.log('PASS event',title,'location',override||expected);
}
async function run(browser,c,members,expect){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
  const errors=[];
  const label=c?.clanName||'demo seed';
  if(c) await ctx.addInitScript(({config,members})=>{
    if(!localStorage.getItem('giapha_data_version')){
      localStorage.setItem('giapha_data_version','quach_huu_18_24_v2');
      localStorage.setItem('giapha_config',JSON.stringify(config));
      localStorage.setItem('giapha_members',JSON.stringify(members));
      localStorage.setItem('giapha_events','[]');
    }
  },{config:c,members});
  const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await waitCount(p,'giapha_members',members.length);
    await button(p,'Danh Sách Thành Viên').click();
    await button(p,'Khai phả mới').click();
    await p.getByRole('heading',{name:'Khai Sổ Ghi Danh Thành Viên Mới'}).waitFor();
    await defaults(p,expect);
    console.log('PASS member defaults',label,JSON.stringify(expect));
    if(c){
      await formFields(p).first.fill('Synthetic person');
      await button(p,'Ghi sổ phả hệ').click();
      await waitCount(p,'giapha_members',members.length+1);
      const newPerson=(await stored(p,'giapha_members')).find(x=>x.firstName==='Synthetic person');
      assert.equal(newPerson.lastName,expect.last);assert.equal(newPerson.middleName,expect.middle);
      assert.equal(newPerson.branch,expect.branch);assert.equal(newPerson.generation,Number(expect.generation));
      await p.reload({waitUntil:'domcontentloaded'});await waitCount(p,'giapha_members',members.length+1);
      assert.equal((await stored(p,'giapha_config')).clanName,label);
      console.log('PASS saved and reloaded member',label);
      if(c===b){
        await button(p,'Danh Sách Thành Viên').click();
        await p.locator('tbody tr').filter({hasText:existing.fullName}).click();
        await p.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor();
        await button(p,'Thêm Vợ/Chồng').click();
        await defaults(p,{last:'',middle:'',generation:9,branch:'Existing B branch'});
        await button(p,'Đóng bảng phả lục').click();
        console.log('PASS spouse blank surname/middle; inherited generation and branch');
        await p.reload({waitUntil:'domcontentloaded'});await waitCount(p,'giapha_members',members.length+1);
      }
    }else await button(p,'Đóng bảng phả lục').click();
    await button(p,'Sự Kiện & Ngày Giỗ').click();
    const location=c?c.defaultEventLocation:'Từ Đường Dòng Họ Quách Hữu';
    await addEvent(p,'Synthetic default event',location);
    if(c)await addEvent(p,'Synthetic override event',location,'Explicit venue '+label);
    await p.reload({waitUntil:'domcontentloaded'});
    await waitCount(p,'giapha_events',c?2:1);
    assert.equal((await stored(p,'giapha_events'))[0].location,location);
    console.log('PASS event persistence',label);
    if(c===a){
      await button(p,'Thiết Lập Gia Tộc').click();
      await p.getByPlaceholder('Nhập tên dòng họ...').fill('Fixture A renamed');
      await p.getByRole('button',{name:'Ghi lưu thông tin gia tộc'}).click();
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('giapha_config')).clanName==='Fixture A renamed');
      const updated=await stored(p,'giapha_config');
      assert.deepEqual(updated.memberDefaults,{});assert.equal(updated.defaultEventLocation,'');
      await button(p,'Danh Sách Thành Viên').click();await button(p,'Khai phả mới').click();
      await defaults(p,{last:'',middle:'',branch:'',generation:3});
      await formFields(p).first.fill('No surname person');
      await button(p,'Ghi sổ phả hệ').click();
      await waitCount(p,'giapha_members',members.length+2);
      const blankPerson=(await stored(p,'giapha_members')).find(x=>x.firstName==='No surname person');
      assert.equal(blankPerson.fullName,'No surname person');
      assert.equal(blankPerson.lastName,'');assert.equal(blankPerson.middleName,'');
      await p.reload({waitUntil:'domcontentloaded'});
      await button(p,'Sự Kiện & Ngày Giỗ').click();
      await button(p,'Thêm sự kiện / lễ tế mới').click();
      await p.getByPlaceholder('Ví dụ: Lễ dâng hương sửa sang cổng từ đường').fill('No location event');
      assert.equal(await p.locator('form input[type="text"]').last().getAttribute('placeholder'),'Nhập nơi tổ chức (tùy chọn)');
      await button(p,'Ghi sổ tộc ký').click();
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('giapha_events')).some(e=>e.title==='No location event'&&e.location===''));
      console.log('PASS rename clears defaults; blank names and event location persist without old-clan fallback');
    }
    assert.deepEqual(errors,[]);console.log('PASS no JavaScript page errors',label);
  }finally{await ctx.close();}
}
(async()=>{
  const opts={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
  if(process.env.CHROMIUM_EXECUTABLE_PATH)opts.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
  if(process.env.SPARTICUZ_PACKAGE_JSON){
    const c=require('node:module').createRequire(process.env.SPARTICUZ_PACKAGE_JSON)('@sparticuz/chromium').default;
    opts.executablePath=await c.executablePath();opts.args=[...c.args,'--no-sandbox'];
  }
  const browser=await chromium.launch(opts);
  console.log('Chromium',browser.version());
  try{
    await run(browser,a,[],{last:'MauA',middle:'DemA',branch:'Chi A',generation:3});
    await run(browser,b,[existing],{last:'MauB',middle:'DemB',branch:'Chi B',generation:9});
    await run(browser,null,Array(38).fill(null),{last:'Quách',middle:'Hữu',branch:'Dòng chính',generation:24});
    console.log('PASS all 3 independent UI scenarios');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
