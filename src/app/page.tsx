import { Suspense } from "react";
import { connection } from "next/server";
import { QuantTerminalApp } from "@/components/QuantTerminalApp";
import { getDashboardSnapshot } from "@/lib/db";

async function DashboardDataLoader() {
  await connection();
  const snapshot = getDashboardSnapshot();
  return <QuantTerminalApp initialSnapshot={snapshot} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07090C] text-xs font-bold tracking-[0.2em] text-[#8B98A8] uppercase">
          Initializing Quant Terminal Telemetry...
        </div>
      }
    >
      <DashboardDataLoader />
    </Suspense>
  );
}
