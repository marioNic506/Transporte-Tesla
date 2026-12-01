import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export function KpiCard({
  title,
  value,
  icon,
  color = "teal",
}: {
  title: string;
  value: string | number;
  icon: ReactNode;
  color?: "teal" | "red" | "green";
}) {
  const styles = {
    teal: { border: "#0e7490", text: "#a5f3fc", background: "#164e63" },
    red: { border: "#b91c1c", text: "#fecaca", background: "#7f1d1d" },
    green: { border: "#16a34a", text: "#bbf7d0", background: "#166534" },
  }[color];

  return (
    <Card
      className="rounded-2xl border-2 bg-[#172a30] transition hover:scale-[1.02]"
      style={{ borderColor: styles.border }}
    >
      <CardContent className="flex items-center justify-between p-6">
        <div>
          <p className="text-sm text-stone-300">{title}</p>
          <h2 className="mt-1 whitespace-nowrap text-2xl font-bold" style={{ color: styles.text }}>
            {value}
          </h2>
        </div>
        <div className="rounded-xl p-3" style={{ color: styles.text, backgroundColor: styles.background }}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
