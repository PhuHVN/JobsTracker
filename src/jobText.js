// Match complete headings so an article or menu mentioning "mô tả công việc"
// in a sentence cannot become the start of the job description.
export function cleanJobText(text, title = '') {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const heading = line => line.replace(/^[#*\s]+|[:*\s]+$/g, '').toLowerCase()
  const start = lines.findIndex(line => /^(mô tả công việc|job description|about the role|job responsibilities)$/.test(heading(line)))
  const stop = lines.findIndex((line, index) => index > start && /^(báo cáo tin tuyển dụng:|bạn thấy độ tin cậy|việc làm liên quan$|việc làm tương tự$|related jobs$|similar jobs$|recommended jobs$)/i.test(heading(line)))
  let from = Math.max(0, start)
  if (start > 0 && title) {
    const titleIndex = lines.slice(0, start).findLastIndex(line => heading(line) === heading(title))
    if (titleIndex >= 0 && start - titleIndex <= 28) from = titleIndex
  }
  const kept = lines.slice(from, stop < 0 ? undefined : stop).filter(line =>
    !/^(ứng tuyển ngay|đã lưu|xem mức lương thị trường cho vị trí này|gửi tôi việc làm tương tự|đọc tiếp nội dung nguồn|100% tin đăng tải trên topcv.*)$/i.test(line))
  if (title && from > 0 && !kept.some(line => heading(line) === heading(title))) kept.unshift(title)
  return kept.join('\n')
}
