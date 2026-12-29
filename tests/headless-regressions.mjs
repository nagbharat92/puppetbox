import {chromium} from 'playwright-core';import fs from 'node:fs/promises';
// Same Chrome as the managed automation profile, isolated ephemeral test contexts.
for(const [file,url] of [['browser.mjs','/'],['head-browser.mjs','/head.html'],['talking-browser.mjs','/talking.html']]){
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});const page=await browser.newPage();await page.goto((process.env.PUPPET_BASE||'http://127.0.0.1:5178')+url);
 const original=(await fs.readFile(new URL(file,import.meta.url),'utf8')).replaceAll('127.0.0.1:5178',new URL(process.env.PUPPET_BASE||'http://127.0.0.1:5178').host);
 // Reuse the existing suite unchanged except its unavailable CDP connection.
 const adapted=original.replace(/const browser\s*=\s*await chromium\.connectOverCDP\([^;]+\);/, 'const browser=globalThis.__puppetRegressionBrowser;');
 if(adapted===original)throw Error(`Missing browser connection in ${file}`);
 const runtime=new URL(`.headless-${file}`,import.meta.url);globalThis.__puppetRegressionBrowser=browser;
 try{await fs.writeFile(runtime,adapted);console.log(`SUITE ${file}`);await import(runtime.href+'?'+Date.now());}finally{await browser.close();await fs.unlink(runtime);delete globalThis.__puppetRegressionBrowser;}
}
