"use client";

import { useState } from "react";
import {
    Calendar,
    Clock,
    Truck,
    Check,
    ChevronLeft,
    ChevronRight,
    Zap,
    Moon,
    Sun,
    Coffee
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Types
interface DeliverySlot {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    available: boolean;
    price: number;
    type: "standard" | "express" | "economy";
}

interface SelectedSlot {
    date: string;
    slot: DeliverySlot;
}

// Slot type config
const slotTypeConfig = {
    express: { label: "Express", icon: Zap, color: "text-amber-600", bg: "bg-amber-100" },
    standard: { label: "Standard", icon: Truck, color: "text-primary-600", bg: "bg-primary-100" },
    economy: { label: "Economy", icon: Moon, color: "text-slate-600", bg: "bg-slate-100" },
};

// Time period icons
const getPeriodIcon = (time: string) => {
    const hour = parseInt(time.split(":")[0]);
    if (hour < 12) return Sun;
    if (hour < 17) return Coffee;
    return Moon;
};

// Generate mock slots for a date
function generateSlots(date: string): DeliverySlot[] {
    const slots: DeliverySlot[] = [
        { id: `${date}-1`, date, startTime: "08:00", endTime: "10:00", available: true, price: 0, type: "standard" },
        { id: `${date}-2`, date, startTime: "10:00", endTime: "12:00", available: true, price: 0, type: "standard" },
        { id: `${date}-3`, date, startTime: "12:00", endTime: "14:00", available: Math.random() > 0.3, price: 0, type: "standard" },
        { id: `${date}-4`, date, startTime: "14:00", endTime: "16:00", available: true, price: 0, type: "standard" },
        { id: `${date}-5`, date, startTime: "16:00", endTime: "18:00", available: Math.random() > 0.5, price: 0, type: "standard" },
        { id: `${date}-6`, date, startTime: "18:00", endTime: "20:00", available: true, price: 2.99, type: "economy" },
    ];

    // Add express slot for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date === tomorrow.toISOString().split("T")[0]) {
        slots.unshift({
            id: `${date}-express`,
            date,
            startTime: "09:00",
            endTime: "11:00",
            available: true,
            price: 4.99,
            type: "express",
        });
    }

    return slots;
}

// Main Delivery Scheduler Component
interface DeliverySchedulerProps {
    onSelect?: (slot: SelectedSlot) => void;
    selectedSlot?: SelectedSlot | null;
    className?: string;
}

