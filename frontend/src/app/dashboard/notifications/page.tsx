"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Bell, Mail, ShoppingBag, Package, CreditCard, AlertCircle, CheckCircle } from "lucide-react";

interface NotificationSettings {
    order_updates: boolean;
    order_delivered: boolean;
    invoice_due: boolean;
    invoice_paid: boolean;
    refund_updates: boolean;
    credit_limit_alert: boolean;
    new_products: boolean;
    promotions: boolean;
    system_updates: boolean;
}

export default function NotificationsPage() {
    const [settings, setSettings] = useState<NotificationSettings>({
        order_updates: true,
        order_delivered: true,
        invoice_due: true,
        invoice_paid: false,
        refund_updates: true,
        credit_limit_alert: true,
        new_products: false,
        promotions: false,
        system_updates: true,
    });
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        loadPreferences();
    }, []);

    const loadPreferences = async () => {
        try {
            const res = await api.notifications.getPreferences();
            if (res.success && res.data) {
                // Map API response to local state if necessary, assuming 1:1 for now
                setSettings(prev => ({ ...prev, ...res.data }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    const toggleSetting = (key: keyof NotificationSettings) => {
        setSettings({ ...settings, [key]: !settings[key] });
        setSaved(false);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await api.notifications.updatePreferences(settings);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            console.error(err);
            // Handle error (toast?)
        } finally {
            setSaving(false);
        }
    };

    const NotificationToggle = ({
        icon: Icon,
        label,
        description,
        settingKey,
        color = "primary",
    }: {
        icon: any;
        label: string;
        description: string;
        settingKey: keyof NotificationSettings;
        color?: string;
    }) => (
        <div className="flex items-start gap-4 p-4 rounded-xl border-2 border-slate-200 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-700 transition-colors">
            <div className={`w-10 h-10 rounded-lg bg-${color}-100 dark:bg-${color}-900/20 flex items-center justify-center flex-shrink-0`}>
                <Icon className={`h-5 w-5 text-${color}-600 dark:text-${color}-400`} />
            </div>
            <div className="flex-1">
                <h4 className="font-semibold text-slate-900 dark:text-white mb-1">{label}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                    type="checkbox"
                    checked={settings[settingKey]}
                    onChange={() => toggleSetting(settingKey)}
                    className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <Bell className="h-7 w-7 text-primary-600" />
                    Notification Preferences
                </h1>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                    Choose what email notifications you'd like to receive
                </p>
            </div>

            {/* Save Status */}
            {saved && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 animate-fade-in">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <p className="text-green-800 font-medium">Settings saved successfully!</p>
                </div>
            )}

            {/* Orders & Deliveries */}
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5" />
                    Orders & Deliveries
                </h3>
                <div className="space-y-3">
                    <NotificationToggle
                        icon={Package}
                        label="Order Status Updates"
                        description="Get notified when your order status changes (processing, shipped, etc.)"
                        settingKey="order_updates"
                        color="blue"
                    />
                    <NotificationToggle
                        icon={CheckCircle}
                        label="Delivery Confirmation"
                        description="Receive confirmation when your order has been delivered"
                        settingKey="order_delivered"
                        color="green"
                    />
                </div>
            </div>

            {/* Billing & Payments */}
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Billing & Payments
                </h3>
                <div className="space-y-3">
                    <NotificationToggle
                        icon={AlertCircle}
                        label="Invoice Due Reminders"
                        description="Get reminded when invoices are due or overdue"
                        settingKey="invoice_due"
                        color="amber"
                    />
                    <NotificationToggle
                        icon={CheckCircle}
                        label="Payment Confirmations"
                        description="Receive confirmation when payments are processed"
                        settingKey="invoice_paid"
                        color="green"
                    />
                    <NotificationToggle
                        icon={AlertCircle}
                        label="Credit Limit Alerts"
                        description="Get notified when approaching or exceeding credit limit"
                        settingKey="credit_limit_alert"
                        color="red"
                    />
                </div>
            </div>

            {/* Refunds */}
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Returns & Refunds
                </h3>
                <div className="space-y-3">
                    <NotificationToggle
                        icon={CheckCircle}
                        label="Refund Status Updates"
                        description="Get notified when refund requests are approved or rejected"
                        settingKey="refund_updates"
                        color="blue"
                    />
                </div>
            </div>

            {/* Marketing */}
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Marketing & Promotions
                </h3>
                <div className="space-y-3">
                    <NotificationToggle
                        icon={Package}
                        label="New Products"
                        description="Be the first to know about new products from your favorite vendors"
                        settingKey="new_products"
                        color="primary"
                    />
                    <NotificationToggle
                        icon={AlertCircle}
                        label="Special Offers & Promotions"
                        description="Receive exclusive deals, discounts, and promotional offers"
                        settingKey="promotions"
                        color="green"
                    />
                </div>
            </div>

            {/* System */}
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    System Notifications
                </h3>
                <div className="space-y-3">
                    <NotificationToggle
                        icon={AlertCircle}
                        label="System Updates & Maintenance"
                        description="Important platform updates and scheduled maintenance notifications"
                        settingKey="system_updates"
                        color="blue"
                    />
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800 dark:border-slate-800">
                <Button onClick={handleSave} loading={saving} size="lg" shine>
                    Save Preferences
                </Button>
            </div>

            {/* Info */}
            <div className="card p-6 bg-slate-50 dark:bg-slate-800">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    <strong>Note:</strong> You can update these preferences at any time. Some critical
                    notifications (security alerts, account changes) cannot be disabled.
                </p>
            </div>
        </div>
    );
}
