"use client";

import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { Activity, ShoppingCart, CheckCircle, AlertCircle, DollarSign, Clock, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { WS_URL } from "@/lib/constants";

interface FeedEvent {
    id: string;
    type: "admin_event";
    event: "new_order" | "vendor_approved" | "payout_requested" | "refund_requested" | "user_registered";
    data: any;
    timestamp: Date;
}

export function ActivityFeed() {
    const [events, setEvents] = useState<FeedEvent[]>([]);
    const ws = useRef<WebSocket | null>(null);

    useEffect(() => {
        // Connect to WebSocket
        const token = document.cookie.split('; ').find(row => row.startsWith('auth_token='))?.split('=')[1];
        if (!token) return;

        const connect = () => {
            const socket = new WebSocket(`${WS_URL}?token=${token}`);
            
            socket.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    if (msg.type === "admin_event") {
                        const newEvent: FeedEvent = {
                            id: Math.random().toString(36).substr(2, 9),
                            ...msg,
                            timestamp: new Date()
                        };
                        setEvents(prev => [newEvent, ...prev].slice(0, 50)); // Keep last 50
                    }
                } catch (err) {
                    console.error("WS parse error", err);
                }
            };

            socket.onclose = () => {
                console.log("WS closed, reconnecting in 5s...");
                setTimeout(connect, 5000);
            };

            ws.current = socket;
        };

        connect();

        return () => {
            ws.current?.close();
        };
    }, []);

    const getEventIcon = (type: FeedEvent["event"]) => {
        switch (type) {
            case "new_order": return <ShoppingCart className="h-4 w-4 text-blue-500" />;
            case "vendor_approved": return <CheckCircle className="h-4 w-4 text-green-500" />;
            case "payout_requested": return <DollarSign className="h-4 w-4 text-amber-500" />;
            case "refund_requested": return <AlertCircle className="h-4 w-4 text-red-500" />;
            case "user_registered": return <UserPlus className="h-4 w-4 text-purple-500" />;
            default: return <Activity className="h-4 w-4 text-slate-400" />;
        }
    };

    const getEventMessage = (event: FeedEvent) => {
        const { data, event: type } = event;
        switch (type) {
            case "new_order":
                return (
                    <>
                        New Order <span className="font-bold text-slate-900">{data.order_number}</span> placed
                        {data.amount && ` for £${data.amount.toFixed(2)}`}
                    </>
                );
            case "vendor_approved":
                return (
                    <>
                        Vendor <span className="font-bold text-slate-900">ID #{data.vendor_id}</span> has been approved
                    </>
                );
            case "payout_requested":
                return (
                    <>
                        Vendor <span className="font-bold text-slate-900">ID #{data.vendor_id}</span> requested payout of <span className="font-bold text-slate-900">£${data.amount.toFixed(2)}</span>
                    </>
                );
            case "refund_requested":
                return (
                    <>
                        Refund request <span className="font-bold text-slate-900">{data.refund_number}</span> for Order #{data.order_id}
                    </>
                );
            case "user_registered":
                return (
                    <>
                        New user <span className="font-bold text-slate-900">{data.name || "Customer"}</span> registered
                    </>
                );
            default:
                return "System activity detected";
        }
    };

    return (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-bold text-slate-900">Live Activity Feed</h3>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                {events.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                        <Clock className="h-10 w-10 text-slate-300 mb-2" />
                        <p className="text-sm font-medium text-slate-500">Waiting for activity...</p>
                    </div>
                ) : (
                    <div className="space-y-1">
                        {events.map((event) => (
                            <div key={event.id} className="flex items-start gap-3 p-3 rounded-2xl hover:bg-slate-50 transition-colors group animate-enter">
                                <div className="mt-0.5 p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-slate-200 transition-colors">
                                    {getEventIcon(event.event)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-slate-600 leading-snug">
                                        {getEventMessage(event)}
                                    </p>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-tight mt-1">
                                        {event.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
