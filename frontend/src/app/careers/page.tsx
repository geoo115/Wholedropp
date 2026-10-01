"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { ArrowRight, Briefcase, Zap, Heart, Globe } from "lucide-react";

export default function CareersPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Navbar />

            <main className="flex-1">
                {/* Dynamic Hero */}
                <section className="bg-slate-900 text-white py-24 relative overflow-hidden">
                    {/* Background Mesh */}
                    <div className="absolute inset-0 z-0">
                        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary-600/30 rounded-full mix-blend-overlay filter blur-[100px] animate-blob" />
                        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-600/30 rounded-full mix-blend-overlay filter blur-[100px] animate-blob animation-delay-2000" />
                    </div>

                    <div className="container-width relative z-10 text-center">
                        <span className="inline-block py-1 px-3 rounded-full bg-white/10 border border-white/20 text-sm font-semibold mb-6">
                            We're Hiring 🚀
                        </span>
                        <h1 className="text-5xl md:text-7xl font-bold font-display mb-8">
                            Build the Future of <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">Global Trade</span>
                        </h1>
                        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10">
                            Join a team of builders, dreamers, and doers working to democratize access to wholesale goods for businesses everywhere.
                        </p>
                        <Button size="xl" className="font-bold shadow-xl shadow-primary-500/20" shine>
                            View Open Roles
                        </Button>
                    </div>
                </section>

                {/* Values */}
                <section className="py-20 bg-white">
                    <div className="container-width">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold text-slate-900 mb-4">Our Core Values</h2>
                            <p className="text-slate-600">The principles that guide our work every day.</p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-8">
                            {[
                                { icon: Zap, title: "Move Fast", desc: "We ship early and often. Speed is our competitive advantage." },
                                { icon: Heart, title: "Customer Obsessed", desc: "We start with the customer and work backwards. Their success is our success." },
                                { icon: Globe, title: "Think Big", desc: "We are rewriting the rules of a trillion-dollar industry. Small thinking has no place here." }
                            ].map((value, i) => (
                                <div key={i} className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:shadow-lg transition-all">
                                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center mb-6">
                                        <value.icon className="h-6 w-6 text-primary-600" />
                                    </div>
                                    <h3 className="font-bold text-xl text-slate-900 mb-3">{value.title}</h3>
                                    <p className="text-slate-600 leading-relaxed">{value.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Open Roles */}
                <section className="py-20 bg-slate-50">
                    <div className="container-width max-w-4xl">
                        <h2 className="text-3xl font-bold text-slate-900 mb-10">Open Positions</h2>

                        <div className="space-y-4">
                            {[
                                { title: "Senior Frontend Engineer", dept: "Engineering", loc: "Remote (UK)", type: "Full-time" },
                                { title: "Product Designer", dept: "Design", loc: "London / Remote", type: "Full-time" },
                                { title: "Account Executive", dept: "Sales", loc: "London", type: "Full-time" },
                                { title: "Customer Success Manager", dept: "Operations", loc: "Remote", type: "Full-time" },
                            ].map((job, i) => (
                                <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 hover:border-primary-300 hover:shadow-md transition-all group cursor-pointer flex items-center justify-between">
                                    <div>
                                        <h3 className="font-bold text-lg text-slate-900 group-hover:text-primary-600 transition-colors">{job.title}</h3>
                                        <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                                            <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> {job.dept}</span>
                                            <span>•</span>
                                            <span>{job.loc}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">{job.type}</span>
                                        <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-primary-600 transition-colors" />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-12 text-center">
                            <p className="text-slate-600 mb-4">Don't see the right role? We're always looking for talent.</p>
                            <a href="mailto:careers@wholedropp.com" className="text-primary-600 font-bold hover:underline">Email us your CV</a>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
