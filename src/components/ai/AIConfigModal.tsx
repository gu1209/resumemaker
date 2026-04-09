import { useState, useEffect } from 'react'
import { useResumeStore } from '@/store/resume-store'
import type { AIConfig } from '@/types/resume'
import { X } from 'lucide-react'

const PROVIDERS = [
  { value: 'glm', label: '智谱 GLM', defaultModel: 'glm-4' },
  { value: 'qwen', label: '通义 Qwen', defaultModel: 'qwen-turbo' },
  { value: 'deepseek', label: 'DeepSeek', defaultModel: 'deepseek-chat' },
  { value: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o' },
  { value: 'custom', label: '自定义', defaultModel: '' },
]

export function AIConfigModal() {
  const { toggleAIConfigModal, setAIConfig, aiConfig } = useResumeStore()
  const [config, setConfig] = useState<AIConfig>({
    provider: 'glm',
    apiKey: '',
    model: 'glm-4',
    customURL: '',
  })

  useEffect(() => {
    if (aiConfig) setConfig(aiConfig)
  }, [aiConfig])

  const handleSave = () => {
    setAIConfig(config)
    toggleAIConfigModal()
  }

  const selectedProvider = PROVIDERS.find(p => p.value === config.provider)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={toggleAIConfigModal}>
      <div className="bg-white rounded-xl shadow-xl w-[440px]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">AI API 配置</h3>
          <button onClick={toggleAIConfigModal} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Provider */}
          <div>
            <label className="label">API 服务商</label>
            <select
              className="input"
              value={config.provider}
              onChange={(e) => {
                const provider = PROVIDERS.find(p => p.value === e.target.value)
                setConfig({
                  ...config,
                  provider: e.target.value,
                  model: provider?.defaultModel || config.model,
                })
              }}
            >
              {PROVIDERS.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          {/* API Key */}
          <div>
            <label className="label">API Key</label>
            <input
              className="input"
              type="password"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              placeholder="输入你的 API Key"
            />
            <p className="text-xs text-gray-400 mt-1">API Key 仅保存在本地，不会上传到服务器</p>
          </div>

          {/* Model */}
          <div>
            <label className="label">模型</label>
            <input
              className="input"
              value={config.model}
              onChange={(e) => setConfig({ ...config, model: e.target.value })}
              placeholder={selectedProvider?.defaultModel || '模型名称'}
            />
          </div>

          {/* Custom URL */}
          {config.provider === 'custom' && (
            <div>
              <label className="label">自定义 API 地址</label>
              <input
                className="input"
                value={config.customURL || ''}
                onChange={(e) => setConfig({ ...config, customURL: e.target.value })}
                placeholder="https://your-api.com/v1/"
              />
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200 flex justify-end gap-2">
          <button onClick={toggleAIConfigModal} className="btn btn-secondary">取消</button>
          <button onClick={handleSave} className="btn btn-primary">保存</button>
        </div>
      </div>
    </div>
  )
}
