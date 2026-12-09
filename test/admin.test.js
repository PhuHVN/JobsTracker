import assert from 'node:assert/strict'
import test from 'node:test'
import { readAdminConfig, verifyAdminLogin } from '../src/admin.js'

const env = {
  VITE_ADMIN_USERNAME: 'admin',
  VITE_ADMIN_PASSWORD: 'secret',
}

test('admin credentials must match the configured username and password', async () => {
  const config = readAdminConfig(env)
  assert.equal(await verifyAdminLogin(config, 'admin', 'secret'), true)
  assert.equal(await verifyAdminLogin(config, 'admin', 'other'), false)
  assert.equal(await verifyAdminLogin(config, 'other', 'secret'), false)
})

test('missing or invalid environment credentials leave login disabled', async () => {
  assert.equal(readAdminConfig({}), null)
  assert.equal(readAdminConfig({ ...env, VITE_ADMIN_PASSWORD: '' }), null)
  assert.equal(await verifyAdminLogin(null, 'admin', 'secret'), false)
})
