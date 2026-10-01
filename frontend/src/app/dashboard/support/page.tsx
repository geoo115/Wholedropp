"use client";

import { useState } from "react";
import { MessageSquare, Send, Lightbulb, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiUrl } from "@/lib/api-url";

export default function SupportPage() {
    const [formData, setFormData] = useState({
        subject: "",
        category: "general",
        priority: "medium",
        message: "",
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch(apiUrl("/api/v1/tickets"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                toast.success("Support ticket created successfully!");
                setFormData({ subject: "", category: "general", priority: "medium", message: "" });
            } else {
                toast.error("Failed to create ticket");
            }
        } catch (error) {
            toast.error("Failed to submit ticket");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Support Center</h1>
                <p className="text-slate-500 mt-2">Get help from our support team</p>
            </div>

            {/* Quick Help Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/40 dark:to-blue-900/40 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                    <Lightbulb className="h-8 w-8 text-blue-600 mb-3" />
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Quick Tips</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Check our FAQ for instant answers</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/40 dark:to-emerald-900/40 rounded-xl p-6 border border-emerald-200 dark:border-emerald-800">
                    <MessageSquare className="h-8 w-8 text-emerald-600 mb-3" />
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Live Chat</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Chat with our team in real-time</p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/40 dark:to-purple-900/40 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
                    <AlertCircle className="h-8 w-8 text-purple-600 mb-3" />
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Avg Response</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Within 2 hours</p>
                </div>
            </div>

            {/* Support Form */}
            <div className="dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-8">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-6">Submit a Ticket</h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Subject</label>
                        <input
                            type="text"
                            value={formData.subject}
                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                            placeholder="Brief description of your issue"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Category</label>
                            <select
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                            >
                                <option value="general">General Inquiry</option>
                                <option value="order">Order Issue</option>
                                <option value="payment">Payment Problem</option>
                                <option value="delivery">Delivery Question</option>
                                <option value="technical">Technical Issue</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Priority</label>
                            <select
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Message</label>
                        <textarea
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            placeholder="Please describe your issue in detail..."
                            rows={6}
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                    >
                        {loading ? (
                            <span className="flex items-center gap-2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                Submitting...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Send className="h-4 w-4" />
                                Submit Ticket
                            </span>
                        )}
                    </Button>
                </form>
            </div>
        </div>
    );
}
