import { useState } from 'react'
import { useResumeStore } from '@/store/resume-store'
import { X, FileText, File } from 'lucide-react'
import { buildPDFHTML } from '@/utils/pdf-html'

export function ExportModal() {
  const { resume, toggleExportModal } = useResumeStore()
  const version = resume?.versions.find(v => v.id === resume.activeVersionId) || resume?.versions[0]
  const sections = version?.sections || []
  const [selectedSections, setSelectedSections] = useState<Set<string>>(
    new Set(sections.filter(s => s.enabled).map(s => s.id))
  )
  const [exporting, setExporting] = useState(false)

  const toggleSection = (id: string) => {
    const next = new Set(selectedSections)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedSections(next)
  }

  const handleExport = async (format: 'pdf' | 'docx') => {
    setExporting(true)
    try {
      const resumeData = { ...resume, versions: [version] }
      const selected = Array.from(selectedSections)

      if (!window.electronAPI) {
        // Browser fallback: open print dialog
        if (format === 'pdf') {
          const html = buildPDFHTML(resumeData, selected)
          const win = window.open('', '_blank')
          if (win) {
            win.document.write(html)
            win.document.close()
            win.focus()
            setTimeout(() => win.print(), 500)
          }
          toggleExportModal()
        } else {
          alert('Word 导出需要在桌面应用中使用')
        }
        return
      }

      const result = format === 'pdf'
        ? await window.electronAPI.exportPDF(resumeData, selected)
        : await window.electronAPI.exportDOCX(resumeData, selected)

      if (result?.success) {
        alert(`导出成功！\n${result.path}`)
        toggleExportModal()
      } else if (!result?.canceled) {
        alert(`导出失败：${result?.error}`)
      }
    } catch (error) {
      alert(`导出失败：${error}`)
    }
    setExporting(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={toggleExportModal}>
      <div className="bg-white rounded-xl shadow-xl w-[480px] max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">导出简历</h3>
          <button onClick={toggleExportModal} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          <p className="text-sm text-gray-500 mb-3">选择要导出的板块：</p>

          <div className="space-y-2 mb-4">
            {sections.map(section => (
              <label
                key={section.id}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedSections.has(section.id)}
                  onChange={() => toggleSection(section.id)}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600"
                />
                <span className="text-sm">{section.title}</span>
                {!section.enabled && (
                  <span className="text-xs text-gray-400">（已隐藏）</span>
                )}
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">已选 {selectedSections.size}/{sections.length} 个板块</span>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <button
              onClick={() => handleExport('pdf')}
              disabled={exporting || selectedSections.size === 0}
              className="btn btn-primary flex items-center justify-center gap-2 py-3"
            >
              <FileText size={16} />
              导出 PDF
            </button>
            <button
              onClick={() => handleExport('docx')}
              disabled={exporting || selectedSections.size === 0}
              className="btn btn-secondary flex items-center justify-center gap-2 py-3"
            >
              <File size={16} />
              导出 Word
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
