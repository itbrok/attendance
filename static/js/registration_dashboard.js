// تحميل البيانات عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadRecentRegistrations();
    loadRegistrationChart();
    startAutoRefresh();
});

// تحميل آخر التسجيلات
async function loadRecentRegistrations() {
    try {
        const response = await fetch('/api/registration/recent_registrations');
        const data = await response.json();
        
        const container = document.getElementById('recent-registrations');
        
        if (data.success && data.registrations.length > 0) {
            let html = '';
            data.registrations.forEach(registration => {
                html += `
                    <div class="alert alert-light mb-2">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <strong>${registration.student_name}</strong><br>
                                <small class="text-muted">${registration.department} - ${registration.level}</small>
                            </div>
                            <span class="badge bg-success">${registration.registration_date}</span>
                        </div>
                    </div>
                `;
            });
            container.innerHTML = html;
        } else {
            container.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-user-plus fa-2x text-muted mb-2"></i>
                    <p class="text-muted">لا توجد تسجيلات حديثة</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading recent registrations:', error);
    }
}

// تحميل الرسم البياني للتسجيلات
function loadRegistrationChart() {
    const ctx = document.getElementById('registrationChart').getContext('2d');
    
    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['المستوى الأول', 'المستوى الثاني', 'المستوى الثالث', 'المستوى الرابع', 'المستوى الخامس', 'المستوى السادس'],
            datasets: [{
                label: 'عدد الطلاب',
                data: [245, 218, 192, 185, 210, 198],
                backgroundColor: [
                    '#667eea', '#764ba2', '#28a745', '#ffc107', '#dc3545', '#6c757d'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// التحديث التلقائي
function startAutoRefresh() {
    setInterval(() => {
        loadRecentRegistrations();
    }, 60000); // كل دقيقة
}