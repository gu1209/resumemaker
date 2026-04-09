export type SectionType = 'header' | 'education' | 'internship' | 'project' | 'skills' | 'custom'

export type StyleKey = 'name' | 'targetJob' | 'contact' | 'sectionTitle' | 'rowLeft' | 'rowRight' | 'detail' | 'bullet' | 'customText'

export interface ElementStyle {
  fontSize?: number
  color?: string
  fontWeight?: string
}

export type StyleOverrides = Partial<Record<StyleKey, ElementStyle>>

export interface Resume {
  id: string
  name: string
  versions: ResumeVersion[]
  activeVersionId: string
  fontSize: number
  styleOverrides: StyleOverrides
  createdAt: string
  updatedAt: string
}

export interface ResumeVersion {
  id: string
  title: string
  targetJob: string
  sections: Section[]
  contactInfo: ContactInfo
}

export interface ContactInfo {
  phone: string
  email: string
  birthDate?: string
  location?: string
  availability?: string
  internshipDuration?: string
  photo?: string
  schoolLogo?: string
}

export interface Section {
  id: string
  type: SectionType
  title: string
  enabled: boolean
  order: number
  content: SectionContent
}

export interface SectionContent {
  items?: any[]
  text?: string
  [key: string]: unknown
}

export interface EducationItem {
  id: string
  school: string
  major: string
  degree: string
  startDate: string
  endDate: string
  gpa: string
  scholarship: string
  courses: string[]
  order: number
}

export interface ExperienceContent {
  id: string
  role: string
  organization: string
  projectName?: string
  dateRange: string
  description: ExperienceBullet[]
  order: number
}

export interface ExperienceBullet {
  id: string
  title: string
  content: string
  order: number
}

export interface SkillItem {
  id: string
  category: string
  content: string
  order: number
}

export interface AIConfig {
  provider: string
  apiKey: string
  model: string
  customURL?: string
}

// Electron API types
export interface ElectronAPI {
  windowMinimize: () => void
  windowMaximize: () => void
  windowClose: () => void
  loadResume: (filePath?: string) => Promise<any>
  saveResume: (data: any) => Promise<any>
  listResumes: () => Promise<any[]>
  deleteResume: (id: string) => Promise<any>
  exportPDF: (resumeData: any, selectedSections: string[]) => Promise<any>
  exportDOCX: (resumeData: any, selectedSections: string[]) => Promise<any>
  aiChat: (messages: any[], config: any) => Promise<any>
  aiChatStream: (messages: any[], config: any, onChunk: (chunk: string) => void) => Promise<any>
  saveAIConfig: (config: any) => Promise<any>
  loadAIConfig: () => Promise<any>
  parseFile: (fileName: string, buffer: number[]) => Promise<{ success: boolean; text?: string; error?: string }>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
