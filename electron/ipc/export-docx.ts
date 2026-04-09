import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
} from 'docx'

export function setupExportDOCXIPC(ipc: typeof ipcMain) {
  ipc.handle('export-docx', async (_event, resumeData: any, selectedSections: string[]) => {
    const result = await dialog.showSaveDialog({
      title: '导出 Word 简历',
      defaultPath: `${resumeData.name || '简历'}.docx`,
      filters: [{ name: 'Word Document', extensions: ['docx'] }],
    })

    if (result.canceled || !result.filePath) return { success: false, canceled: true }

    try {
      const version = resumeData.versions?.[0] || resumeData
      const sections = (version.sections || [])
        .filter((s: any) => selectedSections.includes(s.id))
        .sort((a: any, b: any) => a.order - b.order)

      const doc = new Document({
        sections: [{
          children: buildDOCXContent(resumeData, version, sections),
        }],
      })

      const buffer = await Packer.toBuffer(doc)
      fs.writeFileSync(result.filePath, buffer)

      return { success: true, path: result.filePath }
    } catch (error) {
      console.error('Error exporting DOCX:', error)
      return { success: false, error: String(error) }
    }
  })
}

function buildDOCXContent(resumeData: any, version: any, sections: any[]) {
  const children: any[] = []
  const contact = version.contactInfo || {}

  // Header - name
  const headerSection = sections.find(s => s.type === 'header')
  if (headerSection) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: resumeData.name || '',
          bold: true,
          size: 36,
        }),
      ],
    }))

    if (version.targetJob) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `求职意向：${version.targetJob}`,
            size: 20,
            color: '666666',
          }),
        ],
      }))
    }

    // Contact info
    const contactParts: string[] = []
    if (contact.phone) contactParts.push(contact.phone)
    if (contact.email) contactParts.push(contact.email)
    if (contact.birthDate) contactParts.push(contact.birthDate)
    if (contact.location) contactParts.push(contact.location)
    if (contact.availability) contactParts.push(contact.availability)
    if (contact.internshipDuration) contactParts.push(contact.internshipDuration)

    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: contactParts.join(' | '),
          size: 18,
          color: '666666',
        }),
      ],
    }))
  }

  // Sections
  for (const section of sections) {
    if (section.type === 'header') continue
    children.push(...buildSectionContent(section))
  }

  return children
}

function buildSectionContent(section: any): any[] {
  const children: any[] = []
  const content = section.content || {}

  // Section title
  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 120, after: 60 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: '333333' },
    },
    children: [
      new TextRun({
        text: section.title,
        bold: true,
        size: 24,
      }),
    ],
  }))

  if (section.type === 'education') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    for (const item of items) {
      const details: string[] = []
      if (item.degree) details.push(item.degree)
      if (item.gpa) details.push(`GPA: ${item.gpa}`)
      if (item.scholarship) details.push(item.scholarship)

      children.push(new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${item.school} ${item.major}`, bold: true, size: 21 }),
          new TextRun({ text: `  ${item.startDate} - ${item.endDate}`, size: 21 }),
        ],
      }))

      if (details.length > 0) {
        children.push(new Paragraph({
          spacing: { after: 60 },
          indent: { left: 420 },
          children: [
            new TextRun({ text: details.join(' | '), size: 19, color: '555555' }),
          ],
        }))
      }
    }
  }

  if (section.type === 'internship' || section.type === 'project') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    for (const item of items) {
      children.push(new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({ text: `${item.role} | ${item.organization}`, bold: true, size: 21 }),
        ],
      }))

      const bullets = (item.description || []).sort((a: any, b: any) => a.order - b.order)
      for (const bullet of bullets) {
        children.push(new Paragraph({
          spacing: { after: 30 },
          indent: { left: 420 },
          bullet: { level: 0 },
          children: [
            new TextRun({ text: `${bullet.title}：${bullet.content}`, size: 19 }),
          ],
        }))
      }
    }
  }

  if (section.type === 'skills') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    for (const item of items) {
      children.push(new Paragraph({
        spacing: { after: 30 },
        children: [
          new TextRun({ text: item.category, bold: true, size: 21 }),
        ],
      }))
      children.push(new Paragraph({
        spacing: { after: 30 },
        indent: { left: 420 },
        children: [
          new TextRun({ text: item.content, size: 19 }),
        ],
      }))
    }
  }

  if (section.type === 'custom') {
    children.push(new Paragraph({
      spacing: { after: 30 },
      children: [
        new TextRun({ text: content.text || '', size: 19 }),
      ],
    }))
  }

  return children
}
