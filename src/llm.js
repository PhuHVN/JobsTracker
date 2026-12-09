export const LLM_PROVIDERS = [
  { id: 'gpt', label: 'GPT', endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-6-luna' },
  { id: 'gemini', label: 'Gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-3.5-flash-lite' },
  { id: 'claude', label: 'Claude', endpoint: 'https://api.anthropic.com/v1/messages', model: 'claude-haiku-4-5' },
]

export async function complete(provider, key, instructions, evidence, fetcher) {
  const messages = [{ role: 'user', content: evidence }]
  const anthropic = provider.id === 'claude'
  const headers = anthropic ? {
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  } : { Authorization: `Bearer ${key}` }
  const body = anthropic
    ? { model: provider.model, system: instructions, messages, max_tokens: 3000 }
    : {
        model: provider.model,
        messages: [{ role: 'system', content: instructions }, ...messages],
        ...(provider.id === 'gpt' ? { reasoning_effort: 'none', max_completion_tokens: 3000 } : {}),
      }

  let response
  try {
    response = await fetcher(provider.endpoint, {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error(`Không kết nối được ${provider.label}. Kiểm tra mạng và quyền gọi API từ trình duyệt.`)
  }
  if (!response.ok) throw new Error(`${provider.label} trả về lỗi HTTP ${response.status}. Kiểm tra API key, hạn mức và quyền truy cập model.`)

  try {
    const result = await response.json()
    return anthropic
      ? result.content.filter((block) => block.type === 'text').map((block) => block.text).join('\n')
      : result.choices[0].message.content
  } catch {
    throw new Error(`${provider.label} chưa trả về nội dung đúng định dạng. Hãy thử phân tích lại.`)
  }
}
