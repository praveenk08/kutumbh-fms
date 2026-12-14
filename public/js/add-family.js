/**
 * @file add-family.js
 * @description Standalone page logic for registering a new family & members with unified 8-field member layout
 */

const API_BASE = '/api/v1';

document.addEventListener('DOMContentLoaded', () => {
  initBilingualDropdowns(document);
  document.getElementById('addMemberRowBtn').addEventListener('click', addMemberRow);
  document.getElementById('standaloneAddFamilyForm').addEventListener('submit', handleFamilySubmit);
});

function addMemberRow() {
  const container = document.getElementById('membersRowsContainer');
  const index = container.children.length + 1;

  const card = document.createElement('div');
  card.className = 'card bg-light border mb-3 member-entry-card';
  card.innerHTML = `
    <div class="card-body py-3">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span class="badge bg-secondary">सदस्य #${index}</span>
        <button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('.member-entry-card').remove()">
          <i class="bi bi-trash"></i> हटाएं
        </button>
      </div>
      <!-- बिल्कुल manage-family.html जैसा ही 8-फ़ील्ड लेआउट -->
      <div class="row g-3">
        <div class="col-md-3">
          <label class="form-label small fw-semibold mb-1">पूरा नाम *</label>
          <input type="text" class="form-control form-control-sm m-name" required placeholder="सदस्य का नाम" />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold mb-1">मुखिया से संबंध *</label>
          <select class="form-select form-select-sm m-rel" data-option-type="relationship" required></select>
        </div>
        <div class="col-md-2">
          <label class="form-label small fw-semibold mb-1">लिंग *</label>
          <select class="form-select form-select-sm m-gender" required>
            <option value="महिला">महिला (Female)</option>
            <option value="पुरुष">पुरुष (Male)</option>
            <option value="अन्य">अन्य (Other)</option>
          </select>
        </div>
        <div class="col-md-1">
          <label class="form-label small fw-semibold mb-1">उम्र</label>
          <input type="number" class="form-control form-control-sm m-age" min="0" max="120" placeholder="उम्र" />
        </div>
        <div class="col-md-3">
          <label class="form-label small fw-semibold mb-1">शिक्षा स्तर</label>
          <select class="form-select form-select-sm m-edu" data-option-type="education"></select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">व्यवसाय (Occupation)</label>
          <select class="form-select form-select-sm m-occ" data-option-type="occupation"></select>
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">मोबाइल नंबर</label>
          <input type="text" class="form-control form-control-sm m-mobile" maxlength="10" placeholder="9838XXXXXX" />
        </div>
        <div class="col-md-4">
          <label class="form-label small fw-semibold mb-1">आधार अंतिम 4 अंक</label>
          <input type="text" class="form-control form-control-sm m-aadhar" maxlength="4" placeholder="1234" />
        </div>
      </div>
    </div>
  `;
  container.appendChild(card);
  initBilingualDropdowns(card);
}

async function handleFamilySubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('saveFamilyBtn');
  const alertBox = document.getElementById('pageAlertBox');
  const fd = new FormData(e.target);

  const membersData = [
    {
      fullName: fd.get('headName').trim(),
      relationshipWithHead: 'स्वयं (Self)',
      guardianOrFatherName: fd.get('guardianName').trim(),
      gender: fd.get('headGender'),
      age: fd.get('headAge') ? Number(fd.get('headAge')) : null,
      educationLevel: getDropdownValue(document.getElementById('headEducationSelect')),
      occupation: getDropdownValue(document.getElementById('headOccupationSelect')),
      mobileOriginal: fd.get('contactNumber') ? fd.get('contactNumber').trim() : null,
      aadharLastFour: fd.get('headAadhar') ? fd.get('headAadhar').trim() : null,
    },
  ];

  document.querySelectorAll('.member-entry-card').forEach((card) => {
    membersData.push({
      fullName: card.querySelector('.m-name').value.trim(),
      relationshipWithHead: getDropdownValue(card.querySelector('.m-rel')) || 'सदस्य',
      gender: card.querySelector('.m-gender').value,
      age: card.querySelector('.m-age').value ? Number(card.querySelector('.m-age').value) : null,
      educationLevel: getDropdownValue(card.querySelector('.m-edu')),
      occupation: getDropdownValue(card.querySelector('.m-occ')),
      mobileOriginal: card.querySelector('.m-mobile').value.trim() || null,
      aadharLastFour: card.querySelector('.m-aadhar').value.trim() || null,
    });
  });

  const payload = {
    familyData: {
      registerPageNo: fd.get('registerPageNo') || null,
      headName: fd.get('headName').trim(),
      guardianName: fd.get('guardianName').trim(),
      contactNumber: fd.get('contactNumber') || null,
      habitation: {
        village: fd.get('village').trim(),
        tolaMohalla: fd.get('tolaMohalla') || null,
      },
      socialCategory: fd.get('socialCategory') || 'ST',
      subCaste: fd.get('subCaste') || 'गोंड',
      economicProfile: {
        rationCardCategory: fd.get('rationCardCategory'),
        annualIncome: Number(fd.get('annualIncome')) || 0,
      },
    },
    membersData,
  };

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>सुरक्षित हो रहा है...';

  try {
    const res = await fetch(`${API_BASE}/families`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();

    if (!json.success) {
      const details = json.errors ? ` (${JSON.stringify(json.errors)})` : '';
      throw new Error(`${json.message}${details}`);
    }

    alertBox.className = 'alert alert-success';
    alertBox.innerHTML = `<strong>सफल!</strong> परिवार पंजीकृत हो गया (टोकन: <code>${json.data.familyToken}</code>)। सूची पर वापस जा रहे हैं...`;
    alertBox.classList.remove('d-none');

    setTimeout(() => {
      window.location.href = '/index.html';
    }, 1500);
  } catch (err) {
    alertBox.className = 'alert alert-danger';
    alertBox.innerHTML = `<strong>त्रुटि:</strong> ${err.message}`;
    alertBox.classList.remove('d-none');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-check2-circle me-1"></i>परिवार और सदस्य सुरक्षित करें';
  }
}