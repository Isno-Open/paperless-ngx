import { expect, test } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { TEXTS } from '../src/app/components/admin/openpaperless-connectors/openpaperless-texts'

/**
 * The Connectors page against the real OpenPaperless service, through Paperless' relay:
 * the list the service declares, then credentials saved and a connector enabled from the page.
 * The workflow then asks the service itself (not the relay) whether the change reached it.
 *
 * The service has no Internet access in this test (.github/openpaperless-e2e/compose.override.yml): enabling a
 * connector with dummy credentials never reaches a real provider.
 */

const t = TEXTS.en

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const user = required('E2E_ADMIN_USER')
const password = required('E2E_ADMIN_PASSWORD')

/** The fields of the service's connector list this test relies on. */
interface Connector {
  id: string
  name: string
  credentials: string[]
  configured: boolean
  enabled: boolean
}

test('the Connectors page drives the OpenPaperless service', async ({
  page,
  request,
}) => {
  // 1. The relay answers with the service's own list.
  const res = await request.get('/api/openpaperless/', {
    headers: {
      Authorization: `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`,
    },
  })
  expect(res.status(), await res.text()).toBe(200)
  const connectors: Connector[] = await res.json()
  expect(connectors.length).toBeGreaterThan(0)
  const target = connectors.find(
    (c) => c.credentials.length > 0 && !c.configured
  )
  if (!target)
    throw new Error('no connector with credentials left to configure')

  // 2. A real login, as a user would.
  await page.goto('/accounts/login/')
  await page.locator('input[name="login"]').fill(user)
  await page.locator('input[name="password"]').fill(password)
  await page.locator('button[type="submit"]').first().click()
  await page.waitForURL((url) => !url.pathname.startsWith('/accounts/'))

  // 3. Every connector the service declares has its card.
  await page.goto('/connectors')
  for (const c of connectors) {
    await expect(
      page.locator(`[data-connector="${c.id}"] .card-title`)
    ).toHaveText(c.name)
  }

  // 4. Credentials saved from the page, then the connector enabled.
  const card = page.locator(`[data-connector="${target.id}"]`)
  const toggle = card.locator(`[id="enable-${target.id}"]`)
  await expect(toggle).toBeDisabled()
  await card.getByRole('button', { name: t.credentials, exact: true }).click()
  for (const key of target.credentials) {
    await card.locator(`[id="${target.id}-${key}"]`).fill(`e2e-${key}`)
  }
  await card
    .locator('form[data-panel="credentials"]')
    .getByRole('button', { name: t.save, exact: true })
    .click()
  await expect(toggle).toBeEnabled()
  // The reload below must come after the service answered, or it would race the request.
  const enabled = page.waitForResponse(
    (r) =>
      r.request().method() === 'PUT' &&
      new URL(r.url()).pathname === `/api/openpaperless/${target.id}/enabled/`
  )
  await toggle.check()
  expect((await enabled).status()).toBe(200)
  await expect(toggle).toBeChecked()

  // 5. After a reload the page shows what the service kept, not what it remembered itself.
  await page.reload()
  await expect(page.locator(`[id="enable-${target.id}"]`)).toBeChecked()

  writeFileSync(required('E2E_RESULT_FILE'), target.id)
})
