import React from "react";
import { MessageSquare, Smile, Clock, CheckCircle } from "lucide-react";
import { Feedback } from "@/lib/types";

interface DashboardStatsProps {
  data: Feedback[];
}

export default function DashboardStats({ data }: DashboardStatsProps) {
  const totalFeedback = data.length;
  
  // Calculate Avg Sentiment Score
  const avgSentimentScore = totalFeedback > 0 
    ? data.reduce((acc, curr) => acc + curr.sentiment_score, 0) / totalFeedback 
    : 0.5;

  // Calculate Open Issues (status is either 'open' or 'processing')
  const openIssues = data.filter(item => item.status !== "resolved").length;

  // Calculate Resolution Rate
  const resolvedCount = data.filter(item => item.status === "resolved").length;
  const resolutionRate = totalFeedback > 0 
    ? Math.round((resolvedCount / totalFeedback) * 100) 
    : 0;

  // Determine Customer Mood Emoji and Label based on average score
  const getMoodConfig = (score: number) => {
    if (score >= 0.8) return { emoji: "😃", text: "Delighted", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" };
    if (score >= 0.6) return { emoji: "🙂", text: "Satisfied", color: "text-blue-500 bg-blue-500/10 border-blue-500/20" };
    if (score >= 0.4) return { emoji: "😐", text: "Neutral", color: "text-slate-500 bg-slate-500/10 border-slate-500/20" };
    if (score >= 0.25) return { emoji: "😟", text: "Unhappy", color: "text-amber-500 bg-amber-500/10 border-amber-500/20" };
    return { emoji: "😡", text: "Frustrated", color: "text-rose-500 bg-rose-500/10 border-rose-500/20" };
  };

  const mood = getMoodConfig(avgSentimentScore);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {/* 1. Total Feedback Card */}
      <div className="glass-panel p-6 rounded-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Feedback</p>
            <h3 className="text-3xl font-bold mt-2 tracking-tight">{totalFeedback}</h3>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-500 dark:text-blue-400 rounded-lg group-hover:bg-blue-500 group-hover:text-white transition-all duration-300">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Across all channels and bulk CSVs</span>
        </div>
        {/* Decorative subtle background gradient */}
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-blue-500/5 rounded-full filter blur-xl transition-all duration-300 group-hover:bg-blue-500/10" />
      </div>

      {/* 2. Average Sentiment Card */}
      <div className="glass-panel p-6 rounded-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Avg Sentiment</p>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-3xl font-bold tracking-tight">{Math.round(avgSentimentScore * 100)}%</h3>
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${mood.color} flex items-center gap-1`}>
                <span>{mood.emoji}</span> <span>{mood.text}</span>
              </span>
            </div>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 rounded-lg group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
            <Smile className="w-6 h-6" />
          </div>
        </div>
        {/* Mini progress bar of sentiment */}
        <div className="mt-5 w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div 
            className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-out" 
            style={{ width: `${avgSentimentScore * 100}%` }}
          />
        </div>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-emerald-500/5 rounded-full filter blur-xl transition-all duration-300 group-hover:bg-emerald-500/10" />
      </div>

      {/* 3. Open Issues Card */}
      <div className="glass-panel p-6 rounded-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Open Tickets</p>
            <h3 className="text-3xl font-bold mt-2 tracking-tight">{openIssues}</h3>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-500 dark:text-amber-400 rounded-lg group-hover:bg-amber-500 group-hover:text-white transition-all duration-300">
            <Clock className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          {totalFeedback > 0 ? (
            <span className="text-xs text-muted-foreground">
              {Math.round((openIssues / totalFeedback) * 100)}% of total workload backlog
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Inbox is currently empty</span>
          )}
        </div>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-amber-500/5 rounded-full filter blur-xl transition-all duration-300 group-hover:bg-amber-500/10" />
      </div>

      {/* 4. Resolution Rate Card */}
      <div className="glass-panel p-6 rounded-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Resolution Rate</p>
            <h3 className="text-3xl font-bold mt-2 tracking-tight">{resolutionRate}%</h3>
          </div>
          <div className="p-3 bg-purple-500/10 text-purple-500 dark:text-purple-400 rounded-lg group-hover:bg-purple-500 group-hover:text-white transition-all duration-300">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
        {/* Progress bar of resolution rate */}
        <div className="mt-5 w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div 
            className="bg-purple-500 h-full rounded-full transition-all duration-1000 ease-out" 
            style={{ width: `${resolutionRate}%` }}
          />
        </div>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-purple-500/5 rounded-full filter blur-xl transition-all duration-300 group-hover:bg-purple-500/10" />
      </div>
    </div>
  );
}
