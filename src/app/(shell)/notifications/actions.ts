"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ readonly ok: boolean; readonly error: string | null }> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sign in required." };
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", user.id)
    .is("read_at", null);

  if (error) {
    return { ok: false, error: error.message || "Unable to mark notification as read." };
  }

  revalidatePath("/notifications");
  revalidatePath("/");
  return { ok: true, error: null };
}

export async function markAllNotificationsReadAction(): Promise<{
  readonly ok: boolean;
  readonly error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sign in required." };
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null);

  if (error) {
    return { ok: false, error: error.message || "Unable to mark notifications as read." };
  }

  revalidatePath("/notifications");
  revalidatePath("/");
  return { ok: true, error: null };
}
