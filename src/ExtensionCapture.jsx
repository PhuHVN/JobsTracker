import { useEffect, useState } from 'react'
import { Button } from './components/ui/button'

export default function ExtensionCapture({ url, onCapture }) {
  const [request, setRequest] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!request) return
    function receive(event) {
      const data = event.data
      if (event.origin !== location.origin || event.source !== window || data?.type !== 'jt:result' || data.id !== request) return
      setRequest('')
      if (data.error) setNotice(data.error)
      else if (typeof data.text === 'string' && data.text.trim()) onCapture(data)
    }
    window.addEventListener('message', receive)
    const timeout = setTimeout(() => {
      setRequest('')
      setNotice('Chưa nhận được JD. Kiểm tra tab tuyển dụng hoặc dùng Dán nội dung JD.')
    }, 300000)
    return () => { window.removeEventListener('message', receive); clearTimeout(timeout) }
  }, [request, onCapture])

  function open() {
    if (!document.documentElement.dataset.jobtrackerReader) {
      setNotice('Chưa kết nối tiện ích. Nếu đã cài bản 1.1, bấm biểu tượng JobTracker, nhập địa chỉ website này rồi tải lại trang. Nếu chưa cài, tải ZIP bên dưới, giải nén và dùng Load unpacked trên trang quản lý tiện ích.')
      return
    }
    const id = crypto.randomUUID()
    setRequest(id)
    setNotice('Hoàn tất xác minh trong tab vừa mở. Giữ tab JobTracker mở để nhận JD.')
    window.postMessage({ type: 'jt:open', id, url }, location.origin)
  }
  return <div className="provider-row"><Button type="button" variant="outline" disabled={Boolean(request)} onClick={open}>{request ? 'Đang chờ JD…' : 'Mở tin để xác minh'}</Button>{notice && <p role="status">{notice}</p>}{notice && !document.documentElement.dataset.jobtrackerReader && <a download href={import.meta.env.BASE_URL + 'jobtracker-extension.zip'}>Tải tiện ích Chrome / Edge (.zip)</a>}</div>
}
