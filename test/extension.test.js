import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import { previewJob } from '../src/analysis.js'

test('extension waits for verification, then delivers visible JD text without a model or Reader call', async () => {
  const script = await readFile(new URL('../extension/capture.js', import.meta.url), 'utf8')
  const body = { innerText: 'This website uses a security service to protect against malicious bots.' }
  const messages = []
  let poll
  vm.runInNewContext(script, {
    document: { title: 'Job', body, querySelector: () => null },
    chrome: { runtime: { sendMessage: msg => messages.push(msg) } },
    setInterval: callback => { poll = callback; return 1 },
    clearInterval() {},
  })
  assert.equal(messages.length, 0)
  body.innerText = 'Job description\n' + 'Develop and maintain web applications. '.repeat(6)
  poll()
  assert.equal(messages.length, 1)
  const url = 'https://jobs.example/developer'
  const preview = await previewJob({ url, jd: messages[0].text, readerSource: 'extension' }, [], [], () => assert.fail('unexpected network call'))
  assert.equal(preview.stage, 'preview')
  assert.equal(preview.readerSource, 'extension')
  assert.equal(preview.url, url)
})
