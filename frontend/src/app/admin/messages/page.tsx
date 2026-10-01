"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, Search, Send, RefreshCw, Plus, Clock, CheckCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import { formatRelativeDate } from "@/lib/utils";

interface Contact {
  id: number;
  partner_id: number;
  partner_name: string;
  partner_email?: string;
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

export default function AdminMessagesPage() {
  const { user, isAuthReady } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthReady || !user) return;
    loadContacts();
  }, [isAuthReady, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-refresh messages every 10 seconds
  useEffect(() => {
    if (!selectedContact) return;

    const interval = setInterval(() => {
      loadMessages(selectedContact.partner_id, true);
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedContact]);

  const loadContacts = async () => {
    try {
      setLoading(true);
      const response = await api.chat.getConversations();
      if (response.success && response.data) {
        const rawData = (response.data as any).data ?? response.data ?? [];
        const transformed = (Array.isArray(rawData) ? rawData : []).map((conv: any) => ({
          id: conv.partner_id,
          partner_id: conv.partner_id,
          partner_name: conv.partner_name || "Unknown User",
          partner_email: conv.partner_email || "",
          partner_role: conv.partner_role || "User",
          last_message: conv.last_message || "",
          last_message_at: conv.last_message_at || "",
          unread_count: conv.unread_count || 0,
        }));
        setContacts(transformed);

        if (!selectedContact && transformed.length > 0) {
          handleContactClick(transformed[0]);
        }
      }
    } catch (error) {
      console.error("Failed to load contacts:", error);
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
    if (!newMessage.trim() || !selectedContact || sending) return;

    try {
      setSending(true);
      const response = await api.chat.sendMessage(selectedContact.partner_id, newMessage.trim());

      if (response.success) {
        setNewMessage("");
        await loadMessages(selectedContact.partner_id, true);
        loadContacts();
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

  const handleContactClick = (contact: Contact) => {
    setSelectedContact(contact);
    loadMessages(contact.partner_id);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadContacts();
    if (selectedContact) {
      await loadMessages(selectedContact.partner_id, true);
    }
    setRefreshing(false);
  };

  const handleNewChatClick = async () => {
    setIsNewChatOpen(true);
    try {
      const response = await api.admin.getUsers();
      const users = Array.isArray(response) ? response : (response as any)?.data ?? [];
      setAllUsers(users);
    } catch (error) {
      console.error("Failed to load users:", error);
      toast.error("Failed to load users");
    }
  };

  const handleStartChat = (targetUser: any) => {
    const newContact: Contact = {
      id: targetUser.id,
      partner_id: targetUser.id,
      partner_name: targetUser.owner_name || targetUser.business_name || "Unknown User",
      partner_email: targetUser.email,
      partner_role: targetUser.role || "User",
      last_message: "",
      last_message_at: "",
      unread_count: 0,
    };
    setSelectedContact(newContact);
    setIsNewChatOpen(false);
    setMessages([]);
    if (!contacts.find(c => c.partner_id === newContact.partner_id)) {
      setContacts([newContact, ...contacts]);
    }
  };

  const filteredContacts = contacts.filter(c =>
    (c.partner_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.partner_email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = allUsers.filter(u => {
    const searchLower = userSearchQuery.toLowerCase();
    return (
      (u?.owner_name?.toLowerCase() || '').includes(searchLower) ||
      (u?.business_name?.toLowerCase() || '').includes(searchLower) ||
      (u?.email?.toLowerCase() || '').includes(searchLower)
    );
  });

  const totalUnread = contacts.reduce((sum, c) => sum + (c.unread_count || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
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
            <MessageSquare className="h-7 w-7 text-emerald-600" />
            Platform Messages
            {totalUnread > 0 && (
              <span className="bg-emerald-600 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                {totalUnread}
              </span>
            )}
          </h1>
          <p className="text-slate-600 mt-1">
            Communicate with vendors, buyers, and drivers
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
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
      <div className="h-[calc(100vh-12rem)] flex gap-4">
        {/* Contacts Sidebar */}
        <div className="w-80 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 dark:bg-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredContacts.length > 0 ? (
              filteredContacts.map((contact) => (
                <button
                  key={contact.partner_id}
                  onClick={() => handleContactClick(contact)}
                  className={`w-full p-4 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:bg-slate-800 transition-colors text-left ${selectedContact?.partner_id === contact.partner_id
                      ? "bg-emerald-50 border-l-4 border-l-emerald-600"
                      : ""
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                      {(contact.partner_name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-900 truncate">
                          {contact.partner_name}
                        </span>
                        {contact.unread_count > 0 && (
                          <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ml-2">
                            {contact.unread_count}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mb-1">{contact.partner_role}</p>
                      <p className="text-sm text-slate-500 truncate">
                        {contact.last_message || "No messages yet"}
                      </p>
                      {contact.last_message_at && (
                        <p className="text-xs text-slate-400 mt-1">
                          {formatRelativeDate(contact.last_message_at)}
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
                  {searchQuery ? "No matches found" : "Start a new chat"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Messages Panel */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          {selectedContact ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-slate-200 bg-slate-50 dark:bg-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold">
                  {(selectedContact.partner_name || "?").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{selectedContact.partner_name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedContact.partner_role}</p>
                </div>
              </div>

              {/* Messages Container */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-800">
                {loadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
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
                    const isMe = msg.sender_id !== selectedContact.partner_id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] px-4 py-3 rounded-2xl ${isMe
                              ? "bg-emerald-600 text-white rounded-br-md"
                              : "bg-white text-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-md shadow-sm"
                            }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          <div className={`flex items-center gap-1 mt-1 text-xs ${isMe ? "text-emerald-200" : "text-slate-400"}`}>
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
              <div className="p-4 border-t border-slate-200 bg-white">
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
                    className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-slate-50 dark:bg-slate-800"
                    disabled={sending}
                  />
                  <Button
                    onClick={sendMessage}
                    disabled={!newMessage.trim() || sending}
                    className="px-6 bg-emerald-600 hover:bg-emerald-700"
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
                <p className="text-sm">Choose a user from the list or start a new chat</p>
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
                placeholder="Search users..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <div className="max-h-[400px] overflow-y-auto space-y-2">
              {filteredUsers.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No users found</p>
              ) : (
                filteredUsers.map((targetUser) => {
                  const displayName = targetUser.owner_name || targetUser.business_name || "Unknown User";
                  return (
                    <div
                      key={targetUser.id}
                      onClick={() => handleStartChat(targetUser)}
                      className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-semibold">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{displayName}</p>
                          <p className="text-xs text-slate-500 truncate">{targetUser.email}</p>
                        </div>
                        <span className="text-xs px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-full">
                          {targetUser.role}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
