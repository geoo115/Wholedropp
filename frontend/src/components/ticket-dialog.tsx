"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Loader2, Ticket } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function TicketDialog() {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        subject: "",
        category: "",
        message: "",
        priority: "medium"
    });
    const [suggestions, setSuggestions] = useState<any[]>([]);

    // Debounce suggestions
    useEffect(() => {
        const timer = setTimeout(() => {
            if (formData.subject.length > 2) {
                fetchSuggestions();
            } else {
                setSuggestions([]);
            }
        }, 800);
        return () => clearTimeout(timer);
    }, [formData.subject, formData.category]);

    const fetchSuggestions = async () => {
        try {
            const res = await api.support.suggestSolutions(formData.subject + " " + formData.message, formData.category);
            if (res.success && res.data && res.data.suggestions) {
                setSuggestions(res.data.suggestions);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.subject || !formData.message || !formData.category) {
            toast.error("Please fill in all required fields");
            return;
        }

        setLoading(true);
        try {
            const res = await api.support.createTicket(formData);
            if (res.success) {
                toast.success("Ticket created successfully!");
                setOpen(false);
                setFormData({ subject: "", category: "", message: "", priority: "medium" });
                setSuggestions([]);
            } else {
                toast.error(res.error || "Failed to create ticket");
            }
        } catch (error) {
            toast.error("Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="w-full justify-start gap-3" variant="outline">
                    <Ticket className="h-4 w-4" /> Submit a Ticket
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Submit a Support Ticket</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Subject</label>
                        <Input
                            placeholder="Brief summary of the issue"
                            value={formData.subject}
                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        />
                    </div>

                    {suggestions.length > 0 && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2 animate-fade-in">
                            <p className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                                <span className="bg-blue-200 text-blue-800 rounded-full w-4 h-4 flex items-center justify-center text-xs">?</span>
                                Suggested Solutions
                            </p>
                            <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                                {suggestions.map((s, idx) => (
                                    <div key={idx} className="text-sm bg-white p-2 rounded border border-blue-100 shadow-sm">
                                        <p className="font-semibold text-slate-800">{s.Question}</p>
                                        <p className="text-slate-600 mt-1 text-xs">{s.Answer}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Select
                            label="Category"
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        >
                            <option value="">Select category</option>
                            <option value="orders">Orders & Shipping</option>
                            <option value="payments">Payments & Billing</option>
                            <option value="account">Account & Login</option>
                            <option value="technical">Technical Issue</option>
                            <option value="other">Other</option>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Message</label>
                        <Textarea
                            placeholder="Describe your issue in detail..."
                            className="min-h-[100px]"
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Submit Ticket
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
