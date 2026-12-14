/**
 * @file form-options.js
 * @description Shared bilingual (Hindi + English) dropdown options & "Other" custom input handler
 * for Kutumbh FMS forms (add-family.html & manage-family.html).
 */

const RELATIONSHIP_OPTIONS = [
  'स्वयं (Self)',
  'पत्नी (Wife)',
  'पति (Husband)',
  'पुत्र (Son)',
  'पुत्री (Daughter)',
  'पुत्रवधू (Daughter-in-law)',
  'दामाद (Son-in-law)',
  'पिता (Father)',
  'माता (Mother)',
  'भाई (Brother)',
  'बहन (Sister)',
  'भाभी (Sister-in-law)',
  'पोता (Grandson)',
  'पोती (Granddaughter)',
  'दादा (Grandfather)',
  'दादी (Grandmother)',
  'चाचा (Uncle)',
  'चाची (Aunt)',
  'भतीजा (Nephew)',
  'भतीजी (Niece)',
];

const EDUCATION_OPTIONS = [
  'निरक्षर (Illiterate)',
  'साक्षर (Literate - No Formal School)',
  'प्राथमिक - कक्षा 1 से 5 (Primary)',
  'उच्च प्राथमिक - कक्षा 6 से 8 (Middle)',
  'हाई स्कूल - 10वीं (High School)',
  'इंटरमीडिएट - 12वीं (Intermediate)',
  'आई.टी.आई. / डिप्लोमा (ITI / Diploma)',
  'स्नातक - B.A./B.Sc./B.Com (Graduate)',
  'तकनीकी स्नातक - B.Tech/BCA/BBA (Professional Graduate)',
  'परास्नातक - M.A./M.Sc./M.Com/MCA (Post Graduate)',
  'आंगनवाड़ी / प्री-स्कूल (Pre-School)',
];

const OCCUPATION_OPTIONS = [
  'कृषि / खेती (Agriculture / Farming)',
  'कृषि मजदूरी (Agricultural Labor)',
  'दैनिक मजदूरी / मनरेगा (Daily Wage / MGNREGA)',
  'राजमिस्त्री / निर्माण कार्य (Mason / Construction)',
  'गृहिणी (Homemaker / Housewife)',
  'छात्र / पढ़ाई (Student)',
  'सरकारी नौकरी (Government Job)',
  'निजी नौकरी (Private Job)',
  'स्वरोजगार / दुकान / व्यापार (Business / Shopkeeper)',
  'ड्राइवर / परिवहन (Driver / Transport)',
  'पशुपालन / डेयरी (Animal Husbandry / Dairy)',
  'हस्तशिल्प / कारीगर (Artisan / Handicraft)',
  'पेंशनभोगी / सेवानिवृत्त (Pensioner / Retired)',
  'बेरोजगार (Unemployed)',
  'आश्रित / बच्चा / बुजुर्ग (Dependent / Child / Elderly)',
];

/**
 * Generates HTML <option> tags with a default placeholder and "अन्य (Other)" at the end.
 */
function buildSelectOptionsHTML(optionsList, placeholder = '-- चुनें (Select) --') {
  const opts = optionsList.map((item) => `<option value="${item}">${item}</option>`).join('');
  return `<option value="">${placeholder}</option>${opts}<option value="OTHER">अन्य (Other)</option>`;
}

/**
 * Initializes all selects marked with [data-option-type] inside a container
 * and wires up automatic "Other" text input reveal.
 */
function initBilingualDropdowns(root = document) {
  root.querySelectorAll('select[data-option-type]').forEach((select) => {
    if (select.dataset.initialized === 'true') return;
    select.dataset.initialized = 'true';

    const type = select.dataset.optionType;
    if (type === 'relationship') {
      select.innerHTML = buildSelectOptionsHTML(RELATIONSHIP_OPTIONS, '-- संबंध चुनें --');
    } else if (type === 'education') {
      select.innerHTML = buildSelectOptionsHTML(EDUCATION_OPTIONS, '-- शिक्षा स्तर चुनें --');
    } else if (type === 'occupation') {
      select.innerHTML = buildSelectOptionsHTML(OCCUPATION_OPTIONS, '-- व्यवसाय चुनें --');
    }

    // Create paired custom text input right after the select
    const customInput = document.createElement('input');
    customInput.type = 'text';
    customInput.className = `${select.className.replace('form-select', 'form-control')} mt-1 d-none custom-other-input`;
    customInput.placeholder = 'अन्य विवरण लिखें (Specify Other)...';
    select.insertAdjacentElement('afterend', customInput);

    select.addEventListener('change', () => {
      if (select.value === 'OTHER') {
        customInput.classList.remove('d-none');
        customInput.required = select.required;
        customInput.focus();
      } else {
        customInput.classList.add('d-none');
        customInput.required = false;
        customInput.value = '';
      }
    });
  });
}

/**
 * Reads the final value from a select (returns custom text if "OTHER" is selected).
 */
function getDropdownValue(selectElement) {
  if (!selectElement) return null;
  if (selectElement.value === 'OTHER') {
    const customInput = selectElement.nextElementSibling;
    return customInput && customInput.value.trim() ? customInput.value.trim() : null;
  }
  return selectElement.value.trim() || null;
}

/**
 * Pre-selects a saved DB value in a bilingual dropdown.
 * If the saved value isn't in the preset list (or is legacy English like "Self" / "Business"),
 * it matches partial text or selects "OTHER" and fills the custom input.
 */
function setDropdownValue(selectElement, savedValue) {
  if (!selectElement) return;
  const customInput = selectElement.nextElementSibling;

  if (!savedValue) {
    selectElement.value = '';
    if (customInput) {
      customInput.classList.add('d-none');
      customInput.value = '';
    }
    return;
  }

  const normalized = savedValue.trim().toLowerCase();
  const options = Array.from(selectElement.options);

  // Exact or bilingual substring match (e.g., "Self" matches "स्वयं (Self)", "Business" matches "स्वरोजगार / दुकान / व्यापार (Business / Shopkeeper)")
  const matchedOption = options.find(
    (opt) =>
      opt.value &&
      opt.value !== 'OTHER' &&
      (opt.value.toLowerCase() === normalized || opt.value.toLowerCase().includes(`(${normalized})`) || opt.value.toLowerCase().includes(normalized))
  );

  if (matchedOption) {
    selectElement.value = matchedOption.value;
    if (customInput) {
      customInput.classList.add('d-none');
      customInput.value = '';
    }
  } else {
    selectElement.value = 'OTHER';
    if (customInput) {
      customInput.classList.remove('d-none');
      customInput.value = savedValue;
    }
  }
}

/**
 * Normalizes legacy gender values ("MALE", "FEMALE") to Hindi-English select options.
 */
function normalizeGenderForSelect(rawGender) {
  if (!rawGender) return 'पुरुष';
  const g = rawGender.trim().toUpperCase();
  if (g === 'MALE' || g === 'पुरुष') return 'पुरुष';
  if (g === 'FEMALE' || g === 'महिला') return 'महिला';
  return 'अन्य';
}