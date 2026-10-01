import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { PremiumFooter } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ShoppingCart,
  Truck,
  Shield,
  Clock,
  CreditCard,
  CheckCircle2,
  Store,
  TrendingUp,
  Smartphone,
  Search
} from 'lucide-react';
import { SearchAutocomplete } from '@/components/search/search-autocomplete';

export const metadata: Metadata = {
  title: 'The Modern Way to Stock Your Corner Shop | B2B Marketplace',
  description: 'Order wholesale online, delivered tomorrow. No minimums, competitive prices. Join UK corner shops switching from cash & carry to smart ordering.',
};

export default function CornerShopHomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
      <Navbar />

      {/* Hero Section - Corner Shop Focus */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 dark:from-primary-900 dark:via-primary-950 dark:to-slate-950">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column */}
            <div className="text-center lg:text-left">
              <Badge variant="secondary" className="mb-6 inline-flex bg-white/10 text-white border-white/20">
                <Store className="h-3 w-3 mr-1" />
                Built for UK Corner Shops
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                The Modern Way to Stock Your Corner Shop
              </h1>

              <p className="text-xl text-primary-100 mb-8 leading-relaxed">
                Order from your phone in 2 minutes. Delivered tomorrow. No depot visits, no minimums, no hassle.
              </p>

              {/* Hero Search */}
              <div className="mb-10 max-w-md relative z-20">
                <SearchAutocomplete />
              </div>

              {/* Key Benefits */}
              <div className="grid sm:grid-cols-2 gap-4 mb-10">
                <div className="flex items-start gap-3 text-white">
                  <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-1" />
                  <div className="text-left">
                    <div className="font-semibold">Next-Day Delivery</div>
                    <div className="text-sm text-primary-200">Order by 6pm</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-white">
                  <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-1" />
                  <div className="text-left">
                    <div className="font-semibold">No Minimum Orders</div>
                    <div className="text-sm text-primary-200">Free over £75</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-white">
                  <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-1" />
                  <div className="text-left">
                    <div className="font-semibold">Credit Terms</div>
                    <div className="text-sm text-primary-200">Net 30 coming soon</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-white">
                  <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-1" />
                  <div className="text-left">
                    <div className="font-semibold">No Contracts</div>
                    <div className="text-sm text-primary-200">Order as you need</div>
                  </div>
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button size="lg" className="bg-white text-primary-700 hover:bg-slate-50 border border-white font-bold shadow-lg shadow-black/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
                  <ShoppingCart className="h-5 w-5 mr-2 text-primary-600" />
                  Start Shopping
                </Button>

                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">
                  Join Beta Program
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="mt-8 flex flex-wrap gap-6 justify-center lg:justify-start text-sm text-primary-200">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  100% Secure
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4" />
                  Next-Day Delivery
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  No Commitments
                </div>
              </div>
            </div>

            {/* Right Column - Visual */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-primary-400 to-pink-400 rounded-3xl blur-2xl opacity-20" />
                <div className="relative bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 bg-white/10 rounded-xl p-4">
                      <Smartphone className="h-8 w-8 text-white" />
                      <div className="text-left flex-1">
                        <div className="text-white font-semibold">Order from Phone</div>
                        <div className="text-primary-200 text-sm">2 minutes to checkout</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 bg-white/10 rounded-xl p-4">
                      <CreditCard className="h-8 w-8 text-white" />
                      <div className="text-left flex-1">
                        <div className="text-white font-semibold">Pay on Account</div>
                        <div className="text-primary-200 text-sm">Net 30 terms available</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 bg-white/10 rounded-xl p-4">
                      <TrendingUp className="h-8 w-8 text-white" />
                      <div className="text-left flex-1">
                        <div className="text-white font-semibold">Better Prices</div>
                        <div className="text-primary-200 text-sm">Same as cash & carry</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Coming Soon Banner */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-y border-amber-200 dark:border-amber-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-center gap-3 text-center">
            <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <p className="text-amber-900 dark:text-amber-100 font-medium">
              📢 Net 30 payment terms launching next month -
              <Link href="/beta" className="underline ml-2 hover:text-amber-700 dark:hover:text-amber-300">
                Join waitlist
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Rest of homepage content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
            Why Corner Shops Choose Us
          </h2>
          <p className="text-xl text-slate-600 dark:text-slate-400">
            All the benefits of Booker. None of the hassle.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="text-center p-6">
            <div className="w-16 h-16 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
              <Smartphone className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Order from Anywhere
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              No more driving to the depot. Order from your phone while serving customers. Save 2-3 hours every week.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="text-center p-6">
            <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
              <Truck className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Next-Day Delivery
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Order by 6pm for delivery by 12pm next day. Reliable, tracked, and insured. No more lugging heavy boxes.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="text-center p-6">
            <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-4">
              <CreditCard className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Flexible Payment
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Pay by card now or apply for Net 30 terms. Better cash flow means you can invest in your business growth.
            </p>
          </div>
        </div>

        <div className="text-center mt-12">
          <Link href="/corner-shops">
            <Button size="lg" variant="outline">
              Learn More About Our Corner Shop Solution
            </Button>
          </Link>
        </div>
      </section>

      <PremiumFooter />
    </div>
  );
}
