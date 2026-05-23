"use client";

import React, { useState, useRef } from "react";
import { Upload, User, Mail, MessageSquare, AlertCircle, CheckCircle, Sparkles } from "lucide-react";
import { Feedback } from "@/lib/types";

interface FeedbackCardProps {
  onSuccess: (newFeedback: Feedback) => void;
  onBulkSuccess: (count: number) => void;
}

export default function FeedbackCard({ onSuccess, onBulkSuccess }: FeedbackCardProps) {
  // Manual form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // CSV drag & drop / progress state
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvProgress, setCsvProgress] = useState({ current: 0, total: 0 });
  const [csvError, setCsvError] = useState("");
  const [csvSuccess, setCsvSuccess] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle single manual submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill out all fields.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          email,
          message
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to submit feedback.");
      }

      setSuccess("Ticket ingested! AI successfully analyzed sentiment and drafted a reply.");
      setName("");
      setEmail("");
      setMessage("");
      onSuccess(result);

      // Clear success toast after 4s
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "An error occurred during submission.");
    } finally {
      setLoading(false);
    }
  };

  // Simple, robust client-side CSV parser
  const parseCSVText = (text: string) => {
    const lines = text.split(/\r?\n/);
    if (lines.length === 0) return [];
    
    // Split header and clean surrounding quotes
    const headers = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, "").toLowerCase());
    
    // Find index of required columns
    const nameIdx = headers.findIndex(h => h === "customer_name" || h === "name" || h === "customer");
    const emailIdx = headers.findIndex(h => h === "email" || h === "mail" || h === "address");
    const msgIdx = headers.findIndex(h => h === "message" || h === "feedback" || h === "text" || h === "ticket" || h === "description");

    if (nameIdx === -1 || emailIdx === -1 || msgIdx === -1) {
      throw new Error("CSV must include headers: name (or customer_name), email, and message (or feedback).");
    }

    const records: { customer_name: string; email: string; message: string }[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle quotes commas correctly (simple CSV split regex)
      const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
      const cleaned = matches.map(val => val.trim().replace(/^["']|["']$/g, "").replace(/""/g, '"'));
      
      const customer_name = cleaned[nameIdx];
      const email = cleaned[emailIdx];
      const message = cleaned[msgIdx];

      if (customer_name && email && message) {
        records.push({ customer_name, email, message });
      }
    }

    return records;
  };

  // Parse and upload CSV records sequentially to update live UI progress bar
  const handleCSVUpload = async (file: File) => {
    setCsvLoading(true);
    setCsvError("");
    setCsvSuccess("");
    
    try {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const text = e.target?.result as string;
          const records = parseCSVText(text);

          if (records.length === 0) {
            setCsvError("No valid rows found in the CSV file.");
            setCsvLoading(false);
            return;
          }

          setCsvProgress({ current: 0, total: records.length });
          let successCount = 0;

          // Sequentially post to feedback API to simulate processing and load DB
          for (let i = 0; i < records.length; i++) {
            setCsvProgress(prev => ({ ...prev, current: i + 1 }));
            
            try {
              const res = await fetch("/api/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(records[i])
              });
              
              if (res.ok) {
                successCount++;
              }
            } catch (err) {
              console.error(`Row ${i + 1} upload failed:`, err);
            }
          }

          setCsvSuccess(`Successfully ingested and analyzed ${successCount} tickets from CSV file!`);
          onBulkSuccess(successCount);
          
          if (fileInputRef.current) fileInputRef.current.value = "";
          setTimeout(() => setCsvSuccess(""), 5000);
        } catch (err: any) {
          setCsvError(err.message || "Failed parsing CSV data.");
        } finally {
          setCsvLoading(false);
        }
      };

      reader.readAsText(file);
    } catch (err: any) {
      setCsvError("File loading failed.");
      setCsvLoading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (csvLoading) return;
    
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
      handleCSVUpload(file);
    } else {
      setCsvError("Only standard .csv file uploads are supported.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      {/* 1. Single Ingestion Form */}
      <div className="glass-panel p-6 rounded-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-blue-500 animate-pulse" />
            <h4 className="font-semibold text-lg">Ingest Customer Feedback</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            Submit a single customer ticket. FeedbackFlow AI will automatically analyze sentiment, tags, and generate suggested email replies in real-time.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Customer Name */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                Customer Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="e.g. Clara Oswald"
                  className="w-full pl-9 pr-4 py-2 border border-border bg-background rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Customer Email */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                Customer Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  placeholder="clara.oswald@tardis.com"
                  className="w-full pl-9 pr-4 py-2 border border-border bg-background rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Message/Ticket Body */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                Feedback Message
              </label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                <textarea
                  placeholder="Type or paste customer review/support ticket message..."
                  rows={4}
                  className="w-full pl-9 pr-4 py-2 border border-border bg-background rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Status Messages */}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-md text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-md text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 bg-primary hover:bg-blue-600 active:scale-[0.99] text-white font-semibold rounded-md text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:bg-primary/50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI Analyzing & Drafting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Customer Feedback</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* 2. Bulk CSV Upload Box */}
      <div className="glass-panel p-6 rounded-lg flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Upload className="w-5 h-5 text-primary" />
            <h4 className="font-semibold text-lg">Bulk Upload CSV</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            Have a list of historical tickets? Drag & drop a CSV file to bulk import them. We'll run full AI analyzes on each record automatically.
          </p>

          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`border-2 border-dashed border-border rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
              csvLoading ? "bg-muted/30 border-muted-foreground/30 cursor-not-allowed" : "hover:border-primary hover:bg-primary/5"
            }`}
            onClick={() => !csvLoading && fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCSVUpload(file);
              }}
              disabled={csvLoading}
            />

            {csvLoading ? (
              <div className="flex flex-col items-center gap-4 w-full px-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <div className="text-center">
                  <span className="text-sm font-semibold text-foreground">Importing Tickets...</span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Analyzing row {csvProgress.current} of {csvProgress.total}
                  </p>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-2 max-w-[280px]">
                  <div 
                    className="bg-primary h-full rounded-full transition-all duration-300"
                    style={{ width: `${(csvProgress.current / csvProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-center flex flex-col items-center">
                <div className="p-4 bg-primary/10 rounded-full mb-3 text-primary">
                  <Upload className="w-8 h-8" />
                </div>
                <span className="text-sm font-semibold text-foreground block">
                  Drag & Drop a CSV File
                </span>
                <span className="text-xs text-muted-foreground block mt-1">
                  or click to select file from your system
                </span>
                <span className="text-[10px] text-muted-foreground/70 bg-muted px-2 py-1 rounded border border-border/80 mt-4 block">
                  Expected headers: name, email, message
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {csvError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-md text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{csvError}</span>
            </div>
          )}
          {csvSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-md text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{csvSuccess}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
