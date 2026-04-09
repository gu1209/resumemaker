import { ipcMain, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import os from 'os'
import OpenAI from 'openai'

function getAIConfigPath(): string {
  return path.join(os.homedir(), 'Documents', '简历maker', 'ai-config.json')
}

export function setupAIChatIPC(ipc: typeof ipcMain, mainWindow: BrowserWindow | null) {
  ipc.handle('ai-chat', async (_event, messages: any[], config: any) => {
    try {
      const client = createOpenAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model || 'glm-4',
        messages: messages.map((m: any) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: 0.7,
        max_tokens: 2000,
      })

      return {
        success: true,
        content: response.choices[0]?.message?.content || '',
      }
    } catch (error) {
      console.error('AI chat error:', error)
      return {
        success: false,
        error: String(error),
      }
    }
  })

  ipc.handle('save-ai-config', async (_event, config: any) => {
    try {
      const configPath = getAIConfigPath()
      const dir = path.dirname(configPath)
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8')
      return { success: true }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  ipc.handle('load-ai-config', async () => {
    try {
      const configPath = getAIConfigPath()
      if (fs.existsSync(configPath)) {
        return JSON.parse(fs.readFileSync(configPath, 'utf-8'))
      }
      return null
    } catch {
      return null
    }
  })

  ipc.handle('ai-chat-stream', async (_event, messages: any[], config: any) => {
    try {
      const client = createOpenAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model || 'glm-4',
        messages: messages.map((m: any) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: 0.7,
        max_tokens: 2000,
      })

      return {
        success: true,
        content: response.choices[0]?.message?.content || '',
      }
    } catch (error) {
      console.error('AI chat stream error:', error)
      return {
        success: false,
        error: String(error),
      }
    }
  })

  // File parsing
  ipc.handle('parse-file', async (_event, fileName: string, buffer: number[]) => {
    try {
      const ext = fileName.split('.').pop()?.toLowerCase()
      const data = Buffer.from(buffer)

      if (ext === 'txt' || ext === 'md') {
        return { success: true, text: data.toString('utf-8') }
      }

      if (ext === 'pdf') {
        // Try to extract text using simple regex patterns for PDFs
        // For full PDF parsing, would need pdf-parse library
        const text = extractTextFromPDF(data)
        return { success: true, text }
      }

      if (ext === 'docx') {
        // DOCX is a ZIP containing XML files
        // Simple extraction: try to find text from document.xml
        const text = extractTextFromDOCX(data)
        return { success: true, text }
      }

      return { success: false, error: `不支持的文件类型: .${ext}` }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })
}

function createOpenAIClient(config: any): OpenAI {
  const baseURL = getBaseURL(config.provider)
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.customURL || baseURL,
  })
}

function getBaseURL(provider: string): string {
  const urls: Record<string, string> = {
    'glm': 'https://open.bigmodel.cn/api/paas/v4/',
    'qwen': 'https://dashscope.aliyuncs.com/compatible-mode/v1/',
    'openai': 'https://api.openai.com/v1/',
    'deepseek': 'https://api.deepseek.com/v1/',
    'custom': '',
  }
  return urls[provider] || urls['glm']
}

function extractTextFromPDF(data: Buffer): string {
  // Simple PDF text extraction using regex
  // Looks for text between BT and ET markers
  const textParts: string[] = []
  const regex = /BT[\s\S]*?ET/g
  let match
  while ((match = regex.exec(data.toString('binary'))) !== null) {
    const block = match[0]
    // Extract text from Tj and TJ operators
    const tjRegex = /\(([^)]*)\)\s*Tj/g
    let tjMatch
    while ((tjMatch = tjRegex.exec(block)) !== null) {
      textParts.push(tjMatch[1])
    }
  }

  if (textParts.length === 0) {
    // Fallback: try to extract all readable strings
    const fallbackRegex = /\(([^)]{2,})\)/g
    while ((match = fallbackRegex.exec(data.toString('binary'))) !== null) {
      const text = match[1]
      // Filter out non-text content
      if (/[\u4e00-\u9fff\w\s]/.test(text) && text.length > 1) {
        textParts.push(text)
      }
    }
  }

  return textParts.join('\n') || 'PDF 文本提取有限，请手动复制粘贴相关内容'
}

function extractTextFromDOCX(data: Buffer): string {
  // DOCX is a ZIP file. We look for document.xml
  const content = data.toString('binary')

  // Find document.xml content between <w:t> tags
  const textParts: string[] = []
  const wtRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g
  let match
  while ((match = wtRegex.exec(content)) !== null) {
    textParts.push(match[1])
  }

  if (textParts.length > 0) {
    // Group by paragraphs (detect paragraph breaks)
    const result: string[] = []
    let current = ''
    for (const part of textParts) {
      if (part.includes('\n') || part.trim() === '') {
        if (current.trim()) result.push(current.trim())
        current = ''
      } else {
        current += part
      }
    }
    if (current.trim()) result.push(current.trim())
    return result.join('\n\n')
  }

  return 'DOCX 解析失败，请手动复制粘贴相关内容'
}
