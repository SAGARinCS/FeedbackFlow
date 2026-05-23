"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ChevronLeft, 
  Sparkles, 
  Mail, 
  User, 
  Calendar, 
  Copy, 
  CheckCircle, 
  Trash2, 
  Save, 
  AlertTriangle,
  Send,
  Loader2
} from "lucide-react";
import { Feedback, FeedbackStatus } from "@/lib/types";

export default function FeedbackDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [item, setItem] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [savingReply, setSavingReply] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Custom edited reply text state
  const [editedReply, setEditedReply] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [statusSuccess, setStatusSuccess] = useState("");
  const [error, setError] = useState("");

  // Fetch feedback item details on mount
  useEffect(() => {
    if (!id) return;
    
    const fetchItemDetails = async () => {
      try {
        const response = await fetch(`/app/api/feedback/${id}`.replace("/app", "")); // SSR safe API url parsing
        if (!response.ok) {
          if (response.status === 404) throw new Error("Ticket not found.");
          throw new Error("Failed to load ticket details.");
        }
        const result = await response.json();
        setItem(result);
        setEditedReply(result.suggested_reply);
      } catch (err: any) {
        setError(err.message || "An error occurred fetching ticket details.");
      } finally {
        setLoading(false);
      }
    };
    
    fetchItemDetails();
  }, [id]);

  // Handle status update change
  const handleStatusChange = async (newStatus: FeedbackStatus) => {
    if (!item) return;
    setUpdatingStatus(true);
    setError("");
    setStatusSuccess("");

    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) throw new Error("Failed to update status.");
      
      const updated = await response.json();
      setItem(updated);
      setStatusSuccess(`Status successfully updated to ${newStatus}!`);
      setTimeout(() => setStatusSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update workflow status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle saving custom edited email replies
  const handleSaveReply = async () => {
    if (!item) return;
    setSavingReply(true);
    setError("");
    setSaveSuccess("");

    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suggested_reply: editedReply })
      });

      if (!response.ok) throw new Error("Failed to save edited reply.");
      
      const updated = await response.json();
      setItem(updated);
      setSaveSuccess("Custom response draft saved successfully!");
      setTimeout(() => setSaveSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to save edited response.");
    } finally {
      setSavingReply(false);
    }
  };

  // Copy reply to clipboard action
  const handleCopyReply = () => {
    navigator.clipboard.writeText(editedReply);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // Delete ticket action
  const handleDeleteTicket = async () => {
    if (!window.confirm("Are you sure you want to delete this feedback ticket? This action is permanent.")) return;
    
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Failed to delete ticket.");
      
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to delete ticket record.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
          <div className="space-y-6">
            <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !item) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <AlertTriangle className="w-16 h-16 text-red-500 mx-auto" />
        <h3 className="text-xl font-bold">Error Loading Ticket</h3>
        <p className="text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => router.push("/dashboard")}
          className="px-4 py-2 bg-primary text-white rounded-md text-sm font-semibold flex items-center gap-1.5 mx-auto"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
      </div>
    );
  }

  if (!item) return null;

  // Sentiment classes
  let sentimentBadgeColor = "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-400";
  let sentimentEmoji = "😐";
  let sentimentThemeColor = "bg-slate-500";
  
  if (item.sentiment === "positive") {
    sentimentBadgeColor = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400 dark:bg-emerald-500/5";
    sentimentEmoji = "😃";
    sentimentThemeColor = "bg-emerald-500";
  } else if (item.sentiment === "negative") {
    sentimentBadgeColor = "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400 dark:bg-rose-500/5";
    sentimentEmoji = "😡";
    sentimentThemeColor = "bg-rose-500";
  }

  // Priority classes
  let priorityBadgeColor = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
  if (item.priority === "high") {
    priorityBadgeColor = "bg-rose-500 text-white font-bold";
  } else if (item.priority === "medium") {
    priorityBadgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400";
  } else if (item.priority === "low") {
    priorityBadgeColor = "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400";
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/40">
        <button
          onClick={() => router.push("/dashboard")}
          className="px-3.5 py-1.5 bg-secondary text-secondary-foreground hover:bg-slate-200 dark:hover:bg-slate-800 border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all w-fit shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          {statusSuccess && (
            <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-md flex items-center gap-1 shadow-sm">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{statusSuccess}</span>
            </span>
          )}
          {deleting ? (
            <div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin mr-2" />
          ) : (
            <button
              onClick={handleDeleteTicket}
              className="p-1.5 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded transition-all"
              title="Delete this ticket"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Side: Ticket work desk */}
        <div className="space-y-6">
          {/* A. Customer details card */}
          <div className="glass-panel p-6 rounded-lg relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold text-lg border border-primary/20">
                  {item.customer_name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    {item.customer_name}
                  </h3>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Mail className="w-3.5 h-3.5" />
                    {item.email}
                  </span>
                </div>
              </div>

              {/* Status Selector dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground">Status:</span>
                <div className="relative">
                  <select
                    className="pl-3 pr-8 py-1.5 bg-background border border-border rounded-md text-xs font-bold outline-none cursor-pointer focus:border-primary transition-all appearance-none"
                    value={item.status}
                    onChange={(e) => handleStatusChange(e.target.value as FeedbackStatus)}
                    disabled={updatingStatus}
                  >
                    <option value="open">Open</option>
                    <option value="processing">Processing</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  {updatingStatus ? (
                    <Loader2 className="absolute right-2 top-2 w-3.5 h-3.5 animate-spin text-muted-foreground" />
                  ) : (
                    <div className="absolute right-2.5 top-2.5 w-3 h-3 text-muted-foreground pointer-events-none border-t border-r border-current rotate-135" />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Ingested: {new Date(item.created_at).toLocaleString()}
              </span>
            </div>
          </div>

          {/* B. Original Message */}
          <div className="glass-panel p-6 rounded-lg space-y-4">
            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border/40 pb-2">
              Original Ticket Message
            </h4>
            <div className="text-sm leading-relaxed text-foreground bg-muted/40 p-4 rounded-md border border-border/40 whitespace-pre-wrap font-medium">
              {item.message}
            </div>
          </div>
        </div>

        {/* Right Side: AI Co-Pilot analysis */}
        <div className="space-y-6">
          {/* A. AI Insights Cards */}
          <div className="glass-panel p-6 rounded-lg space-y-6">
            <div className="flex items-center gap-2 border-b border-border/40 pb-3">
              <Sparkles className="w-5 h-5 text-blue-500" />
              <h4 className="font-bold text-md">AI Triaging Analysis</h4>
            </div>

            {/* Grid metrics */}
            <div className="grid grid-cols-2 gap-4">
              {/* Sentiment Score Gauge */}
              <div className="bg-muted/40 border border-border/40 p-4 rounded-lg flex flex-col justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block">
                    Sentiment Score
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-2xl font-black">{Math.round(item.sentiment_score * 100)}%</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${sentimentBadgeColor}`}>
                      {sentimentEmoji} {item.sentiment}
                    </span>
                  </div>
                </div>
                {/* Horizontal scale */}
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 mt-4 overflow-hidden">
                  <div 
                    className={`${sentimentThemeColor} h-full rounded-full`}
                    style={{ width: `${item.sentiment_score * 100}%` }}
                  />
                </div>
              </div>

              {/* Priority score */}
              <div className="bg-muted/40 border border-border/40 p-4 rounded-lg flex flex-col justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block">
                    Assigned Urgency
                  </span>
                  <span className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider block mt-3 w-fit ${priorityBadgeColor}`}>
                    {item.priority}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground mt-4 block">
                  {item.priority === "high" ? "🚨 Needs immediate outreach" : "📅 Standard triage queue"}
                </span>
              </div>
            </div>

            {/* Category Tags */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block">
                Classified Categories
              </span>
              <div className="flex flex-wrap gap-2">
                {item.categories.map((cat) => {
                  let badgeStyle = "bg-slate-100 dark:bg-slate-800 text-muted-foreground border-slate-200 dark:border-slate-700";
                  if (cat === "Bug Report") badgeStyle = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
                  else if (cat === "Feature Request") badgeStyle = "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
                  else if (cat === "Complaint") badgeStyle = "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20";
                  else if (cat === "Praise") badgeStyle = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
                  else if (cat === "Question") badgeStyle = "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";

                  return (
                    <span key={cat} className={`text-xs px-2.5 py-1 rounded-md border font-semibold ${badgeStyle}`}>
                      {cat}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* AI Core Summary */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block">
                AI One-Sentence Summary
              </span>
              <div className="bg-blue-500/5 dark:bg-blue-950/20 border border-blue-500/20 text-blue-600 dark:text-blue-300 p-3 rounded-md text-xs font-semibold leading-relaxed italic">
                "{item.summary}"
              </div>
            </div>
          </div>

          {/* B. Suggested Email Response (Composer) */}
          <div className="glass-panel p-6 rounded-lg space-y-4">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <h4 className="font-bold text-md">Suggested AI Email Reply</h4>
              </div>
              
              {/* Copy reply button */}
              <button
                onClick={handleCopyReply}
                className={`px-3 py-1 border rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                  copySuccess 
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
                    : "bg-background border-border hover:bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {copySuccess ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copySuccess ? "Copied!" : "Copy Reply"}</span>
              </button>
            </div>

            {/* Editable reply text area composer */}
            <textarea
              className="w-full h-72 p-4 border border-border bg-background rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none leading-relaxed"
              value={editedReply}
              onChange={(e) => setEditedReply(e.target.value)}
              placeholder="Suggested AI reply draft will load here..."
              disabled={savingReply}
            />

            {/* Action panel */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex-1">
                {saveSuccess && (
                  <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-md flex items-center gap-1 shadow-sm w-fit animate-fade-in">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{saveSuccess}</span>
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {/* Save Draft Button (Resolves Selina Kyle complaint) */}
                <button
                  onClick={handleSaveReply}
                  disabled={savingReply || editedReply === item.suggested_reply}
                  className="px-3.5 py-2 bg-secondary text-secondary-foreground hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                  title="Save edited response draft back to database"
                >
                  {savingReply ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Draft</span>
                </button>

                {/* Simulated Send Email Trigger */}
                <button
                  onClick={() => {
                    alert(`Simulating Email sent to ${item.email} with reply content:\n\n${editedReply.slice(0, 150)}...`);
                    handleStatusChange("resolved");
                  }}
                  className="px-3.5 py-2 bg-primary hover:bg-blue-600 text-white border border-transparent rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm active:scale-98"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Response</span>
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
