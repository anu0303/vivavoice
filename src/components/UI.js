// Shared UI components.
import React from 'react';
import { Pressable, Text, View, ActivityIndicator, StyleSheet, TextInput, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, type } from '../theme';

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style }) {
  const v = variants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: v.bg, borderColor: v.border },
        (disabled || loading) && { opacity: 0.45 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon && <Ionicons name={icon} size={19} color={v.fg} style={{ marginRight: 8 }} />}
          <Text style={[styles.buttonText, { color: v.fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const variants = {
  primary: { bg: colors.board, fg: '#fff', border: colors.board },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.line },
  ghost: { bg: 'transparent', fg: colors.board, border: 'transparent' },
  danger: { bg: colors.surface, fg: colors.bad, border: colors.line },
};

export function IconButton({ name, onPress, color = colors.ink, size = 22, style, label }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: colors.line }, style]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

export function ProgressBar({ value, color = colors.chalk, track = 'rgba(255,255,255,0.18)', height = 8 }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

// A group of list rows inside one white panel, separated by thin lines (like iOS/Android settings).
export function Group({ children, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, style]}>
      {items.map((child, i) => (
        <View key={i} style={i > 0 && styles.groupDivider}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Row({ icon, iconColor = colors.board, title, subtitle, right, onPress, onLongPress }) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bg }]}
    >
      {icon && (
        <View style={styles.rowIcon}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {title}
        </Text>
        {!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
      </View>
      {right !== undefined ? right : onPress ? <Ionicons name="chevron-forward" size={18} color={colors.faint} /> : null}
    </Pressable>
  );
}

export function SectionTitle({ children, action, onAction }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function ScoreBadge({ score }) {
  if (score === undefined || score === null) {
    return (
      <View style={[styles.badge, { backgroundColor: colors.bg }]}>
        <Text style={[styles.badgeText, { color: colors.muted }]}>New</Text>
      </View>
    );
  }
  const c = scoreColors(score);
  return (
    <View style={[styles.badge, { backgroundColor: c.soft }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{score}%</Text>
    </View>
  );
}

export function scoreColors(score) {
  if (score >= 80) return { fg: colors.good, soft: colors.goodSoft };
  if (score >= 50) return { fg: colors.warn, soft: colors.warnSoft };
  return { fg: colors.bad, soft: colors.badSoft };
}

export function EmptyState({ icon, title, text, action, onAction }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={colors.board} />
      </View>
      <Text style={[type.heading, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.small, { textAlign: 'center', marginTop: 4, marginBottom: 14 }]}>{text}</Text>
      {action && <Button title={action} onPress={onAction} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.board, borderColor: colors.board },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  groupDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14, minHeight: 56 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.boardSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  rowSubtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  sectionAction: { fontSize: 14, fontWeight: '700', color: colors.board },
  badge: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill, marginLeft: 8 },
  badgeText: { fontSize: 13, fontWeight: '800' },
  empty: { alignItems: 'center', padding: 24, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  pillText: { fontSize: 12, fontWeight: '700', marginLeft: 5 },
  diff: { paddingVertical: 2, paddingHorizontal: 7, borderRadius: 6, marginRight: 6 },
  diffText: { fontSize: 11, fontWeight: '800' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, marginLeft: 8, paddingVertical: 10 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.boardSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
});

// Shows whether data is saved to the cloud, uploading, or waiting for internet.
export function SyncPill({ sync, onPress, dark }) {
  const map = {
    synced: { icon: 'cloud-done-outline', text: 'Synced', color: colors.good },
    syncing: { icon: 'sync-outline', text: `Syncing ${sync.pending}`, color: colors.board },
    offline: {
      icon: 'cloud-offline-outline',
      text: sync.pending ? `Offline, ${sync.pending} waiting` : 'Offline',
      color: colors.warn,
    },
    local: { icon: 'phone-portrait-outline', text: 'On this phone', color: colors.muted },
  };
  const m = map[sync.state] || map.synced;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={`Sync status: ${m.text}`}
      style={[styles.pill, dark && { backgroundColor: 'rgba(255,255,255,0.12)' }]}
    >
      <Ionicons name={m.icon} size={14} color={dark ? '#fff' : m.color} />
      <Text style={[styles.pillText, { color: dark ? '#fff' : m.color }]}>{m.text}</Text>
    </Pressable>
  );
}

const DIFF_COLORS = {
  Easy: { fg: colors.good, bg: colors.goodSoft },
  Medium: { fg: colors.warn, bg: colors.warnSoft },
  Hard: { fg: colors.bad, bg: colors.badSoft },
};

export function DifficultyTag({ level }) {
  if (!level) return null;
  const c = DIFF_COLORS[level] || DIFF_COLORS.Medium;
  return (
    <View style={[styles.diff, { backgroundColor: c.bg }]}>
      <Text style={[styles.diffText, { color: c.fg }]}>{level}</Text>
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder }) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        style={styles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        returnKeyType="search"
        autoCorrect={false}
      />
      {!!value && (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={18} color={colors.faint} />
        </Pressable>
      )}
    </View>
  );
}

// A horizontally scrolling row of filter chips.
export function ChipRow({ options, value, onChange, style }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={style} contentContainerStyle={{ paddingRight: 8 }}>
      {options.map((o) => {
        const label = typeof o === 'string' ? o : o.label;
        const v = typeof o === 'string' ? o : o.value;
        return (
          <View key={String(v)} style={{ marginRight: 8 }}>
            <Chip label={label} active={value === v} onPress={() => onChange(v)} />
          </View>
        );
      })}
    </ScrollView>
  );
}
