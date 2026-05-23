import { createClient } from "@supabase/supabase-js";
import { Feedback } from "./types";
import { MOCK_FEEDBACK_DATA } from "@/utils/mockData";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

const isSupabaseConfigured = supabaseUrl !== "" && supabaseAnonKey !== "";

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Next.js hot reload safe global context for server-side mock database
const globalForDb = global as unknown as {
  serverMockDb: Feedback[];
};

if (!globalForDb.serverMockDb) {
  globalForDb.serverMockDb = [];
}

// Initializer function for server mock db
function initMockDb() {
  if (globalForDb.serverMockDb.length === 0) {
    globalForDb.serverMockDb = MOCK_FEEDBACK_DATA.map((item, index) => ({
      ...item,
      id: `mock-id-${index + 1}`,
      // Stagger created_at dates nicely into the past for charts
      created_at: new Date(Date.now() - index * 12 * 60 * 60 * 1000).toISOString(),
    }));
  }
}

export const dbService = {
  isMock: !isSupabaseConfigured,

  async getAll(): Promise<Feedback[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("feedback")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
      } catch (err) {
        console.error("Supabase error (falling back to mock):", err);
        // Resilient fallback if supabase is configured but table or connection fails
        initMockDb();
        return [...globalForDb.serverMockDb].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }
    } else {
      initMockDb();
      return [...globalForDb.serverMockDb].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
  },

  async getById(id: string): Promise<Feedback | null> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("feedback")
          .select("*")
          .eq("id", id)
          .single();
        if (error) {
          if (error.code === "PGRST116") return null; // Record not found
          throw error;
        }
        return data;
      } catch (err) {
        console.error(`Supabase fetch failed for id ${id} (falling back to mock):`, err);
        initMockDb();
        return globalForDb.serverMockDb.find((item) => item.id === id) || null;
      }
    } else {
      initMockDb();
      return globalForDb.serverMockDb.find((item) => item.id === id) || null;
    }
  },

  async insert(item: Omit<Feedback, "id" | "created_at">): Promise<Feedback> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("feedback")
          .insert([item])
          .select()
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        console.error("Supabase insert failed (falling back to mock):", err);
        initMockDb();
        const newItem: Feedback = {
          ...item,
          id: `mock-id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          created_at: new Date().toISOString(),
        };
        globalForDb.serverMockDb.push(newItem);
        return newItem;
      }
    } else {
      initMockDb();
      const newItem: Feedback = {
        ...item,
        id: `mock-id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString(),
      };
      globalForDb.serverMockDb.push(newItem);
      return newItem;
    }
  },

  async update(id: string, updates: Partial<Feedback>): Promise<Feedback | null> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("feedback")
          .update(updates)
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        console.error(`Supabase update failed for id ${id} (falling back to mock):`, err);
        initMockDb();
        const index = globalForDb.serverMockDb.findIndex((item) => item.id === id);
        if (index === -1) return null;
        globalForDb.serverMockDb[index] = {
          ...globalForDb.serverMockDb[index],
          ...updates,
        };
        return globalForDb.serverMockDb[index];
      }
    } else {
      initMockDb();
      const index = globalForDb.serverMockDb.findIndex((item) => item.id === id);
      if (index === -1) return null;
      globalForDb.serverMockDb[index] = {
        ...globalForDb.serverMockDb[index],
        ...updates,
      };
      return globalForDb.serverMockDb[index];
    }
  },

  async delete(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from("feedback").delete().eq("id", id);
        if (error) throw error;
        return true;
      } catch (err) {
        console.error(`Supabase delete failed for id ${id} (falling back to mock):`, err);
        initMockDb();
        const index = globalForDb.serverMockDb.findIndex((item) => item.id === id);
        if (index === -1) return false;
        globalForDb.serverMockDb.splice(index, 1);
        return true;
      }
    } else {
      initMockDb();
      const index = globalForDb.serverMockDb.findIndex((item) => item.id === id);
      if (index === -1) return false;
      globalForDb.serverMockDb.splice(index, 1);
      return true;
    }
  },

  async seed(data: Omit<Feedback, "id" | "created_at">[]): Promise<Feedback[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        // Clear existing mock-like items in live DB
        await supabase.from("feedback").delete().neq("id", "00000000-0000-0000-0000-000000000000");
        
        const { data: insertedData, error } = await supabase
          .from("feedback")
          .insert(data)
          .select();
        if (error) throw error;
        return insertedData || [];
      } catch (err) {
        console.error("Supabase seed failed (falling back to mock):", err);
        globalForDb.serverMockDb = data.map((item, index) => ({
          ...item,
          id: `mock-id-seeded-${index + 1}-${Math.random().toString(36).substr(2, 4)}`,
          created_at: new Date(Date.now() - index * 12 * 60 * 60 * 1000).toISOString(),
        }));
        return globalForDb.serverMockDb;
      }
    } else {
      globalForDb.serverMockDb = data.map((item, index) => ({
        ...item,
        id: `mock-id-seeded-${index + 1}-${Math.random().toString(36).substr(2, 4)}`,
        created_at: new Date(Date.now() - index * 12 * 60 * 60 * 1000).toISOString(),
      }));
      return globalForDb.serverMockDb;
    }
  }
};
