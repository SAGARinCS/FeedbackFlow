"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer
} from "recharts";
import { Feedback } from "@/lib/types";

interface PriorityBreakdownProps {
  data: Feedback[];
}

const PRIORITY_COLORS: Record<string, string> = {
  high: "#f43f5e",   // Rose/Red
  medium: "#f59e0b", // Amber/Orange
  low: "#3b82f6"     // Blue
};

export default function PriorityBreakdown({ data }: PriorityBreakdownProps) {
  const chartData = useMemo(() => {
    const counts = {
      high: 0,
      medium: 0,
      low: 0
    };

    data.forEach((item) => {
      if (item.priority === "high") counts.high += 1;
      else if (item.priority === "medium") counts.medium += 1;
      else if (item.priority === "low") counts.low += 1;
    });

    return [
      { name: "High", key: "high", count: counts.high },
      { name: "Medium", key: "medium", count: counts.medium },
      { name: "Low", key: "low", count: counts.low }
    ];
  }, [data]);

  return (
    <div className="glass-panel p-6 rounded-lg h-[350px] flex flex-col">
      <div className="mb-4">
        <h4 className="font-semibold text-lg">Priority Breakdown</h4>
        <p className="text-xs text-muted-foreground">Workload division filtered by customer urgency rating</p>
      </div>

      <div className="flex-1 w-full h-full min-h-0">
        {data.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
            No active data records to analyze.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" opacity={0.5} />
              <XAxis 
                type="number" 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis 
                type="category" 
                dataKey="name" 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 500 }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="glass-panel p-2.5 rounded-md shadow-md border border-border/80 text-xs">
                        <span className="font-semibold" style={{ color: PRIORITY_COLORS[data.key] }}>
                          {data.name} Urgency
                        </span>
                        <p className="text-foreground font-semibold mt-1">
                          {data.count} ticket{data.count !== 1 ? "s" : ""}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="count" 
                radius={[0, 4, 4, 0]}
                barSize={20}
              >
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={PRIORITY_COLORS[entry.key]} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
