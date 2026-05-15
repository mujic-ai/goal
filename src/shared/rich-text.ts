const RICH_TEXT_TAG_PATTERN = /<\/?(p|br|strong|b|span|sup|u)\b/i

export function isRichTextHtml(value: string | null | undefined): boolean {
  return Boolean(value && RICH_TEXT_TAG_PATTERN.test(value))
}

export function richTextToHtml(value: string | null | undefined): string {
  if (!value) {
    return ''
  }
  if (isRichTextHtml(value)) {
    return value
  }
  return plainTextToHtml(value)
}

export function plainTextToHtml(value: string): string {
  return value
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>') || '<br>'}</p>`)
    .join('')
}

export function richTextToPlainText(value: string | null | undefined): string {
  if (!value) {
    return ''
  }
  if (!isRichTextHtml(value)) {
    return value
  }
  return decodeBasicEntities(
    value
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]*>/g, ''),
  ).trim()
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      case "'":
        return '&#039;'
      default:
        return char
    }
  })
}

function decodeBasicEntities(value: string): string {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
}
