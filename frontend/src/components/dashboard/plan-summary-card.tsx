import { Package, Check, CreditCard } from "lucide-react";

export function PlanSummaryCard() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 shadow-xl">
      {/* Background Pattern */}
      <div className="absolute top-0 right-0 p-8 opacity-10">
        <Package className="h-40 w-40 transform rotate-12" />
      </div>

      <div className="relative z-10 flex flex-col h-full justify-between min-h-[180px]">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Current Plan</p>
            <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-300">
              Professional Plan
            </h3>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold uppercase tracking-wide">
                Active
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/10 text-xs uppercase tracking-wide">
                Billed Monthly
              </span>
            </div>
          </div>
          <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur-md border border-white/10">
            <Package className="h-6 w-6 text-white" />
          </div>
        </div>

        <div className="space-y-3 mt-6">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="h-3 w-3" />
            </div>
            <span>Next-Day Delivery <span className="text-emerald-400 ml-1">(Free &gt; £100)</span></span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <div className="p-1 rounded-full bg-blue-500/20 text-blue-400">
              <Check className="h-3 w-3" />
            </div>
            <span>Automatic Accounting</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Credit Line: <span className="text-slate-500 italic">Unavailable</span></span>
          </div>
          <button className="text-xs text-white hover:text-emerald-300 font-medium transition-colors">
            Manage Subscription &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}

