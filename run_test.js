const puppeteer = require('puppeteer');

(async()=>{
  const browser = await puppeteer.launch({args:['--no-sandbox','--disable-setuid-sandbox']});
  const page = await browser.newPage();
  page.on('console', msg=>{ try{ console.log('PAGE LOG:', msg.text()); }catch(e){} });
  page.on('pageerror', err=>{ console.log('PAGE ERROR:', err.message); });
  await page.goto('http://localhost:8000', {waitUntil:'networkidle2'});
  await page.waitForSelector('#start', {timeout:5000});
  const hasStart = await page.evaluate(()=> !!window.startGame);
  console.log('hasStart=' + hasStart);
  if(hasStart){
    await page.evaluate(()=> startGame());
  } else {
    await page.click('#start');
  }
  await new Promise(r=>setTimeout(r,800));
  const menuHidden = await page.evaluate(()=>{
    const m = document.getElementById('menu');
    if(!m) return false;
    return m.classList.contains('hidden') || window.getComputedStyle(m).display === 'none';
  });
  console.log('menuHidden=' + menuHidden);
  await page.screenshot({path:'test-screenshot.png',fullPage:false});
  await browser.close();
})();
