/**
 * Chat Input Component
 * 
 * Message input with file upload, emoji picker, and send button
 */

"use client";

import { useState, useRef } from "react";
import { Send, Paperclip, Smile, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
    onSend: (message: string, files?: File[]) => void;
    onTyping?: () => void;
    placeholder?: string;
    disabled?: boolean;
}

export function ChatInput({
    onSend,
    onTyping,
    placeholder = "Type a message...",
    disabled = false,
}: ChatInputProps) {
    const [message, setMessage] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSend = () => {
        if (!message.trim() && files.length === 0) return;

        onSend(message, files);
        setMessage("");
        setFiles([]);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }

        if (onTyping) {
            onTyping();
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    return (
        <div className="border-t border-slate-200 bg-white p-4">
            {/* File previews */}
            {files.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                    {files.map((file, index) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg text-sm"
                        >
                            <ImageIcon className="h-4 w-4 text-slate-600" />
                            <span className="text-slate-700 truncate max-w-[150px]">{file.name}</span>
                            <button
                                onClick={() => setFiles(files.filter((_, i) => i !== index))}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex items-end gap-2">
                {/* File attachment */}
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                    accept="image/*,.pdf,.doc,.docx"
                />
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                    disabled={disabled}
                >
                    <Paperclip className="h-5 w-5 text-slate-600" />
                </button>

                {/* Message input */}
                <div className="flex-1 relative">
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={placeholder}
                        disabled={disabled}
                        className="w-full px-4 py-3 pr-12 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none disabled:bg-slate-50 disabled:text-slate-400"
                        rows={1}
                        style={{
                            minHeight: "48px",
                            maxHeight: "120px",
                        }}
                    />
                    <button
                        className="absolute right-2 bottom-2.5 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                        disabled={disabled}
                    >
                        <Smile className="h-5 w-5 text-slate-400" />
                    </button>
                </div>

                {/* Send button */}
                <Button
                    onClick={handleSend}
                    disabled={disabled || (!message.trim() && files.length === 0)}
                    className="flex-shrink-0 h-12 w-12 p-0"
                >
                    <Send className="h-5 w-5" />
                </Button>
            </div>

            <p className="text-xs text-slate-400 mt-2">Press Enter to send, Shift+Enter for new line</p>
        </div>
    );
}
