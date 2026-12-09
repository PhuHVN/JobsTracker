const field = document.querySelector('#url')
const status = document.querySelector('#status')
chrome.storage.local.get('appOrigin').then(({ appOrigin }) => {
  if (!field.value && appOrigin) field.value = appOrigin
})
document.querySelector('form').onsubmit = async event => {
  event.preventDefault()
  try {
    const url = new URL(field.value)
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Nhập địa chỉ HTTPS của JobTracker.')
    const pattern = 'https://' + url.hostname + '/*'
    if (!await chrome.permissions.request({ origins: [pattern] })) throw new Error('Cần cấp quyền kết nối website này.')
    const id = 'jobtracker-deploy'
    const script = { id, matches: [pattern], js: ['bridge.js'], runAt: 'document_idle' }
    const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [id] })
    if (registered.length) await chrome.scripting.updateContentScripts([script])
    else await chrome.scripting.registerContentScripts([script])
    await chrome.storage.local.set({ appOrigin: url.origin })
    status.textContent = 'Đã kết nối. Hãy tải lại tab JobTracker.'
  } catch (error) {
    status.textContent = error.message
  }
}
