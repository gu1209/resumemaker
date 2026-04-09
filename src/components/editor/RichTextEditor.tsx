import { useRef, useEffect } from 'react'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  minHeight?: number
}

export function RichTextEditor({ value, onChange, placeholder, minHeight = 60 }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const composing = useRef(false)
  const skipUpdate = useRef(false)

  useEffect(() => {
    if (!ref.current || skipUpdate.current) return
    const cur = ref.current.innerHTML
    const incoming = value || ''
    if (cur !== incoming) {
      ref.current.innerHTML = incoming
    }
  }, [value])

  const applyStyle = (style: Partial<CSSStyleDeclaration>) => {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || !ref.current?.contains(sel.anchorNode)) {
      ref.current?.focus()
      return
    }
    const range = sel.getRangeAt(0)
    const span = document.createElement('span')
    Object.assign(span.style, style)
    try {
      range.surroundContents(span)
    } catch {
      // selection spans multiple nodes — wrap each text node
      const frag = range.extractContents()
      span.appendChild(frag)
      range.insertNode(span)
    }
    sel.removeAllRanges()
    emit()
  }

  const toggleBold = () => {
    ref.current?.focus()
    document.execCommand('bold', false)
    emit()
  }

  const clearFormat = () => {
    ref.current?.focus()
    document.execCommand('removeFormat', false)
    emit()
  }

  const emit = () => {
    if (ref.current) {
      skipUpdate.current = true
      onChange(ref.current.innerHTML)
      requestAnimationFrame(() => { skipUpdate.current = false })
    }
  }

  const COLORS = [
    { color: '#1a1a1a', title: '黑色' },
    { color: '#DC2626', title: '红色' },
    { color: '#2563EB', title: '蓝色' },
    { color: '#16A34A', title: '绿色' },
    { color: '#9333EA', title: '紫色' },
  ]

  const SIZES = [
    { size: '8pt', label: 'A⁻' },
    { size: '10.5pt', label: 'A' },
    { size: '13pt', label: 'A⁺' },
  ]

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 px-2 py-1 border-b border-gray-100 bg-gray-50">
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); toggleBold() }}
          className="px-2 py-0.5 text-xs font-bold hover:bg-white border border-transparent hover:border-gray-300 rounded"
          title="加粗"
        >B</button>

        <div className="w-px h-3.5 bg-gray-300 mx-0.5" />

        {COLORS.map(({ color, title }) => (
          <button
            key={color}
            type="button"
            onMouseDown={(e) => { e.preventDefault(); applyStyle({ color }) }}
            className="w-4 h-4 rounded-sm border border-gray-300 flex-shrink-0"
            style={{ background: color }}
            title={title}
          />
        ))}

        <div className="w-px h-3.5 bg-gray-300 mx-0.5" />

        {SIZES.map(({ size, label }) => (
          <button
            key={size}
            type="button"
            onMouseDown={(e) => { e.preventDefault(); applyStyle({ fontSize: size }) }}
            className="px-1.5 py-0.5 text-xs hover:bg-white border border-transparent hover:border-gray-300 rounded"
            title={`字号 ${size}`}
          >{label}</button>
        ))}

        <div className="w-px h-3.5 bg-gray-300 mx-0.5" />

        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); clearFormat() }}
          className="px-1.5 py-0.5 text-[10px] text-gray-500 hover:bg-white border border-transparent hover:border-gray-300 rounded"
          title="清除格式"
        >清格式</button>
      </div>

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        style={{ minHeight, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}
        className="p-2 text-sm outline-none leading-relaxed"
        data-placeholder={placeholder}
        onInput={() => {
          if (!composing.current) emit()
        }}
        onCompositionStart={() => { composing.current = true }}
        onCompositionEnd={() => { composing.current = false; emit() }}
      />
    </div>
  )
}
