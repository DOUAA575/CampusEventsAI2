/**
 * CategoryChip.tsx — Chip de catégorie réutilisable
 *
 * Affiche un badge coloré pour une catégorie d'événement.
 * Peut être cliquable (filtre) ou statique (affichage).
 *
 * Usage statique :
 *   <CategoryChip category="Talk" />
 *
 * Usage filtre (cliquable) :
 *   <CategoryChip
 *     category="Workshop"
 *     active={selectedCategory === 'Workshop'}
 *     onPress={() => setSelectedCategory('Workshop')}
 *   />
 *
 * PLACEMENT : components/CategoryChip.tsx
 */

import React from 'react'
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native'
import { EventCategory } from '../types'

// ─── Config catégories ────────────────────────────────────────────────────────

type CategoryKey = EventCategory | 'ALL'

const CATEGORY_CONFIG: Record<CategoryKey, { color: string; icon: string; label: string }> = {
  ALL:      { color: '#6366F1', icon: '🗂️', label: 'Tous' },
  Talk:     { color: '#6366F1', icon: '🎤', label: 'Talk' },
  Workshop: { color: '#10B981', icon: '🛠️', label: 'Workshop' },
  Club:     { color: '#F59E0B', icon: '🏅', label: 'Club' },
  Exam:     { color: '#EF4444', icon: '📝', label: 'Exam' },
  Other:    { color: '#94A3B8', icon: '✨', label: 'Autre' },
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface CategoryChipProps {
  category: CategoryKey
  /** Chip sélectionné (fond coloré) */
  active?: boolean
  /** Si fourni, le chip est cliquable */
  onPress?: () => void
  /** Taille : 'sm' (badge statique) | 'md' (filtre, défaut) */
  size?: 'sm' | 'md'
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function CategoryChip({
  category,
  active = false,
  onPress,
  size = 'md',
}: CategoryChipProps) {
  const config = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.Other
  const isSmall = size === 'sm'

  const chipContent = (
    <>
      <Text style={isSmall ? styles.emojiSm : styles.emoji}>{config.icon}</Text>
      <Text
        style={[
          isSmall ? styles.labelSm : styles.label,
          active && styles.labelActive,
          !active && { color: isSmall ? config.color : '#64748B' },
        ]}
      >
        {config.label}
      </Text>
    </>
  )

  const chipStyle = [
    isSmall ? styles.chipSm : styles.chip,
    active
      ? [styles.chipActive, { backgroundColor: config.color, borderColor: config.color }]
      : [styles.chipInactive, { borderColor: '#E2E8F0' }],
    isSmall && !active && { backgroundColor: config.color + '20', borderColor: 'transparent' },
  ]

  if (onPress) {
    return (
      <TouchableOpacity
        style={chipStyle}
        onPress={onPress}
        activeOpacity={0.8}
      >
        {chipContent}
      </TouchableOpacity>
    )
  }

  return <View style={chipStyle}>{chipContent}</View>
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    height: 38,
    shadowColor: '#1E293B',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  chipSm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 0,
  },
  chipActive: {
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  chipInactive: {
    backgroundColor: '#fff',
  },
  emoji: {
    fontSize: 14,
  },
  emojiSm: {
    fontSize: 12,
  },
  label: {
    fontWeight: '600',
    fontSize: 13,
  },
  labelSm: {
    fontWeight: '700',
    fontSize: 12,
  },
  labelActive: {
    color: '#fff',
  },
})