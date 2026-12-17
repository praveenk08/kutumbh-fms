/**
 * @file public/js/analytics.js
 * @description Renders demographic charts, village summary, and admin audit trail
 */

document.addEventListener('DOMContentLoaded', () => {
  loadAnalyticsData();
  loadAuditTrail();
});

async function loadAnalyticsData() {
  try {
    const res = await fetch('/api/v1/analytics/summary');
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    const { summary, genderStats, ageStats, rationStats, villageStats } = json.data;

    // 1. KPI Cards
    const totalMembers = genderStats.reduce((sum, item) => sum + Number(item.count || 0), 0);
    document.getElementById('kpiTotalFamilies').textContent = summary.totalFamilies || 0;
    document.getElementById('kpiVerifiedFamilies').textContent = summary.verifiedFamilies || 0;
    document.getElementById('kpiPendingFamilies').textContent = summary.pendingFamilies || 0;
    document.getElementById('kpiTotalMembers').textContent = totalMembers;

    // 2. Gender Pie Chart
    new Chart(document.getElementById('genderChart'), {
      type: 'doughnut',
      data: {
        labels: genderStats.map((g) => g.label),
        datasets: [{
          data: genderStats.map((g) => g.count),
          backgroundColor: ['#0d6efd', '#e83e8c', '#6c757d', '#ffc107'],
        }],
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } },
    });

    // 3. Age Bar Chart
    new Chart(document.getElementById('ageChart'), {
      type: 'bar',
      data: {
        labels: ageStats.map((a) => a.ageGroup),
        datasets: [{
          label: 'सदस्यों की संख्या',
          data: ageStats.map((a) => a.count),
          backgroundColor: '#198754',
          borderRadius: 6,
        }],
      },
      options: { responsive: true, plugins: { legend: { display: false } } },
    });

    // 4. Ration Card Pie Chart
    new Chart(document.getElementById('rationChart'), {
      type: 'pie',
      data: {
        labels: rationStats.map((r) => r.category),
        datasets: [{
          data: rationStats.map((r) => r.count),
          backgroundColor: ['#dc3545', '#fd7e14', '#20c997', '#adb5bd'],
        }],
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } },
    });

    // 5. Village / Tola Table
    const tbody = document.getElementById('villageTableBody');
    if (!villageStats.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-3 text-muted">कोई डेटा उपलब्ध नहीं</td></tr>';
      return;
    }

    tbody.innerHTML = villageStats.map((v) => `
      <tr>
        <td class="fw-semibold">${v.village}</td>
        <td>${v.tola}</td>
        <td><span class="badge bg-primary">${v.familiesCount}</span></td>
        <td class="fw-bold">${v.membersCount}</td>
        <td>${v.maleCount}</td>
        <td>${v.femaleCount}</td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Analytics load error:', err);
  }
}

async function loadAuditTrail() {
  const tbody = document.getElementById('auditLogsBody');
  try {
    const res = await fetch('/api/v1/auth/audit-logs');
    if (res.status === 403) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-3 text-warning">केवल ADMIN या PRADHAN ही ऑडिट लॉग देख सकते हैं।</td></tr>';
      return;
    }
    const json = await res.json();
    if (!json.success || !json.data.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-3 text-muted">अभी तक कोई लॉग दर्ज नहीं है।</td></tr>';
      return;
    }

    tbody.innerHTML = json.data.map((log) => `
      <tr>
        <td class="small text-muted">${new Date(log.created_at).toLocaleString('hi-IN')}</td>
        <td><span class="badge bg-info text-dark">${log.username}</span></td>
        <td><code class="fw-bold">${log.action}</code></td>
        <td class="small font-monospace">${log.target_token || '-'}</td>
        <td class="small">${log.details || '-'}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-3 text-danger">त्रुटि: ${err.message}</td></tr>`;
  }
}