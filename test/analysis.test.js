import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { analyze, normalizeUrl, previewJob, toggleBookmark } from '../src/analysis.js'

const samples = JSON.parse(await readFile(new URL('../src/samples.json', import.meta.url)))
const gpt = { provider: 'gpt', key: 'test-key' }
const gptEndpoint = 'https://api.openai.com/v1/chat/completions'

test('verification pages cannot become previews or reach a model from an old preview', async () => {
  const message = 'This website uses a security service to protect against malicious bots.'
  const url = 'https://jobs.example/verify'
  const blocked = { verificationSource: 'job' }
  await assert.rejects(previewJob({ url }, [], [], async () => Response.json({ data: { content: message } })), blocked)
  await assert.rejects(previewJob({ url }, [], [{ url, readerSource: 'url', companyUrl: '', readerText: message }]), blocked)
  await assert.rejects(analyze({ jd: message }, gpt, [], () => assert.fail('unexpected model call')), blocked)
})

test('preview uses only Reader, details use one model call, reopening makes no call', async () => {
  const input = { url: 'https://jobs.example/reader' }
  const calls = []
  const preview = await previewJob(input, [], [], async endpoint => {
    calls.push(endpoint)
    return Response.json({ data: { title: 'Backend Engineer', content: 'Develop services in Go.' } })
  })
  const detail = await analyze({ ...input, jd: preview.readerText, readerSource: 'url' }, gpt, [], async endpoint => {
    calls.push(endpoint)
    return Response.json({ choices: [{ message: { content: '{"title":"Backend Engineer"}' } }] })
  })
  const saved = { ...preview, ...detail, stage: 'detail' }
  assert.equal(await previewJob(input, [], [saved], () => assert.fail('extra request')), saved)
  assert.deepEqual(calls, ['https://r.jina.ai/' + input.url, gptEndpoint])
})

test('long JD evidence is bounded and unchanged inputs reuse the saved result', async () => {
  const input = { jd: 'Required: React. '.repeat(2000) + 'Deadline: tomorrow' }
  const job = await analyze(input, gpt, samples, async (_, options) => {
    const sent = JSON.parse(JSON.parse(options.body).messages[1].content).jd
    assert.ok(sent.length <= 6500)
    assert.ok(sent.endsWith('Deadline: tomorrow'))
    return Response.json({ choices: [{ message: { content: '{"title":"Engineer"}' } }] })
  })
  assert.equal(await analyze(input, gpt, samples, () => assert.fail('redundant API call'), [job]), job)
})

test('fixture URL returns the matching fixture without calling the network', async () => {
  const job = await analyze({ url: `${samples[0].url}?utm_source=test` }, {}, samples, () => assert.fail('unexpected fetch'))
  assert.equal(job.mode, 'demo')
  assert.equal(job.title, samples[0].title)
})

test('unknown URL requires a configured model and never returns demo data', async () => {
  await assert.rejects(analyze({ url: 'https://unknown.example/job' }, {}, samples), /Cài đặt/)
})

test('pasted JD goes to the configured model and only original evidence becomes a source', async () => {
  const url = 'https://jobs.example/backend'
  const input = { url, jd: 'Backend Developer. Công nghệ bắt buộc: Rust.' }
  const job = await analyze(input, gpt, samples, async (endpoint, options) => {
    assert.equal(endpoint, gptEndpoint)
    assert.equal(options.headers.Authorization, 'Bearer test-key')
    assert.equal(JSON.parse(options.body).model, 'gpt-6-luna')
    assert.match(JSON.parse(options.body).messages[1].content, /Rust/)
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      title: 'Backend Developer', required: ['Rust'], sources: [{ url: 'https://invented.example/' }],
    }) } }] })
  })
  assert.deepEqual(job.required, ['Rust'])
  assert.deepEqual(job.sources.map((source) => source.url), [url])
  assert.equal(job.mode, 'live')
})

test('job URLs reject script schemes and strip tracking from fixture comparisons', () => {
  assert.equal(normalizeUrl('javascript:alert(1)'), '')
  assert.equal(normalizeUrl('https://jobs.example/job?utm_medium=test&id=4#apply'), 'https://jobs.example/job?id=4')
})

test('link analysis includes the pages retrieved from both sources', async () => {
  const url = 'https://jobs.example/engineer'
  const companyUrl = 'https://company.example/about'
  const job = await analyze({ url, companyUrl }, gpt, samples, async (target, options) => {
    if (target === url) return new Response('Kỹ sư backend. Công việc: phát triển hệ thống lưu trữ phân tán.')
    if (target === companyUrl) return new Response('Công ty phát triển công cụ quản lý kho hàng và vận chuyển.')
    assert.equal(target, gptEndpoint)
    const evidence = JSON.parse(JSON.parse(options.body).messages[1].content)
    assert.match(evidence.jd, /lưu trữ phân tán/)
    assert.match(evidence.company, /quản lý kho hàng/)
    return Response.json({ choices: [{ message: { content: '{"title":"Kỹ sư backend","companyInfo":"Phát triển công cụ quản lý kho hàng."}' } }] })
  })
  assert.deepEqual(job.sources.map((source) => source.url), [url, companyUrl])
})

test('a blocked job page directs the user to paste the JD', async () => {
  await assert.rejects(
    analyze({ url: 'https://jobs.example/blocked' }, gpt, samples, async () => {
      throw new TypeError('Failed to fetch')
    }),
    /Dán nội dung JD/,
  )
})

test('Gemini sends its key and automatically selected model to Google', async () => {
  const job = await analyze({ jd: 'Backend Developer. Yêu cầu Go.' }, { provider: 'gemini', key: 'gemini-test' }, samples, async (endpoint, options) => {
    assert.equal(endpoint, 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
    assert.equal(options.headers.Authorization, 'Bearer gemini-test')
    assert.equal(JSON.parse(options.body).model, 'gemini-3.5-flash-lite')
    return Response.json({ choices: [{ message: { content: '{"title":"Backend Developer","required":["Go"]}' } }] })
  })
  assert.deepEqual(job.required, ['Go'])
})

test('Claude uses Anthropic Messages and reads its text blocks', async () => {
  const job = await analyze({ jd: 'Frontend Engineer. Yêu cầu React.' }, { provider: 'claude', key: 'claude-test' }, samples, async (endpoint, options) => {
    assert.equal(endpoint, 'https://api.anthropic.com/v1/messages')
    assert.equal(options.headers['x-api-key'], 'claude-test')
    assert.equal(options.headers['anthropic-dangerous-direct-browser-access'], 'true')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'claude-haiku-4-5')
    assert.equal(body.messages[0].role, 'user')
    assert.match(body.system, /JSON/)
    return Response.json({ content: [{ type: 'text', text: '{"title":"Frontend Engineer","required":["React"]}' }] })
  })
  assert.deepEqual(job.required, ['React'])
})

test('bookmark changes preserve the rest of the saved library', () => {
  const first = { id: 'first', title: 'Backend' }
  const second = { id: 'second', title: 'Frontend', bookmarked: true }
  assert.deepEqual(toggleBookmark([first, second], 'first'), [{ ...first, bookmarked: true }, second])
  assert.deepEqual(toggleBookmark([first, second], 'second'), [first, { ...second, bookmarked: false }])
})
