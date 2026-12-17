import { useQuery } from "@tanstack/react-query";

import { getPlan, getProfile, listCoachMessages, listExercises, listMeasurements, listSessions, listSetLogs } from "./api.gen";

export const keys = {
  profile: ["profile"] as const,
  plan: ["plan"] as const,
  sessions: ["sessions"] as const,
  logs: ["logs"] as const,
  measurements: ["measurements"] as const,
  exercises: ["exercises"] as const,
  coach: ["coach"] as const,
};

export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: getProfile, retry: false });
export const usePlan = () => useQuery({ queryKey: keys.plan, queryFn: async () => (await getPlan()).days });
export const useSessions = () => useQuery({ queryKey: keys.sessions, queryFn: async () => (await listSessions()).sessions });
export const useSetLogs = () => useQuery({ queryKey: keys.logs, queryFn: async () => (await listSetLogs()).logs });
export const useMeasurements = () => useQuery({ queryKey: keys.measurements, queryFn: async () => (await listMeasurements()).measurements });
// The library is fixed content: fetched once per launch.
export const useExercises = () => useQuery({ queryKey: keys.exercises, queryFn: async () => (await listExercises()).exercises, staleTime: Infinity });
export const useCoachMessages = () => useQuery({ queryKey: keys.coach, queryFn: async () => (await listCoachMessages()).messages });