export function DeliveryScheduler({ onSelect, selectedSlot, className }: DeliverySchedulerProps) {
    const [weekOffset, setWeekOffset] = useState(0);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    // Generate dates for current week view
    const getDates = () => {
        const dates = [];
        const today = new Date();
        today.setDate(today.getDate() + weekOffset * 7);

        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);

            // Skip past dates
            if (date < new Date(new Date().setHours(0, 0, 0, 0))) continue;

            dates.push({
                date: date.toISOString().split("T")[0],
                dayName: date.toLocaleDateString("en-GB", { weekday: "short" }),
                dayNum: date.getDate(),
                month: date.toLocaleDateString("en-GB", { month: "short" }),
                isToday: date.toDateString() === new Date().toDateString(),
                isTomorrow: date.toDateString() === new Date(Date.now() + 86400000).toDateString(),
            });
        }
        return dates;
    };

    const dates = getDates();
    const currentDateSlots = selectedDate ? generateSlots(selectedDate) : [];

    const handleSlotSelect = (slot: DeliverySlot) => {
        if (!slot.available || !selectedDate) return;
        onSelect?.({ date: selectedDate, slot });
    };

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Calendar className="h-5 w-5 text-primary-600" />
                    Choose Delivery Slot
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Date Selector */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setWeekOffset(Math.max(0, weekOffset - 1))}
                            disabled={weekOffset === 0}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm font-medium text-slate-600">
                            {dates[0]?.month} {dates[0]?.dayNum} - {dates[dates.length - 1]?.month} {dates[dates.length - 1]?.dayNum}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setWeekOffset(weekOffset + 1)}
                            disabled={weekOffset >= 3}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                        {dates.map((d) => (
                            <button
                                key={d.date}
                                onClick={() => setSelectedDate(d.date)}
                                className={cn(
                                    "p-2 rounded-xl text-center transition-all",
                                    selectedDate === d.date
                                        ? "bg-primary-500 text-white"
                                        : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                                )}
                            >
                                <p className="text-xs font-medium opacity-80">{d.dayName}</p>
                                <p className="text-lg font-bold">{d.dayNum}</p>
                                {d.isToday && (
                                    <p className="text-[10px] font-medium">Today</p>
                                )}
                                {d.isTomorrow && (
                                    <p className="text-[10px] font-medium">Tomorrow</p>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Time Slots */}
                {selectedDate && (
                    <div>
                        <p className="text-sm font-medium text-slate-700 mb-3">
                            Available slots for {new Date(selectedDate).toLocaleDateString("en-GB", {
                                weekday: "long", day: "numeric", month: "long"
                            })}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {currentDateSlots.map((slot) => {
                                const config = slotTypeConfig[slot.type];
                                const Icon = config.icon;
                                const PeriodIcon = getPeriodIcon(slot.startTime);
                                const isSelected = selectedSlot?.slot.id === slot.id;

                                return (
                                    <button
                                        key={slot.id}
                                        onClick={() => handleSlotSelect(slot)}
                                        disabled={!slot.available}
                                        className={cn(
                                            "flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all",
                                            !slot.available && "opacity-50 cursor-not-allowed",
                                            isSelected
                                                ? "border-primary-500 bg-primary-50"
                                                : slot.available
                                                    ? "border-slate-200 hover:border-primary-200 hover:bg-slate-50"
                                                    : "border-slate-200 bg-slate-50"
                                        )}
                                    >
                                        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", config.bg)}>
                                            <Icon className={cn("h-5 w-5", config.color)} />
                                        </div>

                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <PeriodIcon className="h-4 w-4 text-slate-400" />
                                                <span className="font-semibold text-slate-900">
                                                    {slot.startTime} - {slot.endTime}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Badge className={cn("text-xs", config.bg, config.color)}>
                                                    {config.label}
                                                </Badge>
                                                {slot.price > 0 ? (
                                                    <span className="text-xs text-slate-500">+£{slot.price.toFixed(2)}</span>
                                                ) : (
                                                    <span className="text-xs text-emerald-600 font-medium">Free</span>
                                                )}
                                            </div>
                                        </div>

                                        {isSelected && (
                                            <div className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                                                <Check className="h-4 w-4 text-white" />
                                            </div>
                                        )}

                                        {!slot.available && (
                                            <span className="text-xs text-red-500 font-medium">Full</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {!selectedDate && (
                    <div className="text-center py-8 text-slate-500">
                        <Calendar className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                        <p className="text-sm">Select a date to view available slots</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Compact Selected Slot Display
interface SelectedSlotDisplayProps {
    slot: SelectedSlot;
    onEdit?: () => void;
    className?: string;
}

export function SelectedSlotDisplay({ slot, onEdit, className }: SelectedSlotDisplayProps) {
    const config = slotTypeConfig[slot.slot.type];
    const Icon = config.icon;

    return (
        <div className={cn(
            "flex items-center gap-3 p-4 bg-primary-50 border border-primary-200 rounded-xl",
            className
        )}>
            <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", config.bg)}>
                <Icon className={cn("h-5 w-5", config.color)} />
            </div>

            <div className="flex-1">
                <p className="font-semibold text-slate-900">
                    {new Date(slot.date).toLocaleDateString("en-GB", {
                        weekday: "short", day: "numeric", month: "short"
                    })}
                </p>
                <p className="text-sm text-slate-600">
                    {slot.slot.startTime} - {slot.slot.endTime}
                    <Badge className={cn("ml-2 text-xs", config.bg, config.color)}>
                        {config.label}
                    </Badge>
                </p>
            </div>

            {slot.slot.price > 0 && (
                <span className="text-sm font-medium text-slate-700">
                    +£{slot.slot.price.toFixed(2)}
                </span>
            )}

            {onEdit && (
                <Button variant="ghost" size="sm" onClick={onEdit}>
                    Change
                </Button>
            )}
        </div>
    );
}

// Delivery Options Summary (for checkout)
export function DeliveryOptionsSummary({ className }: { className?: string }) {
    return (
        <div className={cn("grid grid-cols-3 gap-4 text-center", className)}>
            <div className="p-4 bg-amber-50 rounded-xl">
                <Zap className="h-6 w-6 text-amber-600 mx-auto mb-2" />
                <p className="font-semibold text-amber-900">Express</p>
                <p className="text-xs text-amber-700">Next day by 11am</p>
                <p className="text-sm font-bold text-amber-600 mt-1">+£4.99</p>
            </div>
            <div className="p-4 bg-primary-50 rounded-xl border-2 border-primary-200">
                <Truck className="h-6 w-6 text-primary-600 mx-auto mb-2" />
                <p className="font-semibold text-primary-900">Standard</p>
                <p className="text-xs text-primary-700">2-hour windows</p>
                <p className="text-sm font-bold text-emerald-600 mt-1">Free</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
                <Moon className="h-6 w-6 text-slate-600 mx-auto mb-2" />
                <p className="font-semibold text-slate-900">Evening</p>
                <p className="text-xs text-slate-700">After 6pm</p>
                <p className="text-sm font-bold text-slate-600 mt-1">+£2.99</p>
            </div>
        </div>
    );
}
