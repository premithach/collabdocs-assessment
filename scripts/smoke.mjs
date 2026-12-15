import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const { chromium } = createRequire(import.meta.url)('playwright-core')
const baseURL = new URL(process.argv[2] || 'http://localhost:3000').origin
const write = process.argv.includes('--write')
const out = process.env.SMOKE_SCREENSHOTS
if (out) mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(20000)
  const errors = []
  const foreign = new Set()
  page.on('pageerror', error => errors.push(error.name))
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().includes('Failed to load resource')) errors.push('console error')
  })
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== baseURL) foreign.add(new URL(request.url()).origin)
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const link = name => page.getByRole('link', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const ed = page.locator('.tiptap')
  const title = page.getByLabel('Document title')
  const clean = () => page.getByText('All changes saved', { exact: true }).waitFor()
  const ready = () => page.locator('.list,.empty').first().waitFor()
  const screen = async name => {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflow')
    if (out) await page.screenshot({ path: join(out, name + '.png') })
  }
  const switchTo = async user => {
    await page.getByRole('button', { name: /Switch demo user/ }).click()
    await page.locator('.menu button').filter({ hasText: user.email }).click()
    await ready()
  }
  const health = await page.request.get('/api/health', { timeout: 120000 })
  assert.equal(health.status(), 200)
  const users = await (await page.request.get('/api/users')).json()
  assert.deepEqual(users.map(u => u.name), ['Alex Morgan', 'Priya Shah', 'Sam Rivera'])
  const [alex, priya, sam] = users
  await page.goto('/')
  await ready()
  await switchTo(priya)
  await page.reload()
  await ready()
  assert.equal(await page.evaluate(() => localStorage.getItem('collabdocs.user')), priya.id)
  await switchTo(sam)
  await switchTo(alex)
  console.log('Healthy origin, identities and persistence passed')
  if (write) {
    const created = page.waitForResponse(r => r.url().endsWith('/api/documents') && r.request().method() === 'POST')
    await button('New document').dblclick()
    const result = await created
    assert.equal(result.status(), 201)
    const doc = await result.json()
    assert.equal(doc.ownerId, alex.id)
    const route = '/documents/' + doc.id
    const row = page.locator('a[href="' + route + '"]')
    await clean()
    const name = 'Sample · Team meeting notes'
    await title.fill(name)
    await ed.click()
    const type = text => page.keyboard.insertText(text)
    const key = chord => page.keyboard.press(chord)
    const line = async (text, heading) => {
      await type(text)
      if (heading) await button('Heading ' + heading).click()
      await key('End')
      await key('Enter')
    }
    await line('Team meeting notes', 1)
    await line('Review the shared draft and agree on next steps.')
    await line('Agenda', 2)
    for (const [shortcut, word] of [['b','Decide'],['i','review'],['u','publish']]) {
      await key('Control+' + shortcut)
      await type(word)
      await key('Control+' + shortcut)
      await type(' ')
    }
    await key('Enter')
    await button('Bulleted list').click()
    await line('Discuss open questions')
    await line('Confirm reviewers')
    await key('Enter')
    await line('Next steps', 3)
    await button('Numbered list').click()
    await line('Collect feedback')
    await line('Update the draft')
    await key('Enter')
    const saved = page.waitForResponse(r => r.request().method() === 'PATCH')
    await key('Control+s')
    assert.equal((await saved).status(), 200)
    await clean()
    await type('Ready for review.')
    await page.getByText('Unsaved changes', { exact: true }).waitFor()
    await clean()
    await page.reload()
    await clean()
    assert.equal(await title.inputValue(), name)
    assert((await ed.innerText()).includes('Ready for review.'))
    for (const tag of ['h1','h2','h3','strong','em','u','ol','ul','p']) assert(await ed.locator(tag).count(), tag)
    await screen('Editor')
    console.log('Creation, rename, formatting, manual save, autosave and direct refresh passed')
    await button('Share').click()
    await dialog.locator('select').selectOption(priya.id)
    await dialog.getByRole('button', { name:'Share', exact:true }).click()
    await dialog.getByText(/can now edit/).waitFor()
    const grant = '/api' + route + '/shares/' + priya.id
    let revoked = false
    try {
      for (const width of [320,390,768,1024,1440]) {
        await page.setViewportSize({ width, height:width < 500 ? 740 : 900 })
        assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().bottom <= innerHeight))
        await screen('Sharing-' + width)
      }
      await button('Done').click()
      await switchTo(priya)
      assert.equal(await row.count(), 0)
      await link('Shared with me').click()
      await row.waitFor()
      assert((await row.innerText()).includes(alex.name))
      await row.click()
      await clean()
      assert(await title.evaluate(n => n.readOnly))
      assert.equal(await button('Share').count(), 0)
      await ed.focus()
      await key('Control+End')
      await type(' Reviewed by Priya.')
      await page.getByText('Unsaved changes', { exact: true }).waitFor()
      await clean()
      await switchTo(alex)
      await row.click()
      await clean()
      assert((await ed.innerText()).includes('Reviewed by Priya.'))
      await button('Share').click()
      await button('Remove access for Priya Shah').click()
      await button('Remove access').click()
      await dialog.getByText('Only you have access.').waitFor()
      revoked = true
      await button('Done').click()
    } finally {
      if (!revoked) await page.request.delete(grant, { headers:{ 'X-User-Id':alex.id } })
    }
    await switchTo(priya)
    await link('Shared with me').click()
    await ready()
    assert.equal(await row.count(), 0)
    await page.goto(route)
    await page.getByRole('alert').getByText(/Access was removed/).waitFor()
    assert.equal(await ed.count(),0)
    await page.goto('/')
    await ready()
    await switchTo(alex)
    console.log('Sharing, editor autosave, revocation, denied direct URL passed')
    for (const ext of ['txt','md']) {
      await button('Import file').click()
      const stem = 'Sample · ' + (ext === 'md' ? 'Markdown' : 'Text') + ' import'
      const source = ext === 'md' ? '# Project outline\n\n**Goal**: gather feedback.\n\n- Review\n- Revise' : 'Meeting summary\nSecond line\n\nFeedback welcome.'
      await dialog.locator('input').setInputFiles({ name:stem+'.'+ext, mimeType:'text/plain', buffer:Buffer.from(source) })
      await dialog.getByText('Ready to import').waitFor()
      await screen('Import-' + ext)
      await button('Import document').click()
      await clean()
      await page.reload()
      await clean()
      assert.equal(await title.inputValue(), stem)
      assert.equal(await ed.locator(ext === 'md' ? 'strong' : 'br').count(), 1)
      if (ext === 'md') assert.equal(await ed.locator('ul').count(),1)
      await link('Back to documents').click()
      await ready()
    }
    console.log('Both imports and persisted formatting passed')
    for (const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({ width, height:width < 500 ? 740 : 900 })
      await screen('Dashboard-' + width)
      await row.click()
      await clean()
      assert(await button('Bold').isVisible())
      await screen('Editor-' + width)
      await link('Back to documents').click()
      await ready()
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(foreign.size,0)
  console.log('Browser checks passed. No unexpected console errors or cross-origin requests.')
} finally {
  await browser.close()
}
