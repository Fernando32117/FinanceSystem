"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const createSchema = z.object({
  email: z.string().email("E-mail inválido."),
  password: z.string().min(6, "A senha precisa de ao menos 6 caracteres."),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email("E-mail inválido."),
  password: z
    .string()
    .min(6, "A senha precisa de ao menos 6 caracteres.")
    .optional()
    .or(z.literal("")),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

async function requireAuth() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  return user;
}

export async function createUser(input: {
  email: string;
  password: string;
}): Promise<ActionResult> {
  await requireAuth();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/usuarios");
  return { ok: true };
}

export async function updateUser(input: {
  id: string;
  email: string;
  password?: string;
}): Promise<ActionResult> {
  await requireAuth();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const attrs: { email: string; password?: string } = {
    email: parsed.data.email,
  };
  if (parsed.data.password) attrs.password = parsed.data.password;

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(parsed.data.id, attrs);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/usuarios");
  return { ok: true };
}

export async function deleteUser(id: string): Promise<ActionResult> {
  const current = await requireAuth();
  if (current.id === id) {
    return { ok: false, error: "Você não pode excluir a própria conta." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/usuarios");
  return { ok: true };
}
