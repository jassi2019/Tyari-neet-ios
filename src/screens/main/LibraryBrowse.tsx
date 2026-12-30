import { useAuth } from '@/contexts/AuthContext';
import { useFeature } from '@/contexts/FeatureContext';
import { useGetHomeContent } from '@/hooks/api/homecontent';
import type { TFeatureType } from '@/hooks/api/topics';
import { isPaidSubscriptionActive } from '@/lib/subscription';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Library tab: the same admin-managed feature content as Home's cards, laid out as a
// browsable list. This replaces the pre-revamp Subjects/Topics browse (frozen Feb-2026
// content) that the owner asked to remove from the Library tab (30 Dec 2026).
// Free/guest users get the FREE-only flow (no class popup); premium users get the full flow.

type LibraryBrowseProps = {
  navigation: any;
};

// Position-based mapping, same convention as Home: admin's nth feature card = nth slot.
const FEATURE_TYPE_BY_INDEX: TFeatureType[] = [
  'explanation',
  'revision_recall',
  'hidden_links',
  'exercise_revival',
  'master_exemplar',
  'pyq',
  'chapter_checkpoint',
];

const DEFAULT_FEATURES = [
  { icon: '💡', name: 'Explanation', desc: 'Detailed explanation of every topic', featureType: 'explanation' as TFeatureType },
  { icon: '🧠', name: 'Revision Recall Station', desc: 'Smart revision to retain better', featureType: 'revision_recall' as TFeatureType },
  { icon: '🔗', name: 'Hidden Links', desc: 'Connect concepts unlock clarity', featureType: 'hidden_links' as TFeatureType },
  { icon: '📋', name: 'Exercise Revival', desc: 'From Back exercise to Mastery', featureType: 'exercise_revival' as TFeatureType },
  { icon: '🏆', name: 'Master Exemplar', desc: 'Exemplar Deep Practice Zone', featureType: 'master_exemplar' as TFeatureType },
  { icon: '📖', name: 'Previous Year Questions', desc: 'PYQ to Question Mastery', featureType: 'pyq' as TFeatureType },
  { icon: '🛡️', name: 'Chapter Check Point', desc: 'Full chapter test to check your real preparation', featureType: 'chapter_checkpoint' as TFeatureType },
];

export const LibraryBrowse = ({ navigation }: LibraryBrowseProps) => {
  const { isGuest, user } = useAuth();
  const { setActiveFeature } = useFeature();
  const { data: homeContent, isSuccess: homeContentLoaded } = useGetHomeContent();

  const isPremium = !isGuest && isPaidSubscriptionActive(user?.subscription);

  const features = useMemo(() => {
    // Same semantics as Home: once the API has loaded, trust it — an empty list
    // means the admin hid every card. Defaults only cover offline / first paint.
    if (homeContentLoaded && Array.isArray(homeContent?.data)) {
      const apiFeatures = homeContent.data.filter(
        (i: any) => i.section === 'feature' && i.isActive !== false
      );
      return apiFeatures.map((f: any, i: number) => ({
        icon: f.icon || '📚',
        name: f.title,
        desc: f.description || '',
        featureType: FEATURE_TYPE_BY_INDEX[i] ?? ('explanation' as TFeatureType),
      }));
    }
    return DEFAULT_FEATURES;
  }, [homeContent, homeContentLoaded]);

  const openFeature = (featureType: TFeatureType, featureName: string) => {
    if (isPremium) {
      // Parity with Home's premium flow (handleFeatureStart): set the active
      // feature context. The free flow must NOT set it — a stale value makes a
      // later bookmarked TopicContent render the wrong content slot.
      setActiveFeature(featureType);
      navigation.navigate('FeatureContent', { featureType, featureName });
    } else {
      navigation.navigate('FeatureContent', { featureType, featureName, freeOnly: true });
    }
  };

  return (
    <LinearGradient
      colors={['#F5A623', '#F9C45A', '#FCDA3E']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }} edges={['top']}>
        <View style={st.header}>
          <Text style={st.headerTitle}>Library</Text>
          <Text style={st.headerSub}>
            {isPremium ? 'Explore all your study content' : 'Explore free study content'}
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1, backgroundColor: '#FFF8E8' }}
          contentContainerStyle={st.scroll}
          showsVerticalScrollIndicator={false}
        >
          {features.map((f: any, i: number) => (
            <TouchableOpacity
              key={`${f.featureType}-${i}`}
              style={st.card}
              activeOpacity={0.85}
              onPress={() => openFeature(f.featureType, f.name)}
            >
              <View style={st.cardIcon}>
                <Text style={{ fontSize: 24 }}>{f.icon}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.cardTitle} numberOfLines={1}>
                  {i + 1}. {f.name}
                </Text>
                {!!f.desc && (
                  <Text style={st.cardDesc} numberOfLines={2}>
                    {f.desc}
                  </Text>
                )}
              </View>
              <Text style={st.cardArrow}>›</Text>
            </TouchableOpacity>
          ))}

          {!isPremium && (
            <TouchableOpacity
              style={st.upgrade}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('Plans')}
            >
              <Text style={st.upgradeTitle}>🔓 Want the full syllabus?</Text>
              <Text style={st.upgradeSub}>Go Premium to unlock every chapter & feature</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const st = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#111' },
  headerSub: { fontSize: 12, color: '#444', marginTop: 2 },

  scroll: { padding: 16, paddingBottom: 120, gap: 10 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFF8E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#111', marginBottom: 2 },
  cardDesc: { fontSize: 11.5, color: '#777', lineHeight: 15 },
  cardArrow: { fontSize: 26, color: '#92400E', fontWeight: '700' },

  upgrade: {
    marginTop: 8,
    backgroundColor: '#92400E',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  upgradeTitle: { color: '#fff', fontSize: 15, fontWeight: '900' },
  upgradeSub: { color: '#FDE68A', fontSize: 12, marginTop: 3 },
});

export default LibraryBrowse;
