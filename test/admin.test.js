import assert from 'node:assert/strict'
import test from 'node:test'
import { readAdminConfig, verifyAdminLogin } from '../src/admin.js'

const env = {
  VITE_ADMIN_USERNAME: 'admin',
  VITE_ADMIN_PASSWORD_SHA256: '2bb80d537b1da3e38bd30361aa855686bde0eacd7162fef6a25fe97bf527a25b',
}

test('admin credentials must match the configured username and password digest', async () => {
  const config = readAdminConfig(env)
  assert.equal(await verifyAdminLogin(config, 'admin', 'secret'), true)
  assert.equal(await verifyAdminLogin(config, 'admin', 'other'), false)
  assert.equal(await verifyAdminLogin(config, 'other', 'secret'), false)
})

test('missing or invalid environment credentials leave login disabled', async () => {
  assert.equal(readAdminConfig({}), null)
  assert.equal(readAdminConfig({ ...env, VITE_ADMIN_PASSWORD_SHA256: 'bad' }), null)
  assert.equal(await verifyAdminLogin(null, 'admin', 'secret'), false)
})
