import { useResumeStore } from '@/store/resume-store'
import type { StyleKey, ElementStyle } from '@/types/resume'
import { RotateCcw } from 'lucide-react'

const ELEMENT_LABELS: Record<StyleKey, string> = {
  name: '姓名',
  targetJob: '求职意向',
  contact: '联系方式',
  sectionTitle: '板块标题',
  rowLeft: '左侧标题',
  rowRight: '右侧日期',
  detail: '详情',
  bullet: '要点',
  customText: '自定义内容',
}

const DEFAULT_STYLES: Record<StyleKey, { fontSize: string; color: string; fontWeight: string }> = {
  name:         { fontSize: '2.1em',  color: '#222222', fontWeight: 'bold' },
  targetJob:    { fontSize: '0.9em',  color: '#555555', fontWeight: '' },
  contact:      { fontSize: '0.9em',  color: '#444444', fontWeight: '' },
  sectionTitle: { fontSize: '1.14em', color: '#222222', fontWeight: 'bold' },
  rowLeft:      { fontSize: '1em',    color: '#222222', fontWeight: 'bold' },
  rowRight:     { fontSize: '0.95em', color: '#444444', fontWeight: '' },
  detail:       { fontSize: '0.9em',  color: '#555555', fontWeight: '' },
  bullet:       { fontSize: '0.9em',  color: '#222222', fontWeight: '' },
  customText:   { fontSize: '0.9em',  color: '#222222', fontWeight: '' },
}

const STYLE_KEYS: StyleKey[] = [
  'name', 'targetJob', 'contact', 'sectionTitle',
  'rowLeft', 'rowRight', 'detail', 'bullet', 'customText',
]

function StyleRow({ label, defaults, override, onChange }: {
  label: string
  defaults: { fontSize: string; color: string; fontWeight: string }
  override?: ElementStyle
  onChange: (style: ElementStyle | undefined) => void
}) {
  const updateField = (field: keyof ElementStyle, value: number | string | undefined) => {
    const current = override || {}
    if (value === undefined || value === '') {
      const next = { ...current }
      delete next[field]
      const hasAny = Object.keys(next).length > 0
      onChange(hasAny ? next : undefined)
    } else {
      onChange({ ...current, [field]: value })
    }
  }

  return (
    <tr className="border-b border-gray-100">
      <td className="py-2.5 pr-2">
        <span className="text-gray-700 text-sm">{label}</span>
        <span className="text-[10px] text-gray-400 ml-1">({defaults.fontSize})</span>
      </td>
      <td className="py-2.5 pr-2">
        <div className="flex items-center gap-1">
          <input
            type="number"
            step="0.5"
            min="5"
            max="36"
            className="input w-[72px] text-sm px-2 py-1"
            value={override?.fontSize ?? ''}
            placeholder="默认"
            onChange={(e) => {
              const v = e.target.value
              updateField('fontSize', v === '' ? undefined : parseFloat(v))
            }}
          />
          {override?.fontSize !== undefined && (
            <button onClick={() => updateField('fontSize', undefined)} className="text-gray-400 hover:text-gray-600">
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </td>
      <td className="py-2.5 pr-2">
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            className="w-7 h-7 rounded border border-gray-300 cursor-pointer p-0.5"
            value={override?.color ?? defaults.color}
            onChange={(e) => updateField('color', e.target.value)}
          />
          <span className="text-xs text-gray-500 font-mono">{override?.color ?? defaults.color}</span>
          {override?.color !== undefined && (
            <button onClick={() => updateField('color', undefined)} className="text-gray-400 hover:text-gray-600">
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </td>
      <td className="py-2.5">
        <div className="flex items-center gap-1">
          <select
            className="input text-sm px-2 py-1 w-[88px]"
            value={override?.fontWeight ?? ''}
            onChange={(e) => updateField('fontWeight', e.target.value === '' ? undefined : e.target.value)}
          >
            <option value="">默认{defaults.fontWeight ? `(${defaults.fontWeight})` : ''}</option>
            <option value="normal">normal</option>
            <option value="bold">bold</option>
            <option value="100">100</option>
            <option value="200">200</option>
            <option value="300">300</option>
            <option value="400">400</option>
            <option value="500">500</option>
            <option value="600">600</option>
            <option value="700">700</option>
            <option value="800">800</option>
            <option value="900">900</option>
          </select>
          {override?.fontWeight !== undefined && (
            <button onClick={() => updateField('fontWeight', undefined)} className="text-gray-400 hover:text-gray-600">
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

export function StyleEditor() {
  const { resume, updateStyleOverrides } = useResumeStore()
  const overrides = resume?.styleOverrides || {}
  const fontSize = resume?.fontSize || 10.5

  const updateElement = (key: StyleKey, style: ElementStyle | undefined) => {
    updateStyleOverrides({ [key]: style } as any)
  }

  const resetAll = () => {
    updateStyleOverrides({})
  }

  return (
    <div className="p-5 max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">元素样式设置</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              当前全局字号：{fontSize}pt · 留空使用默认值
            </p>
          </div>
          <button
            onClick={resetAll}
            className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100"
          >
            全部重置
          </button>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
              <th className="pb-2 w-28">元素</th>
              <th className="pb-2 w-28">字号 (pt)</th>
              <th className="pb-2 w-36">颜色</th>
              <th className="pb-2">字重</th>
            </tr>
          </thead>
          <tbody>
            {STYLE_KEYS.map(key => (
              <StyleRow
                key={key}
                label={ELEMENT_LABELS[key]}
                defaults={DEFAULT_STYLES[key]}
                override={overrides[key]}
                onChange={(style) => updateElement(key, style)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
