const tasks = chrome.storage.session
const getTask = async tabId => (await tasks.get(String(tabId)))[String(tabId)]

async function finish(tabId, task, result) {
  const reply = await chrome.tabs.sendMessage(task.app, { type: 'jt:result', id: task.id, ...result }, { documentId: task.document }).catch(() => null)
  await tasks.remove(String(tabId))
  if (reply?.received && result.text) {
    const source = await chrome.tabs.get(tabId).catch(() => null)
    if (source?.active) await chrome.tabs.update(task.app, { active: true }).catch(() => {})
  }
}

async function openJob(message, sender) {
  const app = new URL(sender.url)
  const url = new URL(message.url)
  const { appOrigin } = await chrome.storage.local.get('appOrigin')
  if (sender.frameId !== 0 || !sender.tab || ![appOrigin, 'http://localhost:4175', 'http://localhost:5173', 'http://127.0.0.1:4175', 'http://127.0.0.1:5173'].includes(app.origin)) return
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.origin === app.origin) return
  const allowed = await chrome.permissions.contains({ origins: [url.protocol + '//' + url.hostname + '/*'] })
  const tab = await chrome.tabs.create({ url: 'about:blank' })
  await tasks.set({ [tab.id]: { app: sender.tab.id, document: sender.documentId, url: url.href, id: message.id } })
  await chrome.tabs.update(tab.id, { url: allowed ? url.href : chrome.runtime.getURL('consent.html') })
  return { ok: true }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.type === 'open') {
    openJob(message, sender).then(respond, () => respond({ ok: false }))
    return true
  }
  if (message.type === 'capture' && sender.tab && sender.frameId === 0) {
    getTask(sender.tab.id).then(async task => {
      if (!task || new URL(task.url).origin !== new URL(sender.url).origin || typeof message.text !== 'string') return
      await finish(sender.tab.id, task, { text: message.text.slice(0, 18000), title: message.title, url: sender.url })
    })
  }
})

chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  if (change.status !== 'complete') return
  const task = await getTask(tabId)
  if (!task || !tab.url || new URL(tab.url).origin !== new URL(task.url).origin) return
  await chrome.scripting.executeScript({ target: { tabId }, files: ['capture.js'] }).catch(() =>
    finish(tabId, task, { error: 'Chrome chưa cho phép đọc tab này. Kiểm tra quyền truy cập website của tiện ích rồi thử lại.' }))
})
chrome.tabs.onRemoved.addListener(async tabId => {
  const task = await getTask(tabId)
  if (task) await finish(tabId, task, { error: 'Tab tuyển dụng đã đóng trước khi nhận được JD.' })
})
