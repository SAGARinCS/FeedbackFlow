"use client";

import React, { useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Feedback } from "@/lib/types";

interface CategoryDistributionProps {
  data: Feedback[];
}

const CATEGORY_COLORS: Record<string, string> = {
  "Bug Report": "#f43f5e", // Rose
  "Feature Request": "#3b82f6", // Blue
  "Complaint": "#f97316", // Orange
  "Praise": "#10b981", // Emerald
  "Question": "#8b5cf6", // Purple
  "Other": "#64748b" // Slate
};

export default function CategoryDistribution({ data }: CategoryDistributionProps) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const counts: Record<string, number> = {
      "Bug Report": 0,
      "Feature Request": 0,
      "Complaint": 0,
      "Praise": 0,
      "Question": 0,
      "Other": 0
    };

    let totalCategoriesCount = 0;

    data.forEach((item) => {
      if (item.categories && item.categories.length > 0) {
        item.categories.forEach((cat) => {
          if (counts[cat] !== undefined) {
            counts[cat] += 1;
            totalCategoriesCount += 1;
          } else {
            counts["Other"] += 1;
            totalCategoriesCount += 1;
          }
        });
      } else {
        counts["Other"] += 1;
        totalCategoriesCount += 1;
      }
    });

    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        value,
        percentage: totalCategoriesCount > 0 ? Math.round((value / totalCategoriesCount) * 100) : 0
      }))
      .filter((item) => item.value > 0); // Exclude categories with 0 items
  }, [data]);

  return (
    <div className="glass-panel p-6 rounded-lg h-[350px] flex flex-col">
      <div className="mb-4">
        <h4 className="font-semibold text-lg">Category Distribution</h4>
        <p className="text-xs text-muted-foreground">Proportional division of tagged incoming ticket types</p>
      </div>

      <div className="flex-1 flex flex-col md:flex-row items-center justify-between gap-4 min-h-0">
        {chartData.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
            No active categories to display.
          </div>
        ) : (
          <>
            {/* Pie Container */}
            <div className="w-full md:w-[60%] h-full min-h-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const cell = payload[0];
                        const val = cell.value !== undefined ? Number(cell.value) : 0;
                        const pct = cell.payload && typeof cell.payload === "object" && "percentage" in cell.payload 
                          ? Number(cell.payload.percentage) 
                          : 0;
                        return (
                          <div className="glass-panel p-2.5 rounded-md shadow-md border border-border/80 text-xs">
                            <span className="font-semibold" style={{ color: cell.color }}>
                              {cell.name}
                            </span>
                            <p className="text-foreground font-semibold mt-1">
                              {val} ticket{val !== 1 ? "s" : ""} ({pct}%)
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={CATEGORY_COLORS[entry.name] || "#64748b"} 
                        stroke="var(--card)"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              
              {/* Central text overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold tracking-tight">
                  {data.length}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold mt-0.5">
                  Tickets
                </span>
              </div>
            </div>

            {/* Sidebar Custom Legend */}
            <div className="w-full md:w-[40%] flex flex-col gap-2 justify-center">
              {chartData.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-3 h-3 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: CATEGORY_COLORS[entry.name] }}
                    />
                    <span className="font-medium text-muted-foreground">{entry.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <span>{entry.value}</span>
                    <span className="text-[10px] text-muted-foreground font-normal">({entry.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
