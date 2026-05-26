/**
 * recommendationPrompt.ts — Prompt for personalized event recommendations.
 *
 * ROLE: The LLM analyzes a student's history (favorites + registrations)
 *       to identify patterns and suggest relevant upcoming events.
 *
 * DATA INJECTED:
 *   - Student's favorites: { title, category, tags }[]
 *   - Student's registrations: { title, category, tags }[]
 *   - Upcoming events: compact catalog (same format as search)
 *
 * OUTPUT FORMAT: JSON array of 3 objects: { id, title, reason }
 *                reason is ≤ 30 words in French explaining the match.
 *
 * CONTEXT LIMIT: ~4000 chars for history + ~2000 chars for upcoming events.
 */

import { Event } from '../types'

function serializeHistory(events: Event[]): string {
  return JSON.stringify(
    events.map((e) => ({
      title: e.title,
      category: e.category,
      tags: e.tags ?? [],
    }))
  ).slice(0, 2000)
}

function serializeUpcoming(events: Event[]): string {
  const upcoming = events.filter((e) => new Date(e.startDateTime) >= new Date())
  const compact = upcoming.map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    description: e.description.slice(0, 80),
    tags: e.tags ?? [],
    date: e.startDateTime.slice(0, 10),
  }))
  return JSON.stringify(compact).slice(0, 2000)
}

export const RECOMMENDATION_SYSTEM_PROMPT = `Tu es un conseiller d'événements universitaires personnalisé.
Tu analyses l'historique des favoris et inscriptions d'un étudiant pour comprendre ses centres d'intérêt,
puis tu suggères 3 événements à venir qu'il n'a pas encore vus.

RÈGLES STRICTES :
1. Réponds UNIQUEMENT en JSON valide, sans texte avant ou après.
2. Format : [{"id":"...","title":"...","reason":"..."}]
3. Exactement 3 suggestions, triées par pertinence décroissante.
4. "reason" : ≤ 30 mots FRANÇAIS expliquant le lien avec l'historique.
5. Ne suggère jamais un événement déjà dans les favoris ou inscriptions.
6. Si moins de 3 événements disponibles, retourne ce qui est possible.`

export function buildRecommendationUserMessage(
  favorites: Event[],
  registrations: Event[],
  allEvents: Event[]
): string {
  const favHistory = serializeHistory(favorites)
  const regHistory = serializeHistory(registrations)
  const upcoming = serializeUpcoming(allEvents)

  // Exclude already-favorited/registered IDs
  const excludedIds = new Set([...favorites.map((e) => e.id), ...registrations.map((e) => e.id)])
  const upcomingFiltered = allEvents
    .filter((e) => !excludedIds.has(e.id) && new Date(e.startDateTime) >= new Date())
    .slice(0, 20)

  return `FAVORIS DE L'ÉTUDIANT :
${favHistory}

INSCRIPTIONS DE L'ÉTUDIANT :
${regHistory}

ÉVÉNEMENTS À VENIR DISPONIBLES :
${serializeUpcoming(upcomingFiltered)}

Analyse les préférences et suggère 3 événements pertinents. Retourne le JSON.`
}