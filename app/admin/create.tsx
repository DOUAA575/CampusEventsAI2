import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Keyboard,
  TouchableWithoutFeedback,
  StatusBar,
} from 'react-native'

import { useNavigation, useRoute } from '@react-navigation/native'
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker'

import uuid from 'react-native-uuid'

import {
  insertEvent,
  updateEvent,
  getEventById,
} from '../../database/events'

import { Event, EventCategory } from '../../types'

const CATEGORIES: EventCategory[] = [
  'Talk',
  'Workshop',
  'Club',
  'Exam',
  'Other',
]

const CATEGORY_COLORS: Record<EventCategory, string> = {
  Talk: '#6366F1',
  Workshop: '#10B981',
  Club: '#F59E0B',
  Exam: '#EF4444',
  Other: '#94A3B8',
}

const CATEGORY_ICONS: Record<EventCategory, string> = {
  Talk: '🎤',
  Workshop: '🛠️',
  Club: '🏅',
  Exam: '📝',
  Other: '✨',
}

type PickerTarget =
  | 'startDate'
  | 'startTime'
  | 'endDate'
  | 'endTime'

export default function AdminCreate() {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()

  const editId = route.params?.eventId

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<EventCategory>('Talk')

  const [startDateTime, setStartDateTime] = useState(new Date())
  const [endDateTime, setEndDateTime] = useState<Date | null>(null)

  const [locationName, setLocationName] = useState('')
  const [locationAddress, setLocationAddress] = useState('')
  const [organizerName, setOrganizerName] = useState('')
  const [capacity, setCapacity] = useState('')
  const [tagsInput, setTagsInput] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Picker
  const [pickerVisible, setPickerVisible] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>('startDate')
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date')
  const [tempDate, setTempDate] = useState(new Date())

  // Chargement en mode modification
  useEffect(() => {
    if (editId) {
      const event = getEventById(editId)
      if (event) {
        setTitle(event.title)
        setDescription(event.description)
        setCategory(event.category)
        setStartDateTime(new Date(event.startDateTime))
        if (event.endDateTime) setEndDateTime(new Date(event.endDateTime))
        setLocationName(event.locationName)
        setLocationAddress(event.locationAddress ?? '')
        setOrganizerName(event.organizerName || '')
        setCapacity(event.capacity?.toString() || '')
        setTagsInput(event.tags?.join(', ') || '')
      }
    }
  }, [editId])

  // Picker helpers
  const openPicker = (target: PickerTarget) => {
    Keyboard.dismiss()
    setPickerTarget(target)
    setPickerMode(target.includes('Time') ? 'time' : 'date')
    const current =
      target === 'startDate' || target === 'startTime'
        ? startDateTime
        : endDateTime || new Date()
    setTempDate(current)
    setPickerVisible(true)
  }

  const applyDate = (date: Date) => {
    if (pickerTarget === 'startDate' || pickerTarget === 'startTime') {
      setStartDateTime(prev => {
        const next = new Date(prev)
        if (pickerTarget === 'startDate') {
          next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate())
        } else {
          next.setHours(date.getHours(), date.getMinutes(), 0, 0)
        }
        return next
      })
    } else {
      const base = endDateTime || new Date(startDateTime)
      const next = new Date(base)
      if (pickerTarget === 'endDate') {
        next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate())
      } else {
        next.setHours(date.getHours(), date.getMinutes(), 0, 0)
      }
      setEndDateTime(next)
    }
  }

  const handlePickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (!selected) return
    setTempDate(selected)
    if (Platform.OS === 'android') {
      applyDate(selected)
      setPickerVisible(false)
    }
  }

  const confirmIOSPicker = () => {
    applyDate(tempDate)
    setPickerVisible(false)
  }

  // Validation
  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!title.trim()) newErrors.title = 'Le titre est obligatoire'
    if (!description.trim()) newErrors.description = 'La description est obligatoire'
    if (!locationName.trim()) newErrors.location = 'Le lieu est obligatoire'
    if (endDateTime && endDateTime <= startDateTime) {
      newErrors.end = 'La date de fin doit être après la date de début'
    }
    if (capacity.trim()) {
      const cap = parseInt(capacity)
      if (isNaN(cap) || cap <= 0) newErrors.capacity = 'Capacité invalide'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Submit
  const handleSubmit = () => {
    Keyboard.dismiss()
    if (!validate()) return

    const tags = tagsInput.trim()
      ? tagsInput.split(',').map(t => t.trim()).filter(Boolean)
      : undefined

    const event: Event = {
      id: editId ?? String(uuid.v4()),
      title: title.trim(),
      description: description.trim(),
      category,
      startDateTime: startDateTime.toISOString(),
      endDateTime: endDateTime?.toISOString(),
      locationName: locationName.trim(),
      locationAddress: locationAddress.trim() || undefined,
      organizerName: organizerName.trim() || 'Non spécifié',
      capacity: capacity.trim() ? parseInt(capacity) : undefined,
      registeredCount: editId ? (getEventById(editId)?.registeredCount ?? 0) : 0,
      tags,
      createdAt: editId
        ? (getEventById(editId)?.createdAt ?? new Date().toISOString())
        : new Date().toISOString(),
    }

    if (editId) {
      updateEvent(event)
      Alert.alert('Succès', 'Événement modifié avec succès !', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
    } else {
      insertEvent(event)
      Alert.alert('Succès', 'Événement créé avec succès !', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
    }
  }

  const formatDate = (d: Date) => d.toLocaleDateString('fr-FR')
  const formatTime = (d: Date) =>
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={90}
      >
        <View style={styles.container}>
          <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

          {/* ── HEADER AVEC BOUTON RETOUR ── */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
            >
              <Text style={styles.backIcon}>←</Text>
              <Text style={styles.backLabel}>Retour</Text>
            </TouchableOpacity>

            <View style={styles.headerTitleWrap}>
              <Text style={styles.headerTitle}>
                {editId ? '✏️ Modifier' : '➕ Créer'}
              </Text>
            </View>

            {/* Spacer pour centrer le titre */}
            <View style={styles.backBtn} />
          </View>

          <ScrollView
            contentContainerStyle={[styles.form, { paddingBottom: 120 }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >

            {/* TITRE */}
            <Text style={styles.label}>Titre *</Text>
            <TextInput
              style={[styles.input, errors.title && styles.inputError]}
              value={title}
              onChangeText={v => { setTitle(v); setErrors(e => ({ ...e, title: '' })) }}
              placeholder="Ex: Conférence sur l'IA"
              placeholderTextColor="#94A3B8"
            />
            {errors.title ? <Text style={styles.error}>⚠️ {errors.title}</Text> : null}

            {/* DESCRIPTION */}
            <Text style={styles.label}>Description *</Text>
            <TextInput
              style={[styles.input, styles.textarea, errors.description && styles.inputError]}
              multiline
              value={description}
              onChangeText={v => { setDescription(v); setErrors(e => ({ ...e, description: '' })) }}
              placeholder="Décrivez l'événement..."
              placeholderTextColor="#94A3B8"
              textAlignVertical="top"
            />
            {errors.description ? <Text style={styles.error}>⚠️ {errors.description}</Text> : null}

            {/* CATÉGORIE */}
            <Text style={styles.label}>Catégorie *</Text>
            <View style={styles.categoryRow}>
              {CATEGORIES.map(cat => {
                const isActive = category === cat
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryBtn,
                      { backgroundColor: isActive ? CATEGORY_COLORS[cat] : '#F1F5F9' },
                    ]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.categoryIcon}>{CATEGORY_ICONS[cat]}</Text>
                    <Text style={[styles.categoryLabel, { color: isActive ? '#fff' : '#475569' }]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            {/* DATE DÉBUT */}
            <Text style={styles.label}>Date de début *</Text>
            <View style={styles.dateRow}>
              <TouchableOpacity
                style={[styles.dateBtn, styles.dateBtnHalf]}
                onPress={() => openPicker('startDate')}
              >
                <Text style={styles.dateBtnIcon}>📅</Text>
                <Text style={styles.dateBtnText}>{formatDate(startDateTime)}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dateBtn, styles.dateBtnHalf]}
                onPress={() => openPicker('startTime')}
              >
                <Text style={styles.dateBtnIcon}>🕐</Text>
                <Text style={styles.dateBtnText}>{formatTime(startDateTime)}</Text>
              </TouchableOpacity>
            </View>

            {/* DATE FIN */}
            <Text style={styles.label}>Date de fin (optionnel)</Text>
            <View style={styles.dateRow}>
              <TouchableOpacity
                style={[styles.dateBtn, styles.dateBtnHalf]}
                onPress={() => openPicker('endDate')}
              >
                <Text style={styles.dateBtnIcon}>📅</Text>
                <Text style={[styles.dateBtnText, !endDateTime && styles.dateBtnPlaceholder]}>
                  {endDateTime ? formatDate(endDateTime) : 'Choisir'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dateBtn, styles.dateBtnHalf]}
                onPress={() => openPicker('endTime')}
              >
                <Text style={styles.dateBtnIcon}>🕐</Text>
                <Text style={[styles.dateBtnText, !endDateTime && styles.dateBtnPlaceholder]}>
                  {endDateTime ? formatTime(endDateTime) : 'Choisir'}
                </Text>
              </TouchableOpacity>
            </View>
            {errors.end ? <Text style={styles.error}>⚠️ {errors.end}</Text> : null}

            {/* LIEU */}
            <Text style={styles.label}>Lieu *</Text>
            <TextInput
              style={[styles.input, errors.location && styles.inputError]}
              value={locationName}
              onChangeText={v => { setLocationName(v); setErrors(e => ({ ...e, location: '' })) }}
              placeholder="Ex: Amphithéâtre A"
              placeholderTextColor="#94A3B8"
            />
            {errors.location ? <Text style={styles.error}>⚠️ {errors.location}</Text> : null}

            {/* ADRESSE */}
            <Text style={styles.label}>Adresse (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={locationAddress}
              onChangeText={setLocationAddress}
              placeholder="Ex: Bâtiment B, 2ème étage, Campus Anfa"
              placeholderTextColor="#94A3B8"
            />

            {/* ORGANISATEUR */}
            <Text style={styles.label}>Organisateur (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={organizerName}
              onChangeText={setOrganizerName}
              placeholder="Ex: Club IA & Data"
              placeholderTextColor="#94A3B8"
            />

            {/* CAPACITÉ */}
            <Text style={styles.label}>Capacité maximale (optionnel)</Text>
            <TextInput
              style={[styles.input, errors.capacity && styles.inputError]}
              keyboardType="numeric"
              value={capacity}
              onChangeText={v => { setCapacity(v); setErrors(e => ({ ...e, capacity: '' })) }}
              placeholder="Ex: 50"
              placeholderTextColor="#94A3B8"
            />
            {errors.capacity ? <Text style={styles.error}>⚠️ {errors.capacity}</Text> : null}

            {/* TAGS */}
            <Text style={styles.label}>Tags (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={tagsInput}
              onChangeText={setTagsInput}
              placeholder="Ex: IA, React, Data Science"
              placeholderTextColor="#94A3B8"
            />
            <Text style={styles.hint}>Séparez les tags par des virgules</Text>

            {/* BOUTON SUBMIT */}
            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: editId ? '#10B981' : '#4F46E5' }]}
              onPress={handleSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.submitText}>
                {editId ? '✓ Enregistrer les modifications' : '➕ Créer l\'événement'}
              </Text>
            </TouchableOpacity>

          </ScrollView>

          {/* PICKER IOS */}
          {Platform.OS === 'ios' && pickerVisible && (
            <Modal transparent animationType="slide">
              <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <TouchableOpacity onPress={() => setPickerVisible(false)}>
                      <Text style={styles.modalCancel}>Annuler</Text>
                    </TouchableOpacity>
                    <Text style={styles.modalTitle}>
                      {pickerMode === 'date' ? 'Choisir la date' : 'Choisir l\'heure'}
                    </Text>
                    <TouchableOpacity onPress={confirmIOSPicker}>
                      <Text style={styles.modalConfirm}>Confirmer</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={tempDate}
                    mode={pickerMode}
                    display="spinner"
                    onChange={handlePickerChange}
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* PICKER ANDROID */}
          {Platform.OS === 'android' && pickerVisible && (
            <DateTimePicker
              value={tempDate}
              mode={pickerMode}
              onChange={handlePickerChange}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    minWidth: 90,
  },
  backIcon: {
    fontSize: 18,
    color: '#4F46E5',
    fontWeight: '700',
  },
  backLabel: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '700',
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },

  // ── Form ──
  form: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  label: {
    fontWeight: '700',
    fontSize: 13,
    color: '#475569',
    marginBottom: 8,
    marginTop: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  hint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    fontSize: 15,
    color: '#1E293B',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FFF5F5',
  },
  textarea: {
    height: 100,
    textAlignVertical: 'top',
  },

  // ── Category ──
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  categoryIcon: {
    fontSize: 14,
  },
  categoryLabel: {
    fontWeight: '700',
    fontSize: 13,
  },

  // ── Dates ──
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  dateBtnHalf: {
    flex: 1,
  },
  dateBtnIcon: {
    fontSize: 16,
  },
  dateBtnText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '600',
  },
  dateBtnPlaceholder: {
    color: '#94A3B8',
    fontWeight: '400',
  },

  // ── Submit ──
  submitBtn: {
    padding: 18,
    borderRadius: 14,
    marginTop: 28,
    alignItems: 'center',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  submitText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },

  // ── Errors ──
  error: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },

  // ── iOS Picker Modal ──
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalCancel: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '600',
  },
  modalConfirm: {
    fontSize: 15,
    color: '#4F46E5',
    fontWeight: '800',
  },
})