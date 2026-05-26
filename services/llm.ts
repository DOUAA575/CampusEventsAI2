const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'

// Modèle recommandé (stable + gratuit)
const MODEL = 'llama-3.1-8b-instant'

// ✅ CORRECTION : timeout de 20 secondes pour éviter les requêtes bloquées indéfiniment
const REQUEST_TIMEOUT_MS = 20_000

export interface LLMRequest {
  systemPrompt: string
  userMessage: string
  apiKey: string
}

export interface LLMResponse {
  success: boolean
  text?: string
  error?: string
}

export async function callLLM(request: LLMRequest): Promise<LLMResponse> {
  const { systemPrompt, userMessage, apiKey } = request

  if (!apiKey || apiKey.trim() === '') {
    return {
      success: false,
      error: 'Clé API manquante. Saisissez votre clé Groq via le bouton 🔑.',
    }
  }

  // ✅ CORRECTION : AbortController pour timeout réseau
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    })

    clearTimeout(timeoutId)

    const data = await response.json()

    // ✅ CORRECTION : suppression du console.log('GROQ RESPONSE =', data) qui loggait
    // l'intégralité de la réponse API en production

    if (!response.ok) {
      return {
        success: false,
        error: data?.error?.message || `Erreur HTTP ${response.status}`,
      }
    }

    const text = data?.choices?.[0]?.message?.content

    if (!text) {
      return {
        success: false,
        error: 'Réponse vide du modèle.',
      }
    }

    return { success: true, text }
  } catch (err: any) {
    clearTimeout(timeoutId)

    // ✅ Message d'erreur spécifique si timeout
    if (err?.name === 'AbortError') {
      return {
        success: false,
        error: 'Délai d\'attente dépassé. Vérifiez votre connexion et réessayez.',
      }
    }

    return {
      success: false,
      error: err?.message || 'Erreur réseau.',
    }
  }
}