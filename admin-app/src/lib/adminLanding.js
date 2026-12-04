import { supabase } from './supabase';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateLandingImageFile(file) {
  if (!file) return 'Please select an image file.';
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Unsupported image format. Please upload a PNG, JPG, or WEBP image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image file exceeds the 5 MB size limit.';
  }
  return null;
}

export async function uploadLandingImage(file, prefix = 'landing') {
  const validationError = validateLandingImageFile(file);
  if (validationError) throw new Error(validationError);

  const fileExt = file.name.split('.').pop()?.toLowerCase() || 'png';
  const cleanPrefix = String(prefix).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const filePath = `${cleanPrefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;

  let bucketName = 'product-images';
  const primary = await supabase.storage
    .from(bucketName)
    .upload(filePath, file, { cacheControl: '3600', upsert: true });

  if (primary.error) {
    bucketName = 'products';
    const fb = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, { cacheControl: '3600', upsert: true });
    if (fb.error) {
      throw new Error(
        'Image upload failed. Ensure a public "product-images" Storage bucket exists and you have admin permissions.'
      );
    }
  }

  const { data } = supabase.storage.from(bucketName).getPublicUrl(filePath);
  if (!data?.publicUrl) throw new Error('Failed to generate public URL for uploaded image.');
  return data.publicUrl;
}

// ---------------------------------------------------------------------------
// Hero Images
// ---------------------------------------------------------------------------
export async function getAdminHeroImages() {
  const { data, error } = await supabase
    .from('hero_images')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) return { data: [], error: error.message };
  return { data: data || [], error: null };
}

export async function createHeroImage(payload) {
  const { error } = await supabase.from('hero_images').insert({
    slot_key: payload.slot_key || null,
    title: payload.title.trim(),
    alt_text: (payload.alt_text || payload.title).trim(),
    image_url: payload.image_url.trim(),
    display_order: Number(payload.display_order || 0),
    is_active: payload.is_active !== false,
  });
  return { error: error ? error.message : null };
}

export async function updateHeroImage(id, payload) {
  const { error } = await supabase
    .from('hero_images')
    .update({
      title: payload.title.trim(),
      alt_text: (payload.alt_text || payload.title).trim(),
      image_url: payload.image_url.trim(),
      display_order: Number(payload.display_order || 0),
      is_active: payload.is_active !== false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function deleteHeroImage(id) {
  const { error } = await supabase.from('hero_images').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function reorderHeroImages(items) {
  for (const item of items) {
    const { error } = await supabase
      .from('hero_images')
      .update({ display_order: item.display_order, updated_at: new Date().toISOString() })
      .eq('id', item.id);
    if (error) return { error: error.message };
  }
  return { error: null };
}

// ---------------------------------------------------------------------------
// Independent Core Services
// ---------------------------------------------------------------------------
export async function getAdminCoreServices() {
  const { data, error } = await supabase
    .from('core_services')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) return { data: [], error: error.message };
  return { data: data || [], error: null };
}

export async function createCoreService(payload) {
  const slug =
    payload.slug?.trim() ||
    payload.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString(36);
  const { error } = await supabase.from('core_services').insert({
    slug,
    title: payload.title.trim(),
    description: (payload.description || '').trim(),
    image_url: payload.image_url.trim(),
    icon: payload.icon || 'Sparkles',
    display_order: Number(payload.display_order || 0),
    is_active: payload.is_active !== false,
  });
  return { error: error ? error.message : null };
}

export async function updateCoreService(id, payload) {
  const { error } = await supabase
    .from('core_services')
    .update({
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      image_url: payload.image_url.trim(),
      icon: payload.icon || 'Sparkles',
      display_order: Number(payload.display_order || 0),
      is_active: payload.is_active !== false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function deleteCoreService(id) {
  const { error } = await supabase.from('core_services').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function reorderCoreServices(items) {
  for (const item of items) {
    const { error } = await supabase
      .from('core_services')
      .update({ display_order: item.display_order, updated_at: new Date().toISOString() })
      .eq('id', item.id);
    if (error) return { error: error.message };
  }
  return { error: null };
}
