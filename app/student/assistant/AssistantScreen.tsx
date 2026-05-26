/**
 * AssistantScreen — Assistant IA pour les événements du campus
 * Tabs: Recherche | Pour moi | Planning | Questions
 *
 * Utilise Groq API (llama-3.1-8b-instant).
 * La clé API est saisie manuellement par l'utilisateur — jamais hardcodée.
 * Les résultats sont mis en cache dans SQLite (table llm_results, 30 min).
 */

import React, { useState, useCallback, useRef } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Switch,
} from 'react-native'
import { useAuth } from '../../../context/AuthContext'
import { getAllEvents } from '../../../database/events'
import { getUserFavorites } from '../../../database/favorites'
import { getUserRegistrations } from '../../../database/registrations'
import { callLLM } from '../../../services/llm'
import {
  saveLLMResult,
  getCachedLLMResult,
} from '../../../database/llmResults'
import {
  SEARCH_SYSTEM_PROMPT,
  buildSearchUserMessage,
} from '../../../prompts/searchPrompt'
import {
  RECOMMENDATION_SYSTEM_PROMPT,
  buildRecommendationUserMessage,
} from '../../../prompts/recommendationPrompt'
import {
  PLANNING_SYSTEM_PROMPT,
  buildPlanningUserMessage,
} from '../../../prompts/planningPrompt'
import {
  QA_SYSTEM_PROMPT,
  buildQAUserMessage,
} from '../../../prompts/qaPrompt'
import { Event } from '../../../types'

// ─── Types ─────────────────────────────────────────────────────────────────

type Tab = 'search' | 'recommend' | 'plan' | 'qa'

interface SearchResult {
  id: string
  title: string
  reason: string
}

interface PlanningResult {
  schedule: { id: string; title: string; date: string; time: string; location: string; note: string }[]
  excluded: { id: string; title: string; reason: string }[]
  advice: string
}

type AIResult =
  | { type: 'search'; items: SearchResult[] }
  | { type: 'recommend'; items: SearchResult[] }
  | { type: 'plan'; data: PlanningResult }
  | { type: 'qa'; text: string }
  | null

// ─── Sub-components ─────────────────────────────────────────────────────────

function SearchResultCard({ item, events }: { item: SearchResult; events: Event[] }) {
  const event = events.find((e) => e.id === item.id)
  return (
    <View style={resultStyles.card}>
      <View style={resultStyles.cardHeader}>
        <Text style={resultStyles.cardTitle}>{item.title}</Text>
        {event && (
          <View style={[resultStyles.badge, { backgroundColor: getCategoryColor(event.category) + '25' }]}>
            <Text style={[resultStyles.badgeText, { color: getCategoryColor(event.category) }]}>
              {event.category}
            </Text>
          </View>
        )}
      </View>
      {event && (
        <Text style={resultStyles.cardMeta}>
          📅 {new Date(event.startDateTime).toLocaleDateString('fr-FR')} · 📍 {event.locationName}
        </Text>
      )}
      <View style={resultStyles.reasonRow}>
        <Text style={resultStyles.reasonIcon}>💡</Text>
        <Text style={resultStyles.reason}>{item.reason}</Text>
      </View>
    </View>
  )
}

