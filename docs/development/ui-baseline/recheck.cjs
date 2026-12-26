// Independent retests of initially failed/timed-out UI interactions.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.FGEN_EVIDENCE_DIR||__dirname,url=process.env.FGEN_URL||'http://127.0.0.1:4173';
const results=[],diags=[];
const button=(p,n)=>p.getByRole('button',{name:n,exact:true}),title=(p,n)=>p.getByTitle(n,{exact:true});
const opts={headless:true,args:['--no-sandbox','--disable-dev-shm-usage']};
if(process.env.CHROMIUM_EXECUTABLE_PATH)opts.executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
async function screenshot(p,name){
  const f='screenshots/'+name+'.png'; await p.screenshot({path:path.join(out,f),timeout:20000});return f;
}
const geometry=async loc=>loc.evaluate(el=>{
  const r=el.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2;
  const hit=document.elementFromPoint(x,y);
  return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),viewport:[innerWidth,innerHeight],hit:hit?hit.tagName+' '+String(hit.className).slice(0,100):null,inside:!!hit&&el.contains(hit)};
});
async function run(browser,layout,ctx,group){
  const p=await ctx.newPage();p.setDefaultTimeout(10000);
  p.on('pageerror',e=>diags.push({layout,group,message:e.message}));
  let files=[],details=[];
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>JSON.parse(localStorage.getItem('giapha_members')||'[]').length===38);
    async function nav(tab){const l=layout==='desktop'?{tree:'Bản Đồ Cây Gia Phả',list:'Danh Sách Thành Viên'}:{tree:'Sơ đồ',list:'Thành viên'};await button(p,l[tab]).click();}
    if(group==='home-dark'){
      files.push(await screenshot(p,layout+'-recheck-home'));
      await title(p,'Đổi giao diện').click();
      await p.waitForFunction(()=>document.documentElement.classList.contains('dark'));
      files.push(await screenshot(p,layout+'-recheck-dark'));
      await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.documentElement.classList.contains('dark'));
      details.push('theme persists after reload');
    }else if(group==='list-drawer-edit'){
      await nav('list');
      await p.getByPlaceholder('Tìm kiếm theo họ tên, tự danh, tên húy...').fill('Quách Hữu Sừng');
      let row=p.locator('tbody tr').filter({hasText:'Quách Hữu Sừng'});
      await row.waitFor({state:'visible'});assert.equal(await p.locator('tbody tr').count(),1);
      files.push(await screenshot(p,layout+'-recheck-list'));
      await row.click();await p.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor({state:'visible'});
      files.push(await screenshot(p,layout+'-recheck-drawer'));
      await title(p,'Hiệu chỉnh phả thư & hình ảnh').click();
      await p.getByRole('heading',{name:/Hiệu Chỉnh Phả Thư/}).waitFor({state:'visible'});
      assert.equal(await p.getByPlaceholder('Tên gọi (e.g. Thông)').inputValue(),'Sừng');
      files.push(await screenshot(p,layout+'-recheck-edit-form'));
      await button(p,'Đóng bảng phả lục').click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('giapha_members')).length),38);
      details.push('search 1 match; drawer g18_sung; prefilled edit/cancel, count remains 38');
    }else if(group==='tree-select'){
      await nav('tree');
      await title(p,'Thu gọn vừa toàn bộ sơ đồ').click();await p.waitForTimeout(700);
      const root=title(p,'Quách Hữu Sừng').first();details.push('vertical root: '+JSON.stringify(await geometry(root)));
      try{await root.click({timeout:4000});await p.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor({state:'visible',timeout:4000});files.push(await screenshot(p,layout+'-recheck-tree-drawer'));details.push('vertical root selection successful');}
      catch(e){details.push('vertical root selection failed: '+e.message.slice(0,450));}
      await p.reload({waitUntil:'domcontentloaded'});await nav('tree');
      await title(p,'Chuyển sang sơ đồ ngang').click();await title(p,'Thu gọn vừa toàn bộ sơ đồ').click();await p.waitForTimeout(900);
      const hr=title(p,'Quách Hữu Sừng').first();details.push('horizontal root: '+JSON.stringify(await geometry(hr)));
      files.push(await screenshot(p,layout+'-recheck-horizontal'));
      await hr.click({timeout:6000});await p.getByRole('heading',{name:'Lược Sử Thành Viên'}).waitFor({state:'visible',timeout:5000});
      files.push(await screenshot(p,layout+'-recheck-horizontal-drawer'));details.push('horizontal root selection successful');
    }else if(group==='print'){
      await nav('tree');await title(p,'Bật Chế độ in A4').click();await p.getByRole('heading',{name:'Chế độ xem trước Bản in (Khổ giấy A4)'}).waitFor({state:'visible'});
      files.push(await screenshot(p,layout+'-recheck-print'));
      details.push('print button '+JSON.stringify(await geometry(button(p,'In Ngay'))));
      details.push('exit button '+JSON.stringify(await geometry(button(p,'Thoát'))));
      await button(p,'In Ngay').click({timeout:6000});assert.equal(await p.evaluate(()=>window.__fgenPrintCalls),1);
      await button(p,'Thoát').click({timeout:6000});await title(p,'Bật Chế độ in A4').waitFor({state:'visible'});
      details.push('window.print stub called and exited');
    }
    results.push({layout,group,status:'PASS',files,details});
    console.log('RECHECK PASS',layout,group,details.join('; '));
  }catch(e){
    try{files.push(await screenshot(p,layout+'-recheck-'+group+'-failure'));}catch{}
    results.push({layout,group,status:'FAIL',files,details,error:String(e.message).slice(0,1800)});
    console.log('RECHECK FAIL',layout,group,String(e.message).slice(0,350),details.join('; '));
  }finally{await p.close();}
}
(async()=>{
  if(process.env.SPARTICUZ_PACKAGE_JSON){const c=require('node:module').createRequire(process.env.SPARTICUZ_PACKAGE_JSON)('@sparticuz/chromium').default;opts.executablePath=await c.executablePath();opts.args=[...c.args,'--no-sandbox'];}
  const b=await chromium.launch(opts);
  try{
    for(const [layout,viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) {
      // Fresh storage for each group; eliminate cascade from print mode or form mutation.
      for(const group of ['home-dark','list-drawer-edit','tree-select','print']){
        if((layout==='desktop'&&group==='print')||(layout==='mobile'&&group==='list-drawer-edit'))continue;
        const ctx=await b.newContext({viewport,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',deviceScaleFactor:1,isMobile:layout==='mobile',hasTouch:layout==='mobile'});
        await ctx.addInitScript(()=>{window.__fgenPrintCalls=0;window.print=()=>{window.__fgenPrintCalls++;};});
        await run(b,layout,ctx,group);await ctx.close();
      }
    }
  }finally{await b.close();await fs.writeFile(path.join(out,'recheck-results.json'),JSON.stringify({results,diags},null,2));}
})();
