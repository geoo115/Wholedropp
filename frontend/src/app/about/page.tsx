"use client";

import Link from "next/link";
import {
  TrendingUp,
  ArrowRight,
  Target,
  Zap,
  HeartHandshake,
  CheckCircle,
  Gem,
  Rocket,
  Users,
  Calendar,
  Sparkles
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 min-h-[80vh] flex items-center overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-br from-primary-100/40 to-indigo-100/30 rounded-full mix-blend-multiply filter blur-[120px] animate-blob" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-cyan-100/40 to-blue-100/30 rounded-full mix-blend-multiply filter blur-[120px] animate-blob animation-delay-2000" />
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.02]"></div>
          </div>

          <div className="container-width relative z-10 pt-20">
            <div className="max-w-4xl mx-auto text-center">
              <Badge variant="outline" className="mb-8 px-4 py-2 text-sm font-semibold border-primary-200 bg-primary-50 text-primary-700 shadow-sm animate-fade-in-up">
                <Gem className="h-4 w-4 mr-2" />
                Powering the Future of B2B Trade
              </Badge>

              <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 dark:text-white mb-8 leading-[1.1] tracking-tight animate-fade-in-up animation-delay-100">
                We're building the{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 via-indigo-600 to-cyan-500">
                  Operating System
                </span>
                <br />
                for Wholesale.
              </h1>

              <p className="text-xl lg:text-2xl text-slate-600 dark:text-slate-300 mb-12 max-w-3xl mx-auto leading-relaxed animate-fade-in-up animation-delay-200">
                Wholedropp connects world-class suppliers with ambitious retailers. We strip away the complexity of procurement so you can focus on growth.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up animation-delay-300">
                <Link href="/auth/register">
                  <button className="btn-premium h-14 px-8 text-lg font-bold shadow-xl hover:shadow-2xl transition-all">
                    Join Early Access
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </button>
                </Link>
                <Link href="#story">
                  <button className="btn btn-secondary h-14 px-8 text-lg font-semibold">
                    Read Our Story
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Honest Stats Grid */}
        <section className="py-12 -mt-20 relative z-20">
          <div className="container-width">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: "Platform Status", value: "Early Access", icon: Rocket, gradient: "from-green-500 to-emerald-500" },
                { label: "UK Suppliers", value: "50+", icon: Users, gradient: "from-blue-500 to-indigo-500" },
                { label: "Accounting", value: "Built-In", icon: Sparkles, gradient: "from-purple-500 to-pink-500" },
                { label: "Payment Terms", value: "NET30", icon: TrendingUp, gradient: "from-orange-500 to-red-500" },
              ].map((stat, i) => (
                <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-xl border-2 border-slate-100 dark:border-slate-800 flex flex-col items-center text-center hover:-translate-y-2 transition-all duration-300 group">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center text-white mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <stat.icon className="h-7 w-7" />
                  </div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mb-1">{stat.value}</div>
                  <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Founder Story */}
        <section className="py-24 bg-white dark:bg-slate-900" id="story">
          <div className="container-width">
            <div className="max-w-4xl mx-auto">
              <Badge variant="outline" className="mb-6 text-primary-600 border-primary-200 bg-primary-50">
                Our Story
              </Badge>

              <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white mb-8 leading-tight">
                Why We Built This
              </h2>

              <div className="prose prose-lg max-w-none">
                <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                  After running a café for 5 years, I spent <span className="font-bold text-slate-900 dark:text-white">4+ hours every week</span> reconciling invoices, updating spreadsheets, and chasing suppliers for quotes.
                </p>

                <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                  I was using <span className="font-bold text-slate-900 dark:text-white">three separate tools</span>: a marketplace for ordering, Xero for accounting, and my bank for credit. Each one charged me monthly, and none of them talked to each other.
                </p>

                <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed mb-8">
                  There had to be a better way. So we built Wholedropp—the <span className="font-bold text-slate-900 dark:text-white">only platform</span> where your procurement automatically updates your books, and your purchase history unlocks instant credit.
                </p>

                <div className="bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-primary-900/40 dark:to-indigo-900/40 p-8 rounded-2xl border-2 border-primary-100 dark:border-primary-900/50">
                  <p className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                    "We're not just another marketplace. We're building the financial infrastructure for independent businesses."
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">— Founder, Wholedropp</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline */}
        <section className="py-24 bg-slate-50 dark:bg-slate-950">
          <div className="container-width">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">Our Journey</h2>
              <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                From concept to early access in 12 months
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <div className="relative">
                {/* Timeline Line */}
                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-500 to-primary-300 hidden md:block"></div>

                {/* Timeline Items */}
                {[
                  { quarter: "2024 Q1", title: "Platform Concept", desc: "Validated idea with 50+ café owners", icon: Target },
                  { quarter: "2024 Q2", title: "First Suppliers", desc: "Onboarded 10 UK wholesale suppliers", icon: Users },
                  { quarter: "2024 Q3", title: "Beta Launch", desc: "Launched closed beta with 25 businesses", icon: Rocket },
                  { quarter: "2024 Q4", title: "Early Access", desc: "Now accepting first 100 businesses", icon: Sparkles, current: true },
                ].map((milestone, i) => (
                  <div key={i} className="relative pl-20 pb-12 last:pb-0">
                    <div className={`absolute left-0 w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${milestone.current
                      ? "bg-gradient-to-br from-primary-600 to-primary-500 text-white ring-4 ring-primary-100 dark:ring-primary-900/30"
                      : "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 border-2 border-slate-200 dark:border-slate-800"
                      }`}>
                      <milestone.icon className="h-7 w-7" />
                    </div>
                    <div className={`p-6 rounded-2xl border-2 ${milestone.current
                      ? "bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-primary-900/20 dark:to-indigo-900/20 border-primary-200 dark:border-primary-900/50"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                      }`}>
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={milestone.current ? "default" : "outline"} className="text-xs font-bold">
                          {milestone.quarter}
                        </Badge>
                        {milestone.current && (
                          <Badge variant="success" className="text-xs">Current</Badge>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{milestone.title}</h3>
                      <p className="text-slate-600 dark:text-slate-400">{milestone.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Value Proposition */}
        <section className="py-24 bg-white dark:bg-slate-900">
          <div className="container-width">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8">
                <Badge variant="outline" className="text-primary-600 border-primary-200 bg-primary-50">
                  Our Vision
                </Badge>

                <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
                  The first platform to combine{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-cyan-500">
                    Wholesale, Credit & Accounting
                  </span>
                  .
                </h2>

                <div className="space-y-6 text-lg text-slate-600 dark:text-slate-300">
                  <p>
                    For too long, independent businesses have been forced to juggle multiple expensive tools: a wholesale marketplace for buying, Xero for accounting, and a bank for credit.
                  </p>
                  <p>
                    Wholedropp unifies this fragmented stack. We are the <span className="font-bold text-slate-900 dark:text-white">only platform</span> where your procurement automatically updates your books, and your purchase history unlocks instant credit.
                  </p>
                </div>

                <ul className="space-y-4 pt-4">
                  {[
                    "Built-in P&L and Tax Reports (Save £30/mo)",
                    "£50k Instant Credit Lines (NET30 Terms)",
                    "One Dashboard for Buying & Bookkeeping"
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-slate-700 dark:text-slate-200 font-medium text-lg">
                      <CheckCircle className="h-6 w-6 text-green-500 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative">
                <div className="aspect-square rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden shadow-2xl border-4 border-slate-700 relative group hover:scale-105 transition-transform duration-500">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 to-cyan-500/10 z-10" />

                  {/* Simplified Dashboard Preview */}
                  <div className="absolute inset-0 p-8 flex flex-col">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                      <div className="space-y-2">
                        <div className="h-3 w-32 bg-slate-700 rounded-full" />
                        <div className="h-5 w-48 bg-slate-600 rounded-full" />
                      </div>
                      <div className="h-10 w-10 rounded-full bg-slate-800" />
                    </div>

                    {/* Main Stat */}
                    <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 mb-6">
                      <div className="text-sm text-slate-400 mb-2">Net Profit This Month</div>
                      <div className="text-4xl font-bold text-white mb-4">£4,250</div>
                      <div className="flex items-end gap-1 h-16">
                        {[40, 70, 45, 90, 60, 80, 95].map((h, i) => (
                          <div key={i} className="flex-1 bg-gradient-to-t from-green-500 to-green-400 rounded-t-sm" style={{ height: `${h}%` }} />
                        ))}
                      </div>
                    </div>

                    {/* Recent Orders */}
                    <div className="space-y-3">
                      {[
                        { title: "Order #1234", val: "-£450.00", color: "text-slate-400" },
                        { title: "Order #1235", val: "-£120.50", color: "text-slate-400" },
                        { title: "Revenue Sync", val: "+£1,250.00", color: "text-green-400" }
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-slate-800/30 border border-slate-700/30">
                          <span className="text-sm text-slate-300">{item.title}</span>
                          <span className={`text-sm font-bold ${item.color}`}>{item.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Floating Badge */}
                <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-2xl max-w-xs z-20 hidden lg:block">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-lg">
                      <Zap className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">Auto-Sync</div>
                      <div className="text-sm text-slate-500">Orders → P&L</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DNA / Values */}
        <section className="py-24 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5"></div>

          <div className="container-width relative z-10">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold mb-4">Our DNA</h2>
              <p className="text-slate-400 text-lg">The core values that drive our product and people.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  title: "Transparency First",
                  desc: "No hidden fees, no kickbacks. We believe in complete visibility across the supply chain.",
                  icon: Target
                },
                {
                  title: "Obsess Over Speed",
                  desc: "Time is money. We build tools that save you hours every week on procurement.",
                  icon: Zap
                },
                {
                  title: "Win Together",
                  desc: "We only succeed when our partners grow. Our incentives are 100% aligned with yours.",
                  icon: HeartHandshake
                }
              ].map((val, i) => (
                <div key={i} className="bg-white/5 border-2 border-white/10 p-8 rounded-2xl hover:bg-white/10 hover:border-white/20 transition-all group">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform">
                    <val.icon className="h-7 w-7 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">{val.title}</h3>
                  <p className="text-slate-300 leading-relaxed">{val.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-600 via-primary-500 to-indigo-600">
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
          </div>

          <div className="container-width relative z-10 text-center">
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-8 tracking-tight">
              Ready to modernize your purchasing?
            </h2>
            <p className="text-primary-100 text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
              Join the early access program and be among the first 100 businesses to experience wholesale with built-in accounting.
            </p>
            <Link href="/auth/register">
              <button className="btn bg-white text-primary-600 hover:bg-slate-50 h-16 px-10 rounded-full text-lg font-bold shadow-2xl hover:scale-105 transition-transform">
                Join Early Access
                <ArrowRight className="ml-2 h-5 w-5" />
              </button>
            </Link>
            <p className="mt-6 text-sm text-primary-200">No credit card required • Free for first 100 businesses</p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}