import { describe, expect, it } from 'vitest'
import { extOf, fileKind } from './fileKind'
import { fileSize, filesLabel, isImageFile } from './upload'

const ref = (name: string, mime: string, thumbUrl?: string) => ({ id: name, name, size: 1, mime, thumbUrl })

describe('파일 표시 도우미', () => {
  it('확장자에 맞는 아이콘 글자 (PPT·PDF는 썸네일 없이 아이콘)', () => {
    expect(extOf('발표.PPTX')).toBe('pptx')
    expect(fileKind('발표.pptx').label).toBe('PPTX')
    expect(fileKind('보고서.pdf').label).toBe('PDF')
    expect(fileKind('README').label).toBe('FILE')
  })
  it('썸네일은 썸네일 주소가 있는 이미지만', () => {
    expect(isImageFile(ref('a.png', 'image/png', '/api/files/1'))).toBe(true)
    expect(isImageFile(ref('a.png', 'image/png'))).toBe(false)
    expect(isImageFile(ref('a.pdf', 'application/pdf', '/x'))).toBe(false)
  })
  it('크기와 파일만 보낸 메시지 미리보기 글', () => {
    expect(fileSize(500)).toBe('500 B')
    expect(fileSize(2048)).toBe('2 KB')
    expect(fileSize(1.5 * 1024 * 1024)).toBe('1.5 MB')
    expect(filesLabel([ref('a.png', 'image/png'), ref('b.png', 'image/png')])).toBe('[이미지] a.png 외 1개')
    expect(filesLabel([ref('a.pdf', 'application/pdf')])).toBe('[파일] a.pdf')
  })
})
