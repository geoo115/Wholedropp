import { Settings as SettingsIcon, Bell, Shield, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function SettingsPage() {
    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
                <p className="text-slate-500 dark:text-slate-400">Manage your account preferences and configurations.</p>
            </div>

            <div className="card divide-y divide-slate-100 dark:divide-slate-800">
                <Link href="/dashboard/settings/notifications" className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/20 flex items-center justify-center text-primary-600 dark:text-primary-400 group-hover:scale-110 transition-transform">
                        <Bell className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Notifications</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Manage email and push notification preferences.</p>
                    </div>
                    <Button variant="secondary" size="sm">Manage</Button>
                </Link>

                <div className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group opacity-50 cursor-not-allowed" title="Coming Soon">
                    <div className="w-10 h-10 rounded-lg bg-accent-100 dark:bg-accent-900/20 flex items-center justify-center text-accent-600 dark:text-accent-400 group-hover:scale-110 transition-transform">
                        <Wallet className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Billing & Payments</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Update payment methods and billing addresses.</p>
                    </div>
                    <Button variant="secondary" size="sm" disabled>Manage</Button>
                </div>

                <div className="p-6 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group opacity-50 cursor-not-allowed" title="Coming Soon">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 group-hover:scale-110 transition-transform">
                        <Shield className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Security</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Password, 2FA, and login history.</p>
                    </div>
                    <Button variant="secondary" size="sm" disabled>Manage</Button>
                </div>
            </div>
        </div>
    );
}
