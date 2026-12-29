import { Buffer } from 'buffer'

const TEXT_EXT = ['txt', 'md', 'markdown', 'csv']

/** Đọc text từ file ngay trên trình duyệt. File không được gửi đi đâu. */
export async function extractText(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split('.').pop() ?? ''
  const buf = new Uint8Array(await file.arrayBuffer())
  const head = String.fromCharCode(...buf.slice(0, 5))
  // Nhận dạng theo nội dung trước (nhiều file .doc thực ra là docx/rtf/html), rồi mới theo đuôi.
  if (head.startsWith('%PDF')) return extractPdf(buf)
  if (head.startsWith('{\\rtf')) return rtfToText(new TextDecoder('latin1').decode(buf))
  if (head.startsWith('PK')) return extractZip(buf)
  if (buf[0] === 0xd0 && buf[1] === 0xcf) return extractDoc(buf)
  if (ext === 'pdf') throw new Error('File PDF này không hợp lệ hoặc bị hỏng.')
  if (['html', 'htm', 'mht'].includes(ext) || /^\s*<(!doctype|html)/i.test(new TextDecoder().decode(buf.slice(0, 200)))) {
    return htmlToText(decodeText(buf))
  }
  if (TEXT_EXT.includes(ext) || ext === 'doc' || ext === 'docx') return decodeText(buf)
  throw new Error('Hỗ trợ: PDF (có chữ), Word (.doc, .docx), .rtf, .odt, .html, .txt, .md.')
}

function decodeText(buf: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf)
  } catch {
    return new TextDecoder('windows-1258').decode(buf) // TXT tiếng Việt kiểu cũ
  }
}

function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style').forEach((n) => n.remove())
  doc.querySelectorAll('br').forEach((n) => n.replaceWith('\n'))
  doc.querySelectorAll('p,div,li,tr,h1,h2,h3,h4,h5,h6').forEach((n) => n.append('\n'))
  return doc.body.textContent ?? ''
}

function rtfToText(rtf: string): string {
  return rtf
    .replace(/\\u(-?\d+)[ ?]?/g, (_, n) => String.fromCharCode(Number(n) < 0 ? Number(n) + 65536 : Number(n)))
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\(par|line|row)\b ?/g, '\n')
    .replace(/\\cell\b ?/g, '\t')
    .replace(/\\tab\b ?/g, '\t')
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\{\\(fonttbl|colortbl|stylesheet|info|pict)[^]*?\}\s*\}/g, '')
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
}

async function extractZip(buf: Uint8Array): Promise<string> {
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(buf)
  if (zip.file('word/document.xml')) return extractDocx(buf)
  const odt = zip.file('content.xml')
  if (odt) {
    const xml = (await odt.async('string')).replace(/<\/text:(p|h)>/g, '\n$&').replace(/<text:line-break\/>/g, '\n').replace(/<text:tab\/>/g, '\t')
    return new DOMParser().parseFromString(xml, 'text/xml').documentElement.textContent ?? ''
  }
  throw new Error('File nén này không phải Word (.docx) hay OpenDocument (.odt).')
}

async function extractDoc(buf: Uint8Array): Promise<string> {
  ;(globalThis as { Buffer?: typeof Buffer }).Buffer ??= Buffer
  const { default: WordExtractor } = await import('word-extractor')
  const doc = await new WordExtractor().extract(Buffer.from(buf))
  return doc.getBody()
}

async function extractPdf(data: Uint8Array): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data }).promise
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

async function extractDocx(data: Uint8Array): Promise<string> {
  const mammoth = await import('mammoth')
  const { value } = await mammoth.extractRawText({ arrayBuffer: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer })
  return value
}
