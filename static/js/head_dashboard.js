let currentLeaveId = null;
let studentsByLevelChart = null;
let weeklyAttendanceChart = null;

// تحميل البيانات عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadPendingLeaves();
    loadRecentActivities();
    loadCharts();
    startAutoRefresh();
});

// تحميل طلبات الإجازة المعلقة
async function loadPendingLeaves() {
    try {
        const response = await fetch('/api/head/pending_leaves');
        const data = await response.json();
        
        const tableBody = document.getElementById('pendingLeavesTableBody');
        const noLeavesMessage = document.getElementById('no-pending-leaves');
        const countBadge = document.getElementById('pending-leaves-count');
        
        if (data.success && data.leaves.length > 0) {
            tableBody.innerHTML = '';
            countBadge.textContent = data.leaves.length;
            
            data.leaves.forEach(leave => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="bg-primary rounded-circle p-2 me-3">
                                <i class="fas fa-user text-white"></i>
                            </div>
                            <div>
                                <strong>${leave.student_name}</strong>
                                <br>
                                <small class="text-muted">${leave.student_id}</small>
                            </div>
                        </div>
                    </td>
                    <td>${leave.course_name}</td>
                    <td>
                        <span class="badge bg-light text-dark">${leave.leave_date}</span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary" onclick="openLeaveActionModal(${leave.leave_id}, '${leave.student_name}', '${leave.course_name}', '${leave.leave_date}')">
                            <i class="fas fa-edit me-1"></i> معالجة
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            tableBody.style.display = '';
            noLeavesMessage.style.display = 'none';
        } else {
            tableBody.style.display = 'none';
            noLeavesMessage.style.display = 'block';
            countBadge.textContent = '0';
        }
    } catch (error) {
        console.error('Error loading pending leaves:', error);
    }
}

// تحميل النشاطات الحديثة
async function loadRecentActivities() {
    try {
        const response = await fetch('/api/head/recent_activities');
        const data = await response.json();
        
        const activitiesContainer = document.getElementById('recent-activities');
        
        if (data.success && data.activities.length > 0) {
            activitiesContainer.innerHTML = '';
            
            data.activities.forEach(activity => {
                const activityItem = document.createElement('div');
                activityItem.className = 'list-group-item d-flex align-items-center';
                activityItem.innerHTML = `
                    <div class="${activity.icon_class} rounded-circle p-2 me-3">
                        <i class="${activity.icon} text-white"></i>
                    </div>
                    <div class="flex-grow-1">
                        <strong>${activity.title}</strong>
                        <br>
                        <small class="text-muted">${activity.time}</small>
                    </div>
                    <span class="badge ${activity.badge_class}">${activity.badge_text}</span>
                `;
                activitiesContainer.appendChild(activityItem);
            });
        } else {
            activitiesContainer.innerHTML = `
                <div class="text-center py-4">
                    <i class="fas fa-info-circle fa-2x text-muted mb-2"></i>
                    <p class="text-muted">لا توجد نشاطات حديثة</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading recent activities:', error);
    }
}

// تحميل الرسوم البيانية
async function loadCharts() {
    try {
        // توزيع الطلاب حسب المستوى
        const levelResponse = await fetch('/api/head/students_by_level');
        if (levelResponse.ok) {
            const data = await levelResponse.json();
            if (data.success) {
                renderStudentsByLevelChart(data.data);
            }
        }

        // الحضور خلال الأسبوع
        const weeklyResponse = await fetch('/api/head/weekly_attendance');
        if (weeklyResponse.ok) {
            const data = await weeklyResponse.json();
            if (data.success) {
                renderWeeklyAttendanceChart(data.data);
            }
        }
    } catch (error) {
        console.error('Error loading charts:', error);
    }
}

// فتح نموذج معالجة طلب الإجازة
function openLeaveActionModal(leaveId, studentName, courseName, leaveDate) {
    currentLeaveId = leaveId;
    document.getElementById('leave-details').innerHTML = `
        <strong>الطالب:</strong> ${studentName}<br>
        <strong>المادة:</strong> ${courseName}<br>
        <strong>تاريخ الإجازة:</strong> ${leaveDate}
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('leaveActionModal'));
    modal.show();
}

// موافقة على طلب الإجازة
async function approveLeave() {
    if (!currentLeaveId) return;
    
    try {
        const response = await fetch(`/api/head/approve_leave/${currentLeaveId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                notes: document.getElementById('action-reason').value
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // إغلاق النموذج وإعادة التحميل
            bootstrap.Modal.getInstance(document.getElementById('leaveActionModal')).hide();
            loadPendingLeaves();
            loadRecentActivities();
            
            // عرض رسالة نجاح
            showToast('success', 'تمت الموافقة على طلب الإجازة بنجاح');
        } else {
            showToast('error', 'حدث خطأ أثناء المعالجة: ' + result.message);
        }
    } catch (error) {
        console.error('Error approving leave:', error);
        showToast('error', 'حدث خطأ أثناء المعالجة');
    }
}

// رفض طلب الإجازة
async function rejectLeave() {
    if (!currentLeaveId) return;
    
    try {
        const response = await fetch(`/api/head/reject_leave/${currentLeaveId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                notes: document.getElementById('action-reason').value
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            // إغلاق النموذج وإعادة التحميل
            bootstrap.Modal.getInstance(document.getElementById('leaveActionModal')).hide();
            loadPendingLeaves();
            loadRecentActivities();
            
            // عرض رسالة نجاح
            showToast('success', 'تم رفض طلب الإجازة بنجاح');
        } else {
            showToast('error', 'حدث خطأ أثناء المعالجة: ' + result.message);
        }
    } catch (error) {
        console.error('Error rejecting leave:', error);
        showToast('error', 'حدث خطأ أثناء المعالجة');
    }
}

// عرض توزيع الطلاب حسب المستوى
function renderStudentsByLevelChart(data) {
    const container = document.getElementById('students-by-level-chart');
    
    if (!data || data.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-chart-pie fa-2x text-muted mb-2"></i>
                <p class="text-muted">لا توجد بيانات</p>
            </div>
        `;
        return;
    }

    // إنشاء رسم بياني دائري
    const ctx = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(ctx);

    if (studentsByLevelChart) {
        studentsByLevelChart.destroy();
    }

    studentsByLevelChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: data.map(item => item.level_name),
            datasets: [{
                data: data.map(item => item.count),
                backgroundColor: [
                    '#667eea', '#764ba2', '#28a745', '#ffc107',
                    '#dc3545', '#6c757d', '#17a2b8', '#fd7e14'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    rtl: true
                }
            }
        }
    });
}

// عرض الحضور خلال الأسبوع
function renderWeeklyAttendanceChart(data) {
    const container = document.getElementById('weekly-attendance-chart');
    
    if (!data || data.length === 0) {
        container.innerHTML = `
            <div class="text-center py-4">
                <i class="fas fa-chart-line fa-2x text-muted mb-2"></i>
                <p class="text-muted">لا توجد بيانات</p>
            </div>
        `;
        return;
    }

    // إنشاء رسم بياني خطي
    const ctx = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(ctx);

    if (weeklyAttendanceChart) {
        weeklyAttendanceChart.destroy();
    }

    weeklyAttendanceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(item => item.day),
            datasets: [{
                label: 'عدد الحضور',
                data: data.map(item => item.attendance),
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                tension: 0.4,
                fill: true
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

// عرض رسائل التنبيه
function showToast(type, message) {
    // إنشاء عنصر toast ديناميكي
    const toastContainer = document.createElement('div');
    toastContainer.innerHTML = `
        <div class="toast align-items-center text-white bg-${type} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    
    document.body.appendChild(toastContainer);
    const toast = new bootstrap.Toast(toastContainer.querySelector('.toast'));
    toast.show();
    
    // إزالة العنصر بعد الاختفاء
    toastContainer.addEventListener('hidden.bs.toast', () => {
        toastContainer.remove();
    });
}

// التحديث التلقائي
function startAutoRefresh() {
    setInterval(() => {
        loadPendingLeaves();
        loadRecentActivities();
    }, 30000); // كل 30 ثانية
}