import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface DashboardChartsProps {
  projects: Array<{
    id: string;
    name: string;
    status: string;
    budget: number;
    start_date: string | null;
    created_at: string;
  }>;
  totalSpent: number;
  totalBudget: number;
}

const STATUS_COLORS: Record<string, string> = {
  planning: "hsl(220, 13%, 70%)",
  active: "hsl(217, 91%, 60%)",
  completed: "hsl(142, 71%, 45%)",
  on_hold: "hsl(38, 92%, 50%)",
};

export function DashboardCharts({ projects, totalSpent, totalBudget }: DashboardChartsProps) {
  // Status breakdown
  const statusData = Object.entries(
    projects.reduce<Record<string, number>>((acc, p) => {
      const s = p.status || "planning";
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.replace("_", " "), value }));

  // Budget vs Spent
  const budgetData = [
    { name: "Budget", value: totalBudget, fill: "hsl(217, 91%, 60%)" },
    { name: "Spent", value: totalSpent, fill: totalSpent > totalBudget ? "hsl(0, 84%, 60%)" : "hsl(142, 71%, 45%)" },
  ];

  // Top 5 projects by budget
  const topProjects = [...projects]
    .sort((a, b) => (b.budget || 0) - (a.budget || 0))
    .slice(0, 5)
    .map(p => ({ name: p.name.length > 15 ? p.name.slice(0, 15) + "…" : p.name, budget: p.budget || 0 }));

  if (projects.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6 mb-4 sm:mb-8">
      {/* Status Pie */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Project Status</CardTitle>
          <CardDescription>Distribution by status</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[entry.name.replace(" ", "_")] || "hsl(220, 13%, 70%)"} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Budget vs Spent */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Budget vs Spent</CardTitle>
          <CardDescription>Overall financial overview</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={budgetData} layout="vertical">
              <XAxis type="number" tickFormatter={(v) => `R${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" width={50} />
              <Tooltip formatter={(value: number) => `R ${value.toLocaleString()}`} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {budgetData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top Projects */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Top Projects</CardTitle>
          <CardDescription>By budget allocation</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topProjects}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `R${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: number) => `R ${value.toLocaleString()}`} />
              <Bar dataKey="budget" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
