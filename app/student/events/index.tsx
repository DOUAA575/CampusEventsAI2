import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native'

import { useCallback, useEffect, useState } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useAuth } from '../../../context/AuthContext'

import { getAllEvents } from '../../../database/events'
import {
  addFavorite,
  removeFavorite,
  isFavorite,
} from '../../../database/favorites'

import { registerToEvent, isRegistered } from '../../../database/registrations'

import EventCard from '../../../components/EventCard'
import { Event, EventCategory } from '../../../types'

const CATEGORIES: EventCategory[] = ['Talk', 'Workshop', 'Club', 'Exam', 'Other']

const CATEGORY_ICONS: Record<string, string> = {
  ALL: '🗂️',
  Talk: '🎤',
  Workshop: '🛠️',
  Club: '🏅',
  Exam: '📝',
  Other: '✨',
}

export default function StudentEventsScreen() {
  const navigation = useNavigation<any>()
  const { user, logout } = useAuth()

  const [events, setEvents] = useState<Event[]>([])
  const [filtered, setFiltered] = useState<Event[]>([])
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'ALL'>('ALL')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const loadEvents = useCallback(() => {
    try {
      const data = getAllEvents()
      setEvents(data)
    } catch (e) {
      console.log(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadEvents()
    }, [loadEvents])
  )

  useEffect(() => {
    let data = [...events]
    if (search.trim()) {
      data = data.filter(
        (e) =>
          e.title.toLowerCase().includes(search.toLowerCase()) ||
          e.description.toLowerCase().includes(search.toLowerCase()) ||
          e.locationName.toLowerCase().includes(search.toLowerCase())
      )
    }
    if (selectedCategory !== 'ALL') {
      data = data.filter((e) => e.category === selectedCategory)
    }
    data.sort(
      (a, b) =>
        new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime()
    )
    setFiltered(data)
  }, [search, selectedCategory, events])

  const toggleFavorite = (eventId: string) => {
    if (!user) return
    const fav = isFavorite(user.id, eventId)
    if (fav) {
      removeFavorite(user.id, eventId)
    } else {
      addFavorite(user.id, eventId)
    }
    loadEvents()
  }

  const handleRegister = (eventId: string) => {
    if (!user) return
    try {
      registerToEvent(user.id, eventId)
      loadEvents()
    } catch (e: any) {
      alert(e.message)
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Chargement des événements...</Text>
      </View>
    )
  }

  const upcomingCount = filtered.filter(
    (e) => new Date(e.startDateTime) >= new Date()
  ).length

  const renderItem = ({ item }: { item: Event }) => {
    const fav = user ? isFavorite(user.id, item.id) : false
    const registered = user ? isRegistered(user.id, item.id) : false
    const isPast = new Date(item.startDateTime) < new Date()
    const isFull = item.capacity ? item.registeredCount >= item.capacity : false

    return (
      <EventCard
        event={item}
        onPress={() => navigation.navigate('StudentEventDetails', { eventId: item.id })}
        rightElement={
          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={() => toggleFavorite(item.id)}
              style={styles.favBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.favIcon}>{fav ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => !isPast && !isFull && !registered && handleRegister(item.id)}
              disabled={isPast || isFull || registered}
              style={[
                styles.registerBtn,
                registered && styles.registeredBtn,
                (isPast || isFull) && !registered && styles.disabledBtn,
              ]}
            >
              <Text style={[styles.registerText, (isPast || isFull) && !registered && styles.disabledText]}>
                {registered ? '✓ Inscrit' : isPast ? 'Terminé' : isFull ? 'Complet' : "S'inscrire"}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    )
  }

  const allCategories = ['ALL', ...CATEGORIES]

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F0F4FF" />

      {/* HEADER */}
      <View style={styles.header}>
        {/* Ligne 1 : icône + titre */}
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <Text style={{ fontSize: 26 }}>🎓</Text>
          </View>
          <Text style={styles.title}>Événements Campus</Text>
        </View>
        {/* Ligne 2 : sous-titre + déconnexion */}
        <View style={styles.headerRow}>
          <Text style={styles.subtitle}>
            {upcomingCount} événement{upcomingCount !== 1 ? 's' : ''} à venir
          </Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.8}>
            <Text style={styles.logoutText}>🚪 Déconnexion</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SEARCH */}
      <View style={styles.searchWrapper}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          placeholder="Rechercher un événement..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={{ fontSize: 16, color: '#94A3B8', paddingRight: 4 }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* CATEGORIES — FIX: use proper height + no flexGrow issues */}
      <View style={styles.catContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {allCategories.map((item) => {
            const isActive = selectedCategory === item
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setSelectedCategory(item as EventCategory | 'ALL')}
                style={[styles.catChip, isActive && styles.catChipActive]}
                activeOpacity={0.8}
              >
                <Text style={styles.catEmoji}>{CATEGORY_ICONS[item]}</Text>
                <Text style={[styles.catText, isActive && styles.catTextActive]}>
                  {item === 'ALL' ? 'Tous' : item}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {/* LIST */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110, paddingTop: 4 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true)
              loadEvents()
            }}
            tintColor="#6366F1"
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 52 }}>📭</Text>
            <Text style={styles.emptyTitle}>Aucun événement trouvé</Text>
            <Text style={styles.emptySubtitle}>
              {search ? 'Essayez un autre mot-clé' : 'Revenez bientôt !'}
            </Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 16,
    paddingTop: 56,
  },

  header: {
    flexDirection: 'column',
    marginBottom: 18,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  logoutBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 12,
  },

  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#1E293B',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1E293B',
    paddingVertical: 0,
  },

  // FIX: wrap ScrollView in a View with explicit height to prevent clipping
  catContainer: {
    height: 48,
    marginBottom: 12,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginRight: 8,
    height: 38,
    shadowColor: '#1E293B',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  catChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
    shadowColor: '#6366F1',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  catEmoji: {
    fontSize: 14,
  },
  catText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  catTextActive: {
    color: '#fff',
  },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  favBtn: {
    padding: 2,
  },
  favIcon: {
    fontSize: 20,
  },
  registerBtn: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    shadowColor: '#6366F1',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  registeredBtn: {
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
  },
  disabledBtn: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  registerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledText: {
    color: '#94A3B8',
  },

  empty: {
    marginTop: 80,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94A3B8',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    gap: 12,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
  },
})