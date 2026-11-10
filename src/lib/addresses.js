import { supabase } from './supabase';

// ---------------------------------------------------------------------------
// addresses.js — Supabase addresses table CRUD
//
// All operations use the anon client (authenticated user's JWT).
// RLS policies scope all reads/writes to the owning user.
// Column mapping:
//   DB column           | UI field
//   full_name           | name
//   address_line_1      | street
//   address_line_2      | (not currently used in AddressFormModal)
//   postal_code         | pin
//   is_default          | isDefault
//   label               | label
//   phone               | phone
//   city / state /country
// ---------------------------------------------------------------------------

/**
 * Normalize a raw Supabase row to the shape expected by the UI.
 * @param {object} row
 * @returns {object}
 */
function normalizeAddress(row) {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label || 'Home',
    name: row.full_name,
    phone: row.phone,
    street: row.address_line_1 + (row.address_line_2 ? `, ${row.address_line_2}` : ''),
    address_line_1: row.address_line_1,
    address_line_2: row.address_line_2 || '',
    city: row.city,
    state: row.state,
    pin: row.postal_code,
    country: row.country || 'India',
    isDefault: row.is_default,
    createdAt: row.created_at,
  };
}

/**
 * Fetch all addresses for the authenticated user.
 * Default address sorts first.
 *
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
export async function getAddresses(userId) {
  if (!userId) return [];
  try {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('[addresses] getAddresses warning:', error.message || error);
      return [];
    }

    return (data || []).map(normalizeAddress);
  } catch (err) {
    console.warn('[addresses] getAddresses caught error:', err.message || err);
    return [];
  }
}

/**
 * Create a new address for the authenticated user.
 *
 * @param {string} userId
 * @param {object} addressData — UI address shape
 * @returns {Promise<object>} Normalized address
 */
export async function createAddress(userId, addressData) {
  // If marking as default, clear existing defaults first
  if (addressData.isDefault) {
    await supabase
      .from('addresses')
      .update({ is_default: false, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_default', true);
  }

  const { data, error } = await supabase
    .from('addresses')
    .insert({
      user_id: userId,
      label: addressData.label || 'Home',
      full_name: addressData.name,
      phone: addressData.phone,
      address_line_1: addressData.street,
      address_line_2: addressData.address_line_2 || '',
      city: addressData.city,
      state: addressData.state,
      postal_code: addressData.pin,
      country: addressData.country || 'India',
      is_default: Boolean(addressData.isDefault),
    })
    .select()
    .single();

  if (error) {
    console.error('[addresses] createAddress error:', error);
    throw error;
  }

  return normalizeAddress(data);
}

/**
 * Update an existing address.
 * RLS policy prevents updating another user's address.
 *
 * @param {string} addressId
 * @param {object} addressData — UI address shape
 * @returns {Promise<object>} Normalized address
 */
export async function updateAddress(addressId, addressData) {
  // If marking as default, we need userId to clear other defaults
  // Fetch current address first to get user_id
  if (addressData.isDefault) {
    const { data: current } = await supabase
      .from('addresses')
      .select('user_id')
      .eq('id', addressId)
      .single();

    if (current?.user_id) {
      await supabase
        .from('addresses')
        .update({ is_default: false, updated_at: new Date().toISOString() })
        .eq('user_id', current.user_id)
        .eq('is_default', true)
        .neq('id', addressId);
    }
  }

  const updatePayload = {
    updated_at: new Date().toISOString(),
  };

  if (addressData.label !== undefined) updatePayload.label = addressData.label;
  if (addressData.name !== undefined) updatePayload.full_name = addressData.name;
  if (addressData.phone !== undefined) updatePayload.phone = addressData.phone;
  if (addressData.street !== undefined) updatePayload.address_line_1 = addressData.street;
  if (addressData.address_line_2 !== undefined) updatePayload.address_line_2 = addressData.address_line_2;
  if (addressData.city !== undefined) updatePayload.city = addressData.city;
  if (addressData.state !== undefined) updatePayload.state = addressData.state;
  if (addressData.pin !== undefined) updatePayload.postal_code = addressData.pin;
  if (addressData.country !== undefined) updatePayload.country = addressData.country;
  if (addressData.isDefault !== undefined) updatePayload.is_default = addressData.isDefault;

  const { data, error } = await supabase
    .from('addresses')
    .update(updatePayload)
    .eq('id', addressId)
    .select()
    .single();

  if (error) {
    console.error('[addresses] updateAddress error:', error);
    throw error;
  }

  return normalizeAddress(data);
}

/**
 * Delete an address.
 * RLS policy prevents deleting another user's address.
 *
 * @param {string} addressId
 * @returns {Promise<void>}
 */
export async function deleteAddress(addressId) {
  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', addressId);

  if (error) {
    console.error('[addresses] deleteAddress error:', error);
    throw error;
  }
}
