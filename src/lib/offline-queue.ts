import type { QueuedRegistration, RegistrationFormData } from "@/types/database";

const DRAFT_KEY = "afcalink_registration_draft_v1";
const QUEUE_KEY = "afcalink_registration_queue_v1";

export function saveLocalDraft(data: RegistrationFormData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalDraft(): RegistrationFormData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as RegistrationFormData) : null;
  } catch {
    return null;
  }
}

export function clearLocalDraft(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function getOfflineQueue(): QueuedRegistration[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedRegistration[]) : [];
  } catch {
    return [];
  }
}

export function enqueueRegistration(
  data: RegistrationFormData,
  clientSubmissionId: string
): QueuedRegistration {
  const item: QueuedRegistration = {
    clientSubmissionId,
    data,
    state: "en_attente",
    createdAt: new Date().toISOString(),
  };
  const queue = getOfflineQueue().filter(
    (q) => q.clientSubmissionId !== clientSubmissionId
  );
  queue.push(item);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return item;
}

export function removeFromQueue(clientSubmissionId: string): void {
  if (typeof window === "undefined") return;
  const queue = getOfflineQueue().filter(
    (q) => q.clientSubmissionId !== clientSubmissionId
  );
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function syncOfflineQueue(): Promise<{
  synced: number;
  failed: number;
}> {
  const queue = getOfflineQueue();
  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...item.data,
          clientSubmissionId: item.clientSubmissionId,
          source: "offline_sync",
        }),
      });
      if (res.ok) {
        removeFromQueue(item.clientSubmissionId);
        synced += 1;
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return { synced, failed };
}
