"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Search, RefreshCw, Clock, CheckCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { formatRelativeDate } from "@/lib/utils";

interface Conversation {
    id: number;
    partner_id: number;
    partner_name: string;
    partner_role?: string;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

interface Message {
    id: number;
    sender_id: number;
    receiver_id: number;
    content: string;
    created_at: string;
    is_read: boolean;
}

export default function BuyerMessagesPage() {
    const { user, isAuthReady } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [newMessage, setNewMessage] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [sending, setSending] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isAuthReady || !user) return;
        loadConversations();
    }, [isAuthReady, user]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Auto-refresh messages every 10 seconds when conversation is selected
    useEffect(() => {
        if (!selectedConversation) return;

        const interval = setInterval(() => {
            loadMessages(selectedConversation.partner_id, true);
        }, 10000);

        return () => clearInterval(interval);
    }, [selectedConversation]);

    const loadConversations = async () => {
        try {
            setLoading(true);
            const response = await api.chat.getConversations();
            if (response.success && response.data) {
                const rawData = response.data.data ?? response.data ?? [];
                setConversations(Array.isArray(rawData) ? rawData : []);
            }
        } catch (error) {
            console.error("Failed to load conversations:", error);
            toast.error("Failed to load conversations");
        } finally {
            setLoading(false);
        }
    };

    const loadMessages = async (partnerId: number, silent = false) => {
        try {
            if (!silent) setLoadingMessages(true);
            const response = await api.chat.getMessages(partnerId);
            if (response.success && response.data) {
                const rawData = response.data.data ?? response.data ?? [];
                setMessages(Array.isArray(rawData) ? rawData : []);
            }
        } catch (error) {
            console.error("Failed to load messages:", error);
            if (!silent) toast.error("Failed to load messages");
        } finally {
            setLoadingMessages(false);
        }
    };

    const sendMessage = async () => {
        if (!newMessage.trim() || !selectedConversation || sending) return;

        try {
            setSending(true);
            const response = await api.chat.sendMessage(selectedConversation.partner_id, newMessage.trim());

            if (response.success) {
                setNewMessage("");
                await loadMessages(selectedConversation.partner_id, true);
                loadConversations(); // Update conversation list with new last message
                toast.success("Message sent");
            } else {
                toast.error(response.error || "Failed to send message");
            }
        } catch (error) {
            toast.error("Failed to send message");
        } finally {
            setSending(false);
        }
    };

    const handleConversationClick = (conversation: Conversation) => {
        setSelectedConversation(conversation);
        loadMessages(conversation.partner_id);
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadConversations();
        if (selectedConversation) {
            await loadMessages(selectedConversation.partner_id, true);
        }
        setRefreshing(false);
    };

    const filteredConversations = conversations.filter(conv =>
        conv.partner_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalUnread = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                    <p className="text-slate-500 dark:text-slate-400">Loading conversations...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <MessageSquare className="h-7 w-7 text-primary-600" />
                        Messages
                        {totalUnread > 0 && (
                            <span className="bg-primary-600 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                                {totalUnread}
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400 mt-1">
                        Chat with vendors and support
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={refreshing}
                >
                    <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
                    Refresh
                </Button>
            </div>

            {/* Main Chat Layout */}
            <div className="h-[calc(100vh-16rem)] flex gap-4">
                {/* Conversations List */}
                <div className="w-80 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search conversations..."
                                className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-white dark:bg-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-slate-900 dark:text-white"
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {filteredConversations.length > 0 ? (
                            filteredConversations.map((conv) => (
                                <button
                                    key={conv.id}
                                    onClick={() => handleConversationClick(conv)}
                                    className={`w-full p-4 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors text-left ${selectedConversation?.partner_id === conv.partner_id
                                        ? "bg-primary-50 dark:bg-primary-900/20 border-l-4 border-l-primary-600"
                                        : ""
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                                            {conv.partner_name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                                    {conv.partner_name}
                                                </span>
                                                {conv.unread_count > 0 && (
                                                    <span className="bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                                                        {conv.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                                {conv.last_message || "No messages yet"}
                                            </p>
                                            {conv.last_message_time && (
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {formatRelativeDate(conv.last_message_time)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                                <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                                <p className="font-medium">No conversations</p>
                                <p className="text-sm mt-1">
                                    {searchQuery ? "No matches found" : "Start a conversation with a vendor"}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Messages Panel */}
                <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
                    {selectedConversation ? (
                        <>
                            {/* Chat Header */}
                            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold">
                                    {selectedConversation.partner_name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-900 dark:text-white">
                                        {selectedConversation.partner_name}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {selectedConversation.partner_role || "Vendor"}
                                    </p>
                                </div>
                            </div>

                            {/* Messages Container */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-800">
                                {loadingMessages ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                                    </div>
                                ) : messages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full text-slate-400">
                                        <div className="text-center">
                                            <MessageSquare className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                                            <p>No messages yet</p>
                                            <p className="text-sm mt-1">Send the first message!</p>
                                        </div>
                                    </div>
                                ) : (
                                    messages.map((msg) => {
                                        const isMe = msg.sender_id !== selectedConversation.partner_id;
                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                                            >
                                                <div
                                                    className={`max-w-[70%] px-4 py-3 rounded-2xl ${isMe
                                                        ? "bg-primary-600 text-white rounded-br-md"
                                                        : "bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-bl-md shadow-sm"
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                                    <div className={`flex items-center gap-1 mt-1 text-xs ${isMe ? "text-primary-200" : "text-slate-400"}`}>
                                                        <Clock className="h-3 w-3" />
                                                        <span>
                                                            {new Date(msg.created_at).toLocaleTimeString("en-GB", {
                                                                hour: "2-digit",
                                                                minute: "2-digit"
                                                            })}
                                                        </span>
                                                        {isMe && msg.is_read && (
                                                            <CheckCheck className="h-3 w-3 ml-1" />
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message Input */}
                            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                                <div className="flex gap-3">
                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" && !e.shiftKey) {
                                                e.preventDefault();
                                                sendMessage();
                                            }
                                        }}
                                        placeholder="Type your message..."
                                        className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-slate-50 dark:bg-slate-800 dark:text-white"
                                        disabled={sending}
                                    />
                                    <Button
                                        onClick={sendMessage}
                                        disabled={!newMessage.trim() || sending}
                                        className="px-6"
                                    >
                                        {sending ? (
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        ) : (
                                            <Send className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-slate-500 bg-slate-50 dark:bg-slate-800">
                            <div className="text-center">
                                <div className="w-20 h-20 bg-slate-200 dark:bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <MessageSquare className="h-10 w-10 text-slate-400" />
                                </div>
                                <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Select a Conversation</h3>
                                <p className="text-sm">Choose a conversation from the list to start messaging</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Tips */}
            {conversations.length === 0 && (
                <div className="card p-6 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800">
                    <h3 className="font-bold text-blue-900 dark:text-blue-200 mb-2">💬 How to Start a Conversation</h3>
                    <ul className="text-sm text-blue-800 dark:text-blue-300 space-y-1">
                        <li>• Place an order with a vendor to automatically start a conversation</li>
                        <li>• Contact support from the Support page</li>
                        <li>• Vendors can message you about your orders</li>
                    </ul>
                </div>
            )}
        </div>
    );
}
