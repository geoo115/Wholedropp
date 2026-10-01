"use client";

import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

interface CycleCountdownProps {
  cycleName: string;
  closesAt: string;
  totalOrders: number;
}

export function CycleCountdown({ cycleName, closesAt, totalOrders }: CycleCountdownProps) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const closes = new Date(closesAt).getTime();
      const difference = closes - now;

      if (difference <= 0) {
        return "Cycle Closed";
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      if (days > 0) {
        return `${days}d ${hours}h ${minutes}m`;
      }
      return `${hours}h ${minutes}m ${seconds}s`;
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [closesAt]);

  return (
    <div className="card bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">{cycleName}</h3>
          <p className="text-primary-200">
            {totalOrders} orders placed this cycle
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white/10 rounded-lg px-4 py-3">
          <Clock className="h-6 w-6" />
          <div>
            <p className="text-xs text-primary-200 uppercase tracking-wide">Closes In</p>
            <p className="text-xl font-bold font-mono">{timeLeft}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
