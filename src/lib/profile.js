import { supabase } from './supabase';

// ---------------------------------------------------------------------------
// profile.js — Supabase profiles table CRUD
//
// All operations are performed with the anon key.
// RLS policies ensure users can only read/insert/update their own profile.
// ---------------------------------------------------------------------------

/**
 * Get the profile for a user, creating it if it does not exist.
 *
 * Uses upsert to safely handle the race condition where two requests
 * might try to create the profile simultaneously (e.g., on first login).
 *
 * @param {import('@supabase/supabase-js').User} authUser
 * @returns {Promise<object>} The profile row
 */
export async function getOrCreateProfile(authUser) {
  if (!authUser?.id) return null;

  const fallback = {
    id: authUser.id,
    email: authUser.email || '',
    full_name:
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      '',
    avatar_url:
      authUser.user_metadata?.avatar_url ||
      authUser.user_metadata?.picture ||
      '',
    updated_at: new Date().toISOString(),
  };

  try {
    // Attempt upsert — safe idempotent operation
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authUser.id,
          email: authUser.email,
          full_name: fallback.full_name,
          updated_at: fallback.updated_at,
        },
        {
          onConflict: 'id',
          ignoreDuplicates: false, // always update updated_at on login
        }
      )
      .select()
      .maybeSingle();

    if (error) {
      console.warn('[profile] getOrCreateProfile warning (using auth fallback):', error.message || error);
      return fallback;
    }

    return data || fallback;
  } catch (err) {
    console.warn('[profile] getOrCreateProfile caught error (using auth fallback):', err.message || err);
    return fallback;
  }
}

/**
 * Update mutable profile fields for the authenticated user.
 *
 * @param {string} userId — auth.users UUID
 * @param {{ full_name?: string, phone?: string, email?: string }} data
 * @returns {Promise<object>} Updated profile row
 */
export async function updateProfileData(userId, data) {
  const updatePayload = {
    updated_at: new Date().toISOString(),
  };

  if (data.full_name !== undefined) updatePayload.full_name = data.full_name;
  if (data.name !== undefined) updatePayload.full_name = data.name; // alias
  if (data.phone !== undefined) updatePayload.phone = data.phone;
  if (data.email !== undefined) updatePayload.email = data.email;

  const { data: updated, error } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('[profile] updateProfileData error:', error);
    throw error;
  }

  return updated;
}
