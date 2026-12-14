/**
 * @file tokenGenerator.js
 * @description Unique Family Token & Member Reference ID Generator for Kutumbh FMS
 */

const crypto = require('crypto');

/**
 * Generates a unique family token in format: BAL-2026-XXXXXX
 * @param {string} [prefix='BAL']
 * @returns {string}
 */
function generateFamilyToken(prefix = process.env.DISTRICT_PREFIX || 'BAL') {
  const year = new Date().getFullYear();
  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${randomHex}`;
}

/**
 * Generates a unique member reference ID in format: <FAMILY_TOKEN>-M01, M02, etc.
 * @param {string} familyToken
 * @param {number} [sequenceNumber=1]
 * @returns {string}
 */
function generateMemberRefId(familyToken, sequenceNumber = 1) {
  const paddedSeq = String(sequenceNumber).padStart(2, '0');
  return `${familyToken}-M${paddedSeq}`;
}

module.exports = {
  generateFamilyToken,
  generateMemberRefId,
};