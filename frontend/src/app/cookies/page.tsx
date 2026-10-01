"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function CookiesPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <Navbar />
            <main className="flex-1 py-12 md:py-20">
                <div className="container-width max-w-4xl">
                    <h1 className="text-4xl font-bold font-display text-slate-900 mb-6">Cookie Policy</h1>
                    <p className="text-slate-500 mb-12">Last updated: January 9, 2026</p>

                    <div className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:text-slate-600 prose-a:text-primary-600">
                        <p>
                            Wholedropp uses cookies and similar technologies to provide, improve, protect, and promote our services.
                        </p>

                        <h3>1. What are Cookies?</h3>
                        <p>
                            Cookies are small text files placed on your device to store data that can be recalled by a web server in the domain that placed the cookie. We use cookies to remember your preferences and settings, help you sign in, analyze how our services perform, and more.
                        </p>

                        <h3>2. How We Use Cookies</h3>
                        <p>
                            We use the following types of cookies:
                        </p>
                        <ul>
                            <li><strong>Essential Cookies:</strong> Necessary for the website to function (e.g., shopping cart, login session).</li>
                            <li><strong>Performance Cookies:</strong> Help us understand how visitors use our site (e.g., Google Analytics).</li>
                            <li><strong>Functional Cookies:</strong> Remember your choices (e.g., language, region).</li>
                            <li><strong>Marketing Cookies:</strong> Track your activity to show relevant ads.</li>
                        </ul>

                        <h3>3. Managing Cookies</h3>
                        <p>
                            You can control cookies through your browser settings. However, disabling cookies may limit your ability to use certain features of our website, such as placing orders.
                        </p>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
