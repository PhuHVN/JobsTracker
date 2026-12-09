(() => {
  if (globalThis.jobTrackerWatching) return
  globalThis.jobTrackerWatching = true
  function capture() {
    const body = document.body?.innerText || ''
    if (/security service to protect against malicious bots|verifies you are not a bot|verify you are human|checking your browser|just a moment/i.test(document.title + '\n' + body.slice(0, 1800))) return
    const scoped = document.querySelectorAll?.('.job-description__item,[itemprop="description"],.job-description,#job-description') || []
    const sections = scoped.length ? scoped : document.querySelectorAll?.('article,main,[role="main"]') || []
    const content = Array.from(sections).filter(element =>
      !Array.from(sections).some(other => other !== element && other.contains(element))
    ).map(element => element.innerText?.trim()).filter(Boolean)
    // Some sites split the JD across sibling sections or use main for the navigation.
    const text = [content.join('\n'), body].find(value => value.length >= 160 && /responsibilit|qualifications?|requirements?|job description|about the role|what you.ll do|yêu cầu|mô tả công việc|trách nhiệm|quyền lợi/i.test(value))
    if (!text) return
    clearInterval(timer)
    const start = text.search(/^\s*(?:mô tả công việc|job description|about the role)\s*:?\s*$/im)
    const prefix = text.slice(0, Math.max(0, start))
    const title = document.querySelector('h1')?.innerText || document.title
    const titleAt = prefix.lastIndexOf('\n' + title + '\n')
    const offset = titleAt >= 0 && start - titleAt < 1600 ? titleAt : Math.max(0, start)
    const relevant = text.slice(offset).split(/^\s*(?:báo cáo tin tuyển dụng:|việc làm liên quan\s*$|similar jobs\s*$|related jobs\s*$)/im)[0]
    chrome.runtime.sendMessage({ type: 'capture', text: relevant.trim().slice(0, 18000), title })
  }
  const timer = setInterval(capture, 1500)
  capture()
})()
