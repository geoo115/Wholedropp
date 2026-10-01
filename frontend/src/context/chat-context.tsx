"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { api, Message } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { toast } from "sonner"; // Assuming sonner is available

interface Conversation {
    partner_id: number;
    partner_name: string;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

interface ChatContextType {
    conversations: Conversation[];
    unreadTotal: number;
    isConnected: boolean;
    activePartnerId: number | null;
    messages: Message[];
    isLoadingMessages: boolean;
    refreshConversations: () => Promise<void>;
    setActivePartner: (partnerId: number | null, orderId?: number) => void;
    sendMessage: (content: string, orderId?: number) => Promise<boolean>;
    sendTyping: (partnerId: number) => void;
    isPartnerTyping: (partnerId: number) => boolean;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [activePartnerId, setActivePartnerId] = useState<number | null>(null);
    const [activeOrderId, setActiveOrderId] = useState<number | undefined>(undefined);

    // Messages for the ACTIVE conversation only
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);

    // Typing status
    const [typingStatus, setTypingStatus] = useState<Record<number, boolean>>({});

    const wsRef = useRef<WebSocket | null>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const reconnectAttemptsRef = useRef(0);
    const typingTimeoutsRef = useRef<Record<number, NodeJS.Timeout>>({});

    // Initial load
    useEffect(() => {
        if (user) {
            refreshConversations();
            connectWebSocket();
        } else {
            disconnectWebSocket();
            setConversations([]);
        }
        return () => disconnectWebSocket();
    }, [user]);

    // Fetch messages when active partner changes
    useEffect(() => {
        if (activePartnerId) {
            fetchMessages(activePartnerId, activeOrderId);
        } else {
            setMessages([]);
        }
    }, [activePartnerId, activeOrderId]);

