import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownRight, ArrowUpRight, Bookmark, BriefcaseBusiness, Building2, ChevronRight,
  ClipboardList, CodeXml, FileText, History, Link2, LoaderCircle, LogOut, MapPin, Settings2, Sparkles, X,
} from 'lucide-react'
import { analyze, previewJob, toggleBookmark } from './analysis'
import { Button } from './components/ui/button'
import { LLM_PROVIDERS } from './llm'
import samples from './samples.json'
import Dashboard from './Dashboard'
import { cleanJobText } from './jobText'
import ExtensionCapture from './ExtensionCapture'

const JOBS_KEY = 'jobtracker.jobs.v1'
const SETTINGS_KEY = 'jobtracker.settings.v1'
const EMPTY = 'Chưa có thông tin'
const date = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

function readLocal(key, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function CompanyMark({ job }) {
  return <span className={`company-mark ${job.tone ?? 'violet'}`} aria-hidden="true">{job.initial ?? <Building2 size={20} />}</span>
}

function TechTags({ items }) {
  return <div className="tags">{items.map((item) => <span className="tag" key={item}>{item}</span>)}</div>
}

function SettingsDialog({ current, keys, onClose, onSave }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  const [selected, setSelected] = useState(current)
  const [draft, setDraft] = useState(keys)
  const label = LLM_PROVIDERS.find(({ id }) => id === selected).label

  function save(event) {
    event.preventDefault()
    onSave(selected, Object.fromEntries(Object.entries(draft).map(([id, value]) => [id, value.trim()])))
  }

  return <dialog ref={ref} className="settings-dialog" aria-labelledby="settings-title" onCancel={onClose}>
    <form className="settings-form" onSubmit={save}>
      <div className="section-row">
        <h2 id="settings-title">Cài đặt LLM</h2>
        <Button type="button" variant="ghost" size="icon" aria-label="Đóng cài đặt" onClick={onClose}><X /></Button>
      </div>
      <div className="mode-switch provider-switch" role="group" aria-label="Nhà cung cấp LLM">
        {LLM_PROVIDERS.map(({ id, label }) => <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>{label}</button>)}
      </div>
      <label htmlFor="provider-key">API key {label}</label>
      <input id="provider-key" type="password" autoComplete="off" spellCheck={false} value={draft[selected] ?? ''} onChange={(event) => setDraft({ ...draft, [selected]: event.target.value })} placeholder={`Dán API key ${label}`} />
      <p className="muted key-hint">Key được lưu riêng cho từng nhà cung cấp trên trình duyệt này. Xóa nội dung ô rồi lưu để bỏ key.</p>
      <div className="dialog-actions">
        <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
        <Button type="submit">Lưu cài đặt</Button>
      </div>
    </form>
  </dialog>
}

function JobDetails({ job, onBookmark }) {
  const groups = [['Bắt buộc', job.required], ['Điểm cộng', job.preferred], ['Được đề cập', job.mentioned]]
  const metadata = [['Địa điểm', job.location], ['Hình thức', job.workMode], ['Lương', job.salary], ['Hạn nộp', job.deadline]]

  return <section className="result" aria-labelledby="result-title" tabIndex="-1">
    <div className="result-header">
      <CompanyMark job={job} />
      <div className="result-heading"><div className="result-company">{job.company}{job.mode === 'demo' && <span className="sample-label">Dữ liệu mẫu</span>}</div><h2 id="result-title">{job.title}</h2></div>
      <Button variant="outline" className="bookmark-action" aria-label="Đánh dấu tin tuyển dụng" aria-pressed={Boolean(job.bookmarked)} onClick={onBookmark}><Bookmark fill={job.bookmarked ? 'currentColor' : 'none'} /><span>{job.bookmarked ? 'Đã đánh dấu' : 'Đánh dấu'}</span></Button>
    </div>
    <dl className="metadata">{metadata.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || EMPTY}</dd></div>)}</dl>
    <div className="result-grid">
      <article className="detail-card">
        <h3><FileText /> Tóm tắt JD</h3>
        <p>{job.summary}</p>
        {job.responsibilities.length > 0 && <ul>{job.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul>}
      </article>
      <article className="detail-card">
        <h3><CodeXml /> Tech stack</h3>
        {groups.some(([, items]) => items?.length) ? groups.filter(([, items]) => items?.length).map(([label, items]) => <div className="tech-group" key={label}><h4>{label}</h4><TechTags items={items} /></div>) : <p>{EMPTY}</p>}
      </article>
      <article className="detail-card span-full"><h3><Building2 /> Thông tin công ty</h3><p>{job.companyInfo}</p></article>
      <article className="detail-card span-full">
        <h3><Link2 /> Nguồn tham khảo</h3>
        <ul className="sources">{job.sources.map(({ label, url, note }) => <li key={label}>{url ? <a target="_blank" rel="noreferrer" href={url}>{label}<ArrowUpRight size={14} /></a> : <span>{label}</span>}{note && <small>{note}</small>}</li>)}</ul>
      </article>
    </div>
  </section>
}

