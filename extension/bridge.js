if (['4175', '5173'].includes(location.port)) {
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
