'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { capabilities, subCapabilities, capabilityAssets } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// ── Capability edit ─────────────────────────────────────────────────────────────

export interface CapabilityUpdateData {
  description:         string
  maturity:            'core' | 'incubating'
  domainApplicability: 'healthcare' | 'life_sciences'
}

export async function updateCapability(id: string, data: CapabilityUpdateData): Promise<{ error?: string }> {
  try {
    await db.update(capabilities)
      .set({
        description:         data.description,
        maturity:            data.maturity,
        domainApplicability: data.domainApplicability,
        updatedAt:           new Date().toISOString(),
      })
      .where(eq(capabilities.id, id))
      

    revalidatePath('/capabilities')
    // Slug-based revalidation handled by the caller via redirect
  } catch (err) {
    console.error('[updateCapability]', err)
    return { error: 'Failed to save capability. Please try again.' }
  }

  return {}
}

// ── Sub-capability management ────────────────────────────────────────────────────

export async function addSubCapability(capabilityId: string, data: {
  name:        string
  description: string
  sortOrder:   number
  domain:      'healthcare' | 'life_sciences'
  maturity:    'core' | 'incubating'
}): Promise<{ error?: string }> {
  try {
    const slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    await db.insert(subCapabilities)
      .values({
        id:           crypto.randomUUID(),
        capabilityId,
        name:         data.name,
        slug:         `${slug}-${Date.now()}`,  // timestamp suffix avoids unique collisions
        description:  data.description,
        sortOrder:    data.sortOrder,
        domain:       data.domain,
        maturity:     data.maturity,
      })
      

    revalidatePath('/capabilities')
  } catch (err) {
    console.error('[addSubCapability]', err)
    return { error: 'Failed to add sub-capability. Please try again.' }
  }

  return {}
}

export async function updateSubCapability(id: string, data: {
  name:        string
  description: string
  domain:      'healthcare' | 'life_sciences'
  maturity:    'core' | 'incubating'
}): Promise<{ error?: string }> {
  try {
    await db.update(subCapabilities)
      .set({ name: data.name, description: data.description, domain: data.domain, maturity: data.maturity })
      .where(eq(subCapabilities.id, id))
      

    revalidatePath('/capabilities')
  } catch (err) {
    console.error('[updateSubCapability]', err)
    return { error: 'Failed to update sub-capability. Please try again.' }
  }

  return {}
}

// ── Asset management ─────────────────────────────────────────────────────────────

export interface CapabilityAssetData {
  name:            string
  type:            string
  description:     string
  filePath:        string
  subCapabilityId: string | null
  uploadedById:    string | null
}

export async function addCapabilityAsset(capabilityId: string, data: CapabilityAssetData): Promise<{ error?: string }> {
  try {
    await db.insert(capabilityAssets)
      .values({
        id:              crypto.randomUUID(),
        capabilityId,
        subCapabilityId: data.subCapabilityId || null,
        name:            data.name,
        type:            data.type,
        description:     data.description,
        filePath:        data.filePath,
        uploadedById:    data.uploadedById || null,
        createdAt:       new Date().toISOString(),
        updatedAt:       new Date().toISOString(),
      })
      

    revalidatePath('/capabilities')
  } catch (err) {
    console.error('[addCapabilityAsset]', err)
    return { error: 'Failed to add asset. Please try again.' }
  }

  return {}
}

export async function removeCapabilityAsset(id: string): Promise<{ error?: string }> {
  try {
    await db.delete(capabilityAssets).where(eq(capabilityAssets.id, id))
    revalidatePath('/capabilities')
  } catch (err) {
    console.error('[removeCapabilityAsset]', err)
    return { error: 'Failed to remove asset. Please try again.' }
  }

  return {}
}