    const connectWebSocket = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) return;

        // With HTTP-only cookies, we don't need to check localStorage for token
        // const token = localStorage.getItem("access_token");
        // if (!token) return;

        // Use relative path for WebSocket if on same domain, or construct absolute
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        // CRITICAL FIX: Removed insecure query param auth (?token=...). 
        // Auth is now handled via HttpOnly Cookies or Sec-WebSocket-Protocol.
        const wsUrl = `${protocol}//${window.location.host}/api/v1/ws`;
        console.log("Connecting to WS:", wsUrl);
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log("WS Connected");
            setIsConnected(true);
            reconnectAttemptsRef.current = 0; // Reset on successful connection
        };

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);

                // Handle Typing - FIX: Clear previous timeout before setting new one
                if (msg.type === "typing") {
                    const senderId = msg.payload?.sender_id;
                    if (senderId) {
                        // Clear existing timeout for this sender
                        if (typingTimeoutsRef.current[senderId]) {
                            clearTimeout(typingTimeoutsRef.current[senderId]);
                        }

                        setTypingStatus(prev => ({ ...prev, [senderId]: true }));

                        // Set new timeout and store reference
                        typingTimeoutsRef.current[senderId] = setTimeout(() => {
                            setTypingStatus(prev => ({ ...prev, [senderId]: false }));
                            delete typingTimeoutsRef.current[senderId];
                        }, 3000);
                    }
                    return;
                }

                if (msg.type === "stop_typing") {
                    const senderId = msg.payload?.sender_id;
                    if (senderId) {
                        // Clear timeout if exists
                        if (typingTimeoutsRef.current[senderId]) {
                            clearTimeout(typingTimeoutsRef.current[senderId]);
                            delete typingTimeoutsRef.current[senderId];
                        }
                        setTypingStatus(prev => ({ ...prev, [senderId]: false }));
                    }
                    return;
                }

                // Handle New Message
                if (msg.content) {
                    // Update active conversation if it matches
                    if (activePartnerId && (
                        (msg.sender_id === activePartnerId && msg.receiver_id === user?.id) ||
                        (msg.sender_id === user?.id && msg.receiver_id === activePartnerId)
                    )) {
                        setMessages(prev => {
                            if (prev.some(m => m.id === msg.id)) return prev;
                            return [...prev, msg];
                        });

                        // If we are looking at it, mark as read immediately (optimistic)
                        // In reality, we should fire markRead API here.
                    }

                    // OPTIMIZATION: Only refresh conversations if message is from a different partner
                    // This prevents N+1 API calls on every WebSocket message
                    const isFromDifferentPartner = msg.sender_id !== user?.id && msg.sender_id !== activePartnerId;
                    if (isFromDifferentPartner) {
                        refreshConversations();
                        // Notification toast for new conversation
                        toast.info(`New message from User #${msg.sender_id}`);
                    }
                }

            } catch (err) {
                console.error("WS Message handling error", err);
            }
        };

        ws.onclose = () => {
            setIsConnected(false);

            // CRITICAL FIX: Implement exponential backoff reconnection
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }

            reconnectAttemptsRef.current += 1;
            const backoffDelay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);

            console.log(`WS disconnected. Reconnecting in ${backoffDelay}ms (attempt ${reconnectAttemptsRef.current})`);

            reconnectTimeoutRef.current = setTimeout(() => {
                if (user) { // Only reconnect if still logged in
                    connectWebSocket();
                }
            }, backoffDelay);
        };

        ws.onerror = (error) => {
            console.error("WebSocket error:", error);
        };
    }, [user, activePartnerId]);

    const disconnectWebSocket = () => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
        setIsConnected(false);
        reconnectAttemptsRef.current = 0;
    };

    const refreshConversations = async () => {
        try {
            const res = await api.chat.getConversations();
            if (res.success && res.data) {
                // Ensure data array
                const data = Array.isArray(res.data) ? res.data : (res.data as any).data || [];
                setConversations(data);
            } else {
                console.error("Failed to load conversations:", res.error);
                toast.error("Could not load conversations: " + res.error);
            }
        } catch (err) {
            console.error("Failed to load conversations", err);
            toast.error("An unexpected error occurred while fetching conversations.");
        }
    };

    const fetchMessages = async (partnerId: number, orderId?: number) => {
        setIsLoadingMessages(true);
        try {
            const res = await api.chat.getMessages(partnerId, orderId);
            if (res.success && res.data) {
                const data = Array.isArray(res.data) ? res.data : (res.data as any).data || [];
                setMessages(data);
            }
        } catch (err) {
            console.error("Failed to fetch messages", err);
        } finally {
            setIsLoadingMessages(false);
        }
    };

    const sendMessage = async (content: string, orderId?: number): Promise<boolean> => {
        const targetId = activePartnerId;
        if (!targetId || !content.trim()) return false;

        // Optimistic update? No, let's wait for API to confirm ID/Timestamp
        try {
            const res = await api.chat.sendMessage(targetId, content, orderId || activeOrderId);
            if (res.success && res.data) {
                setMessages(prev => [...prev, res.data!]);
                refreshConversations();
                return true;
            }
            return false;
        } catch (err) {
            console.error("Send failed", err);
            return false;
        }
    };

    const sendTyping = (partnerId: number) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            // Basic throttle
            if (typingTimeoutRef.current) return;

            wsRef.current.send(JSON.stringify({
                type: "typing",
                receiver_id: partnerId,
                payload: {}
            }));

            typingTimeoutRef.current = setTimeout(() => {
                typingTimeoutRef.current = null;
            }, 2000);
        }
    };

    const isPartnerTyping = (partnerId: number) => !!typingStatus[partnerId];

    const unreadTotal = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

    const setActivePartner = (partnerId: number | null, orderId?: number) => {
        setActivePartnerId(partnerId);
        setActiveOrderId(orderId);
    };

    return (
        <ChatContext.Provider value={{
            conversations,
            unreadTotal,
            isConnected,
            activePartnerId,
            messages,
            isLoadingMessages,
            refreshConversations,
            setActivePartner,
            sendMessage,
            sendTyping,
            isPartnerTyping
        }}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error("useChat must be used within a ChatProvider");
    }
    return context;
}