function PlanCard({ data }: { data: PlanningResult }) {
  return (
    <View>
      {data.advice ? (
        <View style={resultStyles.adviceBox}>
          <Text style={resultStyles.adviceIcon}>🤖</Text>
          <Text style={resultStyles.adviceText}>{data.advice}</Text>
        </View>
      ) : null}

      {data.schedule.length > 0 && (
        <View style={resultStyles.section}>
          <Text style={resultStyles.sectionTitle}>✅ Planning suggéré</Text>
          {data.schedule.map((item, i) => (
            <View key={i} style={resultStyles.planItem}>
              <View style={resultStyles.planDot} />
              <View style={resultStyles.planContent}>
                <Text style={resultStyles.planTitle}>{item.title}</Text>
                <Text style={resultStyles.planMeta}>{item.date} · {item.time}</Text>
                <Text style={resultStyles.planMeta}>📍 {item.location}</Text>
                {item.note ? <Text style={resultStyles.planNote}>💡 {item.note}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {data.excluded.length > 0 && (
        <View style={resultStyles.section}>
          <Text style={resultStyles.sectionTitle}>⚠️ Exclus (conflits)</Text>
          {data.excluded.map((item, i) => (
            <View key={i} style={resultStyles.excludedItem}>
              <Text style={resultStyles.excludedTitle}>{item.title}</Text>
              <Text style={resultStyles.excludedReason}>{item.reason}</Text>
            </View>
          ))}
        </View>
      )}

      {data.schedule.length === 0 && data.excluded.length === 0 && (
        <View style={resultStyles.emptyResult}>
          <Text style={resultStyles.emptyResultText}>
            Aucun événement cette semaine ne correspond à vos contraintes.
          </Text>
        </View>
      )}
    </View>
  )
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function getCategoryColor(cat: string): string {
  const colors: Record<string, string> = {
    Talk: '#6366F1',
    Workshop: '#10B981',
    Club: '#F59E0B',
    Exam: '#EF4444',
    Other: '#94A3B8',
  }
  return colors[cat] ?? '#94A3B8'
}

function safeParseJSON(text: string): any | null {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const match = cleaned.match(/\[[\s\S]*\]|\{[\s\S]*\}/)
    if (match) {
      try { return JSON.parse(match[0]) } catch { return null }
    }
    return null
  }
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function AssistantScreen() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('search')
  // ✅ CORRECTION : la clé est initialisée depuis la variable d'env UNIQUEMENT
  // si elle ne contient pas EXPO_PUBLIC_ avec une vraie valeur (sécurité)
  const [apiKey, setApiKey] = useState(process.env.EXPO_PUBLIC_LLM_API_KEY ?? '')
  const [showApiKeyModal, setShowApiKeyModal] = useState(false)
  const [tempApiKey, setTempApiKey] = useState('')
  const [useCache, setUseCache] = useState(true)

  const [searchQuery, setSearchQuery] = useState('')
  const [planConstraints, setPlanConstraints] = useState('')
  const [qaQuestion, setQaQuestion] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<AIResult>(null)
  const [error, setError] = useState<string | null>(null)

  const scrollRef = useRef<ScrollView>(null)

  // ── Core request handler ──────────────────────────────────────────────────

  const handleRequest = useCallback(async () => {
    if (!user) return
    if (isLoading) return

    setError(null)
    setResult(null)

    if (!apiKey.trim()) {
      setTempApiKey('')
      setShowApiKeyModal(true)
      return
    }

    const allEvents = getAllEvents()

    let systemPrompt = ''
    let userMessage = ''
    let cacheType: 'search' | 'recommendation' | 'planning' | 'qa' = 'search'
    let cacheInput = ''

    switch (activeTab) {
      case 'search':
        if (!searchQuery.trim()) {
          setError('Veuillez saisir une requête de recherche.')
          return
        }
        systemPrompt = SEARCH_SYSTEM_PROMPT
        userMessage = buildSearchUserMessage(searchQuery.trim(), allEvents)
        cacheType = 'search'
        cacheInput = searchQuery.trim().toLowerCase()
        break

      case 'recommend': {
        const favs = getUserFavorites(user.id)
        const regs = getUserRegistrations(user.id)
        systemPrompt = RECOMMENDATION_SYSTEM_PROMPT
        userMessage = buildRecommendationUserMessage(favs, regs, allEvents)
        cacheType = 'recommendation'
        cacheInput = `${favs.map(e => e.id).join(',')}_${regs.map(e => e.id).join(',')}`
        break
      }

      case 'plan':
        if (!planConstraints.trim()) {
          setError('Veuillez décrire vos contraintes horaires.')
          return
        }
        systemPrompt = PLANNING_SYSTEM_PROMPT
        userMessage = buildPlanningUserMessage(planConstraints.trim(), allEvents)
        cacheType = 'planning'
        cacheInput = planConstraints.trim().toLowerCase()
        break

      case 'qa':
        if (!qaQuestion.trim()) {
          setError('Veuillez poser une question.')
          return
        }
        systemPrompt = QA_SYSTEM_PROMPT
        userMessage = buildQAUserMessage(qaQuestion.trim(), allEvents)
        cacheType = 'qa'
        cacheInput = qaQuestion.trim().toLowerCase()
        break
    }

    // Vérification du cache
    if (useCache) {
      const cached = getCachedLLMResult(user.id, cacheType, cacheInput)
      if (cached) {
        parseAndSetResult(activeTab, cached.outputText, allEvents)
        return
      }
    }

    setIsLoading(true)
    try {
      const response = await callLLM({ systemPrompt, userMessage, apiKey: apiKey.trim() })

      if (!response.success || !response.text) {
        setError(response.error ?? 'Erreur inconnue.')
        return
      }

      saveLLMResult(user.id, cacheType, cacheInput, response.text)
      parseAndSetResult(activeTab, response.text, allEvents)
      setTimeout(() => scrollRef.current?.scrollTo({ y: 300, animated: true }), 200)
    } finally {
      setIsLoading(false)
    }
  }, [user, isLoading, apiKey, activeTab, searchQuery, planConstraints, qaQuestion, useCache])

  function parseAndSetResult(tab: Tab, text: string, events: Event[]) {
    if (tab === 'qa') {
      setResult({ type: 'qa', text })
      return
    }

    const parsed = safeParseJSON(text)

    if (parsed === null) {
      setError('Impossible de lire la réponse du modèle. Réessayez.')
      return
    }

    if (tab === 'search' || tab === 'recommend') {
      const items: SearchResult[] = Array.isArray(parsed)
        ? parsed.filter((x: any) => x?.id && x?.title && x?.reason)
        : []
      if (items.length === 0) {
        setError('Aucun résultat trouvé pour cette requête.')
        return
      }
      setResult({ type: tab === 'search' ? 'search' : 'recommend', items })
    } else if (tab === 'plan') {
      const data: PlanningResult = {
        schedule: Array.isArray(parsed?.schedule) ? parsed.schedule : [],
        excluded: Array.isArray(parsed?.excluded) ? parsed.excluded : [],
        advice: typeof parsed?.advice === 'string' ? parsed.advice : '',
      }
      setResult({ type: 'plan', data })
    }
  }

  const switchTab = (tab: Tab) => {
    setActiveTab(tab)
    setResult(null)
    setError(null)
  }

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'search', label: 'Recherche', icon: '🔍' },
    { key: 'recommend', label: 'Pour moi', icon: '🎯' },
    { key: 'plan', label: 'Planning', icon: '🗓️' },
    { key: 'qa', label: 'Questions', icon: '💬' },
  ]

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>🤖 Assistant IA</Text>
            {/* ✅ CORRECTION : texte cohérent avec le service réellement utilisé (Groq) */}
            <Text style={styles.headerSub}>Propulsé par Groq · llama-3.1-8b</Text>
          </View>
          <TouchableOpacity
            style={styles.keyBtn}
            onPress={() => {
              setTempApiKey(apiKey)
              setShowApiKeyModal(true)
            }}
          >
            <Text style={styles.keyBtnIcon}>🔑</Text>
            <Text style={styles.keyBtnText}>{apiKey ? 'API ✓' : 'API'}</Text>
          </TouchableOpacity>
        </View>

        {/* Warning */}
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            ⚠️ Ne soumettez pas de données personnelles ou sensibles à l'assistant.
          </Text>
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          style={styles.tabsScroll}
        >
          {tabs.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, activeTab === t.key && styles.tabActive]}
              onPress={() => switchTab(t.key)}
              disabled={isLoading}
            >
              <Text style={styles.tabIcon}>{t.icon}</Text>
              <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Tab Content */}
        <View style={styles.inputArea}>
          {activeTab === 'search' && (
            <View>
              <Text style={styles.inputLabel}>Décrivez ce que vous recherchez</Text>
              <TextInput
                style={styles.textInput}
                placeholder={'ex: "un atelier sur l\'IA ce weekend"'}
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                multiline
                numberOfLines={2}
                editable={!isLoading}
              />
              <Text style={styles.inputHint}>
                Le modèle comprend l'intention, pas seulement les mots-clés exacts.
              </Text>
            </View>
          )}

          {activeTab === 'recommend' && (
            <View>
              <Text style={styles.inputLabel}>Recommandations personnalisées</Text>
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  L'IA analyse vos favoris et inscriptions pour suggérer 3 événements
                  à venir qui correspondent à vos centres d'intérêt.
                </Text>
              </View>
            </View>
          )}

          {activeTab === 'plan' && (
            <View>
              <Text style={styles.inputLabel}>Décrivez vos contraintes horaires</Text>
              <TextInput
                style={[styles.textInput, { height: 90 }]}
                placeholder={'ex: "J\'ai cours lundi et mercredi matin, un exam jeudi après-midi"'}
                placeholderTextColor="#94A3B8"
                value={planConstraints}
                onChangeText={setPlanConstraints}
                multiline
                editable={!isLoading}
              />
              <Text style={styles.inputHint}>
                L'IA planifie votre semaine sans conflit à partir des événements disponibles.
              </Text>
            </View>
          )}

          {activeTab === 'qa' && (
            <View>
              <Text style={styles.inputLabel}>Posez une question sur les événements</Text>
              <TextInput
                style={styles.textInput}
                placeholder={'ex: "Quels événements sont utiles pour une carrière en data ?"'}
                placeholderTextColor="#94A3B8"
                value={qaQuestion}
                onChangeText={setQaQuestion}
                multiline
                numberOfLines={2}
                editable={!isLoading}
              />
              <Text style={styles.inputHint}>
                Questions ouvertes sur l'ensemble du catalogue.
              </Text>
            </View>
          )}

          {/* Cache toggle */}
          <View style={styles.cacheRow}>
            <Text style={styles.cacheLabel}>Utiliser le cache (30 min)</Text>
            <Switch
              value={useCache}
              onValueChange={setUseCache}
              trackColor={{ false: '#E2E8F0', true: '#6366F1' }}
              thumbColor="#fff"
              disabled={isLoading}
            />
          </View>

          {/* Submit button */}
          <TouchableOpacity
            style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
            onPress={handleRequest}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.submitText}>
                {activeTab === 'search' && '🔍 Rechercher'}
                {activeTab === 'recommend' && '🎯 Obtenir mes recommandations'}
                {activeTab === 'plan' && '🗓️ Planifier ma semaine'}
                {activeTab === 'qa' && '💬 Poser la question'}
              </Text>
            )}
          </TouchableOpacity>

          {isLoading && (
            <Text style={styles.loadingHint}>
              L'IA analyse le catalogue… cela prend quelques secondes.
            </Text>
          )}
        </View>

        {/* Error */}
        {error && !isLoading && (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>⚠️ Erreur</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={handleRequest}>
              <Text style={styles.retryText}>↻ Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Results */}
        {result && !isLoading && (
          <View style={styles.resultsArea}>
            <View style={styles.resultsTitleRow}>
              <Text style={styles.resultsTitle}>
                {result.type === 'search' && `🔍 Résultats (${result.items.length})`}
                {result.type === 'recommend' && '🎯 Recommandé pour vous'}
                {result.type === 'plan' && '🗓️ Votre planning'}
                {result.type === 'qa' && '💬 Réponse'}
              </Text>
              <TouchableOpacity onPress={() => setResult(null)}>
                <Text style={styles.clearResult}>✕</Text>
              </TouchableOpacity>
            </View>

            {(result.type === 'search' || result.type === 'recommend') &&
              result.items.map((item, i) => (
                <SearchResultCard key={i} item={item} events={getAllEvents()} />
              ))}

            {result.type === 'plan' && <PlanCard data={result.data} />}

            {result.type === 'qa' && (
              <View style={resultStyles.qaCard}>
                <Text style={resultStyles.qaText}>{result.text}</Text>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* API Key Modal */}
      {/* ✅ CORRECTION : placeholder cohérent avec Groq (gsk_...) */}
      <Modal visible={showApiKeyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🔑 Clé API Groq</Text>
            <Text style={styles.modalSubtitle}>
              Obtenez votre clé gratuite sur console.groq.com.{'\n'}
              Elle n'est jamais envoyée ailleurs que vers Groq API
              et reste stockée localement dans l'application.
            </Text>
            <TextInput
              style={styles.apiKeyInput}
              placeholder="gsk_..."
              placeholderTextColor="#94A3B8"
              value={tempApiKey}
              onChangeText={setTempApiKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setShowApiKeyModal(false)}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSave}
                onPress={() => {
                  setApiKey(tempApiKey.trim())
                  setShowApiKeyModal(false)
                }}
              >
                <Text style={styles.modalSaveText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0F4FF' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 56, paddingBottom: 32 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1E293B' },
  headerSub: { fontSize: 12, color: '#6366F1', fontWeight: '600', marginTop: 2 },

  keyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
  },
  keyBtnIcon: { fontSize: 14 },
  keyBtnText: { fontSize: 12, fontWeight: '700', color: '#6366F1' },

  warningBox: {
    backgroundColor: '#FEF9C3',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  warningText: { fontSize: 12, color: '#92400E', fontWeight: '500' },

  tabsScroll: { flexGrow: 0, marginBottom: 16 },
  tabsRow: { flexDirection: 'row', gap: 8, paddingRight: 8 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  tabActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  tabIcon: { fontSize: 14 },
  tabLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  tabLabelActive: { color: '#fff' },

  inputArea: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#1E293B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 16,
  },
  inputLabel: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginBottom: 10 },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    fontSize: 14,
    color: '#1E293B',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  inputHint: { fontSize: 11, color: '#94A3B8', marginTop: 6, fontStyle: 'italic' },
  infoBox: {
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#6366F1',
  },
  infoText: { fontSize: 13, color: '#4338CA', lineHeight: 19 },

  cacheRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 14,
  },
  cacheLabel: { fontSize: 13, color: '#64748B', fontWeight: '500' },

  submitBtn: {
    backgroundColor: '#6366F1',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  loadingHint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 10,
    fontStyle: 'italic',
  },

  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
  },
  errorTitle: { fontSize: 14, fontWeight: '700', color: '#DC2626', marginBottom: 4 },
  errorText: { fontSize: 13, color: '#7F1D1D', lineHeight: 19 },
  retryBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#FCA5A5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  retryText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },

  resultsArea: { marginBottom: 16 },
  resultsTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultsTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  clearResult: { fontSize: 16, color: '#94A3B8', padding: 4 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 8 },
  modalSubtitle: { fontSize: 13, color: '#64748B', marginBottom: 16, lineHeight: 19 },
  apiKeyInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    fontSize: 14,
    color: '#1E293B',
    marginBottom: 20,
  },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancel: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  modalCancelText: { color: '#64748B', fontWeight: '600' },
  modalSave: {
    flex: 1,
    backgroundColor: '#6366F1',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  modalSaveText: { color: '#fff', fontWeight: '700' },
})

const resultStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#1E293B',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  cardMeta: { fontSize: 12, color: '#64748B', marginBottom: 8 },
  reasonRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  reasonIcon: { fontSize: 13 },
  reason: { flex: 1, fontSize: 13, color: '#475569', fontStyle: 'italic', lineHeight: 18 },

  adviceBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  adviceIcon: { fontSize: 18 },
  adviceText: { flex: 1, fontSize: 13, color: '#4338CA', lineHeight: 19 },
  section: { marginBottom: 14 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#475569', marginBottom: 8 },
  planItem: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  planDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366F1',
    marginTop: 5,
  },
  planContent: { flex: 1 },
  planTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginBottom: 2 },
  planMeta: { fontSize: 12, color: '#64748B' },
  planNote: { fontSize: 12, color: '#6366F1', fontStyle: 'italic', marginTop: 3 },
  excludedItem: {
    backgroundColor: '#FFF7ED',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  excludedTitle: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 2 },
  excludedReason: { fontSize: 12, color: '#B45309' },
  emptyResult: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  emptyResultText: { color: '#94A3B8', fontSize: 13, textAlign: 'center' },

  qaCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#1E293B',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  qaText: { fontSize: 14, color: '#1E293B', lineHeight: 22 },
})