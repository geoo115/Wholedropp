"use client";

import Link from "next/link";
import { XCircle, RefreshCw, ArrowLeft, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CheckoutCancelPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        {/* Cancel Card */}
        <div className="card p-8 text-center dark:bg-slate-900">
          {/* Cancel Icon */}
          <div className="w-20 h-20 rounded-full bg-danger-100 dark:bg-danger-900/30 flex items-center justify-center mx-auto mb-6">
            <XCircle className="h-10 w-10 text-danger-600 dark:text-danger-400" />
          </div>

          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white mb-2">
            Payment Cancelled
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-8">
            Your payment was cancelled and no charges were made. Your cart items are still saved.
          </p>

          {/* What Happened */}
          <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-6 text-left">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Why was my payment cancelled?</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-1">•</span>
                You clicked the back button or cancelled on the payment page
              </li>
              <li className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-1">•</span>
                The payment session timed out after 30 minutes
              </li>
              <li className="flex items-start gap-2">
                <span className="text-slate-400 dark:text-slate-500 mt-1">•</span>
                There was an issue with your payment method
              </li>
            </ul>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Link href="/checkout" className="block">
              <Button className="w-full" size="lg">
                <RefreshCw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
            </Link>
            <Link href="/cart" className="block">
              <Button variant="outline" className="w-full" size="lg">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Cart
              </Button>
            </Link>
          </div>
        </div>

        {/* Help Link */}
        <div className="mt-6 text-center">
          <Link
            href="/help"
            className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
          >
            <HelpCircle className="h-4 w-4" />
            Having trouble? Get help
          </Link>
        </div>
      </div>
    </div>
  );
}
