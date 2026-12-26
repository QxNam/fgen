// FGEN-002.03 – baseline browser smoke. Run against a local production preview.
// npm install playwright separately; optionally supply CHROMIUM_EXECUTABLE_PATH.
// No credentials or real user data. All mutations happen in disposable browser contexts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const out = process.env.FGEN_EVIDENCE_DIR || __dirname;
const url = process.env.FGEN_URL || 'http://127.0.0.1:4173';
const results = [], diagnostics = [];
const screenshots = path.join(out,'screenshots');
let browser;
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const shot = async (page, name) => {
  await page.waitForTimeout(250);
  await page.screenshot({path:path.join(screenshots,name+'.png'), animations:'disabled'});
  return 'screenshots/'+name+'.png';
};
const wait = () => ({timeout:4500});
async function check(layout, name, page, fn, image) {
  try {
    const details = await fn();
    const evidence = image ? await shot(page,layout+'-'+image):null;
    results.push({layout,name,status:'PASS',details:details||'',screenshot:evidence});
    console.log('PASS',layout,name,details||'');
  } catch(e) {
    results.push({layout,name,status:'FAIL',details:String(e.message).slice(0,1200)});
    console.log('FAIL',layout,name,String(e.message).slice(0,400));
  }
}
const button = (p,name)=>p.getByRole('button',{name,exact:true});
const title = (p,name)=>p.getByTitle(name,{exact:true});
async function nav(p,layout,tab) {
  const labels={desktop:{home:'Trang Chủ Tộc Môn',tree:'Bản Đồ Cây Gia Phả',list:'Danh Sách Thành Viên',events:'Sự Kiện & Ngày Giỗ',settings:'Thiết Lập Gia Tộc'},mobile:{home:'Trang chủ',tree:'Sơ đồ',list:'Thành viên',events:'Ngày giỗ',settings:'Thiết lập'}};
  await button(p,labels[layout][tab]).click(wait());
  await p.waitForTimeout(200);
}
async function count(p, key) { return p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]').length,key); }
async function waitCount(p,key,value) { await p.waitForFunction(([k,v])=>JSON.parse(localStorage.getItem(k)||'[]').length===v,[key,value],wait());}
async function run(layout,viewport) {
  const context = await browser.newContext({viewport,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',deviceScaleFactor:1,isMobile:layout==='mobile',hasTouch:layout==='mobile'});
  await context.addInitScript(()=>{window.__fgenPrintCalls=0; window.print=()=>{window.__fgenPrintCalls++;};});
  const page=await context.newPage();
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>diagnostics.push({layout,kind:'pageerror',message:e.message}));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')diagnostics.push({layout,kind:m.type(),message:m.text().slice(0,300)});});
  page.on('requestfailed',r=>diagnostics.push({layout,kind:'requestfailed',url:r.url().slice(0,250),message:r.failure()?.errorText}));
  await check(layout,'Home fixture',page,async()=>{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await waitCount(page,'giapha_members',38);
    assert.equal(await count(page,'giapha_events'),0);
    await page.locator('main').waitFor({state:'visible'});
    return '38 members, 0 custom events';
  },'01-home');
  await check(layout,'Vertical tree',page,async()=>{
    await nav(page,layout,'tree');
    await title(page,'Chuyển sang sơ đồ ngang').waitFor({state:'visible'});
    await title(page,'Thu gọn vừa toàn bộ sơ đồ').click();
    assert.ok(await page.getByTitle('Quách Hữu Sừng',{exact:true}).count()>0);
    return 'vertical, fit to viewport';
  },'02-tree-vertical');
  await check(layout,'Horizontal tree',page,async()=>{
    await title(page,'Chuyển sang sơ đồ ngang').click();
    await title(page,'Chuyển sang sơ đồ dọc').waitFor({state:'visible'});
    await title(page,'Thu gọn vừa toàn bộ sơ đồ').click();
    return 'horizontal, fit to viewport';
  },'03-tree-horizontal');
  await check(layout,'Zoom in/out',page,async()=>{
    const indicator=page.locator('button[title="Thu nhỏ"] + span');
    const read=async()=>parseInt(await indicator.innerText());
    const initial=await read();
    await title(page,'Phóng to').click();
    const increased=await read();
    assert.ok(increased>initial,'zoom must increase');
    const evidence=await shot(page,layout+'-04-tree-zoom-in');
    await title(page,'Thu nhỏ').click();
    const decreased=await read();
    assert.ok(decreased<increased,'zoom must decrease');
    return initial+'% → '+increased+'% → '+decreased+'%; '+evidence;
  },'05-tree-zoom-out');
  await check(layout,'Tree member select',page,async()=>{
    await title(page,'Thu gọn vừa toàn bộ sơ đồ').click();
    const root=title(page,'Quách Hữu Sừng').first();
    await root.click();
    await page.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor({state:'visible'});
    assert.ok(await page.getByText('MÃ ĐỊNH DANH: g18_sung',{exact:true}).isVisible());
    return 'root node opens drawer';
  },'06-tree-drawer');
  await check(layout,'Print A4 preview and dispatch',page,async()=>{
    // Reload clears selected member and tab state, while preserving the fixture.
    await page.reload({waitUntil:'domcontentloaded'}); await waitCount(page,'giapha_members',38);
    await nav(page,layout,'tree');
    await title(page,'Bật Chế độ in A4').click();
    await page.getByRole('heading',{name:'Chế độ xem trước Bản in (Khổ giấy A4)'}).waitFor({state:'visible'});
    await button(page,'In Ngay').click();
    assert.equal(await page.evaluate(()=>window.__fgenPrintCalls),1);
    return 'A4 preview, window.print() called once (stub; no printer)';
  },'07-print-preview');
  await check(layout,'Print exit',page,async()=>{
    await button(page,'Thoát').click();
    await title(page,'Bật Chế độ in A4').waitFor({state:'visible'});
    return 'returns to interactive tree';
  });
  await check(layout,'Dark mode',page,async()=>{
    await title(page,'Đổi giao diện').click();
    await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('giapha_darkmode')),'true');
    return 'dark root class and persisted flag';
  },'08-dark');
  await check(layout,'Dark mode persistence',page,async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
    await title(page,'Đổi giao diện').click();
    await page.waitForFunction(()=>!document.documentElement.classList.contains('dark'));
    return 'reload preserves theme; toggles back to light';
  });
  await check(layout,'Member list and search',page,async()=>{
    await nav(page,layout,'list');
    const input=page.getByPlaceholder('Tìm kiếm theo họ tên, tự danh, tên húy...');
    await input.fill('Quách Hữu Sừng');
    const row=page.locator('tr').filter({hasText:'Quách Hữu Sừng'});
    await row.waitFor({state:'visible'});
    assert.equal(await page.locator('tbody tr').count(),1);
    return 'search returns one matching row';
  },'09-list-search');
  await check(layout,'List detail drawer',page,async()=>{
    await page.locator('tr').filter({hasText:'Quách Hữu Sừng'}).click();
    await page.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor({state:'visible'});
    assert.ok(await page.getByText('MÃ ĐỊNH DANH: g18_sung',{exact:true}).isVisible());
    return 'drawer opens for searched member';
  },'10-list-drawer');
  await check(layout,'Edit form opens and cancels',page,async()=>{
    await title(page,'Hiệu chỉnh phả thư & hình ảnh').click();
    await page.getByRole('heading',{name:/Hiệu Chỉnh Phả Thư/}).waitFor({state:'visible'});
    assert.equal(await page.getByPlaceholder('Tên gọi (e.g. Thông)').inputValue(),'Sừng');
    const image=await shot(page,layout+'-11-edit-form');
    await button(page,'Đóng bảng phả lục').click();
    assert.equal(await count(page,'giapha_members'),38);
    return 'prefilled name; cancel leaves fixture unchanged; '+image;
  });
  await check(layout,'Add form opens and persists synthetic member',page,async()=>{
    await page.reload({waitUntil:'domcontentloaded'}); await waitCount(page,'giapha_members',38);
    await nav(page,layout,'list');
    await button(page,'Khai phả mới').click();
    await page.getByRole('heading',{name:'Khai Sổ Ghi Danh Thành Viên Mới'}).waitFor({state:'visible'});
    await page.getByPlaceholder('Họ (e.g. Nguyễn)').fill('Test');
    await page.getByPlaceholder('Tên gọi (e.g. Thông)').fill('FGEN Regression');
    const image=await shot(page,layout+'-12-add-form');
    await button(page,'Ghi sổ phả hệ').click();
    await waitCount(page,'giapha_members',39);
    await page.reload({waitUntil:'domcontentloaded'});
    await waitCount(page,'giapha_members',39);
    return '38 → 39; survives reload; synthetic only; '+image;
  });
  await check(layout,'Event initial screen',page,async()=>{
    await nav(page,layout,'events');
    await button(page,'Thêm sự kiện / lễ tế mới').waitFor({state:'visible'});
    assert.equal(await count(page,'giapha_events'),0);
    return 'no custom events at baseline';
  },'13-events');
  await check(layout,'Add event form and persistence',page,async()=>{
    await button(page,'Thêm sự kiện / lễ tế mới').click();
    await page.getByPlaceholder('Ví dụ: Lễ dâng hương sửa sang cổng từ đường').fill('FGEN smoke event');
    await page.getByPlaceholder('Ví dụ: Nhà thờ tổ Tổ Đường Nam Định').fill('Test fixture');
    const image=await shot(page,layout+'-14-event-form');
    await button(page,'Ghi sổ tộc ký').click();
    await waitCount(page,'giapha_events',1);
    await page.getByText('FGEN smoke event',{exact:true}).waitFor({state:'visible'});
    await page.reload({waitUntil:'domcontentloaded'}); await waitCount(page,'giapha_events',1);
    await nav(page,layout,'events');
    await page.getByText('FGEN smoke event',{exact:true}).waitFor({state:'visible'});
    return '0 → 1; persists on reload; '+image;
  },'15-event-added');
  await check(layout,'Delete synthetic event',page,async()=>{
    page.once('dialog',dialog=>dialog.accept());
    await title(page,'Xóa công việc tự tạo').click();
    await waitCount(page,'giapha_events',0);
    return '1 → 0';
  });
  await check(layout,'Settings navigation',page,async()=>{
    await nav(page,layout,'settings');
    return (await page.locator('main').innerText()).slice(0,160).replace(/\n/g,' ');
  },'16-settings');
  await context.close();
}
(async()=>{
  await fs.mkdir(screenshots,{recursive:true});
  const opt={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
  if(process.env.CHROMIUM_EXECUTABLE_PATH)opt.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
  if(process.env.SPARTICUZ_PACKAGE_JSON) {
    const c=require('node:module').createRequire(process.env.SPARTICUZ_PACKAGE_JSON)('@sparticuz/chromium').default;
    opt.executablePath=await c.executablePath(); opt.args=[...c.args,'--no-sandbox'];
  }
  try{
    browser=await chromium.launch(opt);
    console.log('Chromium',browser.version());
    for(const [layout,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) await run(layout,viewport);
  } catch(e) { diagnostics.push({kind:'fatal',message:String(e.stack||e)}); console.error(e); process.exitCode=1; }
  finally {
    const version=browser?.version()||null;
    await browser?.close();
    await fs.writeFile(path.join(out,'results.json'),JSON.stringify({url,browser:version,results,diagnostics},null,2));
    console.log('Summary',results.filter(r=>r.status==='PASS').length,'/',results.length,'diagnostics',diagnostics.length);
    if(results.some(r=>r.status==='FAIL')||diagnostics.some(x=>x.kind==='pageerror'||x.kind==='fatal'))process.exitCode=1;
  }
})();
