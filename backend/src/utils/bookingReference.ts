/**
 * Generates human-readable, non-guessable reservation booking references (ADR-010, ADR-012).
 * Format: EVT-XXXXXX using unambiguous uppercase letters and digits (omitting 0/O/1/I).
 */

import crypto from 'node:crypto';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 6;

/**
 * Creates a cryptographically random booking reference like "EVT-9K4M2P".
 */
export function generateBookingReference(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return `EVT-${code}`;
}
