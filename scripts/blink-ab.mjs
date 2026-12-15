// 同一個体・同一カメラで blink weight だけ 0/1 に切り替えて撮る（駆動は止める）
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const browser = await chromium.launch({ args: ['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 700, height: 700 } })
const u = new URL(process.env.URL ?? 'http://localhost:5180/')
u.searchParams.set('nolively', '1')
await page.goto(u.toString())
await page.waitForFunction(() => !!globalThis.__portrait, undefined, { timeout: 60000 })
await page.waitForFunction(() => { let n=0; globalThis.__scene.traverse(o=>{if(o.type==='VRMExpression')n++}); return n>0 }, undefined, { timeout: 60000 })
await page.waitForTimeout(2500)
fs.mkdirSync('out', { recursive: true })
const dist = Number(process.env.DIST ?? 0.42), dy = Number(process.env.DY ?? 0.075)
for (const [w, name] of [[0, 'ab_open.png'], [1, 'ab_closed.png']]) {
  await page.evaluate((wv) => {
    globalThis.__scene.traverse(o => { if (o.name === 'VRMExpression_blink') o.weight = wv })
  }, w)
  await page.waitForTimeout(250)  // vrm.update() が適用するのを待つ
  const url = await page.evaluate(([d, o]) => globalThis.__portrait(d, o), [dist, dy])
  fs.writeFileSync(`out/${name}`, Buffer.from(url.split(',')[1], 'base64'))
}
console.log('撮影完了')
await browser.close()
