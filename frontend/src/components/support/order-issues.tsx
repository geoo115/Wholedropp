"use client";

import { useState, useEffect } from "react";
import {
    MessageCircle,
    AlertTriangle,
    Package,
    Truck,
    RefreshCw,
    DollarSign,
    Camera,
    Send,
    Clock,
    CheckCircle,
    XCircle,
    ChevronRight,
    Upload,
    HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";

// Types
interface SupportTicket {
    id: number;
    orderId: number;
    orderNumber: string;
    type: "missing" | "damaged" | "wrong" | "refund" | "other";
    status: "open" | "in_progress" | "resolved" | "closed";
    description: string;
    createdAt: string;
    updatedAt: string;
    resolution?: string;
}

const issueTypes = [
    { id: "missing", label: "Missing Items", icon: Package, description: "Items were not delivered" },
    { id: "damaged", label: "Damaged Items", icon: AlertTriangle, description: "Items arrived damaged" },
    { id: "wrong", label: "Wrong Items", icon: RefreshCw, description: "Received incorrect items" },
    { id: "refund", label: "Request Refund", icon: DollarSign, description: "Request order refund" },
    { id: "late", label: "Late Delivery", icon: Truck, description: "Delivery was late" },
    { id: "other", label: "Other Issue", icon: HelpCircle, description: "Something else" },
];

const statusConfig = {
    open: { label: "Open", color: "bg-blue-100 text-blue-700", icon: Clock },
    in_progress: { label: "In Progress", color: "bg-amber-100 text-amber-700", icon: RefreshCw },
    resolved: { label: "Resolved", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle },
    closed: { label: "Closed", color: "bg-slate-100 text-slate-700", icon: XCircle },
};

// Issue Type Selector
interface IssueTypeSelectorProps {
    selected: string | null;
    onSelect: (type: string) => void;
    className?: string;
}

export function IssueTypeSelector({ selected, onSelect, className }: IssueTypeSelectorProps) {
    return (
        <div className={cn("grid grid-cols-2 md:grid-cols-3 gap-3", className)}>
            {issueTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = selected === type.id;

                return (
                    <button
                        key={type.id}
                        onClick={() => onSelect(type.id)}
                        className={cn(
                            "p-4 rounded-xl border-2 text-left transition-all",
                            isSelected
                                ? "border-primary-500 bg-primary-50"
                                : "border-slate-200 hover:border-primary-200 hover:bg-slate-50"
                        )}
                    >
                        <Icon className={cn(
                            "h-6 w-6 mb-2",
                            isSelected ? "text-primary-600" : "text-slate-400"
                        )} />
                        <p className="font-semibold text-slate-900 text-sm">{type.label}</p>
                        <p className="text-xs text-slate-500 mt-1">{type.description}</p>
                    </button>
                );
            })}
        </div>
    );
}

// Report Issue Form
interface ReportIssueFormProps {
    orderId: number;
    orderNumber: string;
    onSubmit?: (data: { type: string; description: string; images: File[] }) => void;
    onCancel?: () => void;
    className?: string;
}

