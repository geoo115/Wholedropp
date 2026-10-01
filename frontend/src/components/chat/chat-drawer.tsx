/**
 * Chat Drawer Component
 * 
 * Slide-out chat interface for messaging vendors/customers
 * Connected to real backend API with message history and real-time updates
 */

"use client";

import { useState, useRef, useEffect } from "react";
import { Send, X, Paperclip, Smile, MoreVertical, Phone, Video, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

interface Message {
    id: number;
    sender_id: number;
    receiver_id: number;
    content: string;
    created_at: string;
    is_read: boolean;
}

interface ChatDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    partnerId?: number;
    partnerName?: string;
    partnerAvatar?: string;
    orderId?: number; // Optional: link chat to specific order
}

export function ChatDrawer({
    isOpen,
    onClose,
    partnerId,
    partnerName = "Support Team",
    partnerAvatar,
    orderId,
}: ChatDrawerProps) {
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Fetch messages when drawer opens
    useEffect(() => {
        if (isOpen && partnerId) {
            fetchMessages();
        }
    }, [isOpen, partnerId, orderId]);

    // Scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchMessages = async () => {
        if (!partnerId) return;

        try {
            setLoading(true);
            setError(null);
            const response = await api.chat.getMessages(partnerId, orderId);
            if (response.success && response.data) {
                const messageData = (response.data as any).data || response.data;
                setMessages(Array.isArray(messageData) ? messageData : []);
            }
        } catch (err) {
            console.error("Failed to fetch messages:", err);
            setError("Failed to load messages");
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async () => {
        if (!newMessage.trim() || !partnerId || sending) return;

        const content = newMessage.trim();
        setNewMessage("");
        setSending(true);

        // Optimistically add message
        const tempMessage: Message = {
            id: Date.now(),
            sender_id: user?.id || 0,
            receiver_id: partnerId,
            content,
            created_at: new Date().toISOString(),
            is_read: false,
        };
        setMessages(prev => [...prev, tempMessage]);

        try {
            const response = await api.chat.sendMessage(partnerId, content, orderId);
            if (response.success && response.data) {
                // Replace temp message with real one
                setMessages(prev =>
                    prev.map(m => m.id === tempMessage.id ? (response.data as Message) : m)
                );
            }
        } catch (err) {
            console.error("Failed to send message:", err);
            // Remove temp message on error
            setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
            setError("Failed to send message");
        } finally {
            setSending(false);
        }
    };

    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatDate = (timestamp: string) => {
        const date = new Date(timestamp);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) return "Today";
        if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
        return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    };

    const isOwnMessage = (msg: Message) => msg.sender_id === user?.id;

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 animate-fade-in"
                onClick={onClose}
            />

            {/* Drawer */}
            <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white shadow-2xl z-50 flex flex-col animate-slide-in-right">
                {/* Header */}
                <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold">
                            {partnerName.charAt(0)}
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900">{partnerName}</h3>
                            <p className="text-xs text-emerald-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                                Online
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                            <Phone className="h-5 w-5 text-slate-600" />
                        </button>
                        <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                            <Video className="h-5 w-5 text-slate-600" />
                        </button>
                        <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                            <MoreVertical className="h-5 w-5 text-slate-600" />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-slate-100 rounded-lg transition-colors ml-2"
                        >
                            <X className="h-5 w-5 text-slate-600" />
                        </button>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <p className="text-red-500 mb-2">{error}</p>
                            <Button variant="outline" size="sm" onClick={fetchMessages}>
                                Retry
                            </Button>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                <Send className="h-8 w-8 text-slate-400" />
                            </div>
                            <p className="text-slate-500">No messages yet</p>
                            <p className="text-sm text-slate-400">Start the conversation!</p>
                        </div>
                    ) : (
                        messages.map((message, idx) => {
                            const showDate = idx === 0 ||
                                formatDate(message.created_at) !== formatDate(messages[idx - 1].created_at);

                            return (
                                <div key={message.id}>
                                    {showDate && (
                                        <div className="flex justify-center my-4">
                                            <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                                                {formatDate(message.created_at)}
                                            </span>
                                        </div>
                                    )}
                                    <div className={`flex ${isOwnMessage(message) ? "justify-end" : "justify-start"}`}>
                                        <div
                                            className={`max-w-[80%] rounded-2xl px-4 py-2 ${isOwnMessage(message)
                                                    ? "bg-primary-600 text-white rounded-br-none"
                                                    : "bg-white border border-slate-200 text-slate-900 rounded-bl-none"
                                                }`}
                                        >
                                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                            <p className={`text-xs mt-1 ${isOwnMessage(message) ? "text-primary-200" : "text-slate-400"
                                                }`}>
                                                {formatTime(message.created_at)}
                                                {isOwnMessage(message) && message.is_read && " ✓✓"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-slate-200 bg-white">
                    <div className="flex items-end gap-2">
                        <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                            <Paperclip className="h-5 w-5 text-slate-600" />
                        </button>
                        <div className="flex-1 relative">
                            <textarea
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                                placeholder="Type a message..."
                                className="w-full px-4 py-3 pr-10 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                                rows={1}
                                disabled={!partnerId}
                            />
                            <button className="absolute right-2 bottom-2 p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                                <Smile className="h-5 w-5 text-slate-400" />
                            </button>
                        </div>
                        <Button
                            onClick={handleSend}
                            className="flex-shrink-0 w-10 h-10 p-0"
                            disabled={!partnerId || !newMessage.trim() || sending}
                        >
                            {sending ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <Send className="h-5 w-5" />
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}
