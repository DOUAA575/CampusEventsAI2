/**
 * llmResults.ts — Database helpers for the llm_results cache table.
 * Results are cached to avoid redundant API calls for identical inputs.
 */

import { getDatabase } from './init'
import { LLMResult } from '../types'
import uuid from 'react-native-uuid'

/**
 * Save an LLM result to the cache table.
 */
export function saveLLMResult(
  userId: string,
  type: LLMResult['type'],
  inputText: string,
  outputText: string,
  eventId?: string
): string {
  const id = String(uuid.v4())
  const db = getDatabase()
  db.runSync(
    `INSERT INTO llm_results (id, eventId, userId, type, inputText, outputText, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, eventId ?? null, userId, type, inputText, outputText, new Date().toISOString()]
  )
  return id
}

/**
 * Look up a cached result for the same user, type, and input.
 * Returns null if not found or if the cache is older than 30 minutes.
 */
export function getCachedLLMResult(
  userId: string,
  type: LLMResult['type'],
  inputText: string
): LLMResult | null {
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString()
  const db = getDatabase()
  const row = db.getFirstSync<any>(
    `SELECT * FROM llm_results
     WHERE userId = ? AND type = ? AND inputText = ? AND createdAt > ?
     ORDER BY createdAt DESC LIMIT 1`,
    [userId, type, inputText, thirtyMinutesAgo]
  )
  return row ?? null
}

/**
 * Retrieve the last N results for a user and type (for history display).
 */
export function getRecentLLMResults(
  userId: string,
  type: LLMResult['type'],
  limit = 5
): LLMResult[] {
  const db = getDatabase()
  return db.getAllSync<any>(
    `SELECT * FROM llm_results WHERE userId = ? AND type = ?
     ORDER BY createdAt DESC LIMIT ?`,
    [userId, type, limit]
  )
}

/**
 * Delete all cached results older than 24 hours (cleanup).
 */
export function pruneOldLLMResults(): void {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const db = getDatabase()
  db.runSync(`DELETE FROM llm_results WHERE createdAt < ?`, [oneDayAgo])
}