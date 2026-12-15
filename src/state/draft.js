export const DRAFT_KEY = 'spacebook:draft:v1';

function emptyDraft() {
  return { spaceId: null, date: '', startHour: 9, hours: 1, people: 1, serviceIds: [] };
}

function restore(raw) {
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || !Number.isSafeInteger(saved.data?.spaceId) ||
        saved.data.spaceId < 1) return emptyDraft();
    const { spaceId, date, startHour, hours, people, serviceIds } = saved.data;
    return {
      spaceId,
      date: typeof date === 'string' ? date : '',
      startHour: Number.isFinite(startHour) ? startHour : null,
      hours: Number.isFinite(hours) ? hours : null,
      people: Number.isFinite(people) ? people : null,
      serviceIds: Array.isArray(serviceIds) ? serviceIds.filter(id => typeof id === 'string') : [],
    };
  } catch {
    return emptyDraft();
  }
}

export function createDraftStore() {
  let raw = null;
  let storageAvailable = true;
  try {
    raw = localStorage.getItem(DRAFT_KEY);
  } catch {
    storageAvailable = false;
  }
  let draft = restore(raw);

  return {
    get draft() { return draft; },
    get storageAvailable() { return storageAvailable; },
    update(fields) {
      draft = { ...draft, ...fields };
      try {
        const next = JSON.stringify({ version: 1, data: draft });
        localStorage.setItem(DRAFT_KEY, next);
        raw = next;
        storageAvailable = true;
      } catch {
        storageAvailable = false;
      }
    },
    reset() {
      draft = emptyDraft();
      try {
        if (localStorage.getItem(DRAFT_KEY) === raw) localStorage.removeItem(DRAFT_KEY);
        raw = null;
        storageAvailable = true;
      } catch {
        storageAvailable = false;
      }
    },
  };
}
