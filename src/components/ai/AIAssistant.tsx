import { useState, useRef, useEffect } from 'react'
import { useResumeStore } from '@/store/resume-store'
import { X, Send, Bot, Settings, Paperclip } from 'lucide-react'

const RESUME_SKILL_PROMPT = `你是一位专业的简历顾问。请按以下流程帮助用户完善简历：

1. 先了解用户的基本信息（姓名、目标岗位、联系方式）
2. 逐段收集教育背景
3. 核心环节：引导用户描述实习/项目经历
   - 让用户用自然语言讲述经历
   - 追问细节：你具体做了什么？用了什么工具/方法？取得了什么量化成果？
   - 将内容整理为"主题：具体内容"的格式
4. 收集技能和证书信息
5. 最终审阅，确认简历内容

请用中文对话，语气专业但友好。每次只问一个问题，避免一次问太多。`

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export function AIAssistant() {
  const { toggleAIAssistant, aiConfig, toggleAIConfigModal } = useResumeStore()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: '你好！我是简历助手。我可以帮你：\n\n1. 通过对话完善简历内容\n2. 上传参考文件，我帮你提取关键信息\n3. 根据你口述的经历，整理成专业的简历条目\n\n请告诉我你的姓名和目标岗位，我们开始吧！' },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (content: string) => {
    if (!content.trim() || loading) return

    const userMessage: ChatMessage = { role: 'user', content: content.trim() }
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      if (!aiConfig) {
        setMessages([...newMessages, {
          role: 'assistant',
          content: '请先配置 AI API（点击右上角设置图标），配置后即可开始使用。你也可以直接手动编辑简历内容。',
        }])
        setLoading(false)
        return
      }

      const systemMsg: ChatMessage = { role: 'system', content: RESUME_SKILL_PROMPT }
      const response = await window.electronAPI.aiChat(
        [systemMsg, ...newMessages],
        aiConfig
      )

      if (response.success) {
        setMessages([...newMessages, { role: 'assistant', content: response.content }])
      } else {
        setMessages([...newMessages, {
          role: 'assistant',
          content: `请求失败：${response.error}\n\n请检查 API 配置是否正确。`,
        }])
      }
    } catch (error) {
      setMessages([...newMessages, {
        role: 'assistant',
        content: `发生错误：${error}`,
      }])
    }

    setLoading(false)
  }

  const handleFileUpload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)

    for (const file of Array.from(files)) {
      try {
        const ext = file.name.split('.').pop()?.toLowerCase()
        let text = ''

        if (ext === 'txt' || ext === 'md') {
          text = await file.text()
        } else if (ext === 'pdf' || ext === 'docx') {
          const arrayBuffer = await file.arrayBuffer()
          const buffer = Array.from(new Uint8Array(arrayBuffer))
          const result = await window.electronAPI.parseFile(file.name, buffer)
          text = result?.text || ''
        }

        if (text) {
          // Send file content to AI for analysis
          const fileMessage = `[上传文件：${file.name}]\n\n文件内容：\n${text.substring(0, 3000)}${text.length > 3000 ? '\n\n（内容已截断，仅显示前3000字）' : ''}\n\n请分析这份文件中的内容，帮我提取可以用于简历的信息。`
          await sendMessage(fileMessage)
        } else {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `文件 ${file.name} 解析结果为空，可能需要手动输入内容。`,
          }])
        }
      } catch (error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `文件 ${file.name} 解析失败：${error}`,
        }])
      }
    }

    setUploading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50" onClick={toggleAIAssistant}>
      <div
        className="bg-white rounded-t-xl shadow-xl w-[600px] h-[70vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Bot size={20} className="text-indigo-600" />
            <h3 className="font-semibold">AI 简历助手</h3>
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">简历.skill</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleAIConfigModal}
              className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
              title="AI 配置"
            >
              <Settings size={16} />
            </button>
            <button onClick={toggleAIAssistant} className="p-1.5 rounded hover:bg-gray-100 text-gray-500">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg px-3 py-2 text-sm text-gray-500 animate-pulse">
                思考中...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".txt,.md,.pdf,.docx"
              multiple
              onChange={(e) => handleFileUpload(e.target.files)}
            />
            <button
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30"
              title="上传参考文件"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Paperclip size={18} />
            </button>
            <input
              className="flex-1 input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
              placeholder="输入消息，按 Enter 发送..."
              disabled={loading || uploading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
