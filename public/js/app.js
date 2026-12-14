/**
 * @file app.js
 * @description Kutumbh FMS Dashboard with DataTables & Read-Only View Popup
 */

const API_BASE = '/api/v1';

let state = {
  dataTableInstance: null,
};

let viewFamilyModal;

document.addEventListener('DOMContentLoaded', () => {
  viewFamilyModal = new bootstrap.Modal(document.getElementById('viewFamilyModal'));
  bindEvents();
  loadFamilies();
});

function bindEvents() {
  document.getElementById('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadFamilies();
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    document.getElementById('filterForm').reset();
    loadFamilies();
  });

  document.getElementById('importCensusForm').addEventListener('submit', handleCensusImport);
}

async function loadFamilies() {
  const village = document.getElementById('villageFilter').value.trim();
  const rationCardCategory = document.getElementById('rationFilter').value;
  const verificationStatus = document.getElementById('statusFilter').value;

  const params = new URLSearchParams({ page: 1, limit: 500 });
  if (village) params.append('village', village);
  if (rationCardCategory) params.append('rationCardCategory', rationCardCategory);
  if (verificationStatus) params.append('verificationStatus', verificationStatus);

  try {
    const res = await fetch(`${API_BASE}/families?${params.toString()}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    const records = json.data.records || [];
    updateSummaryCards(records);
    renderDataTable(records);
  } catch (err) {
    showAlert(`डेटा लोड करने में त्रुटि: ${err.message}`, 'danger');
  }
}

function updateSummaryCards(records) {
  document.getElementById('statTotalFamilies').textContent = records.length;
  document.getElementById('statVerified').textContent = records.filter((r) => r.verification_status === 'VERIFIED').length;
  document.getElementById('statPending').textContent = records.filter((r) => r.verification_status === 'PENDING').length;
  document.getElementById('statTotalMembers').textContent = records.reduce((sum, r) => sum + (Number(r.total_members) || 0), 0);
}

function renderDataTable(families) {
  if (state.dataTableInstance) {
    state.dataTableInstance.destroy();
  }

  const tbody = document.getElementById('familiesTableBody');
  tbody.innerHTML = families
    .map((fam) => {
      const statusBadge =
        fam.verification_status === 'VERIFIED'
          ? '<span class="badge bg-success">VERIFIED</span>'
          : fam.verification_status === 'REJECTED'
          ? '<span class="badge bg-danger">REJECTED</span>'
          : '<span class="badge bg-warning text-dark">PENDING</span>';

      return `
        <tr>
          <td><span class="token-badge">${fam.family_token}</span></td>
          <td class="fw-semibold">${fam.head_name}</td>
          <td>${fam.guardian_name || '-'}</td>
          <td>${fam.village || '-'} ${fam.tola_mohalla ? `(${fam.tola_mohalla})` : ''}</td>
          <td><span class="badge bg-secondary">${fam.ration_card_category || 'NONE'}</span></td>
          <td class="text-center fw-bold">${fam.total_members}</td>
          <td>${statusBadge}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-info me-1" onclick="openViewPopup('${fam.family_token}')" title="केवल विवरण देखें">
              <i class="bi bi-eye"></i> देखें
            </button>
            <a href="/manage-family.html?token=${encodeURIComponent(fam.family_token)}" class="btn btn-sm btn-outline-primary" title="एडिट / अपडेट / सदस्य जोड़ें">
              <i class="bi bi-pencil-square"></i> एडिट / अपडेट
            </a>
          </td>
        </tr>
      `;
    })
    .join('');

  state.dataTableInstance = $('#familiesDataTable').DataTable({
    pageLength: 10,
    lengthMenu: [10, 25, 50, 100],
    order: [],
    language: {
      search: 'त्वरित खोजें:',
      lengthMenu: '_MENU_ रिकॉर्ड प्रति पेज',
      info: '_TOTAL_ में से _START_ से _END_ तक दिख रहे हैं',
      infoEmpty: 'कोई रिकॉर्ड उपलब्ध नहीं',
      zeroRecords: 'कोई मिलता-जुलता रिकॉर्ड नहीं मिला',
      paginate: {
        first: 'पहला',
        last: 'अंतिम',
        next: 'अगला',
        previous: 'पिछला',
      },
    },
  });
}

// =========================================================
// READ-ONLY VIEW POPUP
// =========================================================
async function openViewPopup(familyToken) {
  try {
    const res = await fetch(`${API_BASE}/families/${familyToken}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    const fam = json.data;
    const members = fam.members || [];

    document.getElementById('viewModalTitle').textContent = `परिवार विवरण: ${fam.head_name} (${fam.family_token})`;
    document.getElementById('goToManagePageBtn').href = `/manage-family.html?token=${encodeURIComponent(fam.family_token)}`;

    document.getElementById('viewFamilyMeta').innerHTML = `
      <div class="row g-2 small">
        <div class="col-md-6"><strong>मुखिया:</strong> ${fam.head_name}</div>
        <div class="col-md-6"><strong>अभिभावक / पिता:</strong> ${fam.guardian_name || '-'}</div>
        <div class="col-md-6"><strong>पता:</strong> ग्राम ${fam.village}, ब्लॉक ${fam.block}, जिला ${fam.district}</div>
        <div class="col-md-6"><strong>राशन कार्ड:</strong> ${fam.ration_card_category} | <strong>स्थिति:</strong> ${fam.verification_status}</div>
      </div>
    `;

    const tbody = document.getElementById('viewMembersBody');
    if (members.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">कोई सक्रिय सदस्य नहीं।</td></tr>`;
    } else {
      tbody.innerHTML = members
        .map((m) => {
          const isHead = m.relationship_with_head === 'स्वयं' || m.full_name === fam.head_name;
          return `
            <tr class="${isHead ? 'table-primary' : ''}">
              <td><code>${m.member_ref_id}</code></td>
              <td class="fw-semibold">${m.full_name} ${isHead ? '<span class="badge bg-primary ms-1">मुखिया</span>' : ''}</td>
              <td>${m.relationship_with_head}</td>
              <td>${m.gender} ${m.age ? `(${m.age} वर्ष)` : ''}</td>
              <td>${m.education_level || m.education || '-'} / ${m.occupation || '-'}</td>
              <td>${m.aadhar_last_four ? `XXXX-${m.aadhar_last_four}` : '-'}</td>
            </tr>
          `;
        })
        .join('');
    }

    viewFamilyModal.show();
  } catch (err) {
    showAlert(`विवरण लोड करने में त्रुटि: ${err.message}`, 'danger');
  }
}

async function handleCensusImport(e) {
  e.preventDefault();
  const fileInput = document.getElementById('censusFileInput');
  if (!fileInput.files.length) return;

  const formData = new FormData();
  formData.append('file', fileInput.files[0]);

  const btn = document.getElementById('importSubmitBtn');
  const resultBox = document.getElementById('importResultBox');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>इम्पोर्ट हो रहा है...';

  try {
    const res = await fetch(`${API_BASE}/census/import`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();

    resultBox.classList.remove('d-none', 'alert-danger', 'alert-info');
    if (json.success) {
      resultBox.classList.add('alert-success');
      resultBox.innerHTML = `<strong>इम्पोर्ट सफल!</strong><br/>प्रोसेस्ड रिकॉर्ड: ${JSON.stringify(json.data)}`;
      loadFamilies();
    } else {
      resultBox.classList.add('alert-danger');
      resultBox.textContent = json.message;
    }
  } catch (err) {
    resultBox.classList.remove('d-none');
    resultBox.classList.add('alert-danger');
    resultBox.textContent = err.message;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-cloud-upload me-1"></i>अपलोड और इम्पोर्ट करें';
  }
}

function showAlert(message, type = 'info') {
  const box = document.getElementById('alertBox');
  box.className = `alert alert-${type} alert-dismissible fade show`;
  document.getElementById('alertMessage').textContent = message;
  box.classList.remove('d-none');
  setTimeout(hideAlert, 5000);
}

function hideAlert() {
  document.getElementById('alertBox').classList.add('d-none');
}