import { QueuedPhotoCheck, SavedFieldRecord } from "../types";

const HISTORY_KEY = "fasalguard_field_log_v1";
const QUEUE_KEY = "fasalguard_offline_queue_v1";

export function loadFieldLog(): SavedFieldRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as SavedFieldRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveFieldRecord(record: SavedFieldRecord): SavedFieldRecord[] {
  const existing = loadFieldLog().filter((r) => r.id !== record.id);
  const updated = [record, ...existing].slice(0, 25);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota issues cleanly
  }
  return updated;
}

export function deleteFieldRecord(id: string): SavedFieldRecord[] {
  const updated = loadFieldLog().filter((r) => r.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadQueuedChecks(): QueuedPhotoCheck[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedPhotoCheck[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePhotoCheck(item: QueuedPhotoCheck): QueuedPhotoCheck[] {
  const updated = [item, ...loadQueuedChecks()].slice(0, 10);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function removeQueuedCheck(id: string): QueuedPhotoCheck[] {
  const updated = loadQueuedChecks().filter((q) => q.id !== id);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
