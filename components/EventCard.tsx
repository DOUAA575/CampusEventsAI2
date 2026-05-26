import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet
} from 'react-native'

import { Event } from '../types'

const CATEGORY_COLORS: Record<string, string> = {
  Talk: '#6366F1',
  Workshop: '#10B981',
  Club: '#F59E0B',
  Exam: '#EF4444',
  Other: '#94A3B8',
}

interface Props {
  event: Event
  onPress: () => void
  rightElement?: React.ReactNode
}

export default function EventCard({
  event,
  onPress,
  rightElement
}: Props) {

  const color =
    CATEGORY_COLORS[event.category]

  const date =
    new Date(event.startDateTime)

  const isPast =
    date < new Date()

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={onPress}
    >

      <View style={styles.topRow}>

        <View
          style={[
            styles.badge,
            { backgroundColor: color + '20' }
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color }
            ]}
          >
            {event.category}
          </Text>
        </View>

        {rightElement}

      </View>

      <Text style={styles.title}>
        {event.title}
      </Text>

      <View style={styles.infoContainer}>
        <Text style={styles.info}>
          📅 {date.toLocaleDateString('fr-FR')}
        </Text>

        <Text style={styles.info}>
          🕐 {date.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </Text>

        <Text style={styles.info}>
          📍 {event.locationName}
        </Text>

        {event.organizerName ? (
          <Text style={styles.info}>
            👤 {event.organizerName}
          </Text>
        ) : null}
      </View>

      {isPast && (
        <View style={styles.pastBadge}>
          <Text style={styles.pastText}>
            Événement terminé
          </Text>
        </View>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,

    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4
    },

    elevation: 3
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999
  },

  badgeText: {
    fontWeight: '700',
    fontSize: 12
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 12
  },

  infoContainer: {
    gap: 5
  },

  info: {
    color: '#64748B',
    fontSize: 14
  },

  pastBadge: {
    marginTop: 12,
    backgroundColor: '#FEF2F2',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999
  },

  pastText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 12
  }
})