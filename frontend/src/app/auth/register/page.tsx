"use client";

import { useState, Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Store, Building2, Phone, Check, ArrowLeft, ShieldCheck, Star, ArrowRight, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/context/auth-context";

type UserRole = "buyer" | "seller";
type Step = "role" | "details" | "verification";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { registerWithEmail } = useAuth();
  const initialRole = searchParams.get("role") as UserRole | null;

  const [step, setStep] = useState<Step>(initialRole ? "details" : "role");
  const [role, setRole] = useState<UserRole>(initialRole || "buyer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    businessName: "",
    businessType: "",
    agree: false,
    referralCode: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setFormData(prev => ({ ...prev, referralCode: ref }));
    } else {
      const cookieMatch = document.cookie.match(/referral_code=([^;]+)/);
      if (cookieMatch) {
        setFormData(prev => ({ ...prev, referralCode: cookieMatch[1] }));
      }
    }
  }, [searchParams]);

  const updateForm = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(formData.password)) {
      setError("Password must be at least 8 characters and include an uppercase letter and a number.");
      return;
    }

    const digits = formData.phone.replace(/\D/g, '');
    const phoneValid = digits.length >= 10 && (digits.startsWith('7') || digits.startsWith('07') || digits.startsWith('44') || digits.startsWith('447'));
    if (!phoneValid) {
      setError("Enter a valid UK phone number (e.g., +44 7700 900000).");
      return;
    }

    setLoading(true);
    try {
      const result = await registerWithEmail({
        email: formData.email,
        password: formData.password,
        business_name: formData.businessName,
        owner_name: `${formData.firstName} ${formData.lastName}`.trim(),
        phone: formData.phone,
        address: "",
        role: role,
        // Seller invite links (/auth/register?ref_vendor=ID): no platform
        // commission on this buyer's orders with that seller.
        ref_vendor_id: Number(searchParams.get("ref_vendor")) || undefined,
      });

      if (result.success) {
        const user = result.user || JSON.parse(localStorage.getItem("user") || "{}");
        let redirectPath = "/dashboard";

        if (user.role === "admin") {
          redirectPath = "/admin";
        } else if (user.role === "driver") {
          redirectPath = "/driver/dashboard";
        } else if (user.role === "seller" || user.role === "vendor") {
          redirectPath = "/seller/dashboard";
        }

        router.push(redirectPath);
      } else {
        setError(result.error || "Registration failed. Please try again.");
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 flex">
      {/* Left Side - Visuals (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-50 dark:bg-slate-950 overflow-hidden flex-col justify-between p-12 xl:p-20 border-r border-slate-200 dark:border-slate-800">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary-100/50 rounded-full blur-[100px] animate-blob" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-cyan-100/50 rounded-full blur-[100px] animate-blob animation-delay-2000" />
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.03]"></div>
        </div>

        <div className="relative z-10">
          <Link href="/" className="inline-block mb-12 group transition-transform hover:scale-105">
            <Logo />
          </Link>

          <h1 className="text-5xl font-bold font-display leading-tight mb-6 text-slate-900 dark:text-white">
            Join the <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-cyan-500">Future of Wholesale</span>
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
            Join 500+ businesses saving time and money with Wholedropp's modern procurement platform.
          </p>
        </div>

        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            {[
              { title: "Free Next-Day Delivery", desc: "On orders over £100. Delivered to your door.", color: "text-emerald-600", bg: "bg-emerald-50" },
              { title: "Built-in Accounting", desc: "Track P&L and expenses automatically. Save £30/mo.", color: "text-blue-600", bg: "bg-blue-50" },
              { title: "Direct-to-Source Pricing", desc: "No middleman markups. Pure wholesale rates.", color: "text-primary-600", bg: "bg-primary-50" }
            ].map((feature, i) => (
              <div key={i} className="flex gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                  <Check className={`h-6 w-6 ${feature.color}`} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{feature.title}</h3>
                  <p className="text-slate-500 text-sm">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-level-3">
            <div className="flex items-center gap-1 text-amber-400 mb-4">
              {[1, 2, 3, 4, 5].map(i => <Star key={i} className="h-4 w-4 fill-current" />)}
            </div>
            <p className="text-slate-600 dark:text-slate-300 italic text-base mb-6 leading-relaxed">"We switched all our purchasing to Wholedropp. The free delivery and automatic accounting has saved us hours every week."</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400">SJ</div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">Sarah Jenkins</p>
                <p className="text-slate-500 text-xs">Owner, The Organic Pantry</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex flex-col relative overflow-y-auto h-screen bg-white dark:bg-slate-900">
        <div className="lg:hidden p-6 border-b dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900 sticky top-0 z-50">
          <Logo />
          <Link href="/auth/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">Sign in</Link>
        </div>

        <div className="flex-1 flex flex-col justify-center p-6 sm:p-12 lg:p-24 max-w-3xl mx-auto w-full">
          <div className="hidden lg:flex justify-end absolute top-8 right-8 z-10">
            <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Already have an account? <Link href="/auth/login" className="text-primary-600 hover:underline font-bold">Sign in</Link>
            </div>
          </div>

          <div className="mb-12">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-500 mb-2">
              <span className={step === "role" ? "text-primary-600 font-bold" : ""}>Role</span>
              <div className="w-4 h-px bg-slate-200" />
              <span className={step === "details" ? "text-primary-600 font-bold" : ""}>Details</span>
              <div className="w-4 h-px bg-slate-200" />
              <span className={step === "verification" ? "text-primary-600 font-bold" : ""}>Verify</span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full bg-primary-600 transition-all duration-500 rounded-full ${step === "role" ? "w-1/3" : step === "details" ? "w-2/3" : "w-full"}`} />
            </div>
          </div>

          {error && (
            <div className="mb-8 p-4 rounded-xl bg-danger-50 dark:bg-danger-900/20 border border-danger-100 dark:border-danger-900 text-danger-700 dark:text-danger-400 text-sm flex items-center gap-3 animate-fade-in-up">
              <ShieldCheck className="h-5 w-5 text-danger-500" />
              {error}
            </div>
          )}

          {step === "role" && (
            <div className="space-y-8 animate-fade-in-up">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Create your account</h2>
                <p className="text-slate-600 dark:text-slate-400">Choose how you want to use Wholedropp.</p>
              </div>

              <div className="grid gap-4">
                <label className={`relative p-6 rounded-2xl border-2 cursor-pointer transition-all hover:border-primary-300 dark:hover:border-primary-700 ${role === "buyer" ? "border-primary-600 bg-primary-50/50 dark:bg-primary-900/20" : "border-slate-200 dark:border-slate-700 dark:bg-slate-800/50"}`}>
                  <input type="radio" name="role" className="absolute opacity-0" checked={role === "buyer"} onChange={() => setRole("buyer")} />
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${role === "buyer" ? "bg-primary-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-400"}`}>
                      <User className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">I'm a Buyer</h3>
                        {role === "buyer" && <Check className="h-5 w-5 text-primary-600" />}
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-3">I want to source products for my business and manage orders efficiently.</p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2 py-1 rounded bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-400">First Month FREE</span>
                        <span className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">Free Delivery £100+</span>
                      </div>
                    </div>
                  </div>
                </label>

                <label className={`relative p-6 rounded-2xl border-2 cursor-pointer transition-all hover:border-accent-300 dark:hover:border-accent-700 ${role === "seller" ? "border-accent-600 bg-accent-50/50 dark:bg-accent-900/20" : "border-slate-200 dark:border-slate-700 dark:bg-slate-800/50"}`}>
                  <input type="radio" name="role" className="absolute opacity-0" checked={role === "seller"} onChange={() => setRole("seller")} />
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${role === "seller" ? "bg-accent-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-400"}`}>
                      <Store className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">I'm a Supplier</h3>
                        {role === "seller" && <Check className="h-5 w-5 text-accent-600" />}
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-3">I want to sell my products to verified businesses and grow my wholesale channel.</p>
                    </div>
                  </div>
                </label>
              </div>

              <Button size="xl" className="w-full font-bold text-lg" onClick={() => setStep("details")}>
                Continue
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          )}

          {step === "details" && (
            <div className="animate-fade-in-up">
              <button onClick={() => setStep("role")} className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 mb-6 flex items-center gap-1">
                <ArrowLeft className="h-4 w-4" /> Back to Role
              </button>

              <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  {role === "seller" ? "Supplier Registration" : "Business Details"}
                </h2>
                <p className="text-slate-600 dark:text-slate-400">Enter your details to verify your account.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="First name"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={(e) => updateForm("firstName", e.target.value)}
                    required
                  />
                  <Input
                    label="Last name"
                    placeholder="Smith"
                    value={formData.lastName}
                    onChange={(e) => updateForm("lastName", e.target.value)}
                    required
                  />
                </div>

                {role === "seller" && (
                  <>
                    <Input
                      label="Company Name"
                      placeholder="Legal Entity Name"
                      value={formData.businessName}
                      onChange={(e) => updateForm("businessName", e.target.value)}
                      leftIcon={<Building2 className="h-5 w-5" />}
                      required
                    />
                    <Select
                      label="Business Type"
                      value={formData.businessType}
                      onChange={(e) => updateForm("businessType", e.target.value)}
                      required
                    >
                      <option value="">Select type...</option>
                      <option value="manufacturer">Manufacturer</option>
                      <option value="wholesaler">Wholesaler</option>
                      <option value="distributor">Distributor</option>
                    </Select>
                  </>
                )}

                {role === "buyer" && (
                  <Input
                    label="Business Name"
                    placeholder="Your Shop Name"
                    value={formData.businessName}
                    onChange={(e) => updateForm("businessName", e.target.value)}
                    leftIcon={<Store className="h-5 w-5" />}
                    required
                  />
                )}

                <Input
                  label="Work Email"
                  type="email"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={(e) => updateForm("email", e.target.value)}
                  leftIcon={<Mail className="h-5 w-5" />}
                  required
                />

                <Input
                  label="Phone number"
                  type="tel"
                  placeholder="+44 7700 900000"
                  value={formData.phone}
                  onChange={(e) => updateForm("phone", e.target.value)}
                  leftIcon={<Phone className="h-5 w-5" />}
                  required
                />

                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={(e) => updateForm("password", e.target.value)}
                    leftIcon={<Lock className="h-5 w-5" />}
                    required
                    className="pr-10"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-1 pl-1">
                  At least 8 characters, with uppercase, lowercase, and number.
                </p>

                <Input
                  label="Referral Code (Optional)"
                  placeholder="Referral Code"
                  value={formData.referralCode}
                  onChange={(e) => updateForm("referralCode", e.target.value)}
                  className={formData.referralCode ? "border-green-400 bg-green-50/50 text-green-700" : ""}
                />

                <label className="flex items-start gap-4 cursor-pointer p-5 bg-slate-50/50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 mt-4 hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.agree}
                    onChange={(e) => updateForm("agree", e.target.checked)}
                    className="checkbox-premium mt-0.5"
                    required
                  />
                  <span className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    I agree to the <Link href="/terms" className="text-primary-600 font-bold hover:underline">Terms</Link> and <Link href="/privacy" className="text-primary-600 font-bold hover:underline">Privacy Policy</Link>.
                  </span>
                </label>

                <Button type="submit" loading={loading} variant="primary" size="xl" className="w-full font-bold text-lg shadow-xl shadow-primary-900/20" shine>
                  Create Account
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <RegisterContent />
    </Suspense>
  );
}