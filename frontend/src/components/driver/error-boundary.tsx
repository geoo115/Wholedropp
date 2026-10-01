"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";
import Link from "next/link";

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class DriverErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        // Log to error tracking service (Sentry, etc.)
        console.error("Driver Dashboard Error:", error, errorInfo);

        // In production, send to error tracking
        if (typeof window !== 'undefined' && (window as any).Sentry) {
            (window as any).Sentry.captureException(error, {
                contexts: { react: { componentStack: errorInfo.componentStack } }
            });
        }
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                    <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
                        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertTriangle className="h-8 w-8 text-rose-600" />
                        </div>

                        <h1 className="text-2xl font-bold text-slate-900 mb-2">
                            Something went wrong
                        </h1>

                        <p className="text-slate-600 mb-6">
                            {this.state.error?.message || "An unexpected error occurred in the driver dashboard."}
                        </p>

                        <div className="flex flex-col gap-3">
                            <button
                                onClick={() => this.setState({ hasError: false })}
                                className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-emerald-700 transition-colors"
                            >
                                <RefreshCcw className="h-4 w-4" />
                                Try Again
                            </button>

                            <Link
                                href="/driver/dashboard"
                                className="flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-6 py-3 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
                            >
                                <Home className="h-4 w-4" />
                                Go to Dashboard
                            </Link>
                        </div>

                        {process.env.NODE_ENV === 'development' && this.state.error && (
                            <details className="mt-6 text-left">
                                <summary className="text-sm text-slate-500 cursor-pointer hover:text-slate-700">
                                    Error Details (Dev Only)
                                </summary>
                                <pre className="mt-2 p-3 bg-slate-900 text-slate-100 text-xs rounded overflow-x-auto">
                                    {this.state.error.stack}
                                </pre>
                            </details>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
