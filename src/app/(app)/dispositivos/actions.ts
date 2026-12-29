"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/server/auth/session-cookie";
import { deleteSession } from "@/server/auth/sessions";
import { getDb } from "@/server/db/client";

const idSchema = z.string().regex(/^[0-9a-f]{64}$/);

export async function closeDevice(formData: FormData) {
  const { userId } = await requireSession();
  const tokenHash = idSchema.parse(formData.get("id"));
  await deleteSession(getDb(), { tokenHash, userId });
  revalidatePath("/dispositivos");
}
