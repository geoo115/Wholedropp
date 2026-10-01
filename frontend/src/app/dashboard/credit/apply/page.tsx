"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { ArrowLeft, CheckCircle, Building2, TrendingUp, CreditCard, Shield } from "lucide-react";
import Link from "next/link";

export default function CreditApplicationPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(false);
    const [eligible, setEligible] = useState<boolean | null>(null);
    const [maxLimit, setMaxLimit] = useState<number>(0);
    const [step, setStep] = useState<"check" | "apply" | "success">("check");

    const [formData, setFormData] = useState({
        requestedLimit: 50000,
        annualRevenue: "",
        yearsInBusiness: "",
        companyRegistrationNumber: "",
        vatNumber: "",
    });

    const checkEligibility = async () => {
        setChecking(true);
        try {
            const response = await api.checkCreditEligibility();
            if (response.success && response.data) {
                setEligible(response.data.eligible);
                setMaxLimit(response.data.max_limit || 0);
                if (response.data.eligible) {
                    setStep("apply");
                }
            }
        } catch (err) {
            console.error("Eligibility check failed", err);
        } finally {
            setChecking(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Simulate application submission (in real app, this would call an API endpoint)
        await new Promise((resolve) => setTimeout(resolve, 2000));

        setStep("success");
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-800 flex flex-col">
            <Navbar />

            <main className="flex-1 py-12 md:py-20">
                <div className="container-width max-w-4xl">
                    {/* Back button */}
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8 font-medium"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </Link>

                    {step === "check" && (
                        <div className="animate-fade-in-up">
                            {/* Header */}
                            <div className="text-center mb-12">
                                <h1 className="text-4xl font-bold font-display text-slate-900 mb-4">
                                    Apply for Business Credit
                                </h1>
                                <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                                    Get instant access to Net-60 payment terms with credit lines up to £100,000
                                </p>
                            </div>

                            {/* Benefits Grid */}
                            <div className="grid md:grid-cols-3 gap-6 mb-12">
                                {[
                                    {
                                        icon: CreditCard,
                                        title: "Flexible Terms",
                                        desc: "Net-30 to Net-90 payment options",
                                    },
                                    {
                                        icon: TrendingUp,
                                        title: "Grow Faster",
                                        desc: "Stock up without tying up cash flow",
                                    },
                                    {
                                        icon: Shield,
                                        title: "Instant Approval",
                                        desc: "Get a decision in under 5 minutes",
                                    },
                                ].map((benefit, i) => (
                                    <div
                                        key={i}
                                        className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-all"
                                    >
                                        <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-4">
                                            <benefit.icon className="h-6 w-6 text-primary-600" />
                                        </div>
                                        <h3 className="font-bold text-slate-900 mb-2">{benefit.title}</h3>
                                        <p className="text-slate-600 text-sm">{benefit.desc}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Check Eligibility */}
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 md:p-12 text-center">
                                <Building2 className="h-16 w-16 text-primary-600 mx-auto mb-6" />
                                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                                    Check Your Eligibility
                                </h2>
                                <p className="text-slate-600 mb-8 max-w-lg mx-auto">
                                    We'll review your account activity and business profile to determine your credit limit.
                                    No impact on your credit score.
                                </p>

                                <Button
                                    onClick={checkEligibility}
                                    loading={checking}
                                    size="xl"
                                    className="font-bold"
                                    shine
                                >
                                    Check Eligibility
                                </Button>

                                {eligible === false && (
                                    <div className="mt-8 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                                        We're unable to offer credit at this time. Please contact support for more information.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === "apply" && (
                        <div className="animate-fade-in-up">
                            {/* Header */}
                            <div className="mb-8">
                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-full text-green-700 font-semibold mb-4">
                                    <CheckCircle className="h-4 w-4" />
                                    Pre-Approved for up to £{maxLimit.toLocaleString()}
                                </div>
                                <h1 className="text-4xl font-bold font-display text-slate-900 mb-4">
                                    Complete Your Application
                                </h1>
                                <p className="text-lg text-slate-600 dark:text-slate-400">
                                    Just a few more details to finalize your credit line.
                                </p>
                            </div>

                            {/* Application Form */}
                            <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 md:p-12">
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                            Requested Credit Limit
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                                                £
                                            </span>
                                            <input
                                                type="number"
                                                value={formData.requestedLimit}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, requestedLimit: Number(e.target.value) })
                                                }
                                                max={maxLimit}
                                                className="w-full h-14 pl-8 pr-4 rounded-xl border-2 border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:outline-none text-lg font-bold"
                                                required
                                            />
                                        </div>
                                        <p className="text-sm text-slate-500 mt-2">
                                            Maximum available: £{maxLimit.toLocaleString()}
                                        </p>
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-6">
                                        <Input
                                            label="Annual Revenue"
                                            type="number"
                                            placeholder="500000"
                                            value={formData.annualRevenue}
                                            onChange={(e) => setFormData({ ...formData, annualRevenue: e.target.value })}
                                            required
                                        />
                                        <Input
                                            label="Years in Business"
                                            type="number"
                                            placeholder="5"
                                            value={formData.yearsInBusiness}
                                            onChange={(e) =>
                                                setFormData({ ...formData, yearsInBusiness: e.target.value })
                                            }
                                            required
                                        />
                                    </div>

                                    <Input
                                        label="Company Registration Number"
                                        placeholder="12345678"
                                        value={formData.companyRegistrationNumber}
                                        onChange={(e) =>
                                            setFormData({ ...formData, companyRegistrationNumber: e.target.value })
                                        }
                                        required
                                    />

                                    <Input
                                        label="VAT Number (Optional)"
                                        placeholder="GB123456789"
                                        value={formData.vatNumber}
                                        onChange={(e) => setFormData({ ...formData, vatNumber: e.target.value })}
                                    />

                                    <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                        <input type="checkbox" required className="mt-1" />
                                        <p className="text-sm text-slate-600 dark:text-slate-400">
                                            I confirm that the information provided is accurate and I authorize Wholedropp to
                                            conduct a credit check. I agree to the{" "}
                                            <Link href="/terms" className="text-primary-600 font-bold hover:underline">
                                                Credit Terms & Conditions
                                            </Link>
                                            .
                                        </p>
                                    </div>

                                    <Button type="submit" loading={loading} size="xl" className="w-full font-bold" shine>
                                        Submit Application
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}

                    {step === "success" && (
                        <div className="animate-scale-in text-center py-12">
                            <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
                                <CheckCircle className="h-12 w-12 text-green-600" />
                            </div>
                            <h1 className="text-4xl font-bold font-display text-slate-900 mb-4">
                                Application Approved!
                            </h1>
                            <p className="text-xl text-slate-600 mb-8 max-w-lg mx-auto">
                                Congratulations! Your credit line of £{formData.requestedLimit.toLocaleString()} has been
                                approved. You can start using it immediately.
                            </p>

                            <div className="flex gap-4 justify-center">
                                <Button onClick={() => router.push("/dashboard")} size="lg" shine>
                                    Go to Dashboard
                                </Button>
                                <Button onClick={() => router.push("/products")} variant="outline" size="lg">
                                    Start Shopping
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}