const nav = [
  { id: 'analyze', label: 'Phân tích JD', icon: Sparkles },
  { id: 'history', label: 'Lịch sử', icon: History },
  { id: 'bookmarks', label: 'Đánh dấu', icon: Bookmark },
]

export default function App({ onSignOut }) {
  const [jobs, setJobs] = useState(() => readLocal(JOBS_KEY, []).map(job =>
    job.readerText ? { ...job, readerText: cleanJobText(job.readerText, job.title) } : job))
  const [provider, setProvider] = useState(() => {
    const saved = readLocal(SETTINGS_KEY, {})
    return LLM_PROVIDERS.find(({ id }) => id === saved.provider)?.id ?? LLM_PROVIDERS[0].id
  })
  const [keys, setKeys] = useState(() => {
    const saved = readLocal(SETTINGS_KEY, {}).keys ?? {}
    return Object.fromEntries(LLM_PROVIDERS.map(({ id }) => [id, typeof saved[id] === 'string' ? saved[id] : '']))
  })
  const [active, setActive] = useState('dashboard')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mode, setMode] = useState('url')
  const [url, setUrl] = useState('')
  const [jd, setJd] = useState('')
  const [companyUrl, setCompanyUrl] = useState('')
  const [selected, setSelected] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [blockedUrl, setBlockedUrl] = useState('')
  const [storageError, setStorageError] = useState(false)
  const resultRef = useRef(null)
  const settingsButton = useRef(null)
  const inFlight = useRef(false)
  const current = jobs.find((job) => job.id === selected)
  const bookmarks = jobs.filter((job) => job.bookmarked)
  const configured = Boolean(keys[provider])
  const providerLabel = LLM_PROVIDERS.find(({ id }) => id === provider).label

  useEffect(() => {
    try { window.localStorage.setItem(JOBS_KEY, JSON.stringify(jobs)) }
    catch { setStorageError(true) }
  }, [jobs])

  useEffect(() => {
    if (selected && active === 'analyze') resultRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [selected, active])

  async function run(input, preview) {
    if (inFlight.current) return
    inFlight.current = true
    setBlockedUrl('')
    setError('')
    setPending(true)
    try {
      const result = preview
        ? { ...preview, ...await analyze(input, { provider, key: keys[provider] }, samples, fetch, jobs), id: preview.id, stage: 'detail' }
        : await previewJob(input, samples, jobs)
      if (!jobs.includes(result)) setJobs((previous) => [{ ...previous.find((job) => job.id === result.id), ...result, analyzedAt: new Date().toISOString(), bookmarked: previous.find((job) => job.id === result.id)?.bookmarked ?? false }, ...previous.filter((job) => job.id !== result.id)])
      setSelected(result.id)
      setActive('analyze')
      if (result.id === selected) resultRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    } catch (failure) {
      if (failure.verificationSource || (input.url && !input.jd && !preview)) {
        setSelected(null)
        setUrl(input.url || '')
        if (failure.verificationSource !== 'company') {
          setBlockedUrl(input.url)
          setMode('text')
          setJd('')
        } else {
          setCompanyUrl('')
          if (input.jd) {
            setMode('text')
            setJd(input.jd)
          }
        }
      }
      setError(failure.verificationSource === 'job' && input.url
        ? 'Website yêu cầu xác minh. Mở tin bằng tiện ích để tự nhận JD sau khi xác minh.'
        : failure instanceof TypeError ? 'Không kết nối được dịch vụ đọc trang. Hãy dán nội dung JD hoặc thử lại.' : failure.message)
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  function closeSettings() {
    setSettingsOpen(false)
    requestAnimationFrame(() => settingsButton.current?.focus())
  }

  function saveSettings(selected, updatedKeys) {
    try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ provider: selected, keys: updatedKeys })) }
    catch { setStorageError(true) }
    setProvider(selected)
    setKeys(updatedKeys)
    setError('')
    closeSettings()
  }

  function navigate(section) {
    setActive(section)
    if (section === 'analyze') setSelected(null)
    window.scrollTo({ top: 0 })
  }

  function sampleJob(job) {
    setMode('url')
    setUrl(job.url)
    setCompanyUrl('')
    run({ url: job.url })
  }

  const library = active === 'bookmarks' ? bookmarks : jobs
  return <div className="dash-shell"><div className="dash">
    <header className="dash-bar">
      <button className="app-brand" onClick={() => navigate('dashboard')}><BriefcaseBusiness size={21}/>JobTracker</button>
      <div><button ref={settingsButton} onClick={() => setSettingsOpen(true)} aria-label="Cài đặt LLM" title="Cài đặt LLM"><Settings2 size={19}/></button><button onClick={onSignOut} aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={19}/></button></div>
    </header>
    <nav className="app-nav" aria-label="Điều hướng chính">{[{ id: 'dashboard', label: 'Cơ hội việc làm', icon: BriefcaseBusiness }, ...nav].map(({id,label,icon: Icon}) => <button key={id} aria-current={id === active ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={16}/>{label}</button>)}</nav>
    <main className="app-main">
        {storageError && <p role="status" className="notice">Trình duyệt không lưu được dữ liệu. Các thay đổi chỉ có hiệu lực trong tab này.</p>}
        {active === 'dashboard' ? <Dashboard jobs={jobs} onUpdate={(id, changes) => setJobs(list => list.map(job => job.id === id ? { ...job, ...changes } : job))} onAdd={() => navigate('analyze')} onOpen={(id) => { setSelected(id); setActive('analyze') }}/> : active === 'analyze' ? <>
          {!current && <section className="entry analyze-entry" aria-labelledby="entry-title">
            <header className="entry-heading"><h1 id="entry-title">Phân tích tin tuyển dụng</h1>
              <p className="muted">Dán link để Jina Reader đọc JD. Khi cần bản tóm tắt chi tiết, bạn có thể chọn phân tích bằng LLM.</p>
            </header>
            <div className="mode-switch" role="group" aria-label="Cách nhập JD">
              <button aria-pressed={mode === 'url'} onClick={() => { setMode('url'); setError('') }}><Link2 size={16} /> Dán link</button>
              <button aria-pressed={mode === 'text'} onClick={() => { setMode('text'); setError('') }}><ClipboardList size={16} /> Dán nội dung JD</button>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); run({ url, jd: mode === 'text' ? jd : '', companyUrl }) }}>
              <label className="input-label" htmlFor={mode === 'url' ? 'job-url' : 'jd-text'}>{mode === 'url' ? 'Link tuyển dụng' : 'Nội dung mô tả công việc'}</label>
              {mode === 'text' && <textarea id="jd-text" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Dán nội dung JD ở đây…" required />}
              <div className="input-row">
                <div className="url-input"><Link2 size={19} /><input id="job-url" aria-label={mode === 'text' ? 'Link nguồn JD (tùy chọn)' : undefined} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={mode === 'url' ? 'https://…' : 'Link nguồn JD (tùy chọn)'} required={mode === 'url'} /></div>
                <Button type="submit" size="large" disabled={pending}>{pending ? <LoaderCircle className="animate-spin" /> : <Sparkles />} {pending ? 'Đang đọc…' : 'Xem nhanh'}</Button>
              </div>
              <details className="optional"><summary>Thêm nguồn công ty</summary><label htmlFor="company-url" className="sr-only">Link giới thiệu chính thức của công ty</label><input id="company-url" type="url" value={companyUrl} onChange={(e) => setCompanyUrl(e.target.value)} placeholder="Link giới thiệu chính thức của công ty" /></details>
              {error && <p role="alert" className="notice error">{error}</p>}
              {blockedUrl && blockedUrl === url && <ExtensionCapture url={blockedUrl} onCapture={data => run({ url: blockedUrl, jd: data.text, capturedTitle: data.title, companyUrl, readerSource: 'extension' })}/>}
            </form>
            <div className="provider-row">
              <span>{configured ? 'Nhà cung cấp đang dùng · ' + providerLabel : 'Thêm API key để phân tích tin của bạn.'}</span>
              <Button variant="outline" onClick={() => setSettingsOpen(true)}><Settings2 />{configured ? 'Đổi nhà cung cấp' : 'Thêm API key'}</Button>
            </div>
          </section>}
          {current && <div className="result-anchor" ref={resultRef}>{current.stage === 'preview' ? <section className="reader-preview">
            <h1>{current.title}</h1><p className="muted">{current.readerSource === 'url' ? 'Bản đọc nhanh từ Jina Reader' : current.readerSource === 'extension' ? 'Bản đọc từ tab tuyển dụng' : 'Bản xem nhanh từ nội dung bạn dán'}</p>
            {current.url && <a href={current.url} target="_blank" rel="noreferrer">Mở tin gốc</a>}
            <pre>{current.readerText.slice(0, 1800)}</pre>
            {current.readerText.length > 1800 && <details><summary>Đọc tiếp nội dung nguồn</summary><pre>{current.readerText.slice(1800)}</pre></details>}
            <div className="provider-row"><Button disabled={pending} onClick={() => configured ? run({ url: current.url, jd: current.readerText, companyUrl: current.companyUrl, companyText: current.companyText, readerSource: current.readerSource }, current) : setSettingsOpen(true)}><Sparkles/>{pending ? 'Đang phân tích…' : configured ? 'Phân tích chi tiết' : 'Thêm API key để phân tích chi tiết'}</Button></div>
            {error && <p role="alert" className="notice error">{error}</p>}
          </section> : <JobDetails job={current} onBookmark={() => setJobs((previous) => toggleBookmark(previous, current.id))} />}</div>}
          {!current && <section className="samples" aria-labelledby="sample-title">
            <div className="section-row"><div><h2 id="sample-title">Thử với JD mẫu</h2><p className="muted">Xem kết quả phân tích ngay mà không cần cấu hình LLM.</p></div></div>
            <div className="samples-grid">{samples.map((job) => <button className="sample-card" key={job.id} disabled={pending} onClick={() => sampleJob(job)}><span className="sample-top"><CompanyMark job={job} /><ArrowUpRight size={19} className="sample-arrow" /></span><span className="sample-title">{job.title}</span><span className="sample-meta">{job.company}<span className="separator" /><MapPin size={13} />{job.location}</span><TechTags items={job.required} /></button>)}</div>
          </section>}
        </> : <section className="library" aria-labelledby="library-title">
          <div className="section-row"><div><h1 id="library-title">{active === 'bookmarks' ? 'Đánh dấu' : 'Lịch sử phân tích'}</h1><p className="muted">{active === 'bookmarks' ? 'Các tin tuyển dụng bạn muốn xem lại.' : 'Kết quả phân tích đã lưu trên trình duyệt này.'}</p></div></div>
          {library.length ? <ul className="job-list">{library.map((job) => <li key={job.id}><button className="job-link" onClick={() => { setSelected(job.id); setActive('analyze') }}><CompanyMark job={job} /><span><strong>{job.title}</strong><small>{job.company} · {date.format(new Date(job.analyzedAt))}{job.mode === 'demo' ? ' · Dữ liệu mẫu' : ''}</small></span><ChevronRight size={18} /></button><Button variant="ghost" size="icon" aria-label={job.bookmarked ? `Bỏ đánh dấu ${job.title}` : `Đánh dấu ${job.title}`} aria-pressed={Boolean(job.bookmarked)} onClick={() => setJobs((previous) => toggleBookmark(previous, job.id))}><Bookmark fill={job.bookmarked ? 'currentColor' : 'none'} /></Button></li>)}</ul> : <div className="empty"><span className="empty-icon">{active === 'bookmarks' ? <Bookmark /> : <History />}</span><h2>{active === 'bookmarks' ? 'Chưa có tin đánh dấu' : 'Chưa có kết quả phân tích'}</h2><Button variant="outline" onClick={() => navigate('analyze')}>Phân tích JD <ArrowDownRight /></Button></div>}
        </section>}
      </main>
    </div>
    {settingsOpen && <SettingsDialog current={provider} keys={keys} onClose={closeSettings} onSave={saveSettings} />}
  </div>
}
