import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import os from 'os'

export function setupExportPDFIPC(ipc: typeof ipcMain) {
  ipc.handle('export-pdf', async (_event, resumeData: any, selectedSections: string[]) => {
    const result = await dialog.showSaveDialog({
      title: '导出 PDF 简历',
      defaultPath: `${resumeData.name || '简历'}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })

    if (result.canceled || !result.filePath) return { success: false, canceled: true }

    const tmpFile = path.join(os.tmpdir(), `resume-export-${Date.now()}.html`)

    try {
      const html = buildPDFHTML(resumeData, selectedSections)
      fs.writeFileSync(tmpFile, html, 'utf-8')

      const win = new BrowserWindow({
        show: false,
        width: 794,
        height: 2400,
        webPreferences: { contextIsolation: true },
      })

      await win.loadFile(tmpFile)
      await new Promise(r => setTimeout(r, 600))

      const buffer = await win.webContents.printToPDF({
        pageSize: 'A4',
        printBackground: true,
        displayHeaderFooter: false,
        scaleFactor: 100,
      })

      fs.writeFileSync(result.filePath, buffer)
      win.close()
      return { success: true, path: result.filePath }
    } catch (error) {
      console.error('Error exporting PDF:', error)
      return { success: false, error: String(error) }
    } finally {
      try { fs.unlinkSync(tmpFile) } catch {}
    }
  })
}

const DEFAULT_STYLES: Record<string, { fontSize: string; color: string; fontWeight: string }> = {
  name:         { fontSize: '2.1em',  color: '#222', fontWeight: 'bold' },
  targetJob:    { fontSize: '0.9em',  color: '#555', fontWeight: '' },
  contact:      { fontSize: '0.9em',  color: '#444', fontWeight: '' },
  sectionTitle: { fontSize: '1.14em', color: '#222', fontWeight: 'bold' },
  rowLeft:      { fontSize: '1em',    color: '#222', fontWeight: 'bold' },
  rowRight:     { fontSize: '0.95em', color: '#444', fontWeight: '' },
  detail:       { fontSize: '0.9em',  color: '#555', fontWeight: '' },
  bullet:       { fontSize: '0.9em',  color: '#222', fontWeight: '' },
  customText:   { fontSize: '0.9em',  color: '#222', fontWeight: '' },
}

function resolveStyle(key: string, overrides: Record<string, any>): string {
  const d = DEFAULT_STYLES[key]
  const o = overrides[key]
  const fs = o?.fontSize ? `font-size: ${o.fontSize}pt` : `font-size: ${d.fontSize}`
  const c = `color: ${o?.color || d.color}`
  const fw = (o?.fontWeight || d.fontWeight) ? `font-weight: ${o?.fontWeight || d.fontWeight}` : ''
  return [fs, c, fw].filter(Boolean).join('; ')
}

function buildPDFHTML(resumeData: any, selectedSections: string[]): string {
  const version = resumeData.versions?.[0] || resumeData
  const sections = (version.sections || [])
    .filter((s: any) => selectedSections.includes(s.id))
    .sort((a: any, b: any) => a.order - b.order)

  const contact = version.contactInfo || {}
  const hasHeader = sections.some((s: any) => s.type === 'header')
  const fontSize: number = resumeData.fontSize || 10.5
  const styleOverrides: Record<string, any> = resumeData.styleOverrides || {}
  const sectionBorderColor = styleOverrides.sectionTitle?.color || '#222'

  const contactParts = [
    contact.phone, contact.email, contact.birthDate,
    contact.location, contact.availability, contact.internshipDuration,
  ].filter(Boolean)

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
  @page { size: A4; margin: 0; }
  * { margin: 0; padding: 0; box-sizing: border-box; word-break: break-word; overflow-wrap: break-word; }
  body { font-family: "Microsoft YaHei","微软雅黑",sans-serif; font-size: ${fontSize}pt; line-height: 1.6; color: #222; padding: 15mm 18mm; }
  .name { text-align: center; ${resolveStyle('name', styleOverrides)}; letter-spacing: 4px; margin-bottom: 2px; }
  .target-job { text-align: center; ${resolveStyle('targetJob', styleOverrides)}; margin-bottom: 4px; }
  .contact { text-align: center; ${resolveStyle('contact', styleOverrides)}; margin-bottom: 10px; }
  .section { margin-bottom: 8px; }
  .section-title { ${resolveStyle('sectionTitle', styleOverrides)}; border-bottom: 1.5px solid ${sectionBorderColor}; padding-bottom: 2px; margin-bottom: 5px; }
  .edu-item { margin-bottom: 5px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  .row-left { ${resolveStyle('rowLeft', styleOverrides)}; flex: 1; min-width: 0; }
  .row-right { ${resolveStyle('rowRight', styleOverrides)}; white-space: nowrap; margin-left: 8px; flex-shrink: 0; }
  .detail { ${resolveStyle('detail', styleOverrides)}; }
  .exp-item { margin-bottom: 7px; }
  .bullet { ${resolveStyle('bullet', styleOverrides)}; margin-top: 1px; }
  .custom-text { ${resolveStyle('customText', styleOverrides)}; white-space: pre-wrap; }
</style>
</head>
<body>
  ${hasHeader ? `
    <div style="position:relative;${contact.photo ? 'padding-right:112px;' : ''}${contact.schoolLogo ? 'padding-left:122px;' : ''}">
      ${contact.schoolLogo ? `<img src="${contact.schoolLogo}" style="position:absolute;top:0;left:0;max-width:110px;max-height:80px;object-fit:contain;"/>` : ''}
      ${contact.photo ? `<img src="${contact.photo}" style="position:absolute;top:0;right:0;width:99px;height:138px;object-fit:cover;border:1px solid #ccc;"/>` : ''}
      <div class="name">${resumeData.name || ''}</div>
      ${version.targetJob ? `<div class="target-job">求职意向：${version.targetJob}</div>` : ''}
    </div>` : ''}
  ${contactParts.length ? `<div class="contact">${contactParts.join(' | ')}</div>` : ''}
  ${sections.map((s: any) => s.type === 'header' ? '' : buildSection(s)).join('\n')}
</body>
</html>`
}

function buildSection(section: any): string {
  const content = section.content || {}

  if (section.type === 'education') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    return `<div class="section"><div class="section-title">${section.title}</div>${items.map((item: any) => {
      const dateStr = [item.startDate, item.endDate].filter(Boolean).join('-')
      const details = [item.degree, item.gpa ? `GPA ${item.gpa}` : '', item.scholarship].filter(Boolean).join('  |  ')
      const courses = item.courses?.length ? `主修课程：${item.courses.join('、')}` : ''
      return `<div class="edu-item"><div class="row"><span class="row-left">${item.school || ''}  ${item.major || ''}</span><span class="row-right">${dateStr}</span></div>${details ? `<div class="detail">${details}</div>` : ''}${courses ? `<div class="detail">${courses}</div>` : ''}</div>`
    }).join('')}</div>`
  }

  if (section.type === 'internship' || section.type === 'project') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    return `<div class="section"><div class="section-title">${section.title}</div>${items.map((item: any) => {
      const title = [item.role, item.organization].filter(Boolean).join('  |  ')
      const bullets = (item.description || []).sort((a: any, b: any) => a.order - b.order)
        .map((b: any) => `<div class="bullet">●${b.title ? `<strong>${b.title}：</strong>` : ''}${b.content}</div>`).join('')
      return `<div class="exp-item"><div class="row"><span class="row-left">${title}</span><span class="row-right">${item.dateRange || ''}</span></div>${bullets}</div>`
    }).join('')}</div>`
  }

  if (section.type === 'skills') {
    const items = (content.items || []).sort((a: any, b: any) => a.order - b.order)
    return `<div class="section"><div class="section-title">${section.title}</div>${items.map((item: any) => `<div class="bullet">●<strong>${item.category}：</strong>${item.content}</div>`).join('')}</div>`
  }

  if (section.type === 'custom') {
    return `<div class="section"><div class="section-title">${section.title}</div><div class="custom-text">${content.text || ''}</div></div>`
  }

  return ''
}
