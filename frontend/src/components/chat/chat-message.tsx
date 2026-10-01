/**
 * Chat Message Component
 * 
 * Individual chat message bubble with timestamp and read status
 */

import { Check, CheckCheck } from "lucide-react";

export interface ChatMessageProps {
    id: number;
    content: string;
    timestamp: string;
    isOwn: boolean;
    read: boolean;
    senderName?: string;
}

export function ChatMessage({ content, timestamp, isOwn, read, senderName }: ChatMessageProps) {
    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
            <div className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
                {!isOwn && senderName && (
                    <span className="text-xs text-slate-500 mb-1 px-2">{senderName}</span>
                )}
                <div
                    className={`rounded-2xl px-4 py-2 ${isOwn
                            ? "bg-primary-600 text-white rounded-br-none"
                            : "bg-white border border-slate-200 text-slate-900 rounded-bl-none"
                        }`}
                >
                    <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
                </div>
                <div className={`flex items-center gap-1 mt-1 px-2 ${isOwn ? "justify-end" : "justify-start"}`}>
                    <span className={`text-xs ${isOwn ? "text-primary-300" : "text-slate-400"}`}>
                        {formatTime(timestamp)}
                    </span>
                    {isOwn && (
                        <span className="text-primary-300">
                            {read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
