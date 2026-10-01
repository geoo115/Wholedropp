import Link from "next/link";
import {
  Store,
  TrendingUp,
  CreditCard,
  Shield,
  Users,
  ArrowRight,
  Check,
  Zap,
  BarChart3,
  Truck,
  Star,
  ChevronRight
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const benefits = [
  {
    icon: Users,
    title: "Access 10,000+ Buyers",
    description: "Connect with verified UK businesses actively looking for wholesale suppliers.",
    color: "primary",
  },
  {
    icon: TrendingUp,
    title: "Grow Your Revenue",
    description: "Our sellers see an average of 40% revenue increase within the first 6 months.",
    color: "accent",
  },
  {
    icon: CreditCard,
    title: "Fast Payments",
    description: "Get paid within 3 business days. No long payment terms or chasing invoices.",
    color: "orange",
  },
  {
    icon: Shield,
    title: "Zero Risk",
    description: "No upfront fees. Pay only a small commission when you make a sale.",
    color: "blue",
  },
];

const features = [
  "Free seller account setup",
  "Dedicated seller dashboard",
  "Real-time order notifications",
  "Integrated inventory management",
  "Automatic buyer invoicing",
  "Customer support team",
];

const stats = [
  { value: "£2.5M+", label: "Monthly Sales Volume" },
  { value: "500+", label: "Active Sellers" },
  { value: "10,000+", label: "Registered Buyers" },
  { value: "98%", label: "Seller Satisfaction" },
];

export const metadata = {
  title: "Sell on Wholedropp | Grow Your Wholesale Business",
  description: "Join hundreds of verified UK suppliers reaching thousands of business buyers. Zero upfront fees, guaranteed payments.",
};

export default function SellerLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-800 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white py-20 lg:py-28 relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
          </div>

          {/* Gradient orbs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl"></div>

          <div className="container-width relative z-10">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-accent-500/20 border border-accent-500/30 rounded-full text-accent-400 text-sm font-medium mb-6">
                  <Zap className="h-4 w-4" />
                  Start Selling Today
                </span>
                <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold mb-6 leading-tight">
                  Grow Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent-400 to-accent-300">Wholesale Business</span> with Wholedropp
                </h1>
                <p className="text-lg text-slate-300 mb-8 max-w-lg">
                  Join hundreds of UK suppliers reaching thousands of verified business buyers.
                  No upfront costs, no complicated setup – just growth.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 mb-8">
                  <Link
                    href="/auth/register?role=seller"
                    className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-accent-500 to-accent-600 hover:from-accent-400 hover:to-accent-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all"
                  >
                    Start Selling Free
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                  <Link
                    href="#how-it-works"
                    className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl border border-white/20 transition-all"
                  >
                    See How It Works
                  </Link>
                </div>

                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-accent-500" />
                    Free to join
                  </div>
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-accent-500" />
                    No monthly fees
                  </div>
                  <div className="flex items-center gap-1">
                    <Check className="h-4 w-4 text-accent-500" />
                    Cancel anytime
                  </div>
                </div>
              </div>

              {/* Stats Card */}
              <div className="hidden lg:block">
                <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-8">
                  <div className="grid grid-cols-2 gap-6">
                    {stats.map((stat, i) => (
                      <div key={i} className="text-center p-4">
                        <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
                        <p className="text-sm text-slate-400">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-6 border-t border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {['J', 'S', 'M', 'A'].map((initial, i) => (
                          <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-semibold text-sm ring-2 ring-slate-800">
                            {initial}
                          </div>
                        ))}
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-yellow-400">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star key={i} className="h-4 w-4 fill-current" />
                          ))}
                        </div>
                        <p className="text-sm text-slate-400">Trusted by 500+ sellers</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 bg-white dark:bg-slate-900">
          <div className="container-width">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Why Sell on Wholedropp?</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                We've built the perfect platform for wholesale suppliers to reach more customers and grow their business.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {benefits.map((benefit, i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-primary-200 hover:shadow-lg transition-all group"
                >
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${benefit.color === "primary" ? "bg-primary-100 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400" :
                    benefit.color === "accent" ? "bg-accent-100 dark:bg-accent-900/20 text-accent-600 dark:text-accent-400" :
                      benefit.color === "orange" ? "bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400" :
                        "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                    } group-hover:scale-110 transition-transform`}>
                    <benefit.icon className="h-7 w-7" />
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-2">{benefit.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{benefit.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-20 bg-slate-50 dark:bg-slate-800">
          <div className="container-width">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Start Selling in 3 Easy Steps</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Getting started is simple. You can be up and running in less than 10 minutes.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  step: "1",
                  icon: Store,
                  title: "Create Your Store",
                  description: "Sign up for free, verify your business, and set up your seller profile in minutes.",
                },
                {
                  step: "2",
                  icon: BarChart3,
                  title: "List Your Products",
                  description: "Add your products with photos, prices, and minimum order quantities. Bulk upload available.",
                },
                {
                  step: "3",
                  icon: Truck,
                  title: "Start Selling",
                  description: "Receive orders, fulfill them your way, and get paid fast. We handle buyer payments.",
                },
              ].map((item, i) => (
                <div key={i} className="relative">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 h-full hover:shadow-lg transition-shadow">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 rounded-xl bg-primary-600 text-white flex items-center justify-center font-bold text-xl">
                        {item.step}
                      </div>
                      <item.icon className="h-8 w-8 text-slate-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">{item.title}</h3>
                    <p className="text-slate-600 dark:text-slate-400">{item.description}</p>
                  </div>
                  {i < 2 && (
                    <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                      <ChevronRight className="h-8 w-8 text-slate-300" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 bg-white dark:bg-slate-900">
          <div className="container-width">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
                  Everything You Need to Succeed
                </h2>
                <p className="text-slate-600 mb-8">
                  Our seller tools are designed to help you manage your wholesale business
                  efficiently and grow your customer base.
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  {features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-accent-100 text-accent-600 flex items-center justify-center flex-shrink-0">
                        <Check className="h-4 w-4" />
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">{feature}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <Link
                    href="/auth/register?role=seller"
                    className="inline-flex items-center gap-2 text-primary-600 font-semibold hover:text-primary-700"
                  >
                    Create your seller account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Dashboard Preview */}
              <div className="relative">
                <div className="bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl p-8 aspect-[4/3] flex items-center justify-center">
                  <div className="text-center">
                    <BarChart3 className="h-20 w-20 text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">Seller Dashboard Preview</p>
                    <p className="text-sm text-slate-400">Track sales, manage orders, grow revenue</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="py-20 bg-slate-900 text-white">
          <div className="container-width">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Simple, Transparent Pricing</h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                No hidden fees, no monthly subscriptions. You only pay when you make a sale.
              </p>
            </div>

            <div className="max-w-lg mx-auto">
              <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-8">
                <div className="text-center mb-6">
                  <p className="text-sm text-slate-400 mb-2">Commission per sale</p>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-5xl font-bold">5-8%</span>
                  </div>
                  <p className="text-sm text-slate-400 mt-2">Depending on category</p>
                </div>

                <div className="space-y-4 py-6 border-y border-white/10">
                  {[
                    "Free account setup",
                    "Unlimited product listings",
                    "Access to all buyers",
                    "Seller dashboard & analytics",
                    "Customer support",
                    "Marketing exposure",
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-accent-400" />
                      <span className="text-slate-300">{item}</span>
                    </div>
                  ))}
                </div>

                <Link
                  href="/auth/register?role=seller"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-accent-500 to-accent-600 hover:from-accent-400 hover:to-accent-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all"
                >
                  Start Selling Today
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
          <div className="container-width text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Grow Your Business?</h2>
            <p className="text-primary-100 text-lg mb-8 max-w-2xl mx-auto">
              Join hundreds of successful sellers already growing their wholesale business with Wholedropp.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/auth/register?role=seller"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-primary-700 font-semibold rounded-xl shadow-lg hover:shadow-xl hover:bg-primary-50 transition-all"
              >
                Create Seller Account
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/seller/dashboard"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 text-white font-medium rounded-xl border border-white/20 hover:bg-white/20 transition-all"
              >
                View Demo Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