export function ReportIssueForm({ orderId, orderNumber, onSubmit, onCancel, className }: ReportIssueFormProps) {
    const [issueType, setIssueType] = useState<string | null>(null);
    const [description, setDescription] = useState("");
    const [images, setImages] = useState<File[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        setImages(prev => [...prev, ...files].slice(0, 5));
    };

    const handleSubmit = async () => {
        if (!issueType) {
            toast.error("Please select an issue type");
            return;
        }
        if (!description.trim()) {
            toast.error("Please describe your issue");
            return;
        }

        setSubmitting(true);

        try {
            // Priority inference (could be selectable)
            let priority = "medium";
            if (issueType === "damaged" || issueType === "missing") priority = "high";

            const response = await api.support.createTicket({
                subject: `Order #${orderNumber}: ${issueType}`,
                message: description,
                category: issueType,
                priority: priority,
                // Tickets have no order_id field yet; the order is named in the message.
            });

            if (response.success) {
                onSubmit?.({ type: issueType, description, images });
                toast.success("Support request submitted");
            } else {
                toast.error(response.error || "Failed to submit ticket");
            }
        } catch (error) {
            toast.error("Failed to submit ticket");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <MessageCircle className="h-5 w-5 text-primary-600" />
                    Report an Issue
                </CardTitle>
                <p className="text-sm text-slate-500">Order #{orderNumber}</p>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Issue Type */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">
                        What's the issue?
                    </label>
                    <IssueTypeSelector selected={issueType} onSelect={setIssueType} />
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Describe the problem
                    </label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Please provide details about your issue..."
                        rows={4}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 resize-none"
                    />
                </div>

                {/* Image Upload */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                        Attach photos (optional)
                    </label>
                    <div className="flex flex-wrap gap-3">
                        {images.map((file, i) => (
                            <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden bg-slate-100">
                                <img
                                    src={URL.createObjectURL(file)}
                                    alt=""
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full text-white flex items-center justify-center text-xs"
                                >
                                    ×
                                </button>
                            </div>
                        ))}

                        {images.length < 5 && (
                            <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-primary-400 transition-colors">
                                <Camera className="h-5 w-5 text-slate-400" />
                                <span className="text-xs text-slate-400 mt-1">Add</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleImageUpload}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    {onCancel && (
                        <Button variant="outline" onClick={onCancel} className="flex-1">
                            Cancel
                        </Button>
                    )}
                    <Button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex-1"
                    >
                        {submitting ? (
                            <>
                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            <>
                                <Send className="h-4 w-4 mr-2" />
                                Submit Request
                            </>
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// Support Ticket Card
interface TicketCardProps {
    ticket: SupportTicket;
    onClick?: () => void;
    className?: string;
}

export function TicketCard({ ticket, onClick, className }: TicketCardProps) {
    const status = statusConfig[ticket.status];
    const StatusIcon = status.icon;
    const typeInfo = issueTypes.find(t => t.id === ticket.type);
    const TypeIcon = typeInfo?.icon || HelpCircle;

    return (
        <div
            onClick={onClick}
            className={cn(
                "flex items-center gap-4 p-4 bg-white rounded-xl border hover:border-primary-200 hover:shadow-sm transition-all cursor-pointer group",
                className
            )}
        >
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <TypeIcon className="h-6 w-6 text-slate-600" />
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-900">{typeInfo?.label || "Support Request"}</p>
                    <Badge className={status.color}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {status.label}
                    </Badge>
                </div>
                <p className="text-sm text-slate-500 truncate">
                    Order #{ticket.orderNumber} · {new Date(ticket.createdAt).toLocaleDateString("en-GB")}
                </p>
            </div>

            <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </div>
    );
}

// Support Tickets List Widget
interface SupportTicketsWidgetProps {
    tickets?: SupportTicket[];
    className?: string;
}

export function SupportTicketsWidget({ tickets, className }: SupportTicketsWidgetProps) {
    const [fetchedTickets, setFetchedTickets] = useState<SupportTicket[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (tickets) {
            setFetchedTickets(tickets);
            setLoading(false);
            return;
        }

        const loadTickets = async () => {
            try {
                const response = await api.support.getTickets();
                if (response.success && response.data) {
                    setFetchedTickets(response.data as unknown as SupportTicket[]);
                }
            } catch (error) {
                console.error("Failed to load tickets", error);
            } finally {
                setLoading(false);
            }
        };

        loadTickets();
    }, [tickets]);

    const displayTickets = tickets || fetchedTickets;
    const openCount = displayTickets.filter(t => t.status === "open" || t.status === "in_progress").length;

    return (
        <Card className={className}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <MessageCircle className="h-5 w-5 text-slate-600" />
                    Support Requests
                    {openCount > 0 && (
                        <Badge className="bg-blue-100 text-blue-700">{openCount} open</Badge>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center py-8 text-slate-500">
                        <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
                        Loading...
                    </div>
                ) : displayTickets.length === 0 ? (
                    <div className="text-center py-8">
                        <CheckCircle className="h-10 w-10 text-emerald-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No support requests</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {displayTickets.map((ticket) => (
                            <TicketCard key={ticket.id} ticket={ticket} />
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Quick Help Button (floating)
export function QuickHelpButton({ className }: { className?: string }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                onClick={() => setOpen(true)}
                className={cn(
                    "fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full shadow-lg",
                    className
                )}
            >
                <HelpCircle className="h-6 w-6" />
            </Button>

            {open && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
                    <Card className="w-full max-w-md">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Need Help?</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                                ×
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <a href="/help" className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100">
                                <HelpCircle className="h-5 w-5 text-slate-600" />
                                <span className="font-medium">Help Center</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 ml-auto" />
                            </a>
                            <a href="/contact" className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100">
                                <MessageCircle className="h-5 w-5 text-slate-600" />
                                <span className="font-medium">Contact Support</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 ml-auto" />
                            </a>
                            <a href="/dashboard/support" className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100">
                                <Clock className="h-5 w-5 text-slate-600" />
                                <span className="font-medium">My Requests</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 ml-auto" />
                            </a>
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
