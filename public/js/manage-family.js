/**
 * @file manage-family.js
 * @description Dedicated page logic for Adding, Editing, Updating, and Removing Members + Head Succession
 */

const API_BASE = '/api/v1';

let pageState = {
  familyToken: null,
  familyData: null,
  members: [],
};

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  pageState.familyToken = params.get('token');

  if (!pageState.familyToken) {
    showPageAlert('परिवार टोकन नहीं मिला। कृपया मुख्य सूची से परिवार चुनें।', 'danger');
    return;
  }

  document.getElementById('navTokenLabel').textContent = `टोकन: ${pageState.familyToken}`;

  document.getElementById('addMemberPageForm').addEventListener('submit', handleAddMember);
  document.getElementById('editMemberForm').addEventListener('submit', handleEditMemberSubmit);
  document.getElementById('deleteMemberForm').addEventListener('submit', handleDeleteMemberSubmit);

  loadFamilyDetails();
});

async function loadFamilyDetails() {
  try {
    const res = await fetch(`${API_BASE}/families/${encodeURIComponent(pageState.familyToken)}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    pageState.familyData = json.data;
    pageState.members = json.data.members || [];

    renderFamilyHeader(json.data);
    renderMembersTable(json.data);
  } catch (err) {
    showPageAlert(`डेटा लोड त्रुटि: ${err.message}`, 'danger');
  }
}

function renderFamilyHeader(fam) {
  const badgeClass =
    fam.verification_status === 'VERIFIED' ? 'bg-success' : fam.verification_status === 'REJECTED' ? 'bg-danger' : 'bg-warning text-dark';

  document.getElementById('familyHeaderDetails').innerHTML = `
    <h5 class="fw-bold mb-1">${fam.head_name} <span class="badge ${badgeClass} ms-2">${fam.verification_status}</span></h5>
    <div class="small text-muted">
      <strong>टोकन:</strong> <code>${fam.family_token}</code> |
      <strong>अभिभावक:</strong> ${fam.guardian_name || '-'} |
      <strong>ग्राम:</strong> ${fam.village} |
      <strong>राशन कार्ड:</strong> ${fam.ration_card_category}
    </div>
  `;
}

function renderMembersTable(fam) {
  const tbody = document.getElementById('manageMembersBody');
  const members = fam.members || [];

  if (members.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-3 text-muted">कोई सक्रिय सदस्य नहीं।</td></tr>`;
    return;
  }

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
          <td>${m.aadhar_last_four ? `XXXX-${m.aadhar_last_four}` : '-'} ${m.mobile_original ? `| ${m.mobile_original}` : ''}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-warning text-dark me-1" onclick="openEditSection('${m.member_ref_id}')">
              <i class="bi bi-pencil"></i> एडिट
            </button>
            <button class="btn btn-sm btn-outline-danger" onclick="openDeleteSection('${m.member_ref_id}', ${isHead})">
              <i class="bi bi-trash"></i> हटाएं
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

// 1. Verification Status Update
async function updateVerification(status) {
  try {
    const res = await fetch(`${API_BASE}/families/${encodeURIComponent(pageState.familyToken)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, verifiedBy: 'Admin Panel' }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    showPageAlert(`सत्यापन स्थिति ${status} अपडेट की गई।`, 'success');
    loadFamilyDetails();
  } catch (err) {
    showPageAlert(`त्रुटि: ${err.message}`, 'danger');
  }
}

// 2. Add New Member
async function handleAddMember(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    fullName: fd.get('fullName').trim(),
    relationshipWithHead: fd.get('relationshipWithHead').trim(),
    gender: fd.get('gender'),
    age: fd.get('age') ? Number(fd.get('age')) : null,
    occupation: fd.get('occupation') ? fd.get('occupation').trim() : null,
    aadharLastFour: fd.get('aadharLastFour') ? fd.get('aadharLastFour').trim() : null,
  };

  try {
    const res = await fetch(`${API_BASE}/members/${encodeURIComponent(pageState.familyToken)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    e.target.reset();
    showPageAlert(`नया सदस्य (${json.data.memberRefId}) सफलतापूर्वक जोड़ा गया!`, 'success');
    loadFamilyDetails();
  } catch (err) {
    showPageAlert(`सदस्य जोड़ने में त्रुटि: ${err.message}`, 'danger');
  }
}

// 3. Edit Member Section
// Open Edit Member Section with guaranteed dropdown population & pre-selection
function openEditSection(memberRefId) {
  const member = pageState.members.find((m) => m.member_ref_id === memberRefId);
  if (!member) return;

  closeDeleteCard();

  const card = document.getElementById('editMemberCard');
  card.classList.remove('d-none');

  // 1. पहले सुनिश्चित करें कि Edit Card के अंदर सभी ड्रॉपडाउन विकल्पों से भरे हैं
  if (typeof initBilingualDropdowns === 'function') {
    initBilingualDropdowns(card);
  }

  // 2. सामान्य इनपुट फ़ील्ड भरें
  document.getElementById('editMemberRefId').value = member.member_ref_id;
  document.getElementById('editFullName').value = member.full_name || '';
  document.getElementById('editGender').value = normalizeGenderForSelect(member.gender);
  document.getElementById('editAge').value = member.age || '';
  document.getElementById('editMobile').value = member.mobile_original || '';
  document.getElementById('editAadhar').value = member.aadhar_last_four || '';

  // 3. अब तीनों ड्रॉपडाउन में सेव की हुई वैल्यू सेट करें
  setDropdownValue(document.getElementById('editRelationship'), member.relationship_with_head);
  setDropdownValue(document.getElementById('editEducation'), member.education_level || member.education);
  setDropdownValue(document.getElementById('editOccupation'), member.occupation);

  card.scrollIntoView({ behavior: 'smooth' });
}

function closeEditCard() {
  document.getElementById('editMemberCard').classList.add('d-none');
}

async function handleEditMemberSubmit(e) {
  e.preventDefault();
  const memberRefId = document.getElementById('editMemberRefId').value;

  const payload = {
    fullName: document.getElementById('editFullName').value.trim(),
    relationshipWithHead: document.getElementById('editRelationship').value.trim(),
    gender: document.getElementById('editGender').value,
    age: document.getElementById('editAge').value ? Number(document.getElementById('editAge').value) : null,
    educationLevel: document.getElementById('editEducation').value.trim() || null,
    occupation: document.getElementById('editOccupation').value.trim() || null,
    mobileOriginal: document.getElementById('editMobile').value.trim() || null,
    aadharLastFour: document.getElementById('editAadhar').value.trim() || null,
  };

  try {
    const res = await fetch(`${API_BASE}/members/${encodeURIComponent(memberRefId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    closeEditCard();
    showPageAlert(`सदस्य (${memberRefId}) की जानकारी अपडेट हो गई!`, 'success');
    loadFamilyDetails();
  } catch (err) {
    showPageAlert(`अपडेट त्रुटि: ${err.message}`, 'danger');
  }
}

// 4. Delete / Deactivate Member Section
function openDeleteSection(memberRefId, isHead) {
  const member = pageState.members.find((m) => m.member_ref_id === memberRefId);
  if (!member) return;

  closeEditCard();
  document.getElementById('delMemberRefId').value = member.member_ref_id;
  document.getElementById('delMemberLabel').textContent = `${member.full_name} (${member.member_ref_id})`;
  document.getElementById('delReason').value = '';
  document.getElementById('pageDeactivateFamilyCheck').checked = false;

  const successionBox = document.getElementById('pageHeadSuccessionBox');
  const newHeadSelect = document.getElementById('pageNewHeadSelect');

  if (isHead) {
    successionBox.classList.remove('d-none');
    const others = pageState.members.filter((m) => m.member_ref_id !== memberRefId);
    newHeadSelect.innerHTML =
      '<option value="">-- नया मुखिया चुनें --</option>' +
      others.map((m) => `<option value="${m.member_ref_id}">${m.full_name} (${m.relationship_with_head})</option>`).join('');
  } else {
    successionBox.classList.add('d-none');
  }

  const card = document.getElementById('deleteMemberCard');
  card.classList.remove('d-none');
  card.scrollIntoView({ behavior: 'smooth' });
}

function closeDeleteCard() {
  document.getElementById('deleteMemberCard').classList.add('d-none');
}

async function handleDeleteMemberSubmit(e) {
  e.preventDefault();
  const memberRefId = document.getElementById('delMemberRefId').value;
  const lifeEventFlag = document.getElementById('delLifeEvent').value;
  const reason = document.getElementById('delReason').value.trim();
  const newHeadMemberRefId = document.getElementById('pageNewHeadSelect').value || null;
  const deactivateEntireFamily = document.getElementById('pageDeactivateFamilyCheck').checked;

  try {
    const res = await fetch(`${API_BASE}/members/${encodeURIComponent(memberRefId)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason,
        lifeEventFlag,
        newHeadMemberRefId,
        deactivateEntireFamily,
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    closeDeleteCard();
    showPageAlert(`कार्रवाई सफल: ${json.data.action}`, 'success');
    loadFamilyDetails();
  } catch (err) {
    showPageAlert(`हटाने में त्रुटि: ${err.message}`, 'danger');
  }
}

function showPageAlert(message, type = 'info') {
  const box = document.getElementById('manageAlertBox');
  box.className = `alert alert-${type}`;
  box.textContent = message;
  box.classList.remove('d-none');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
