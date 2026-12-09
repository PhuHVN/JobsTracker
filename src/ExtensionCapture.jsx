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
      setNotice('Trong trang Tiện ích của Chrome hoặc Edge, bật Chế độ nhà phát triển, chọn Tải tiện ích đã giải nén và mở thư mục extension trong dự án. Sau đó tải lại JobTracker.')
      return
    }
    const id = crypto.randomUUID()
    setRequest(id)
    setNotice('Hoàn tất xác minh trong tab vừa mở. Giữ tab JobTracker mở để nhận JD.')
    window.postMessage({ type: 'jt:open', id, url }, location.origin)
  }
  return <div className="provider-row"><Button type="button" variant="outline" disabled={Boolean(request)} onClick={open}>{request ? 'Đang chờ JD…' : 'Mở tin để xác minh'}</Button>{notice && <p role="status">{notice}</p>}</div>
}
