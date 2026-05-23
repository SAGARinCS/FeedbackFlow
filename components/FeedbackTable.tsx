"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  ColumnDef,
  flexRender,
  SortingState
} from "@tanstack/react-table";
import {
  Search,
  ChevronDown,
  ArrowUpDown,
  Download,
  Copy,
  CheckCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter
} from "lucide-react";
import { Feedback, Sentiment, Priority, FeedbackStatus } from "@/lib/types";

interface FeedbackTableProps {
  data: Feedback[];
  onDeleteFeedback?: (id: string) => void;
}

export default function FeedbackTable({ data }: FeedbackTableProps) {
  const router = useRouter();

  // Active filters and table states
  const [globalSearch, setGlobalSearch] = useState("");
  const [filterSentiment, setFilterSentiment] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);

  // Copy reply action helper
  const handleCopyReply = (e: React.MouseEvent, id: string, text: string) => {
    e.stopPropagation(); // Prevent row click navigation
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter logic applied before TanStack Table gets the data
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // 1. Text Search Filter (name, email, message, summary)
      const searchLower = globalSearch.toLowerCase();
      const matchesSearch = 
        item.customer_name.toLowerCase().includes(searchLower) ||
        item.email.toLowerCase().includes(searchLower) ||
        item.message.toLowerCase().includes(searchLower) ||
        item.summary.toLowerCase().includes(searchLower);

      // 2. Dropdown Filters
      const matchesSentiment = filterSentiment === "all" || item.sentiment === filterSentiment;
      const matchesPriority = filterPriority === "all" || item.priority === filterPriority;
      const matchesStatus = filterStatus === "all" || item.status === filterStatus;
      
      const matchesCategory = 
        filterCategory === "all" || 
        (item.categories && item.categories.includes(filterCategory));

      return matchesSearch && matchesSentiment && matchesPriority && matchesCategory && matchesStatus;
    });
  }, [data, globalSearch, filterSentiment, filterPriority, filterCategory, filterStatus]);

  // Export filtered rows to CSV utility
  const handleExportCSV = () => {
    if (filteredData.length === 0) return;

    // CSV Headers
    const headers = [
      "ID",
      "Date",
      "Customer Name",
      "Email",
      "Message",
      "Sentiment",
      "Sentiment Score",
      "Categories",
      "Priority",
      "Summary",
      "Suggested Reply",
      "Status"
    ];

    // Map records to rows
    const rows = filteredData.map((item) => [
      item.id,
      new Date(item.created_at).toLocaleDateString(),
      `"${item.customer_name.replace(/"/g, '""')}"`,
      item.email,
      `"${item.message.replace(/"/g, '""')}"`,
      item.sentiment,
      item.sentiment_score,
      `"${item.categories.join(", ")}"`,
      item.priority,
      `"${item.summary.replace(/"/g, '""')}"`,
      `"${item.suggested_reply.replace(/"/g, '""')}"`,
      item.status
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `feedbackflow-export-${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Define TanStack Table Columns
  const columns = useMemo<ColumnDef<Feedback>[]>(
    () => [
      {
        accessorKey: "customer_name",
        header: ({ column }) => (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="flex items-center gap-1 font-semibold hover:text-foreground"
          >
            <span>Customer</span>
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        ),
        cell: ({ row }) => {
          const name = row.getValue("customer_name") as string;
          const email = row.original.email;
          return (
            <div className="flex flex-col">
              <span className="font-semibold text-foreground">{name}</span>
              <span className="text-xs text-muted-foreground">{email}</span>
            </div>
          );
        }
      },
      {
        accessorKey: "message",
        header: "Feedback Message",
        cell: ({ row }) => {
          const message = row.getValue("message") as string;
          const summary = row.original.summary;
          return (
            <div className="max-w-[280px] lg:max-w-[380px] flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-primary truncate" title={summary}>
                {summary}
              </span>
              <span className="text-xs text-muted-foreground line-clamp-2" title={message}>
                {message}
              </span>
            </div>
          );
        }
      },
      {
        accessorKey: "sentiment",
        header: "Sentiment",
        cell: ({ row }) => {
          const sentiment = row.getValue("sentiment") as Sentiment;
          const score = row.original.sentiment_score;
          
          let color = "bg-slate-500/10 text-slate-500 border-slate-500/20 dark:text-slate-400";
          let emoji = "😐";
          if (sentiment === "positive") {
            color = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400 dark:bg-emerald-500/5";
            emoji = "😃";
          } else if (sentiment === "negative") {
            color = "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400 dark:bg-rose-500/5";
            emoji = "😡";
          }

          return (
            <div className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${color}`}>
                {emoji} {sentiment}
              </span>
              <span className="text-[10px] text-muted-foreground">({Math.round(score * 100)}%)</span>
            </div>
          );
        }
      },
      {
        accessorKey: "categories",
        header: "Categories",
        cell: ({ row }) => {
          const categories = row.getValue("categories") as string[];
          return (
            <div className="flex flex-wrap gap-1 max-w-[150px]">
              {categories.map((cat) => {
                let badgeStyle = "bg-slate-100 dark:bg-slate-800 text-muted-foreground";
                if (cat === "Bug Report") badgeStyle = "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400";
                else if (cat === "Feature Request") badgeStyle = "bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400";
                else if (cat === "Complaint") badgeStyle = "bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400";
                else if (cat === "Praise") badgeStyle = "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400";
                else if (cat === "Question") badgeStyle = "bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400";

                return (
                  <span key={cat} className={`text-[10px] px-1.5 py-0.5 rounded font-semibold tracking-wide ${badgeStyle}`}>
                    {cat}
                  </span>
                );
              })}
            </div>
          );
        }
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => {
          const priority = row.getValue("priority") as Priority;
          
          let color = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
          if (priority === "high") {
            color = "bg-rose-500 text-white dark:bg-rose-600 font-bold shadow-sm relative";
          } else if (priority === "medium") {
            color = "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 font-semibold";
          } else if (priority === "low") {
            color = "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400";
          }

          return (
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded font-medium ${color}`}>
                {priority === "high" && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                  </span>
                )}
                {priority}
              </span>
            </div>
          );
        }
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = row.getValue("status") as FeedbackStatus;
          
          let color = "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
          if (status === "resolved") {
            color = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400 dark:bg-emerald-500/5";
          } else if (status === "processing") {
            color = "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400 dark:bg-blue-500/5";
          }

          return (
            <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${color}`}>
              {status}
            </span>
          );
        }
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const item = row.original;
          const isCopied = copiedId === item.id;
          return (
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => handleCopyReply(e, item.id, item.suggested_reply)}
                className={`p-1.5 rounded border transition-all ${
                  isCopied 
                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
                    : "bg-background border-border hover:bg-secondary text-muted-foreground hover:text-foreground"
                }`}
                title="Copy suggested AI reply"
              >
                {isCopied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => router.push(`/feedback/${item.id}`)}
                className="p-1.5 bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-white rounded transition-all"
                title="View full AI analysis"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        }
      }
    ],
    [copiedId, router]
  );

  // Initialize TanStack React Table
  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 8
      }
    }
  });

  return (
    <div className="glass-panel rounded-lg overflow-hidden flex flex-col mb-8">
      {/* Table Filters & Toolbar */}
      <div className="p-5 border-b border-border/80 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-card/50">
        <div className="flex flex-col md:flex-row md:items-center gap-3 flex-1">
          {/* Text Search Input */}
          <div className="relative flex-1 md:max-w-xs">
            <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search name, email, text..."
              className="w-full pl-9 pr-4 py-2 border border-border bg-background rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
          </div>

          {/* Filters Selector Panel */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Sentiment Filter */}
            <div className="flex items-center bg-background border border-border rounded-md px-2 py-1.5">
              <span className="text-muted-foreground mr-1.5 flex items-center gap-1 font-medium">
                Sentiment:
              </span>
              <select
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
                value={filterSentiment}
                onChange={(e) => setFilterSentiment(e.target.value)}
              >
                <option value="all">All</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
            </div>

            {/* Priority Filter */}
            <div className="flex items-center bg-background border border-border rounded-md px-2 py-1.5">
              <span className="text-muted-foreground mr-1.5 flex items-center gap-1 font-medium">
                Priority:
              </span>
              <select
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
              >
                <option value="all">All</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Category Filter */}
            <div className="flex items-center bg-background border border-border rounded-md px-2 py-1.5">
              <span className="text-muted-foreground mr-1.5 flex items-center gap-1 font-medium">
                Category:
              </span>
              <select
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="all">All</option>
                <option value="Bug Report">Bug Report</option>
                <option value="Feature Request">Feature Request</option>
                <option value="Complaint">Complaint</option>
                <option value="Praise">Praise</option>
                <option value="Question">Question</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center bg-background border border-border rounded-md px-2 py-1.5">
              <span className="text-muted-foreground mr-1.5 flex items-center gap-1 font-medium">
                Status:
              </span>
              <select
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All</option>
                <option value="open">Open</option>
                <option value="processing">Processing</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk Export Action Button */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-semibold bg-muted px-2.5 py-1.5 rounded border border-border/80">
            {filteredData.length} records found
          </span>
          <button
            onClick={handleExportCSV}
            disabled={filteredData.length === 0}
            className="px-3 py-1.5 bg-secondary text-secondary-foreground hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Main Table grid */}
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr 
                key={headerGroup.id} 
                className="bg-muted/40 border-b border-border/60 text-xs font-semibold text-muted-foreground uppercase tracking-wider"
              >
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="p-4 py-3.5 font-semibold text-[11px]">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center p-12 text-sm text-muted-foreground">
                  No customer feedback matched your search criteria and filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => router.push(`/feedback/${row.original.id}`)}
                  className="border-b border-border/40 hover:bg-secondary/40 transition-colors cursor-pointer text-sm"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="p-4 py-3 text-foreground font-medium">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Table Pagination Controller */}
      {table.getPageCount() > 1 && (
        <div className="p-4 border-t border-border/80 flex items-center justify-between gap-4 text-xs bg-card/30">
          <span className="text-muted-foreground">
            Page <span className="font-semibold text-foreground">{table.getState().pagination.pageIndex + 1}</span> of{" "}
            <span className="font-semibold text-foreground">{table.getPageCount()}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1.5 bg-background hover:bg-secondary border border-border disabled:opacity-40 disabled:cursor-not-allowed rounded transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1.5 bg-background hover:bg-secondary border border-border disabled:opacity-40 disabled:cursor-not-allowed rounded transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
