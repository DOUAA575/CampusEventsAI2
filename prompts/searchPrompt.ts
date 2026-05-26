/**
 * searchPrompt.ts — Prompt for semantic natural language search.
 *
 * ROLE: The LLM acts as a smart campus event finder that understands
 *       intent beyond exact keyword matching.
 *
 * DATA INJECTED: Full event catalog serialized as JSON (title, category,
 *                description, tags, date, location — no auth data).
 *
 * OUTPUT FORMAT: JSON array of objects: { id, title, reason }
 *                Max 5 results. reason is ≤ 25 words in French.
 *
 * CONTEXT LIMIT: Catalog is trimmed to ~4000 chars before injection.
 */

import { Event } from '../types'

/**
 * Serialize events to a compact JSON string for the prompt context.
 * Only include fields relevant to search — never auth data.
 * Truncated to ~4000 chars to stay within context limits.
 */
function serializeCatalog(events: Event[]): string {
  const compact = events.map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    description: e.description.slice(0, 120),
    tags: e.tags ?? [],
    date: e.startDateTime.slice(0, 10),
    location: e.locationName,
    spotsLeft: e.capacity != null ? Math.max(0, e.capacity - e.registeredCount) : null,
  }))
  return JSON.stringify(compact).slice(0, 2000)
}

export const SEARCH_SYSTEM_PROMPT = `Tu es un assistant de recherche d'événements universitaires.
Tu reçois un catalogue d'événements au format JSON et une requête en langage naturel.
Tu dois identifier les événements les plus pertinents selon l'intention de l'étudiant,
même si les mots exacts ne correspondent pas.

RÈGLES STRICTES :
1. Réponds UNIQUEMENT en JSON valide, sans texte avant ou après.
2. Format de sortie : [{"id":"...","title":"...","reason":"..."}]
3. Maximum 5 résultats, triés par pertinence décroissante.
4. Le champ "reason" explique en ≤ 25 mots FRANÇAIS pourquoi cet événement correspond.
5. Si aucun événement ne correspond, retourne [].
6. N'invente pas d'événements qui ne sont pas dans le catalogue.`

export function buildSearchUserMessage(query: string, events: Event[]): string {
  const catalog = serializeCatalog(events)
  return `CATALOGUE D'ÉVÉNEMENTS :
${catalog}

REQUÊTE DE L'ÉTUDIANT :
"${query}"

Identifie les événements pertinents et retourne le JSON.`
}