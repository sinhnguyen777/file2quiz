/** Đọc text từ file ngay trên trình duyệt. File không được gửi đi đâu. */
export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return extractPdf(file)
  if (name.endsWith('.docx')) return extractDocx(file)
  if (name.endsWith('.doc')) {
    throw new Error('File .doc (Word cũ) chưa được hỗ trợ. Hãy mở bằng Word, chọn Lưu thành .docx rồi tải lại.')
  }
  if (name.endsWith('.txt')) return file.text()
  throw new Error('Chỉ hỗ trợ PDF (có chữ), .docx và .txt.')
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const pages: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent()
    let s = ''
    for (const it of content.items) {
      if (!('str' in it)) continue
      s += it.str + (it.hasEOL ? '\n' : '')
    }
    pages.push(s)
  }
  const text = pages.join('\n')
  if (text.replace(/\s/g, '').length < 50) {
    throw new Error('PDF này không có lớp chữ (có thể là bản scan). Phase 1 chưa hỗ trợ file scan.')
  }
  return text
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return value
}
