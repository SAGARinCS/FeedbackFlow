"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, RefreshCw, Layers, DatabaseZap, AlertCircle, CheckCircle } from "lucide-react";
import DashboardStats from "@/components/DashboardStats";
import SentimentTrend from "@/components/Charts/SentimentTrend";
import CategoryDistribution from "@/components/Charts/CategoryDistribution";
import PriorityBreakdown from "@/components/Charts/PriorityBreakdown";
import FeedbackCard from "@/components/FeedbackCard";
import FeedbackTable from "@/components/FeedbackTable";
import { Feedback } from "@/lib/types";

export default function Dashboard() {
  const [data, setData] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const [seedSuccess, setSeedSuccess] = useState("");

  // Fetch all feedback data from API
  const fetchFeedback = async (showSilently = false) => {
    if (!showSilently) setLoading(true);
    try {
      const response = await fetch("/api/feedback");
      if (!response.ok) throw new Error("Failed to load feedback records.");
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message || "An error occurred fetching dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  // Handle single feedback submission success
  const handleSubmissionSuccess = (newFeedback: Feedback) => {
    setData((prev) => [newFeedback, ...prev]);
  };

  // Handle bulk CSV submission success
  const handleBulkSuccess = (count: number) => {
    fetchFeedback(true); // Silent refresh to pull newly uploaded tickets
  };

  // Seed default 26 sample reviews into DB
  const handleSeedDatabase = async () => {
    setSeeding(true);
    setError("");
    setSeedSuccess("");
    try {
      const response = await fetch("/api/seed", { method: "POST" });
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || "Failed database seeding operation.");
      }

      setSeedSuccess(`Database loaded with ${result.count} high-fidelity mock records!`);
      setData(result.data);
      
      // Clear alert after 4s
      setTimeout(() => setSeedSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "An error occurred during database seeding.");
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Header Loading Skeleton */}
        <div className="flex justify-between items-center py-2">
          <div className="space-y-2">
            <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-72 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="h-10 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>

        {/* Stats Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          ))}
        </div>

        {/* Charts Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[350px] bg-slate-200 dark:bg-slate-800 rounded-lg" />
          ))}
        </div>

        {/* Form and Table Skeletons */}
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-2 border-b border-border/40 pb-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">CRM Analytics</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time customer reviews ingestion, multi-label classifications, and sentiment modeling.
          </p>
        </div>

        {/* Seed Database Trigger Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSeedDatabase}
            disabled={seeding}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white text-sm font-semibold rounded-md shadow-md shadow-blue-500/10 flex items-center gap-2 transition-all active:scale-[0.98] disabled:from-blue-500/50 disabled:to-indigo-500/50 disabled:cursor-not-allowed"
          >
            {seeding ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Seeding Records...</span>
              </>
            ) : (
              <>
                <DatabaseZap className="w-4 h-4" />
                <span>Seed Benchmark Data</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Seeding Success / Error Toasts in dashboard context */}
      {seedSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-md text-sm flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{seedSuccess}</span>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-md text-sm flex items-center gap-2 shadow-sm animate-fade-in">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Top Metric Cards */}
      <DashboardStats data={data} />

      {/* 3. Recharts Analytics Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SentimentTrend data={data} />
        <CategoryDistribution data={data} />
        <PriorityBreakdown data={data} />
      </div>

      {/* 4. Ingestion Cards (Manual Form & CSV Import) */}
      <FeedbackCard onSuccess={handleSubmissionSuccess} onBulkSuccess={handleBulkSuccess} />

      {/* 5. Filterable TanStack Grid */}
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold tracking-tight">Customer Feedback Queue</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Filter, search, sort, and copy suggested AI email responses. Click rows to inspect deep details.
          </p>
        </div>
        <FeedbackTable data={data} />
      </div>
    </div>
  );
}
