import { useState, useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { ChatInterface } from './components/ChatInterface'
import { useHealth } from './hooks/useHealth'
import { useDocuments } from './hooks/useDocuments'
import { useChat } from './hooks/useChat'

export default function App() {
  const [selectedModel, setSelectedModel] = useState('')

  const health = useHealth()
  const docs = useDocuments()
  const chat = useChat(selectedModel)

  // Auto-select the first available Ollama model
  useEffect(() => {
    if (!selectedModel && health.data?.available_models?.length) {
      setSelectedModel(health.data.available_models[0])
    }
  }, [health.data, selectedModel])

  return (
    <div className="flex h-screen bg-slate-900 text-slate-200 overflow-hidden">
      <Sidebar
        health={health.data}
        docs={docs}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
      />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <ChatInterface
          messages={chat.messages}
          loading={chat.loading}
          error={chat.error}
          onSend={chat.sendMessage}
          onClear={chat.clearChat}
          hasDocuments={docs.documents.length > 0}
        />
      </main>
    </div>
  )
}
