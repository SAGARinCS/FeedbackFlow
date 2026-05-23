import { NextResponse } from "next/server";
import { dbService } from "@/lib/supabase";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(
  request: Request,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    const item = await dbService.getById(id);
    
    if (!item) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error(`GET feedback by ID error:`, error);
    return NextResponse.json(
      { error: "Failed to fetch feedback details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existingItem = await dbService.getById(id);
    if (!existingItem) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    // Perform database update via dbService
    const updatedItem = await dbService.update(id, body);

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error(`PATCH feedback update error:`, error);
    return NextResponse.json(
      { error: "Failed to update feedback details." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    
    const existingItem = await dbService.getById(id);
    if (!existingItem) {
      return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
    }

    const deleted = await dbService.delete(id);
    return NextResponse.json({ success: deleted });
  } catch (error) {
    console.error(`DELETE feedback error:`, error);
    return NextResponse.json(
      { error: "Failed to delete feedback record." },
      { status: 500 }
    );
  }
}
