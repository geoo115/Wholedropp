"use client";

import { useState, useEffect, useRef } from "react";
import { MessageCircle, Send, X, Loader2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useChat } from "@/context/chat-context";

interface ChatDialogProps {
  partnerId: number;
  partnerName: string;
  orderId?: number;
  isOpen?: boolean;
  onClose?: () => void;
}

export function ChatDialog({ partnerId, partnerName, orderId, isOpen: controlledOpen, onClose }: ChatDialogProps) {
  const { user } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isLoadingMessages,
    sendMessage,
    setActivePartner,
    sendTyping,
    isPartnerTyping,
    activePartnerId
  } = useChat();

  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Use controlled state if provided, otherwise internal state
  const isDialogOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleOpenChange = (open: boolean) => {
    if (onClose && !open) {
      onClose();
    }
    setInternalOpen(open);
  };

  // Sync active partner when dialog opens
  useEffect(() => {
    if (isDialogOpen) {
      setActivePartner(partnerId, orderId);
    } else {
      // Only clear if we were the one viewing it (simple check)
      if (activePartnerId === partnerId) {
        setActivePartner(null);
      }
    }
  }, [isDialogOpen, partnerId, orderId]);

  useEffect(() => {
    // Scroll to bottom on new messages
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isDialogOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setIsSending(true);
    try {
      const success = await sendMessage(newMessage, orderId);
      if (success) {
        setNewMessage("");
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    sendTyping(partnerId);
  };

  return (
    <>
      {/* Trigger button - only show if NOT controlled (legacy mode) */}
      {controlledOpen === undefined && (
        <button
          onClick={() => handleOpenChange(true)}
          className="btn-secondary btn-sm flex items-center gap-2"
        >
          <MessageCircle className="h-4 w-4" />
          Contact {partnerName}
        </button>
      )}

      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[600px] animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900">Chat with {partnerName}</h3>
                {orderId && <p className="text-xs text-slate-500">Order #{orderId}</p>}
              </div>
              <button
                onClick={() => handleOpenChange(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                title="Close chat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30 min-h-[300px]"
            >
              {isLoadingMessages && messages.length === 0 ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-slate-400 py-8">
                  <p>No messages yet.</p>
                  <p className="text-sm">Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${isMe
                          ? "bg-primary-600 text-white rounded-br-none"
                          : "bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm"
                          }`}
                      >
                        <p>{msg.content}</p>
                        <p className={`text-xs mt-1 ${isMe ? "text-primary-200" : "text-slate-400"}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {isPartnerTyping(partnerId) && (
              <div className="px-4 py-2 text-xs text-slate-400 italic bg-white">
                {partnerName} is typing...
              </div>
            )}

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleTyping}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-50 border-0 rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-primary-100 outline-none"
                  autoFocus
                  disabled={isSending}
                />
                <button
                  type="submit"
                  disabled={isSending || !newMessage.trim()}
                  className="p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:opacity-50 transition-colors"
                  title="Send message"
                >
                  {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
