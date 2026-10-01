"use client";

import { useState, useEffect } from "react";
import { Package, MapPin, DollarSign, Clock, Navigation, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { api } from "@/lib/api";

interface AvailableJob {
    order_id: number;
    order_number: string;
    vendor_name: string;
    pickup_address: string;
    delivery_address: string;
    customer_name: string;
    total_amount: number;
    delivery_fee: number;
    distance_km: number;
    estimated_duration_minutes: number;
    pickup_ready_at: string;
    package_count: number;
}

export default function AvailableJobsPage() {
    const [jobs, setJobs] = useState<AvailableJob[]>([]);
    const [loading, setLoading] = useState(true);
    const [accepting, setAccepting] = useState<number | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchJobs();
    }, []);

    const fetchJobs = async () => {
        try {
            setLoading(true);
            const result = await api.driver.getAvailableJobs({ radius: 15, limit: 20 });

            if (result.success) {
                setJobs((result.data as any) || []);
            } else {
                setError(result.error || "Failed to load available jobs");
            }
        } catch (err) {
            setError("Error fetching jobs");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (jobId: number) => {
        setAccepting(jobId);
        try {
            const result = await api.driver.acceptJob(jobId);

            if (result.success) {
                // Remove job from list
                setJobs(jobs.filter(j => j.order_id !== jobId));
                // Show success message
                alert("Job accepted! Check 'My Deliveries' to start.");
            } else {
                alert(result.message || result.error || "Failed to accept job. It may have been taken by another driver.");
                // Refresh jobs list
                fetchJobs();
            }
        } catch (err) {
            alert("Error accepting job");
        } finally {
            setAccepting(null);
        }
    };

    const handleDecline = async (jobId: number) => {
        const reason = prompt("Why are you declining this job? (optional)");

        try {
            await api.driver.declineJob(jobId, reason || "Not specified");

            // Remove from list
            setJobs(jobs.filter(j => j.order_id !== jobId));
        } catch (err) {
            console.error("Error declining job:", err);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
                    <p className="text-slate-600 dark:text-slate-400">Loading available jobs...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Available Jobs</h1>
                    <p className="text-slate-500 mt-2">
                        {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'} near you (within 15km)
                    </p>
                </div>
                <Button onClick={fetchJobs} variant="outline">
                    Refresh
                </Button>
            </div>

            {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-rose-700">
                    {error}
                </div>
            )}

            {jobs.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border p-12 text-center">
                    <Package className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                    <h2 className="text-xl font-semibold text-slate-900 mb-2">No jobs available right now</h2>
                    <p className="text-slate-600 mb-6">
                        Check back soon or expand your search radius
                    </p>
                    <Link href="/driver/dashboard" className="text-emerald-600 hover:text-emerald-700 font-medium">
                        ← Back to Dashboard
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4">
                    {jobs.map((job) => (
                        <div
                            key={job.order_id}
                            className="bg-white dark:bg-slate-900 rounded-xl border-2 border-slate-200 dark:border-slate-800 p-6 hover:border-emerald-300 hover:shadow-lg transition-all"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">#{job.order_number}</h3>
                                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded">
                                            New
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">{job.vendor_name}</p>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-emerald-600">
                                        £{(job.delivery_fee || 0).toFixed(2)}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">Delivery fee</div>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 mb-4">
                                <div className="space-y-2">
                                    <div className="flex items-start gap-2">
                                        <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <div className="text-xs font-semibold text-slate-500 uppercase">Pickup</div>
                                            <div className="text-sm text-slate-900 dark:text-white">{job.pickup_address}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <MapPin className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <div className="text-xs font-semibold text-slate-500 uppercase">Dropoff</div>
                                            <div className="text-sm text-slate-900 dark:text-white">{job.delivery_address}</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Navigation className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                                            <div className="text-xs text-slate-500 font-medium">Distance</div>
                                        </div>
                                        <div className="text-lg font-bold text-slate-900 dark:text-white">{(job.distance_km || 0).toFixed(1)} km</div>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Clock className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                                            <div className="text-xs text-slate-500 font-medium">Est. Time</div>
                                        </div>
                                        <div className="text-lg font-bold text-slate-900 dark:text-white">{job.estimated_duration_minutes} min</div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t">
                                <div className="text-sm text-slate-600 dark:text-slate-400">
                                    To: <span className="font-semibold">{job.customer_name}</span>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleDecline(job.order_id)}
                                        disabled={accepting === job.order_id}
                                    >
                                        <XCircle className="h-4 w-4 mr-1" />
                                        Decline
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={() => handleAccept(job.order_id)}
                                        disabled={accepting === job.order_id}
                                        loading={accepting === job.order_id}
                                    >
                                        <CheckCircle className="h-4 w-4 mr-1" />
                                        Accept Job
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
