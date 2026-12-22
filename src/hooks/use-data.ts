'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import type { ProfileData, DayData, StatisticsData } from '@/lib/types';
import { today } from '@/lib/utils';
export function useProfile() {
  return useQuery({ queryKey: ['profile'], queryFn: () => api<ProfileData>('/api/profile') });
}
export function useDate() {
  const profile = useProfile();
  const [selected, setSelected] = useState<string | null>(null);
  return [selected ?? today(profile.data?.profile?.timezone), setSelected] as const;
}
export function useDay(date: string) {
  return useQuery({
    queryKey: ['diary', date],
    queryFn: () => api<DayData>(`/api/diary?date=${date}`),
  });
}
export function useStatistics(date: string, days = 7) {
  return useQuery({
    queryKey: ['statistics', date, days],
    queryFn: () => api<StatisticsData>(`/api/statistics?end=${date}&days=${days}`),
  });
}
