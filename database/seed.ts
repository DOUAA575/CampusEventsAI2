/**
 * seed.ts — Données de démonstration pour CampusEvents
 *
 * Injecte des événements réalistes au premier lancement de l'app.
 * Appelé dans initDatabase() uniquement si la table events est vide.
 * 
 * PLACEMENT : database/seed.ts
 */


import { getDatabase } from './init'

function addDays(base: Date, days: number): Date {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d
}

function setHour(base: Date, h: number, m = 0): Date {
  const d = new Date(base)
  d.setHours(h, m, 0, 0)
  return d
}

export function seedDatabase(): void {
  // Vérifier si des données existent déjà
  const db = getDatabase()
  const existing = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) as count FROM events`
  )
  if (existing && existing.count > 0) return

  const now = new Date()

  const events = [
    // ── TALKS ────────────────────────────────────────────────────────────────
    {
      id: 'seed-001',
      title: 'Intelligence Artificielle : Où en sommes-nous ?',
      description:
        "Une conférence ouverte à tous pour comprendre l'état actuel de l'IA générative, ses limites, ses opportunités et son impact sur les métiers de demain. Intervenants issus de l'industrie et de la recherche académique.",
      category: 'Talk',
      startDateTime: setHour(addDays(now, 3), 14).toISOString(),
      endDateTime: setHour(addDays(now, 3), 16).toISOString(),
      locationName: 'Amphithéâtre A — Bâtiment Central',
      locationAddress: 'Campus principal, Allée des Sciences, Casablanca',
      organizerName: 'Club IA & Data',
      capacity: 120,
      registeredCount: 74,
      tags: JSON.stringify(['IA', 'Machine Learning', 'Conférence', 'Carrière']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-002',
      title: 'Cybersécurité : Protégez vos données personnelles',
      description:
        "Sensibilisation aux bonnes pratiques de sécurité numérique : mots de passe, phishing, VPN, authentification à deux facteurs. Un talk accessible même sans background technique.",
      category: 'Talk',
      startDateTime: setHour(addDays(now, 7), 10).toISOString(),
      endDateTime: setHour(addDays(now, 7), 12).toISOString(),
      locationName: 'Salle des conférences — Bloc B',
      locationAddress: 'Bâtiment B, 2ème étage, Campus Anfa',
      organizerName: 'Association CyberSec Maroc',
      capacity: 80,
      registeredCount: 31,
      tags: JSON.stringify(['Cybersécurité', 'Digital', 'Sensibilisation']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-003',
      title: 'Entrepreneuriat au Maroc : de lidée à la startup',
      description:
        "Des fondateurs de startups marocaines partagent leur parcours : financement, CIH Bank, CRI, et les erreurs à éviter. Table ronde interactive avec session Q&R.",
      category: 'Talk',
      startDateTime: setHour(addDays(now, 10), 15).toISOString(),
      endDateTime: setHour(addDays(now, 10), 17, 30).toISOString(),
      locationName: 'Auditorium Mohammed VI',
      locationAddress: 'Avenue Hassan II, Campus Sud, Rabat',
      organizerName: 'Startup Campus Club',
      capacity: 200,
      registeredCount: 156,
      tags: JSON.stringify(['Entrepreneuriat', 'Startup', 'Business', 'Innovation']),
      createdAt: new Date().toISOString(),
    },

    // ── WORKSHOPS ────────────────────────────────────────────────────────────
    {
      id: 'seed-004',
      title: 'Workshop React Native : Construire sa première app mobile',
      description:
        "Atelier pratique de 3h pour créer une application mobile de A à Z avec React Native et Expo. Apportez votre laptop ! Niveau débutant accepté, les bases de JavaScript sont recommandées.",
      category: 'Workshop',
      startDateTime: setHour(addDays(now, 2), 9).toISOString(),
      endDateTime: setHour(addDays(now, 2), 12).toISOString(),
      locationName: 'Labo Informatique L3 — Salle 302',
      locationAddress: 'Bâtiment Informatique, 3ème étage',
      organizerName: 'Club Dev Mobile',
      capacity: 30,
      registeredCount: 28,
      tags: JSON.stringify(['React Native', 'Mobile', 'JavaScript', 'Expo', 'Débutant']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-005',
      title: 'Atelier Data Science avec Python',
      description:
        "Pandas, Matplotlib, Scikit-learn — apprenez à analyser un vrai dataset en 4h. Chaque participant repart avec un notebook complet. Niveau intermédiaire requis (Python de base).",
      category: 'Workshop',
      startDateTime: setHour(addDays(now, 5), 13).toISOString(),
      endDateTime: setHour(addDays(now, 5), 17).toISOString(),
      locationName: 'Salle Data Lab — Bloc Numérique',
      locationAddress: 'Rez-de-chaussée, Bâtiment Innovation',
      organizerName: 'Club IA & Data',
      capacity: 25,
      registeredCount: 25,
      tags: JSON.stringify(['Python', 'Data Science', 'Machine Learning', 'Pandas']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-006',
      title: 'Design Thinking : Résoudre des problèmes complexes',
      description:
        "Découvrez la méthode de design centré sur l'humain utilisée par les plus grandes entreprises. Session interactive en équipes avec un vrai défi à résoudre. Aucun prérequis technique.",
      category: 'Workshop',
      startDateTime: setHour(addDays(now, 14), 10).toISOString(),
      endDateTime: setHour(addDays(now, 14), 13).toISOString(),
      locationName: 'Espace Créatif — Bâtiment Arts',
      locationAddress: 'Niveau 1, Campus Culturel',
      organizerName: 'Bureau des Étudiants (BDE)',
      capacity: 40,
      registeredCount: 17,
      tags: JSON.stringify(['Design Thinking', 'Innovation', 'Créativité', 'Équipe']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-007',
      title: 'Git & GitHub : Maîtrisez le contrôle de version',
      description:
        "De `git init` aux pull requests en passant par les branches et la résolution de conflits. Workshop indispensable pour tout développeur travaillant en équipe.",
      category: 'Workshop',
      startDateTime: setHour(addDays(now, 8), 14).toISOString(),
      endDateTime: setHour(addDays(now, 8), 17).toISOString(),
      locationName: 'Salle 205 — Bloc B',
      locationAddress: 'Bâtiment B, 2ème étage',
      organizerName: 'Association Développeurs Campus',
      capacity: 35,
      registeredCount: 20,
      tags: JSON.stringify(['Git', 'GitHub', 'DevOps', 'Collaboration']),
      createdAt: new Date().toISOString(),
    },

    // ── CLUBS ────────────────────────────────────────────────────────────────
    {
      id: 'seed-008',
      title: 'Tournoi de Football Inter-facultés 2025',
      description:
        "Le grand tournoi annuel revient ! 8 équipes s'affrontent sur 2 jours. Inscriptions par équipe de 7 joueurs. Coupes et médailles pour les 3 premières équipes. Arbitrage assuré.",
      category: 'Club',
      startDateTime: setHour(addDays(now, 12), 8).toISOString(),
      endDateTime: setHour(addDays(now, 13), 18).toISOString(),
      locationName: 'Terrain de Sport Principal',
      locationAddress: 'Zone sportive, entrée Ouest du campus',
      organizerName: 'Association Sportive Universitaire',
      capacity: 56,
      registeredCount: 42,
      tags: JSON.stringify(['Sport', 'Football', 'Tournoi', 'Équipe', 'Compétition']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-009',
      title: 'Séance de Yoga & Mindfulness',
      description:
        "Une heure pour déconnecter du stress des études. Séance guidée de yoga doux et méditation de pleine conscience. Tapis fournis, vêtements confortables conseillés.",
      category: 'Club',
      startDateTime: setHour(addDays(now, 4), 7, 30).toISOString(),
      endDateTime: setHour(addDays(now, 4), 8, 30).toISOString(),
      locationName: 'Salle de Sport Polyvalente',
      locationAddress: 'Bâtiment Sports, rez-de-chaussée',
      organizerName: 'Club Bien-être & Santé',
      capacity: 20,
      registeredCount: 14,
      tags: JSON.stringify(['Sport', 'Yoga', 'Bien-être', 'Méditation', 'Stress']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-010',
      title: 'Soirée Débat : LIA va-t-elle remplacer les développeurs ?',
      description:
        "Deux équipes s'affrontent sur la question qui agite le monde tech. Débat en français, format Oxford. Votez pour le meilleur argumentaire ! Rafraîchissements offerts par le BDE.",
      category: 'Club',
      startDateTime: setHour(addDays(now, 6), 18).toISOString(),
      endDateTime: setHour(addDays(now, 6), 20).toISOString(),
      locationName: 'Hall Étudiant — RDC Bâtiment Principal',
      locationAddress: 'Entrée principale du campus',
      organizerName: 'Club Éloquence & Débat',
      capacity: 100,
      registeredCount: 63,
      tags: JSON.stringify(['Débat', 'IA', 'Tech', 'Éloquence', 'Soirée']),
      createdAt: new Date().toISOString(),
    },

    // ── EXAMS ────────────────────────────────────────────────────────────────
    {
      id: 'seed-011',
      title: 'Examen Partiel — Algorithmique Avancée (S5)',
      description:
        "Examen de contrôle continu portant sur les chapitres 1 à 6 : complexité, arbres, graphes, et algorithmes de tri avancés. Documents non autorisés. Calculatrice interdite.",
      category: 'Exam',
      startDateTime: setHour(addDays(now, 9), 8, 30).toISOString(),
      endDateTime: setHour(addDays(now, 9), 10, 30).toISOString(),
      locationName: 'Salle d\'Examen E1 — Bâtiment A',
      locationAddress: 'Bâtiment A, Rez-de-chaussée',
      organizerName: 'Département Informatique',
      capacity: 60,
      registeredCount: 58,
      tags: JSON.stringify(['Examen', 'Algorithmique', 'S5', 'Informatique']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-012',
      title: 'Soutenance Projets de Fin d\'Études — Promotion 2025',
      description:
        "Soutenances des PFE de la promotion 2025. Ouvert au public. 12 étudiants présentent leurs projets devant jury. Programme complet disponible à l'accueil.",
      category: 'Exam',
      startDateTime: setHour(addDays(now, 20), 9).toISOString(),
      endDateTime: setHour(addDays(now, 20), 17).toISOString(),
      locationName: 'Salle de Soutenance — Amphi B',
      locationAddress: 'Bâtiment Recherche, 1er étage',
      organizerName: 'Direction des Études',
      capacity: 80,
      registeredCount: 45,
      tags: JSON.stringify(['PFE', 'Soutenance', 'Jury', 'Promotion 2025']),
      createdAt: new Date().toISOString(),
    },

    // ── OTHER ────────────────────────────────────────────────────────────────
    {
      id: 'seed-013',
      title: 'Forum Emploi & Stages — Édition Automne 2025',
      description:
        "Plus de 40 entreprises recrutent sur le campus ! Apportez votre CV en plusieurs exemplaires. Secteurs représentés : IT, Finance, Télécoms, Conseil, Industrie. Entrée libre.",
      category: 'Other',
      startDateTime: setHour(addDays(now, 15), 9).toISOString(),
      endDateTime: setHour(addDays(now, 15), 17).toISOString(),
      locationName: 'Hall d\'Exposition — Centre de Congrès',
      locationAddress: 'Bâtiment Principal, Grande Halle',
      organizerName: 'Service Relations Entreprises',
      capacity: 500,
      registeredCount: 312,
      tags: JSON.stringify(['Emploi', 'Stage', 'Recrutement', 'Carrière', 'CV']),
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-014',
      title: 'Journée Portes Ouvertes — Découvrez le campus',
      description:
        "Venez découvrir nos formations, rencontrer les enseignants et visiter les installations. Idéal pour les futurs étudiants et leurs familles. Navette gratuite depuis la gare.",
      category: 'Other',
      startDateTime: setHour(addDays(now, 18), 10).toISOString(),
      endDateTime: setHour(addDays(now, 18), 16).toISOString(),
      locationName: 'Campus Complet',
      locationAddress: 'Toutes les installations, Campus Principal',
      organizerName: 'Direction de la Communication',
      capacity: undefined,
      registeredCount: 0,
      tags: JSON.stringify(['JPO', 'Campus', 'Orientation', 'Visiteurs']),
      createdAt: new Date().toISOString(),
    },

    // ── ÉVÉNEMENT PASSÉ (pour tester l'UI "terminé") ─────────────────────────
    {
      id: 'seed-015',
      title: 'Hackathon 24h — Solutions pour la ville intelligente',
      description:
        "72 étudiants, 18 équipes, 24 heures non-stop pour créer des prototypes innovants autour de la mobilité urbaine, la gestion des déchets et l'éclairage intelligent. L'équipe gagnante repart avec 10 000 DH de prix.",
      category: 'Workshop',
      startDateTime: setHour(addDays(now, -5), 9).toISOString(),
      endDateTime: setHour(addDays(now, -4), 9).toISOString(),
      locationName: 'FabLab Universitaire',
      locationAddress: 'Bâtiment Innovation, sous-sol',
      organizerName: 'Club Tech & Innovation',
      capacity: 80,
      registeredCount: 72,
      tags: JSON.stringify(['Hackathon', 'Innovation', 'Smart City', 'Compétition', 'Prix']),
      createdAt: addDays(now, -10).toISOString(),
    },
  ]

  // Insérer tous les événements
  for (const e of events) {
    db.runSync(
      `INSERT OR IGNORE INTO events 
        (id, title, description, category, startDateTime, endDateTime,
         locationName, locationAddress, organizerName, capacity, registeredCount,
         imageUrl, tags, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        e.id,
        e.title,
        e.description,
        e.category,
        e.startDateTime,
        e.endDateTime ?? null,
        e.locationName,
        e.locationAddress ?? null,
        e.organizerName ?? null,
        e.capacity ?? null,
        e.registeredCount,
        null,
        e.tags ?? null,
        e.createdAt,
      ]
    )
  }

  console.log(`✅ Seed: ${events.length} événements insérés.`)
}