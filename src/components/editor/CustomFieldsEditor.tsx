import { useResumeStore } from '@/store/resume-store'
import type { Section } from '@/types/resume'
import { RichTextEditor } from './RichTextEditor'

export function CustomFieldsEditor({ section }: { section: Section }) {
  const { updateSection } = useResumeStore()

  return (
    <div className="space-y-3">
      <div>
        <label className="label">板块标题</label>
        <input
          className="input"
          value={section.title}
          onChange={(e) => updateSection(section.id, { title: e.target.value })}
          placeholder="自定义标题"
        />
      </div>
      <div>
        <label className="label">内容</label>
        <RichTextEditor
          value={(section.content as any).text || ''}
          onChange={(html) => updateSection(section.id, { content: { text: html } })}
          placeholder="输入自定义内容，支持选中文字后加粗、改色、改大小..."
          minHeight={160}
        />
      </div>
    </div>
  )
}
