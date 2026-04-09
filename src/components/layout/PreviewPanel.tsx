import { useRef, useEffect, useState } from 'react'
import { useResumeStore } from '@/store/resume-store'
import { Download } from 'lucide-react'
import { buildPDFHTML } from '@/utils/pdf-html'

const A4_W = 794
const A4_H = 1123

export function PreviewPanel() {
  const { resume, toggleExportModal, updateFontSize } = useResumeStore()
  const version = resume?.versions.find(v => v.id === resume.activeVersionId) || resume?.versions[0]
  const sections = version?.sections.filter(s => s.enabled).sort((a, b) => a.order - b.order) || []

  if (!resume) return null

  const fontSize = resume.fontSize || 10.5
  const selectedIds = sections.map(s => s.id)
  const resumeData = { ...resume, versions: [version] }
  const html = buildPDFHTML(resumeData, selectedIds)

  const adjust = (delta: number) => {
    const next = Math.round((fontSize + delta) * 10) / 10
    if (next >= 7 && next <= 14) updateFontSize(next)
  }

  return (
    <div className="w-96 bg-gray-200 border-l border-gray-200 flex flex-col">
      <div className="p-3 border-b border-gray-200 bg-white flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-semibold text-gray-700">实时预览</h2>
        <div className="flex items-center gap-2">
          {/* Font size control */}
          <div className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1">
            <button
              onClick={() => adjust(-0.5)}
              className="text-gray-600 hover:text-gray-900 text-sm font-bold w-4 text-center"
              title="缩小字号"
            >−</button>
            <span className="text-xs text-gray-600 w-10 text-center">{fontSize}pt</span>
            <button
              onClick={() => adjust(0.5)}
              className="text-gray-600 hover:text-gray-900 text-sm font-bold w-4 text-center"
              title="放大字号"
            >+</button>
          </div>
          <button
            onClick={() => toggleExportModal()}
            className="btn btn-primary flex items-center gap-1 text-xs"
          >
            <Download size={12} />
            导出
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-3">
        <PreviewFrame html={html} />
      </div>
    </div>
  )
}

function PreviewFrame({ html }: { html: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.45)

  useEffect(() => {
    if (!wrapperRef.current) return
    const update = () => {
      if (wrapperRef.current) setScale(wrapperRef.current.clientWidth / A4_W)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(wrapperRef.current)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={wrapperRef}
      style={{
        width: '100%',
        height: A4_H * scale,
        overflow: 'hidden',
        background: 'white',
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      <iframe
        key={html}
        srcDoc={html}
        title="resume-preview"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: A4_W,
          height: A4_H,
          border: 'none',
          transformOrigin: 'top left',
          transform: `scale(${scale})`,
        }}
        scrolling="no"
      />
    </div>
  )
}
