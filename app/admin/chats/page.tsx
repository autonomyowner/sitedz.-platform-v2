'use client'

import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

export default function AdminChats() {
  const { isAdmin } = useAdminAuth()
  const [selectedChatId, setSelectedChatId] = useState<Id<"chats"> | null>(null)
  const [replyText, setReplyText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const chats = useQuery(api.chat.getAllChats, isAdmin ? {} : 'skip')
  const messages = useQuery(
    api.chat.getMessagesAdmin,
    isAdmin && selectedChatId ? { chatId: selectedChatId } : 'skip'
  )

  const adminReply = useMutation(api.chat.adminReply)
  const closeChat = useMutation(api.chat.closeChat)

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedChatId || !isAdmin) return

    await adminReply({
      chatId: selectedChatId,
      content: replyText.trim(),
    })
    setReplyText('')
  }

  const handleCloseChat = async (chatId: Id<"chats">) => {
    if (!isAdmin) return
    await closeChat({ chatId })
  }

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const selectedChat = chats?.find((c) => c._id === selectedChatId)

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  const isLoading = chats === undefined

  return (
    <AdminDashboardLayout title="Support Chats" subtitle="Manage customer conversations">
      <div className="flex h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-9rem)] rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Chat List */}
        <div
          className={`${
            selectedChatId ? 'hidden md:flex' : 'flex'
          } flex-col w-full md:w-80 border-r border-slate-200 overflow-y-auto bg-white shrink-0`}
        >
          {isLoading && (
            <div className="p-6 text-center text-slate-400">
              <div className="animate-pulse">Loading chats...</div>
            </div>
          )}
          {!isLoading && chats?.length === 0 && (
            <div className="p-6 text-center text-slate-400">No chats yet</div>
          )}
          {chats &&
            chats.map((chat) => (
              <button
                key={chat._id}
                onClick={() => setSelectedChatId(chat._id)}
                className={`w-full p-4 border-b border-slate-100 text-left hover:bg-slate-50 transition-colors ${
                  selectedChatId === chat._id ? 'bg-slate-100' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-slate-900">
                    {chat.recipientName || 'Anonymous'}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      chat.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {chat.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 truncate">{chat.lastMessage || 'No messages'}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(chat.lastMessageAt).toLocaleString()}
                </p>
              </button>
            ))}
        </div>

        {/* Chat Messages */}
        <div className={`${selectedChatId ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-slate-50`}>
          {!selectedChatId ? (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              Select a chat to view messages
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Back button on mobile */}
                  <button
                    onClick={() => setSelectedChatId(null)}
                    className="md:hidden p-2 -ml-2 text-slate-500 hover:text-[#0054A6] hover:bg-slate-100 rounded-lg shrink-0"
                    aria-label="Back to chats"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div className="min-w-0">
                    <h3 className="font-medium text-slate-900 truncate">
                      {selectedChat?.recipientName || 'Anonymous'}
                    </h3>
                    <p className="text-sm text-slate-500 truncate">
                      {selectedChat?.recipientEmail || selectedChat?.sessionId}
                    </p>
                  </div>
                </div>
                {selectedChat?.status === 'open' && (
                  <button
                    onClick={() => handleCloseChat(selectedChatId)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm shrink-0"
                  >
                    Close Chat
                  </button>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages?.map((msg) => (
                  <div
                    key={msg._id}
                    className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] px-4 py-3 rounded-2xl ${
                        msg.sender === 'admin'
                          ? 'bg-[#0054A6] text-white rounded-br-sm'
                          : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                      }`}
                    >
                      <p>{msg.content}</p>
                      <p className={`text-xs mt-1 ${msg.sender === 'admin' ? 'text-blue-200' : 'text-slate-400'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Input */}
              <div className="p-4 bg-white border-t border-slate-200">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                    placeholder="Type your reply..."
                    className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:border-[#0054A6] focus:outline-none"
                  />
                  <button
                    onClick={handleSendReply}
                    disabled={!replyText.trim()}
                    className="px-6 py-3 bg-[#F7941D] hover:bg-[#D35400] disabled:bg-slate-300 text-white rounded-xl font-medium transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminDashboardLayout>
  )
}
