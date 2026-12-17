// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddMeasurementInput {
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
}
export interface AddMeasurementOutput {
  id: string;
  measuredAt: string;
  weightKg: number | null;
  waistCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  thighCm: number | null;
}
export function addMeasurement(input: AddMeasurementInput = {}): Promise<AddMeasurementOutput> {
  return api.post<AddMeasurementOutput>(`/api/public/measurements`, input);
}

export interface DeleteAccountOutput {
  deleted: true | "__unknown__";
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteAccountOutput);
}

export interface FinishSessionInput {
  dayId: string;
  /**
   * @minItems 1
   * @maxItems 200
   */
  sets: {
    exerciseId: string;
    setNumber: number;
    reps: number;
    loadKg: number;
  }[];
}
export interface FinishSessionOutput {
  id: string;
  dayId: string | null;
  dayName: string;
  performedAt: string;
}
export function finishSession(input: FinishSessionInput): Promise<FinishSessionOutput> {
  return api.post<FinishSessionOutput>(`/api/public/sessions`, input);
}

export interface GetPlanOutput {
  days: {
    id: string;
    name: string;
    focus: string;
    exercises: {
      id: string;
      slug: string;
      name: string;
      sets: number;
      reps: string;
      restSeconds: number;
      loadKg: number | null;
    }[];
  }[];
}
export function getPlan(): Promise<GetPlanOutput> {
  return api.get<GetPlanOutput>(`/api/public/plan`);
}

export interface GetProfileOutput {
  profile: {
    fullName: string | null;
    age: number | null;
    heightCm: number | null;
    weightKg: number | null;
    experience: ("iniciante" | "intermediario" | "avancado" | "__unknown__") | null;
    goal: ("hipertrofia" | "emagrecimento" | "condicionamento" | "__unknown__") | null;
    daysPerWeek: number | null;
    focus:
      ("peito" | "costas" | "pernas" | "ombros" | "biceps" | "triceps" | "abdomen" | "cardio" | "__unknown__") | null;
    onboarded: boolean;
  } | null;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"profile":{"anyOf":{"object":{"props":{"experience":{"anyOf":{"string":{"enum":["iniciante","intermediario","avancado"]}}},"goal":{"anyOf":{"string":{"enum":["hipertrofia","emagrecimento","condicionamento"]}}},"focus":{"anyOf":{"string":{"enum":["peito","costas","pernas","ombros","biceps","triceps","abdomen","cardio"]}}}}}}}}}) as GetProfileOutput);
}

export interface ListCoachMessagesOutput {
  messages: {
    id: string;
    role: "user" | "assistant" | "__unknown__";
    text: string;
    actions: {
      title: string;
      ok: boolean;
      message: string;
    }[];
    createdAt: string;
  }[];
}
export function listCoachMessages(): Promise<ListCoachMessagesOutput> {
  return api.get<ListCoachMessagesOutput>(`/api/public/coach`).then((data) => _knownEnums(data, {"props":{"messages":{"items":{"props":{"role":{"enum":["user","assistant"]}}}}}}) as ListCoachMessagesOutput);
}

export interface ListExercisesOutput {
  exercises: {
    slug: string;
    name: string;
    group: "peito" | "costas" | "pernas" | "ombros" | "biceps" | "triceps" | "abdomen" | "cardio" | "__unknown__";
    groupLabel: string;
    muscles: string[];
    equipment: string;
    steps: string[];
    alternatives: string[];
    videoUrl: string;
  }[];
}
export function listExercises(): Promise<ListExercisesOutput> {
  return api.get<ListExercisesOutput>(`/api/public/exercises`).then((data) => _knownEnums(data, {"props":{"exercises":{"items":{"props":{"group":{"enum":["peito","costas","pernas","ombros","biceps","triceps","abdomen","cardio"]}}}}}}) as ListExercisesOutput);
}

export interface ListMeasurementsOutput {
  measurements: {
    id: string;
    measuredAt: string;
    weightKg: number | null;
    waistCm: number | null;
    chestCm: number | null;
    armCm: number | null;
    thighCm: number | null;
  }[];
}
export function listMeasurements(): Promise<ListMeasurementsOutput> {
  return api.get<ListMeasurementsOutput>(`/api/public/measurements`);
}

export interface ListSessionsOutput {
  sessions: {
    id: string;
    dayId: string | null;
    dayName: string;
    performedAt: string;
  }[];
}
export function listSessions(): Promise<ListSessionsOutput> {
  return api.get<ListSessionsOutput>(`/api/public/sessions`);
}

export interface ListSetLogsOutput {
  logs: {
    id: string;
    exerciseSlug: string;
    exerciseName: string;
    setNumber: number;
    reps: number;
    loadKg: number;
    performedAt: string;
  }[];
}
export function listSetLogs(): Promise<ListSetLogsOutput> {
  return api.get<ListSetLogsOutput>(`/api/public/set-logs`);
}

export interface SaveProfileInput {
  fullName: string;
  age: number;
  heightCm: number;
  weightKg: number;
  experience: "iniciante" | "intermediario" | "avancado";
  goal: "hipertrofia" | "emagrecimento" | "condicionamento";
  daysPerWeek: number;
  focus: ("peito" | "costas" | "pernas" | "ombros" | "biceps" | "triceps" | "abdomen" | "cardio") | null;
  rebuildPlan: boolean;
}
export interface SaveProfileOutput {
  fullName: string | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  experience: ("iniciante" | "intermediario" | "avancado" | "__unknown__") | null;
  goal: ("hipertrofia" | "emagrecimento" | "condicionamento" | "__unknown__") | null;
  daysPerWeek: number | null;
  focus:
    ("peito" | "costas" | "pernas" | "ombros" | "biceps" | "triceps" | "abdomen" | "cardio" | "__unknown__") | null;
  onboarded: boolean;
}
export function saveProfile(input: SaveProfileInput): Promise<SaveProfileOutput> {
  return api.put<SaveProfileOutput>(`/api/public/me`, input).then((data) => _knownEnums(data, {"props":{"experience":{"anyOf":{"string":{"enum":["iniciante","intermediario","avancado"]}}},"goal":{"anyOf":{"string":{"enum":["hipertrofia","emagrecimento","condicionamento"]}}},"focus":{"anyOf":{"string":{"enum":["peito","costas","pernas","ombros","biceps","triceps","abdomen","cardio"]}}}}}) as SaveProfileOutput);
}

export interface SendCoachMessageInput {
  text: string;
}
export interface SendCoachMessageOutput {
  reply: {
    id: string;
    role: "user" | "assistant" | "__unknown__";
    text: string;
    actions: {
      title: string;
      ok: boolean;
      message: string;
    }[];
    createdAt: string;
  };
}
export function sendCoachMessage(input: SendCoachMessageInput): Promise<SendCoachMessageOutput> {
  return api.post<SendCoachMessageOutput>(`/api/public/coach`, input).then((data) => _knownEnums(data, {"props":{"reply":{"props":{"role":{"enum":["user","assistant"]}}}}}) as SendCoachMessageOutput);
}

export interface SwapPlanExerciseInput {
  id: string;
  slug: string;
}
export interface SwapPlanExerciseOutput {
  id: string;
  slug: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  loadKg: number | null;
}
export function swapPlanExercise(input: SwapPlanExerciseInput): Promise<SwapPlanExerciseOutput> {
  const { id, ...rest } = input;
  return api.patch<SwapPlanExerciseOutput>(`/api/public/plan-exercises/${encodeURIComponent(String(id))}`, rest);
}
