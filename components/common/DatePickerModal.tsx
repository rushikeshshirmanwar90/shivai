import { Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface DatePickerModalProps {
  visible: boolean;
  value: Date | null;
  minimumDate?: Date;
  maximumDate?: Date;
  title?: string;
  onConfirm: (date: Date) => void;
  onClose: () => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const stripTime = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default function DatePickerModal({
  visible,
  value,
  minimumDate,
  maximumDate,
  title = 'Select Date',
  onConfirm,
  onClose,
}: DatePickerModalProps) {
  const initial = value || new Date();
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [selected, setSelected] = useState<Date | null>(value);

  // Re-sync when the modal opens for a different field
  useEffect(() => {
    if (visible) {
      const base = value || new Date();
      setViewMonth(base.getMonth());
      setViewYear(base.getFullYear());
      setSelected(value);
    }
  }, [visible, value]);

  const minDay = minimumDate ? stripTime(minimumDate) : null;
  const maxDay = maximumDate ? stripTime(maximumDate) : null;

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Build the grid cells (leading blanks + days)
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const goPrevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };

  const goNextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const isDisabled = (day: number) => {
    const d = stripTime(new Date(viewYear, viewMonth, day));
    if (minDay && d < minDay) return true;
    if (maxDay && d > maxDay) return true;
    return false;
  };

  const isSelected = (day: number) =>
    !!selected &&
    selected.getFullYear() === viewYear &&
    selected.getMonth() === viewMonth &&
    selected.getDate() === day;

  const isToday = (day: number) => {
    const t = new Date();
    return t.getFullYear() === viewYear && t.getMonth() === viewMonth && t.getDate() === day;
  };

  const handleConfirm = () => {
    if (selected) onConfirm(selected);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Selected date preview */}
          <View style={styles.previewBox}>
            <Ionicons name="calendar-outline" size={18} color="#1E3A5F" />
            <Text style={styles.previewText}>
              {selected
                ? selected.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
                : 'No date selected'}
            </Text>
          </View>

          {/* Month navigation */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={goPrevMonth} style={styles.navBtn}>
              <Ionicons name="chevron-back" size={22} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>{MONTHS[viewMonth]} {viewYear}</Text>
            <TouchableOpacity onPress={goNextMonth} style={styles.navBtn}>
              <Ionicons name="chevron-forward" size={22} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* Weekday row */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map(w => (
              <Text key={w} style={styles.weekday}>{w}</Text>
            ))}
          </View>

          {/* Day grid */}
          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <View key={`blank-${idx}`} style={styles.dayCell} />;
              }
              const disabled = isDisabled(day);
              const selectedDay = isSelected(day);
              return (
                <TouchableOpacity
                  key={day}
                  style={styles.dayCell}
                  disabled={disabled}
                  onPress={() => setSelected(new Date(viewYear, viewMonth, day))}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.dayInner,
                    selectedDay && styles.daySelected,
                    !selectedDay && isToday(day) && styles.dayToday,
                  ]}>
                    <Text style={[
                      styles.dayText,
                      disabled && styles.dayTextDisabled,
                      selectedDay && styles.dayTextSelected,
                    ]}>
                      {day}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, !selected && styles.confirmBtnDisabled]}
              onPress={handleConfirm}
              disabled={!selected}
            >
              <Text style={styles.confirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1F2937' },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
  },
  previewBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  previewText: { flex: 1, fontSize: 14, color: '#1E3A5F', fontWeight: '600' },
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center',
  },
  monthLabel: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekday: {
    flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#9CA3AF',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayInner: {
    width: 38, height: 38, borderRadius: 19,
    justifyContent: 'center', alignItems: 'center',
  },
  daySelected: { backgroundColor: '#1E3A5F' },
  dayToday: { borderWidth: 1.5, borderColor: '#1E3A5F' },
  dayText: { fontSize: 15, color: '#1F2937', fontWeight: '500' },
  dayTextDisabled: { color: '#D1D5DB' },
  dayTextSelected: { color: '#fff', fontWeight: '700' },
  footer: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: '#F3F4F6', alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#6B7280' },
  confirmBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: '#1E3A5F', alignItems: 'center',
  },
  confirmBtnDisabled: { backgroundColor: '#9CA3AF' },
  confirmText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
