/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { LegacyDataset, LegacyValidationIssue, loadLegacyStoredData, validateLegacyDataset } from './legacyValidation';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface RepositoryLoadResult {
  data: LegacyDataset;
  writable: boolean;
  recoveredFromBackup: boolean;
  issues: LegacyValidationIssue[];
}

interface Envelope {
  schemaVersion: 1;
  revision: number;
  savedAt: string;
  data: LegacyDataset;
}

const PRIMARY_KEY = 'fgen_local_repository';
const BACKUP_KEY = 'fgen_local_repository_previous';

function parseEnvelope(raw: string | null): Envelope | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const candidate = value as Record<string, unknown>;
    if (candidate.schemaVersion !== 1 || !Number.isSafeInteger(candidate.revision) || Number(candidate.revision) < 1) return null;
    const validation = validateLegacyDataset(candidate.data);
    if (!validation.ok) return null;
    return { schemaVersion: 1, revision: Number(candidate.revision), savedAt: String(candidate.savedAt ?? ''), data: validation.data };
  } catch { return null; }
}

export class LocalRepository {
  constructor(private readonly storage: KeyValueStorage, private readonly expectedLegacyVersion: string) {}

  load(defaults: LegacyDataset): RepositoryLoadResult {
    const primaryRaw = this.storage.getItem(PRIMARY_KEY);
    const primary = parseEnvelope(primaryRaw);
    if (primary) return { data: primary.data, writable: true, recoveredFromBackup: false, issues: [] };
    const backup = parseEnvelope(this.storage.getItem(BACKUP_KEY));
    if (backup) return { data: backup.data, writable: true, recoveredFromBackup: true, issues: [] };
    if (primaryRaw !== null) return { data: defaults, writable: false, recoveredFromBackup: false, issues: [{ code: 'malformed_json', path: 'repository' }] };
    const legacy = loadLegacyStoredData(key => this.storage.getItem(key), this.expectedLegacyVersion, defaults);
    return { data: legacy.data, writable: legacy.writable, recoveredFromBackup: false, issues: legacy.issues };
  }

  save(data: LegacyDataset): boolean {
    const validation = validateLegacyDataset(data);
    if (!validation.ok) return false;
    const previous = parseEnvelope(this.storage.getItem(PRIMARY_KEY));
    // UI handlers may persist before changing React state; the following
    // effect sees the same value and must not rotate the recovery snapshot.
    if (previous && JSON.stringify(previous.data) === JSON.stringify(validation.data)) return true;
    const priorBackup = this.storage.getItem(BACKUP_KEY);
    try {
      if (previous) this.storage.setItem(BACKUP_KEY, JSON.stringify(previous));
      const envelope: Envelope = {
        schemaVersion: 1,
        revision: (previous?.revision ?? 0) + 1,
        savedAt: new Date().toISOString(),
        data: validation.data,
      };
      this.storage.setItem(PRIMARY_KEY, JSON.stringify(envelope));
      return true;
    } catch {
      // Restore backup pointer if the new snapshot could not be committed.
      try { if (priorBackup === null) this.storage.removeItem?.(BACKUP_KEY); else this.storage.setItem(BACKUP_KEY, priorBackup); } catch { /* existing snapshot remains authoritative */ }
      return false;
    }
  }
}

export const LOCAL_REPOSITORY_KEYS = { primary: PRIMARY_KEY, backup: BACKUP_KEY } as const;
