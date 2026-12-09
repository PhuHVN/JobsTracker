import { useState } from 'react'
import { Bookmark, BriefcaseBusiness, ChevronRight, FileText, ListFilter, Plus, Search } from 'lucide-react'

export default function Dashboard({ jobs, onAdd, onOpen, onUpdate }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const visible = jobs.filter(job =>
    (filter === 'all' || (filter === 'saved' ? job.bookmarked : job.mode === 'live')) &&
    [job.title, job.company].join(' ').toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))
  )
  const metrics = [
    ['Tổng số job', jobs.length, BriefcaseBusiness],
    ['JD thực tế', jobs.filter(job => job.mode === 'live').length, FileText],
    ['Đã đánh dấu', jobs.filter(job => job.bookmarked).length, Bookmark],
  ]
  return <section className="job-dashboard">
      <div className="dash-heading"><div><h1>Cơ hội việc làm</h1><p>Quản lý và xem lại các tin tuyển dụng đã phân tích.</p></div><button className="dash-add" onClick={onAdd}><Plus size={17}/> Thêm JD</button></div>
      <div className="dash-metrics">{metrics.map(([label, count, Icon]) => <div key={label}><span>{label}<Icon size={16}/></span><strong>{count}</strong></div>)}</div>
      <div className="dash-tools"><label><Search size={17}/><input type="search" aria-label="Tìm việc làm" placeholder="Tìm vị trí hoặc công ty…" value={query} onChange={e => setQuery(e.target.value)}/></label><label><ListFilter size={16}/><select aria-label="Lọc job" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tất cả job</option><option value="saved">Đã đánh dấu</option><option value="live">JD thực tế</option></select></label></div>
      <div className="dash-scroll"><table><thead><tr><th>Vị trí / Công ty</th><th>Trạng thái ứng tuyển</th><th>Ngày nộp</th><th>Nguồn JD</th><th>Ngày phân tích</th><th aria-label="Chi tiết"/></tr></thead><tbody>{visible.map(job => <tr key={job.id}><td><button onClick={() => onOpen(job.id)}>{job.title}</button><small>{job.company}</small></td>
        <td><select className="tracking-field" aria-label={'Trạng thái ứng tuyển · '+job.title} value={job.applicationStatus || 'Chưa nộp'} onChange={event => onUpdate(job.id, { applicationStatus: event.target.value })}>
          {['Chưa nộp', 'Đã nộp', 'Phỏng vấn', 'Nhận offer', 'Bị từ chối', 'Đã rút'].map(status => <option key={status}>{status}</option>)}
        </select></td>
        <td><input className="tracking-field" type="date" aria-label={'Ngày nộp · '+job.title} value={job.appliedDate || ''} onChange={event => {
          const appliedDate = event.target.value
          const changes = { appliedDate }
          if (appliedDate && (!job.applicationStatus || job.applicationStatus === 'Chưa nộp')) changes.applicationStatus = 'Đã nộp'
          onUpdate(job.id, changes)
        }}/></td>
        <td><span className={'dash-status '+job.mode}>{job.mode === 'demo' ? 'Dữ liệu mẫu' : 'JD thực tế'}</span></td><td>{new Date(job.analyzedAt).toLocaleDateString('vi-VN')}</td><td><button onClick={() => onOpen(job.id)} aria-label={'Xem '+job.title}><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div>
      {!visible.length && <div className="dash-empty"><BriefcaseBusiness size={25}/><strong>{jobs.length ? 'Không tìm thấy job phù hợp' : 'Chưa có tin tuyển dụng'}</strong><p>{jobs.length ? 'Thử đổi từ khóa hoặc bộ lọc.' : 'Chọn Thêm JD để dán link tuyển dụng hoặc thử một JD mẫu.'}</p></div>}
    <footer>Đang hiển thị {visible.length} / {jobs.length} job</footer>
  </section>
}
