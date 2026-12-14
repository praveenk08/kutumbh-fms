/**
 * @file familyValidation.js
 * @description Zod validation schemas for Kutumbh FMS requests (Upgraded with Census Fields).
 */

const { z } = require('zod');

// 1. Member Creation Schema (Admin Panel + Census Fields)
const memberSchema = z.object({
  fullName: z.string().trim().min(2, 'सदस्य का नाम कम से कम 2 अक्षरों का होना चाहिए'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'पुरुष', 'महिला', 'अन्य'], {
    errorMap: () => ({ message: 'Gender must be MALE, FEMALE, OTHER, पुरुष, महिला, or अन्य' })
  }),
  dob: z.string().optional().nullable(),
  age: z.number().int().nonnegative().optional().nullable(),
  ageGroup: z.string().optional().nullable(),
  relationshipWithHead: z.string().optional().default('स्वयं'),
  guardianOrFatherName: z.string().optional().nullable(),
  maritalStatus: z.string().optional().nullable(),
  
  // शिक्षा और व्यवसाय
  literacyStatus: z.string().optional().nullable(),
  educationalQualification: z.string().optional().nullable(),
  educationLevel: z.string().optional().nullable(),
  education: z.string().optional().nullable(),
  primaryOccupation: z.string().optional().nullable(),
  occupation: z.string().optional().nullable(),
  serviceSector: z.string().optional().nullable(),
  
  // संपर्क और पहचान
  mobileMasked: z.string().optional().nullable(),
  mobileOriginal: z.string().optional().nullable(),
  aadharLastFour: z.string().max(4, 'आधार के केवल अंतिम 4 अंक दर्ज करें').optional().nullable(),
  
  // कल्याणकारी योजनाएं और स्थिति
  currentResidenceStatus: z.string().optional().default('गांव में'),
  lifeEventFlag: z.string().optional().default('सक्रिय'),
  specialWelfareCategory: z.string().optional().nullable(),
  documentsStatus: z.string().optional().nullable(),
  benefitsAvailed: z.string().optional().nullable(),
  
  // वंशावली और रिमार्क
  surnameSymmetryId: z.string().optional().nullable(),
  uniqueDisplayTag: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

// 2. Member Update Schema (सभी फ़ील्ड्स वैकल्पिक)
const updateMemberSchema = memberSchema.partial();

// 3. Family Registration Schema (Admin Panel + Census Fields)
const registerFamilySchema = z.object({
  familyData: z.object({
    registerPageNo: z.string().optional().nullable(),
    headName: z.string().trim().min(2, 'परिवार प्रमुख का नाम अनिवार्य है'),
    guardianName: z.string().trim().min(2, 'अभिभावक/पिता का नाम अनिवार्य है'),
    contactNumber: z.string().optional().nullable(),
    
    // भौगोलिक स्थान (Habitation)
    habitation: z.object({
      state: z.string().optional().default('उत्तर प्रदेश'),
      district: z.string().optional().default('बलिया'),
      tehsil: z.string().optional().default('बलिया'),
      block: z.string().optional().default('दुबहड़'),
      gramPanchayat: z.string().optional().default('रुस्तमपुर'),
      village: z.string().trim().min(1, 'ग्राम का नाम अनिवार्य है'),
      habitationName: z.string().optional().nullable(),
      tolaMohalla: z.string().optional().nullable(),
    }),
    
    // सामाजिक और आर्थिक प्रोफ़ाइल
    socialCategory: z.string().optional().default('ST'),
    subCaste: z.string().optional().default('गोंड'),
    economicProfile: z.object({
      rationCardCategory: z.string().optional().default('NONE'),
      annualIncome: z.number().nonnegative().optional().default(0),
    }).optional().default({}),
    
    // सर्वे मेटाडेटा
    surveyDate: z.string().optional().nullable(),
    updatedBy: z.string().optional().default('ADMIN'),
  }),
  membersData: z.array(memberSchema).min(1, 'परिवार में कम से कम 1 सदस्य अनिवार्य है'),
});

// 4. Verification Status Schema
const verifyStatusSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED', 'PENDING']),
  verifiedBy: z.string().optional().default('ADMIN'),
});

// 5. Member Deletion & Succession Schema
const removeMemberSchema = z.object({
  reason: z.string().min(2, 'कारण लिखना अनिवार्य है').optional().default('Administrative removal'),
  lifeEventFlag: z.enum(['निष्क्रिय', 'मृत', 'विवाह/ससुराल', 'प्रवासी', 'हटाया गया']).optional().default('निष्क्रिय'),
  newHeadMemberRefId: z.string().optional().nullable(),
  deactivateEntireFamily: z.boolean().optional().default(false),
});

module.exports = {
  memberSchema,
  updateMemberSchema,
  registerFamilySchema,
  verifyStatusSchema,
  removeMemberSchema,
};