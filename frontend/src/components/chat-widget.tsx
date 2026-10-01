"use client";

import { useState, useEffect, useRef } from "react";
import { MessageCircle, Send, X, Loader2, ChevronLeft, MessageSquare, Plus, Search, Users } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { usePathname } from "next/navigation";
import { useChat } from "@/context/chat-context";
import { api } from "@/lib/api";

interface StartChatContact {
    id: number;
    name: string;
    email: string;
    role: string;
    type: 'vendor' | 'user';
}

export function ChatWidget() {
    const { user } = useAuth();
    const pathname = usePathname();
    const {
        conversations,
        unreadTotal,
        activePartnerId,
        messages,
        isLoadingMessages,
        sendMessage,
        setActivePartner,
        refreshConversations,
        sendTyping,
        isPartnerTyping
    } = useChat();

    const [isOpen, setIsOpen] = useState(false);
    const [view, setView] = useState<'list' | 'chat' | 'newChat'>('list');
    const [newMessage, setNewMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [mounted, setMounted] = useState(false);

    // New chat state
    const [contacts, setContacts] = useState<StartChatContact[]>([]);
    const [loadingContacts, setLoadingContacts] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        setMounted(true);
    }, []);

    // Load conversations when opening widget
    useEffect(() => {
        if (isOpen && view === 'list') {
            refreshConversations();
        }
    }, [isOpen, view]);

    // Scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, view, isOpen]);

    // Handle initial active partner sync
    useEffect(() => {
        if (activePartnerId && isOpen) {
            setView('chat');
        }
    }, [activePartnerId, isOpen]);

    // Hide on auth pages
    if (pathname.startsWith('/auth')) return null;

    if (!mounted) return null;
    if (!user) return null;

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        setIsSending(true);
        try {
            const success = await sendMessage(newMessage);
            if (success) {
                setNewMessage("");
            }
        } finally {
            setIsSending(false);
        }
    };

    const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewMessage(e.target.value);
        if (activePartnerId) sendTyping(activePartnerId);
    };

    const openChat = (partnerId: number) => {
        setActivePartner(partnerId);
        setView('chat');
    };

    const backToList = () => {
        setActivePartner(null);
        setView('list');
    };

    const openNewChat = async () => {
        setView('newChat');
        setLoadingContacts(true);
        setSearchQuery("");

        try {
            // Get vendors the user can message
            const vendorsRes = await api.getVendors();
            const vendorContacts: StartChatContact[] = [];

            if (vendorsRes.success && vendorsRes.data) {
                const vendors = Array.isArray(vendorsRes.data) ? vendorsRes.data : [];
                vendors.forEach((v: any) => {
                    if (v.id && v.user_id && v.user_id !== user?.id) {
                        vendorContacts.push({
                            id: v.user_id,
                            name: v.name || v.business_name || 'Vendor',
                            email: v.email || '',
                            role: 'Seller',
                            type: 'vendor'
                        });
                    }
                });
            }

            setContacts(vendorContacts);
        } catch (error) {
            console.error("Failed to load contacts:", error);
        } finally {
            setLoadingContacts(false);
        }
    };

    const startChatWith = (contact: StartChatContact) => {
        setActivePartner(contact.id);
        setView('chat');
        // Refresh conversations to include new chat
        setTimeout(() => refreshConversations(), 500);
    };

    const filteredContacts = contacts.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Find name for active partner
    const activePartnerName = conversations.find(c => c.partner_id === activePartnerId)?.partner_name || `User #${activePartnerId}`;

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 h-14 w-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-105 z-50"
            >
                <div className="relative">
                    <MessageCircle className="h-7 w-7" />
                    {unreadTotal > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs h-4 w-4 rounded-full flex items-center justify-center border border-blue-600">
                            {unreadTotal}
                        </span>
                    )}
                </div>
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 border border-slate-200 animate-in slide-in-from-bottom-5 fade-in duration-300">
            {/* Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {(view === 'chat' || view === 'newChat') && (
                        <button onClick={backToList} className="hover:bg-white/10 p-1 rounded-full mr-1">
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                    )}
                    <div className="flex flex-col">
                        <h3 className="font-bold">
                            {view === 'list' ? 'Messages' : view === 'newChat' ? 'Start New Chat' : activePartnerName}
                        </h3>
                        {view === 'chat' && activePartnerId && isPartnerTyping(activePartnerId) && (
                            <span className="text-xs text-slate-300 animate-pulse">typing...</span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {view === 'list' && (
                        <button
                            onClick={openNewChat}
                            className="hover:bg-white/10 p-1.5 rounded-full"
                            title="Start New Chat"
                        >
                            <Plus className="h-5 w-5" />
                        </button>
                    )}
                    <button onClick={() => setIsOpen(false)} className="text-slate-300 hover:text-white">
                        <X className="h-5 w-5" />
                    </button>
                </div>
            </div>

            {/* List View */}
            {view === 'list' && (
                <div className="flex-1 overflow-y-auto bg-slate-50">
                    {conversations.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 p-6">
                            <MessageSquare className="h-12 w-12 mb-3 opacity-20" />
                            <p className="text-center mb-4">No conversations yet</p>
                            <button
                                onClick={openNewChat}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                                <Plus className="h-4 w-4" />
                                Start New Chat
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {conversations.map((c) => (
                                <button
                                    key={c.partner_id}
                                    onClick={() => openChat(c.partner_id)}
                                    className="w-full p-4 flex items-center gap-3 hover:bg-white transition-colors text-left"
                                >
                                    <div className="h-10 w-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold relative">
                                        {(c.partner_name?.[0] || 'U').toUpperCase()}
                                        {c.unread_count > 0 && (
                                            <span className="absolute -top-1 -right-1 bg-red-500 rounded-full w-3 h-3 border-2 border-white"></span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-baseline mb-1">
                                            <span className={`font-semibold text-slate-900 truncate ${c.unread_count > 0 ? 'font-bold' : ''}`}>
                                                {c.partner_name || `User #${c.partner_id}`}
                                            </span>
                                            <span className="text-xs text-slate-400">
                                                {new Date(c.last_message_time).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p className={`text-sm truncate ${c.unread_count > 0 ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>
                                            {c.last_message}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* New Chat View */}
            {view === 'newChat' && (
                <div className="flex-1 overflow-hidden flex flex-col bg-slate-50">
                    {/* Search */}
                    <div className="p-3 bg-white border-b">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search vendors..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Contacts List */}
                    <div className="flex-1 overflow-y-auto">
                        {loadingContacts ? (
                            <div className="flex justify-center items-center h-full">
                                <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                            </div>
                        ) : filteredContacts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400 p-6">
                                <Users className="h-10 w-10 mb-2 opacity-20" />
                                <p className="text-center text-sm">
                                    {searchQuery ? "No matching contacts" : "No vendors available"}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {filteredContacts.map((contact) => (
                                    <button
                                        key={contact.id}
                                        onClick={() => startChatWith(contact)}
                                        className="w-full p-4 flex items-center gap-3 hover:bg-white transition-colors text-left"
                                    >
                                        <div className="h-10 w-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center font-bold">
                                            {contact.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-slate-900 truncate">{contact.name}</p>
                                            <p className="text-xs text-slate-500">{contact.role}</p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Chat View */}
            {view === 'chat' && (
                <>
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                        {isLoadingMessages && messages.length === 0 ? (
                            <div className="flex justify-center p-4">
                                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="text-center dark:text-white/80 py-8">
                                <p>Start a conversation!</p>
                                <p className="text-sm mt-1">Send your first message below</p>
                            </div>
                        ) : (
                            messages.map((msg) => {
                                const isMe = msg.sender_id === user?.id;
                                return (
                                    <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                                        <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${isMe ? "bg-blue-600 text-white rounded-br-none" : "bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm"
                                            }`}>
                                            <p>{msg.content}</p>
                                            <p className={`text-xs mt-1 text-right ${isMe ? "text-blue-200" : "text-slate-400"}`}>
                                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 flex gap-2">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={handleTyping}
                            placeholder="Type a message..."
                            className="flex-1 bg-slate-50 border-0 rounded-full px-4 text-sm focus:ring-2 focus:ring-blue-100 outline-none"
                            autoFocus
                        />
                        <button
                            type="submit"
                            disabled={!newMessage.trim() || isSending}
                            className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}
