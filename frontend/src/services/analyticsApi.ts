import { api } from "./api";
import type { ProgressData, ProgressPeriod } from "../types/erp";

export async function fetchProgress(period: ProgressPeriod): Promise<ProgressData> {
  return api<ProgressData>(`Analytics/progress?period=${encodeURIComponent(period)}`);
}
