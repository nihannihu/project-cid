export interface ChargeSheetPayload {
  caseId: 'CID-MH-2026-0418';
  squadId?: string;
  count1Accused: string;
  count1Method: string;
  count1Time: string;
  count1Motive: string;
  count1Exhibits: string[];
  count2Accused: string;
  count2Action: string;
  count2Exhibits: string[];
  count3Accused: string;
  count3Action: string;
  count3Exhibits: string[];
}

export interface VerificationResult {
  ok: boolean;
  code: 'COMMITTED' | 'MAGISTRATE_REJECTION' | 'DEFICIENCY';
  title: string;
  reason: string;
  credibilityPenalty: number;
}

export interface SquadMicroSeed {
  caseId: string;
  squadId: string;
  pinOffsetDay: number;
  fastagSecondOffset: number;
  notchFrequencyHz: number;
}

/**
 * Deterministic FNV-1a micro-seed generator so squads cannot copy-paste
 * exact timestamps/pins from external spoilers on global leaderboards.
 */
export function deriveSquadMicroSeed(caseId: string, squadId: string): SquadMicroSeed {
  const input = `${caseId}::${squadId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    caseId,
    squadId,
    pinOffsetDay: hash % 9,
    fastagSecondOffset: (hash >> 8) % 55,
    notchFrequencyHz: 170 + ((hash >> 16) % 25),
  };
}
