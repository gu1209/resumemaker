import { useRef } from 'react'
import { useResumeStore } from '@/store/resume-store'
import type { Section, ContactInfo } from '@/types/resume'

export function HeaderEditor({ section: _section }: { section: Section }) {
  const { resume, updateContactInfo, updateResumeName, updateTargetJob } = useResumeStore()
  const version = resume?.versions.find(v => v.id === resume.activeVersionId) || resume?.versions[0]
  const contact: ContactInfo = version?.contactInfo || {} as ContactInfo
  const fileInputRef = useRef<HTMLInputElement>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const update = (field: keyof ContactInfo, value: string) => {
    updateContactInfo({ [field]: value })
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string
      updateContactInfo({ photo: base64 })
    }
    reader.readAsDataURL(file)
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string
      updateContactInfo({ schoolLogo: base64 })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="label">姓名</label>
        <input
          className="input"
          value={resume?.name || ''}
          onChange={(e) => updateResumeName(e.target.value)}
          placeholder="输入姓名"
        />
      </div>

      {/* Target Job */}
      <div>
        <label className="label">求职意向</label>
        <input
          className="input"
          value={version?.targetJob || ''}
          onChange={(e) => updateTargetJob(e.target.value)}
          placeholder="如：数据分析实习生"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">电话</label>
          <input
            className="input"
            value={contact.phone || ''}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="(+86) 13800138000"
          />
        </div>
        <div>
          <label className="label">邮箱</label>
          <input
            className="input"
            value={contact.email || ''}
            onChange={(e) => update('email', e.target.value)}
            placeholder="example@email.com"
          />
        </div>
        <div>
          <label className="label">出生日期 / 年龄</label>
          <input
            className="input"
            value={contact.birthDate || ''}
            onChange={(e) => update('birthDate', e.target.value)}
            placeholder="年龄22"
          />
        </div>
        <div>
          <label className="label">所在城市</label>
          <input
            className="input"
            value={contact.location || ''}
            onChange={(e) => update('location', e.target.value)}
            placeholder="天津"
          />
        </div>
        <div>
          <label className="label">到岗时间</label>
          <input
            className="input"
            value={contact.availability || ''}
            onChange={(e) => update('availability', e.target.value)}
            placeholder="可立即到岗"
          />
        </div>
        <div>
          <label className="label">实习时长</label>
          <input
            className="input"
            value={contact.internshipDuration || ''}
            onChange={(e) => update('internshipDuration', e.target.value)}
            placeholder="可实习6个月"
          />
        </div>
      </div>

      {/* School Logo + Photo side by side */}
      <div className="grid grid-cols-2 gap-4">
        {/* School Logo upload */}
        <div>
          <label className="label">校徽</label>
          <div className="flex items-center gap-3">
            {contact.schoolLogo ? (
              <img
                src={contact.schoolLogo}
                alt="校徽"
                className="w-12 h-12 object-contain border border-gray-200 rounded"
              />
            ) : (
              <div className="w-12 h-12 border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 text-[10px] text-center">
                暂无<br/>校徽
              </div>
            )}
            <div className="space-y-1.5">
              <button className="btn btn-secondary text-xs" onClick={() => logoInputRef.current?.click()}>
                {contact.schoolLogo ? '更换' : '上传'}
              </button>
              {contact.schoolLogo && (
                <button className="btn btn-danger text-xs block" onClick={() => updateContactInfo({ schoolLogo: undefined })}>
                  删除
                </button>
              )}
            </div>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
        </div>

        {/* Photo upload */}
        <div>
          <label className="label">证件照</label>
          <div className="flex items-center gap-3">
            {contact.photo ? (
              <img
                src={contact.photo}
                alt="证件照"
                className="w-14 h-[78px] object-cover border border-gray-200 rounded"
              />
            ) : (
              <div className="w-14 h-[78px] border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 text-[10px] text-center">
                暂无<br/>照片
              </div>
            )}
            <div className="space-y-1.5">
              <button className="btn btn-secondary text-xs" onClick={() => fileInputRef.current?.click()}>
                {contact.photo ? '更换' : '上传'}
              </button>
              {contact.photo && (
                <button className="btn btn-danger text-xs block" onClick={() => updateContactInfo({ photo: undefined })}>
                  删除
                </button>
              )}
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoUpload}
          />
        </div>
      </div>
    </div>
  )
}
