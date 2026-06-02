import { supabase } from "../lib/supabaseClient"

export async function getAllSessions() {
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return data
}

export async function createSession(title, mode, model) {
  const { data, error } = await supabase
    .from("sessions")
    .insert({ title, mode, model, messages: [] })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateSession(id, messages, title) {
  const updates = { messages }
  if (title !== undefined) updates.title = title

  const { data, error } = await supabase
    .from("sessions")
    .update(updates)
    .eq("id", id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteSession(id) {
  const { error } = await supabase
    .from("sessions")
    .delete()
    .eq("id", id)

  if (error) throw new Error(error.message)
}

export async function getSessionById(id) {
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", id)
    .single()

  if (error) throw new Error(error.message)
  return data
}
