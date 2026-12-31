const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'

async function verify(browser, width, colorScheme) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    colorScheme,
    permissions: ['clipboard-read', 'clipboard-write']
  })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    async function visit(path) {
      const response = await page.goto(base + path)
      assert.equal(response.status(), 200, path)
      await page.waitForFunction(() => {
        const app = document.querySelector('#__nuxt')?.__vue_app__
        return app && !app.config.globalProperties.$nuxt?.isHydrating
      })
    }
    await visit('/')
    const install = page.getByRole('link', { name: 'Как установить', exact: true })
    assert.ok(await install.isVisible())
    assert.equal(await install.getAttribute('href'), 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/')
    const themeButton = page.locator('.starter-theme-switch')
    if (!(await page.locator('html').evaluate((html, theme) => html.classList.contains(theme), colorScheme))) {
      await themeButton.click()
    }
    await page.waitForFunction(theme => document.documentElement.classList.contains(theme), colorScheme)
    await page.waitForFunction(theme => document.querySelector('meta[name="theme-color"]')?.content === (theme === 'dark' ? '#18181b' : '#ffffff'), colorScheme)
    await themeButton.click()
    await page.waitForFunction(theme => document.documentElement.classList.contains(theme === 'dark' ? 'light' : 'dark'), colorScheme)
    await themeButton.click()
    await page.waitForFunction(theme => document.documentElement.classList.contains(theme), colorScheme)
    assert.equal(await page.getByRole('tab', { name: 'AI', exact: true }).getAttribute('aria-selected'), 'true')
    await page.getByRole('button', { name: 'Скопировать промпт' }).click()
    await page.getByRole('button', { name: 'Скопировано', exact: true }).waitFor()
    const prompt = await page.evaluate(() => navigator.clipboard.readText())
    assert.ok(prompt.startsWith('/goal'))
    assert.ok(prompt.includes('AGENTS.md'))
    assert.ok(prompt.includes('Вайбкод, свой сервер или другой способ'))
    assert.ok(prompt.includes('https://github.com/bx-shef/b24-ui-template-starter/tree/main'))
    const positions = async () => page.evaluate(() => ['h1', '[role="tablist"]'].map(selector =>
      document.querySelector(selector).getBoundingClientRect().top + scrollY))
    const initial = await positions()
    const checkTop = async () => {
      const current = await positions()
      assert.ok(current.every((y, index) => Math.abs(y - initial[index]) <= 2), JSON.stringify({ initial, current }))
    }
    await page.getByRole('tab', { name: 'AI', exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Скопировать команды' }).waitFor()
    await checkTop()
    await page.getByRole('button', { name: 'Скопировать команды' }).click()
    await page.getByRole('status').filter({ hasText: 'Скопировано.' }).waitFor()
    await page.getByRole('button', { name: 'Скопировано', exact: true }).waitFor()
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')
    assert.ok(copied.startsWith('git clone --branch main https://github.com/bx-shef/'))
    assert.doesNotMatch(copied, /git (switch|checkout)/)
    assert.ok(copied.includes('npm ci\nnpm run dev'))
    await page.getByRole('tab', { name: 'Пример Vue' }).click()
    await page.getByRole('button', { name: 'Скопировать пример' }).waitFor()
    await checkTop()
    await page.getByRole('button', { name: 'Скопировать пример' }).click()
    await page.getByRole('button', { name: 'Скопировано', exact: true }).waitFor()
    assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes('<B24Button'))
    await page.getByRole('tab', { name: 'Быстрый старт' }).click()
    await page.getByRole('button', { name: 'Скопировать команды' }).waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), 'ru')
    assert.ok((await page.title()).includes('Bitrix24 UI'))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    assert.equal(await page.locator('iframe[title="Анонимная статистика демо"]').count(), 0)
    assert.equal(await page.locator('link[rel="manifest"]').count(), 0)
    assert.equal(await page.locator('meta[property="og:image"]').count(), 1)
    assert.equal(await page.locator('link[rel="apple-touch-icon"]').count(), 1)
    assert.equal(await page.locator('link[rel="canonical"]').count(), 1)
    assert.equal(await page.locator('meta[name="description"]').count(), 1)
    await page.getByRole('button', { name: 'О шаблоне' }).click()
    assert.equal(await page.getByRole('menuitem', { name: /Разрешить статистику/ }).count(), 0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Документация', exact: true }).click()
    await page.getByRole('menuitem', { name: 'REST API', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    const aligned = await page.evaluate(() => {
      const header = document.querySelector('.starter-header [data-slot="container"]')?.getBoundingClientRect()
      const content = document.querySelector('.starter-main [data-slot="container"]')?.getBoundingClientRect()
      const footer = document.querySelector('.starter-container')?.getBoundingClientRect()
      return header && content && footer &&
        Math.abs(header.left - content.left) <= 1 &&
        Math.abs(header.right - content.right) <= 1 &&
        Math.abs(header.left - footer.left) <= 1 &&
        Math.abs(header.right - footer.right) <= 1
    })
    assert.ok(aligned, 'Header, main and footer have the same width')
    await page.keyboard.press('Tab')
    assert.ok(await page.evaluate(() => document.activeElement !== document.body))
    await page.getByRole('button', { name: /Starter — шаблоны/ }).click()
    await page.getByRole('menuitem', { name: 'Dashboard', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#features [data-slot=features] > li').count(), 6)
    const fork = page.getByRole('link', { name: 'Создать форк', exact: true })
    assert.equal(await fork.getAttribute('href'), 'https://github.com/bx-shef/b24-ui-template-starter/fork')
    assert.equal(await fork.getAttribute('target'), '_blank')
    const icon = fork.locator('[data-slot=leadingIcon]')
    assert.ok((await icon.boundingBox()).width <= 22)
    const features = page.locator('#features [data-slot=features] [data-slot=description]')
    assert.ok(await features.evaluateAll(nodes => nodes.length === 6 && nodes.every(el => parseFloat(getComputedStyle(el).fontSize) >= 15)))
    const source = page.getByRole('link', { name: 'Открыть на GitHub', exact: true })
    assert.ok(await source.evaluate(el => parseFloat(getComputedStyle(el).borderTopWidth) >= 1))
    if (width === 1440) {
      const heading = await page.locator('#features h2').boundingBox()
      const buttons = await fork.boundingBox()
      const lastFeature = await features.evaluateAll(nodes => Math.max(...nodes.map(el => el.getBoundingClientRect().bottom)))
      const callToAction = await page.locator('main h2').last().boundingBox()
      assert.ok(heading.y - buttons.y - buttons.height <= 128)
      assert.ok(callToAction.y - lastFeature <= 128)
      assert.ok(heading.y + heading.height + await page.evaluate(() => scrollY) <= 900)
    }
    assert.deepEqual(errors, [])
    console.log('PASS', width, colorScheme)
  } finally {
    await context.close()
  }
}

async function verifyMissingPage(browser, colorScheme) {
  const page = await browser.newPage({ colorScheme })
  try {
    const response = await page.goto(base + '/audit-missing-route')
    assert.equal(response.status(), 404)
    await page.getByRole('heading', { name: 'Страница не найдена', exact: true }).waitFor()
    await page.locator('html.' + colorScheme).waitFor()

    const preference = colorScheme === 'light' ? 'dark' : 'light'
    await page.evaluate(theme => localStorage.setItem('bitrix24-starter-b24ui-nuxt', theme), preference)
    assert.equal((await page.reload()).status(), 404)
    await page.locator('html.' + preference).waitFor()
    await page.getByRole('link', { name: 'На главную', exact: true }).click()
    await page.waitForURL(base + '/')
    await page.locator('html.' + preference).waitFor()
  } finally {
    await page.close()
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    for (const theme of ['light', 'dark']) await verifyMissingPage(browser, theme)
    for (const width of [320, 390, 768, 1440]) {
      for (const theme of ['light', 'dark']) await verify(browser, width, theme)
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
