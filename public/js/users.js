/**
 * @file public/js/users.js
 * @description Admin User Management (Create, Toggle Status, Reset Password)
 */
let resetModal;

document.addEventListener('DOMContentLoaded', () => {
  resetModal = new bootstrap.Modal(document.getElementById('resetModal'));
  loadUsers();

  document.getElementById('createUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/auth/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: document.getElementById('newUsername').value.trim(),
          fullName: document.getElementById('newFullName').value.trim(),
          role: document.getElementById('newRole').value,
          password: document.getElementById('newPassword').value,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);

      showAlert(json.message, 'success');
      e.target.reset();
      loadUsers();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  });
});

function showAlert(message, type = 'success') {
  const box = document.getElementById('userAlert');
  box.className = `alert alert-${type}`;
  box.textContent = message;
  box.classList.remove('d-none');
  setTimeout(() => box.classList.add('d-none'), 4000);
}

async function loadUsers() {
  const tbody = document.getElementById('usersTableBody');
  try {
    const res = await fetch('/api/v1/auth/users');
    if (res.status === 403) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-danger">यह पेज केवल ADMIN के लिए उपलब्ध है।</td></tr>';
      return;
    }
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    tbody.innerHTML = json.data.map((u) => `
      <tr>
        <td class="fw-semibold font-monospace">${u.username}</td>
        <td>${u.full_name}</td>
        <td><span class="badge ${u.role === 'ADMIN' ? 'bg-danger' : u.role === 'PRADHAN' ? 'bg-primary' : 'bg-info text-dark'}">${u.role}</span></td>
        <td>
          <span class="badge ${u.is_active ? 'bg-success' : 'bg-secondary'}">
            ${u.is_active ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td class="text-end">
          <button class="btn btn-outline-warning btn-sm me-1" onclick="openResetModal(${u.id})">
            <i class="bi bi-key"></i>
          </button>
          <button class="btn btn-outline-${u.is_active ? 'danger' : 'success'} btn-sm"
            onclick="toggleUserStatus(${u.id}, '${u.full_name.replace(/'/g, "\\'")}', '${u.role}', ${u.is_active ? 0 : 1})">
            ${u.is_active ? 'निष्क्रिय करें' : 'सक्रिय करें'}
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-danger">${err.message}</td></tr>`;
  }
}

async function toggleUserStatus(id, fullName, role, isActive) {
  try {
    const res = await fetch(`/api/v1/auth/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, role, isActive }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    showAlert(json.message, 'success');
    loadUsers();
  } catch (err) {
    showAlert(err.message, 'danger');
  }
}

function openResetModal(id) {
  document.getElementById('resetUserId').value = id;
  document.getElementById('resetNewPassword').value = '';
  resetModal.show();
}

async function submitPasswordReset() {
  const id = document.getElementById('resetUserId').value;
  const newPassword = document.getElementById('resetNewPassword').value;
  try {
    const res = await fetch(`/api/v1/auth/users/${id}/reset-password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    resetModal.hide();
    showAlert(json.message, 'success');
  } catch (err) {
    showAlert(err.message, 'danger');
  }
}