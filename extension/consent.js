async function init() {
  const tab = await chrome.tabs.getCurrent()
  const key = String(tab.id)
  const task = (await chrome.storage.session.get(key))[key]
  if (!task) return
  const url = new URL(task.url)
  document.querySelector('#host').textContent = url.hostname
  const button = document.querySelector('#allow')
  button.disabled = false
  button.onclick = async () => {
    if (await chrome.permissions.request({ origins: [url.protocol + '//' + url.hostname + '/*'] })) {
      await chrome.tabs.update(tab.id, { url: task.url })
    } else {
      document.querySelector('#status').textContent = 'Cần quyền đọc website này để tự gửi JD.'
    }
  }
}
init()
