import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { registerUser } from '../store/slices/authSlice';
import { GradientButton } from '../components/common/GradientButton';
import { UC_CAMPUSES, MAJORS_BY_CATEGORY, GRADUATION_YEARS } from '../constants/api';
import { COLORS, FONTS, SPACING, RADIUS } from '../constants/theme';

type Step = 'campus' | 'major' | 'year' | 'confirm';

export default function OnboardingScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { firebaseToken, isLoading } = useAppSelector(s => s.auth);

  const [step, setStep] = useState<Step>('campus');
  const [selectedCampus, setSelectedCampus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMajor, setSelectedMajor] = useState('');
  const [selectedYear, setSelectedYear] = useState(0);
  const [displayName, setDisplayName] = useState('');

  const steps: Step[] = ['campus', 'major', 'year', 'confirm'];
  const stepIndex = steps.indexOf(step);
  const progress = (stepIndex + 1) / steps.length;

  const handleNext = () => {
    if (step === 'campus' && !selectedCampus) {
      Alert.alert('Select Campus', 'Please select your UC campus.');
      return;
    }
    if (step === 'major' && !selectedMajor) {
      Alert.alert('Select Major', 'Please select your major.');
      return;
    }
    if (step === 'year' && !selectedYear) {
      Alert.alert('Select Year', 'Please select your graduation year.');
      return;
    }
    const next = steps[stepIndex + 1];
    if (next) setStep(next);
  };

  const handleSubmit = async () => {
    if (!firebaseToken || !displayName.trim()) {
      Alert.alert('Missing Info', 'Please enter your display name.');
      return;
    }

    const result = await dispatch(registerUser({
      firebaseToken,
      displayName: displayName.trim(),
      campus: selectedCampus,
      major: selectedMajor,
      graduationYear: selectedYear,
    }));

    if (registerUser.fulfilled.match(result)) {
      router.replace('/(tabs)/home');
    } else {
      Alert.alert('Registration Failed', result.payload as string || 'Please try again.');
    }
  };

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.stepLabel}>Step {stepIndex + 1} of {steps.length}</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'campus' && (
          <View>
            <Text style={styles.title}>Your UC Campus</Text>
            <Text style={styles.subtitle}>Which UC are you representing?</Text>
            <View style={styles.grid}>
              {UC_CAMPUSES.map(campus => (
                <TouchableOpacity
                  key={campus.key}
                  style={[
                    styles.campusCard,
                    { borderColor: campus.color },
                    selectedCampus === campus.key && { backgroundColor: campus.color + '33' },
                  ]}
                  onPress={() => setSelectedCampus(campus.key)}
                >
                  <Text style={styles.campusShort}>{campus.shortName}</Text>
                  <Text style={styles.campusFull}>{campus.label}</Text>
                  {selectedCampus === campus.key && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 'major' && (
          <View>
            <Text style={styles.title}>Your Major</Text>
            <Text style={styles.subtitle}>Pick your academic battlefield</Text>
            {Object.entries(MAJORS_BY_CATEGORY).map(([category, majors]) => (
              <View key={category} style={styles.categorySection}>
                <TouchableOpacity
                  style={[
                    styles.categoryHeader,
                    selectedCategory === category && styles.categoryHeaderActive,
                  ]}
                  onPress={() => setSelectedCategory(selectedCategory === category ? '' : category)}
                >
                  <Text style={styles.categoryName}>{category}</Text>
                  <Text style={styles.categoryChevron}>
                    {selectedCategory === category ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                {selectedCategory === category && (
                  <View style={styles.majorList}>
                    {majors.map(major => (
                      <TouchableOpacity
                        key={major}
                        style={[
                          styles.majorItem,
                          selectedMajor === major && styles.majorItemSelected,
                        ]}
                        onPress={() => setSelectedMajor(major)}
                      >
                        <Text style={[
                          styles.majorText,
                          selectedMajor === major && styles.majorTextSelected,
                        ]}>{major}</Text>
                        {selectedMajor === major && <Text style={styles.checkMark}>✓</Text>}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {step === 'year' && (
          <View>
            <Text style={styles.title}>Graduation Year</Text>
            <Text style={styles.subtitle}>When do you graduate?</Text>
            <View style={styles.yearGrid}>
              {GRADUATION_YEARS.map(year => (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.yearCard,
                    selectedYear === year && styles.yearCardSelected,
                  ]}
                  onPress={() => setSelectedYear(year)}
                >
                  <Text style={[
                    styles.yearText,
                    selectedYear === year && styles.yearTextSelected,
                  ]}>
                    {year}
                  </Text>
                  <Text style={styles.yearClass}>Class of {year}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 'confirm' && (
          <View>
            <Text style={styles.title}>Create Your Profile</Text>
            <Text style={styles.subtitle}>Choose your battle name</Text>

            <View style={styles.summaryCard}>
              <SummaryRow icon="🎓" label="Campus" value={UC_CAMPUSES.find(c => c.key === selectedCampus)?.label || ''} />
              <SummaryRow icon="📚" label="Major" value={selectedMajor} />
              <SummaryRow icon="📅" label="Class of" value={selectedYear.toString()} />
            </View>

            <Text style={styles.nameLabel}>Display Name</Text>
            <View style={styles.nameInput}>
              <Text
                style={[styles.nameInputText, !displayName && styles.namePlaceholder]}
                onPress={() => {}}
              >
                {displayName || 'Enter your name...'}
              </Text>
            </View>
            <View style={styles.nameButtons}>
              {['Enter your name', 'UC Student', `${selectedCampus} Rival`].map(suggestion => (
                <TouchableOpacity
                  key={suggestion}
                  style={styles.suggestionChip}
                  onPress={() => setDisplayName(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.nameInputContainer}>
              <Text
                style={styles.nameInlineLabel}
                onPress={() => {
                  Alert.prompt(
                    'Display Name',
                    'Enter your name for the leaderboard:',
                    (text) => text && setDisplayName(text),
                    'plain-text',
                    displayName,
                  );
                }}
              >
                Tap to enter name ›
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {stepIndex > 0 && (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setStep(steps[stepIndex - 1])}
          >
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <GradientButton
          title={step === 'confirm' ? 'Enter the Arena 🎮' : 'Continue →'}
          onPress={step === 'confirm' ? handleSubmit : handleNext}
          loading={isLoading}
          style={styles.nextBtn}
          size="lg"
        />
      </View>
    </LinearGradient>
  );
}

function SummaryRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={summaryStyles.row}>
      <Text style={summaryStyles.icon}>{icon}</Text>
      <Text style={summaryStyles.label}>{label}</Text>
      <Text style={summaryStyles.value}>{value}</Text>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm },
  icon: { fontSize: 20, marginRight: SPACING.sm },
  label: { flex: 1, color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  value: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.md },
});

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  stepLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginBottom: SPACING.sm },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  content: { paddingHorizontal: SPACING.lg, paddingBottom: 120 },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  campusCard: {
    width: '47%',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    position: 'relative',
  },
  campusShort: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '900',
    color: COLORS.text,
  },
  campusFull: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  checkmark: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    color: COLORS.success,
    fontWeight: '900',
    fontSize: 16,
  },
  categorySection: { marginBottom: SPACING.sm },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryHeaderActive: { borderColor: COLORS.primary },
  categoryName: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.md },
  categoryChevron: { color: COLORS.textSecondary, fontSize: 12 },
  majorList: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    marginTop: 2,
    overflow: 'hidden',
  },
  majorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  majorItemSelected: { backgroundColor: COLORS.primary + '22' },
  majorText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  majorTextSelected: { color: COLORS.primaryLight, fontWeight: '700' },
  checkMark: { color: COLORS.success, fontWeight: '900' },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  yearCard: {
    width: '30%',
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  yearCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '22' },
  yearText: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.text },
  yearTextSelected: { color: COLORS.primaryLight },
  yearClass: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginTop: 2 },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  nameLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginBottom: SPACING.sm },
  nameInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  nameInputText: { color: COLORS.text, fontSize: FONTS.sizes.md },
  namePlaceholder: { color: COLORS.textMuted },
  nameButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  suggestionChip: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.full,
    paddingVertical: 6,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestionText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm },
  nameInputContainer: { marginTop: SPACING.lg, alignItems: 'center' },
  nameInlineLabel: { color: COLORS.primaryLight, fontSize: FONTS.sizes.md, fontWeight: '700' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: SPACING.lg,
    paddingBottom: 34,
    backgroundColor: COLORS.background + 'EE',
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  backBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  backBtnText: { color: COLORS.textSecondary, fontWeight: '700' },
  nextBtn: { flex: 2 },
});
