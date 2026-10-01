"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function RefundsPage() {
    return (
        <div className="min-h-screen bg-white flex flex-col">
            <Navbar />
            <main className="flex-1 py-12 md:py-20">
                <div className="container-width max-w-4xl">
                    <h1 className="text-4xl font-bold font-display text-slate-900 mb-6">Refund Policy</h1>
                    <p className="text-slate-500 mb-12">Last updated: January 9, 2026</p>

                    <div className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:text-slate-600 prose-a:text-primary-600">
                        <p>
                            We want you to be satisfied with your wholesale purchases. Please review our policy below regarding returns and refunds.
                        </p>

                        <h3>1. Eligibility for Returns</h3>
                        <p>
                            Due to the nature of wholesale trade, we generally do not accept returns for change of mind. However, returns may be accepted in the following cases:
                        </p>
                        <ul>
                            <li><strong>Damaged or Defective Items:</strong> Items arrived damaged or are faulty.</li>
                            <li><strong>Incorrect Items:</strong> You received items you did not order.</li>
                            <li><strong>Shortage:</strong> The quantity delivered is less than invoiced.</li>
                        </ul>

                        <h3>2. Reporting Issues</h3>
                        <p>
                            You must report any discrepancies, damages, or shortages within **48 hours** of delivery via our <a href="/contact">Contact Page</a> or by emailing support@wholedropp.com. Please include photos of damaged goods and the packing slip.
                        </p>

                        <h3>3. Refund Process</h3>
                        <p>
                            Once your claim is verified, we will issue a credit note to your account or process a refund to your original payment method within 5-10 business days.
                        </p>

                        <h3>4. Non-Returnable Items</h3>
                        <p>
                            Certain items cannot be returned, including:
                        </p>
                        <ul>
                            <li>Perishable goods (fresh food, flowers)</li>
                            <li>Custom or special order items</li>
                            <li>Items with broken hygiene seals</li>
                        </ul>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
