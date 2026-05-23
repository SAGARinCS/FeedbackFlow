"use client";

import React, { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import { Feedback } from "@/lib/types";

interface SentimentTrendProps {
  data: Feedback[];
}

export default function SentimentTrend({ data }: SentimentTrendProps) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Group feedbacks by date string (YYYY-MM-DD)
    const grouped: Record<string, { totalScore: number; count: number }> = {};
    
    data.forEach((item) => {
      const date = new Date(item.created_at);
      const dateStr = date.toLocaleDateString(undefined, { 
        month: "short", 
        day: "numeric" 
      });
      
      if (!grouped[dateStr]) {
        grouped[dateStr] = { totalScore: 0, count: 0 };
      }
      grouped[dateStr].totalScore += item.sentiment_score;
      grouped[dateStr].count += 1;
    });

    // Map to recharts array format and sort chronologically by date
    const formatted = Object.entries(grouped).map(([date, stats]) => ({
      date,
      avgSentiment: Math.round((stats.totalScore / stats.count) * 100),
      count: stats.count
    }));

    // Next.js SSR-safe date sorting (mock dates are pre-staggered in utils/mockData)
    // We reverse it because our feedback list is sorted desc by date, so we want asc order for chronological charts.
    return formatted.reverse().slice(-10); // Show last 10 active days
  }, [data]);

  return (
    <div className="glass-panel p-6 rounded-lg h-[350px] flex flex-col">
      <div className="mb-4">
        <h4 className="font-semibold text-lg">Sentiment Trend Over Time</h4>
        <p className="text-xs text-muted-foreground">Rolling average customer satisfaction percentage per active day</p>
      </div>

      <div className="flex-1 w-full h-full min-h-0">
        {chartData.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
            No active data records to plot.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorSentiment" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
              <XAxis 
                dataKey="date" 
                tickLine={false} 
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false}
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="glass-panel p-3 rounded-md shadow-lg border border-border/80 text-xs">
                        <p className="font-semibold text-foreground">{data.date}</p>
                        <p className="text-primary mt-1">
                          Avg Sentiment: <span className="font-bold">{data.avgSentiment}%</span>
                        </p>
                        <p className="text-muted-foreground mt-0.5">
                          Tickets Ingested: <span className="font-bold">{data.count}</span>
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="avgSentiment"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorSentiment)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
