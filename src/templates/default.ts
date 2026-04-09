import { v4 as uuidv4 } from 'uuid'
import type { Resume, Section } from '@/types/resume'

export function defaultResume(): Resume {
  const now = new Date().toISOString()

  const versionId = uuidv4()

  const sections: Section[] = [
    {
      id: uuidv4(),
      type: 'header',
      title: '基本信息',
      enabled: true,
      order: 0,
      content: {},
    },
    {
      id: uuidv4(),
      type: 'education',
      title: '教育背景',
      enabled: true,
      order: 1,
      content: {
        items: [
          {
            id: uuidv4(),
            school: 'XX大学（985）',
            major: 'XX专业',
            degree: '硕士',
            startDate: '2024.09',
            endDate: '2027.01',
            gpa: 'XX/100（专业前XX%）',
            scholarship: 'XX大学XX等奖学金',
            courses: [],
            order: 0,
          },
        ],
      },
    },
    {
      id: uuidv4(),
      type: 'internship',
      title: '实习经历',
      enabled: true,
      order: 2,
      content: { items: [] },
    },
    {
      id: uuidv4(),
      type: 'project',
      title: '项目经历',
      enabled: true,
      order: 3,
      content: { items: [] },
    },
    {
      id: uuidv4(),
      type: 'skills',
      title: '技能＆证书',
      enabled: true,
      order: 4,
      content: { items: [] },
    },
  ]

  return {
    id: uuidv4(),
    name: '你的名字',
    fontSize: 10.5,
    styleOverrides: {},
    versions: [
      {
        id: versionId,
        title: '默认版本',
        targetJob: '',
        sections,
        contactInfo: {
          phone: '',
          email: '',
          birthDate: '',
          location: '',
          availability: '可立即到岗',
          internshipDuration: '',
        },
      },
    ],
    activeVersionId: versionId,
    createdAt: now,
    updatedAt: now,
  }
}
