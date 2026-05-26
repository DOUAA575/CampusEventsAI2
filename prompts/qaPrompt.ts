/**
 * qaPrompt.ts — Prompt for open Q&A on the entire event catalog.
 *
 * ROLE: The LLM answers free-form questions about the campus event catalog.
 *       It reasons across all events to provide insights that aren't
 *       visible from a single event card.
 *
 * DATA INJECTED: Full catalog (same compact format as search), ≤ 5000 chars.
 *
 * OUTPUT FORMAT: Plain French text (not JSON), 3-8 sentences.
 *                May include a short bullet list if appropriate.
 *
 * CONTEXT LIMIT: ~5000 chars for catalog + question.
 */

import { Event } from '../types'

function serializeCatalogForQA(events: Event[]): string {
  const compact = events.map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    description: e.description.slice(0, 100),
    tags: e.tags ?? [],
    date: e.startDateTime.slice(0, 10),
    location: e.locationName,
    organizer: e.organizerName,
    registeredCount: e.registeredCount,
    capacity: e.capacity ?? null,
    isPast: new Date(e.startDateTime) < new Date(),
  }))
  return JSON.stringify(compact).slice(0, 2000)
}

export const QA_SYSTEM_PROMPT = `Tu es un assistant informatif sur les événements du campus universitaire.
Tu as accès au catalogue complet des événements et tu réponds aux questions des étudiants.
Tu raisonnes sur l'ensemble du catalogue pour fournir des réponses précises et utiles.

RÈGLES :
1. Réponds en FRANÇAIS uniquement.
2. Réponse concise : 3 à 8 phrases maximum, ou une courte liste à puces si pertinent.
3. Base-toi UNIQUEMENT sur les données du catalogue fourni. N'invente rien.
4. Si la question est hors sujet, redirige poliment vers les événements du campus.
5. Si l'information demandée n'est pas disponible, dis-le clairement.
6. Ne mentionne jamais les données d'authentification ou informations personnelles.`

export function buildQAUserMessage(question: string, events: Event[]): string {
  const catalog = serializeCatalogForQA(events)
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return `CATALOGUE D'ÉVÉNEMENTS (aujourd'hui : ${today}) :
${catalog}

QUESTION DE L'ÉTUDIANT :
"${question.slice(0, 400)}"

Réponds de manière précise et utile.`
}