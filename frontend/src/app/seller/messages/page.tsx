"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Search, RefreshCw, Clock, CheckCheck, Users, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
    last_message_at: string;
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

interface Customer {
    id: number;
    user_id: number;
    name: string;
    email: string;
}

export default function SellerMessagesPage() {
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

    // New chat state
    const [isNewChatOpen, setIsNewChatOpen] = useState(false);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loadingCustomers, setLoadingCustomers] = useState(false);
    const [customerSearchQuery, setCustomerSearchQuery] = useState("");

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
                const rawData = (response.data as any).data ?? response.data ?? [];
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
                const rawData = (response.data as any).data ?? response.data ?? [];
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
                loadConversations();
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

    const handleNewChatClick = async () => {
        setIsNewChatOpen(true);
        setLoadingCustomers(true);
        setCustomerSearchQuery("");

        try {
            // Get customers from seller's orders
            const ordersRes = await api.seller.getOrders();
            const uniqueCustomers = new Map<number, Customer>();

            if (ordersRes.success && ordersRes.data) {
                const orders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
                orders.forEach((order: any) => {
                    if (order.user_id && !uniqueCustomers.has(order.user_id)) {
                        uniqueCustomers.set(order.user_id, {
                            id: order.id,
                            user_id: order.user_id,
                            name: order.customer_name || order.buyer_name || `Customer #${order.user_id}`,
                            email: order.customer_email || order.buyer_email || ""
                        });
                    }
                });
            }

            setCustomers(Array.from(uniqueCustomers.values()));
        } catch (error) {
            console.error("Failed to load customers:", error);
            toast.error("Failed to load customers");
        } finally {
            setLoadingCustomers(false);
        }
    };

    const handleStartChat = (customer: Customer) => {
        const newConv: Conversation = {
            id: customer.user_id,
            partner_id: customer.user_id,
            partner_name: customer.name,
            partner_role: "Customer",
            last_message: "",
            last_message_at: "",
            unread_count: 0,
        };
        setSelectedConversation(newConv);
        setIsNewChatOpen(false);
        setMessages([]);

        // Add to conversations if not already there
        if (!conversations.find(c => c.partner_id === customer.user_id)) {
            setConversations([newConv, ...conversations]);
        }
    };

    const filteredConversations = conversations.filter(conv =>
        (conv.partner_name || "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(customerSearchQuery.toLowerCase())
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
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                        <MessageSquare className="h-7 w-7 text-primary-600" />
                        Customer Messages
                        {totalUnread > 0 && (
                            <span className="bg-primary-600 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                                {totalUnread}
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-600 mt-1">
                        Chat with your customers about orders
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
                        Refresh
                    </Button>
                    <Button onClick={handleNewChatClick}>
                        <Plus className="h-4 w-4 mr-2" />
                        New Chat
                    </Button>
                </div>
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
                                placeholder="Search customers..."
                                className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {filteredConversations.length > 0 ? (
                            filteredConversations.map((conv) => (
                                <button
                                    key={conv.partner_id}
                                    onClick={() => handleConversationClick(conv)}
                                    className={`w-full p-4 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors text-left ${selectedConversation?.partner_id === conv.partner_id
                                        ? "bg-primary-50 border-l-4 border-l-primary-600"
                                        : ""
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                                            {(conv.partner_name || "?").charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-semibold text-slate-900 truncate">
                                                    {conv.partner_name || `Customer #${conv.partner_id}`}
                                                </span>
                                                {conv.unread_count > 0 && (
                                                    <span className="bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                                                        {conv.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-500 truncate">
                                                {conv.last_message || "No messages yet"}
                                            </p>
                                            {conv.last_message_at && (
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {formatRelativeDate(conv.last_message_at)}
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
                                <p className="text-sm mt-1 mb-4">
                                    {searchQuery ? "No matches found" : "Start chatting with customers"}
                                </p>
                                <Button size="sm" onClick={handleNewChatClick}>
                                    <Plus className="h-4 w-4 mr-1" />
                                    New Chat
                                </Button>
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
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-white font-bold">
                                    {(selectedConversation.partner_name || "?").charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-900 dark:text-white">
                                        {selectedConversation.partner_name || `Customer #${selectedConversation.partner_id}`}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {selectedConversation.partner_role || "Customer"}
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
                                                        ? "bg-indigo-600 text-white rounded-br-md"
                                                        : "bg-white text-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-md shadow-sm"
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                                    <div className={`flex items-center gap-1 mt-1 text-xs ${isMe ? "text-indigo-200" : "text-slate-400"}`}>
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
                            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white">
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
                                        placeholder="Type your reply..."
                                        className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-slate-50 dark:bg-slate-800"
                                        disabled={sending}
                                    />
                                    <Button
                                        onClick={sendMessage}
                                        disabled={!newMessage.trim() || sending}
                                        className="px-6 bg-indigo-600 hover:bg-indigo-700"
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
                                <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <MessageSquare className="h-10 w-10 text-slate-400" />
                                </div>
                                <h3 className="font-semibold text-slate-900 mb-1">Select a Conversation</h3>
                                <p className="text-sm mb-4">Choose a customer or start a new chat</p>
                                <Button onClick={handleNewChatClick}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    New Chat
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* New Chat Dialog */}
            <Dialog open={isNewChatOpen} onOpenChange={setIsNewChatOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>Start New Chat</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search customers..."
                                value={customerSearchQuery}
                                onChange={(e) => setCustomerSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                            />
                        </div>
                        <div className="max-h-[400px] overflow-y-auto space-y-2">
                            {loadingCustomers ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                                </div>
                            ) : filteredCustomers.length === 0 ? (
                                <p className="text-center text-slate-500 py-8">
                                    {customerSearchQuery ? "No matching customers" : "No customers found from your orders"}
                                </p>
                            ) : (
                                filteredCustomers.map((customer) => (
                                    <div
                                        key={customer.user_id}
                                        onClick={() => handleStartChat(customer)}
                                        className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-primary-50 hover:border-primary-300 cursor-pointer transition-all"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-600 flex items-center justify-center text-white font-semibold">
                                                {customer.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold text-slate-900 truncate">{customer.name}</p>
                                                <p className="text-xs text-slate-500 truncate">{customer.email || "Customer"}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
