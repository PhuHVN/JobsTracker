async function connectBridge() {
  const local = location.protocol === 'http:' && ['127.0.0.1','localhost'].includes(location.hostname) && ['4175','5173'].includes(location.port)
  if (!local && (await chrome.storage.local.get('appOrigin')).appOrigin !== location.origin) return
  document.documentElement.dataset.jobtrackerReader = '1'
  window.addEventListener('message', async event => {
    if (event.source !== window || event.origin !== location.origin || event.data?.type !== 'jt:open') return
    const { id, url } = event.data
    try {
      const reply = await chrome.runtime.sendMessage({ type: 'open', id, url })
      if (!reply?.ok) throw new Error()
    } catch {
      window.postMessage({ type: 'jt:result', id, error: 'Không mở được tiện ích. Hãy tải lại JobTracker và thử lại.' }, location.origin)
    }
  })
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message.type === 'jt:result') {
      window.postMessage(message, location.origin)
      respond({ received: true })
    }
  })
}
connectBridge()
