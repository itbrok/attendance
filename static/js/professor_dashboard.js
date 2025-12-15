let currentCourseId = null;
let attendanceChart = null;

// تحميل البيانات عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadUpcomingSessions();
    loadAlerts();
    loadAssignedCourses();
    loadAttendanceStats();
    startAutoRefresh();
});

// تحميل الحصص القادمة
async function loadUpcomingSessions() {
    try {
        showElement('upcoming-sessions-loading');
        hideElement('upcoming-sessions-content');
        hideElement('no-sessions-message');

        const response = await fetch('/api/professor/upcoming_sessions');
        const data = await response.json();

        hideElement('upcoming-sessions-loading');

        if (data.success && data.sessions.length > 0) {
            const tbody = document.getElementById('sessions-table-body');
            tbody.innerHTML = '';

            data.sessions.forEach(session => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="bg-primary rounded-circle p-2 me-3">
                                <i class="fas fa-book text-white"></i>
                            </div>
                            <div>
                                <strong>${session.course_name}</strong>
                                <br>
                                <small class="text-muted">${session.course_type}</small>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span class="badge bg-primary">${session.time}</span>
                    </td>
                    <td>
                        <span class="badge ${session.room_type === 'مختبر' ? 'bg-warning' : 'bg-info'}">
                            ${session.room}
                        </span>
                    </td>
                    <td>
                        <span class="badge bg-secondary">${session.student_count} طالب</span>
                    </td>
                    <td>
                        <button class="btn btn-primary btn-sm" onclick="openStartSessionModal(${session.course_id}, '${session.course_name}')">
                            <i class="fas fa-play me-1"></i> بدء الحصة
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });

            showElement('upcoming-sessions-content');
        } else {
            showElement('no-sessions-message');
        }
    } catch (error) {
        console.error('Error loading sessions:', error);
        hideElement('upcoming-sessions-loading');
        showElement('no-sessions-message');
    }
}

// تحميل التنبيهات
async function loadAlerts() {
    try {
        showElement('alerts-loading');
        hideElement('alerts-content');
        hideElement('no-alerts-message');

        const response = await fetch('/api/professor/alerts');
        const data = await response.json();

        hideElement('alerts-loading');

        if (data.success && data.alerts.length > 0) {
            const alertsList = document.getElementById('alerts-list');
            alertsList.innerHTML = '';

            data.alerts.forEach(alert => {
                const alertItem = document.createElement('div');
                alertItem.className = 'list-group-item';
                alertItem.innerHTML = `
                    <div class="d-flex align-items-center">
                        <div class="${alert.icon_class} rounded-circle p-2 me-3">
                            <i class="${alert.icon} text-white"></i>
                        </div>
                        <div class="flex-grow-1">
                            <strong>${alert.title}</strong>
                            <br>
                            <small class="text-muted">${alert.time}</small>
                        </div>
                        ${alert.badge ? `<span class="badge ${alert.badge_class}">${alert.badge}</span>` : ''}
                    </div>
                `;
                alertsList.appendChild(alertItem);
            });

            showElement('alerts-content');
        } else {
            showElement('no-alerts-message');
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
        hideElement('alerts-loading');
        showElement('no-alerts-message');
    }
}

// تحميل المواد الموكلة
async function loadAssignedCourses() {
    try {
        showElement('courses-loading');
        hideElement('courses-content');
        hideElement('no-courses-message');

        const response = await fetch('/api/professor/assigned_courses');
        const data = await response.json();

        hideElement('courses-loading');

        if (data.success && data.courses.length > 0) {
            const coursesList = document.getElementById('courses-list');
            coursesList.innerHTML = '';

            data.courses.forEach(course => {
                const courseItem = document.createElement('div');
                courseItem.className = 'list-group-item';
                courseItem.innerHTML = `
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <strong>${course.course_name}</strong>
                            <br>
                            <small class="text-muted">${course.course_type} - ${course.credits} ساعات</small>
                        </div>
                        <span class="badge bg-primary">${course.student_count} طالب</span>
                    </div>
                `;
                coursesList.appendChild(courseItem);
            });

            showElement('courses-content');
        } else {
            showElement('no-courses-message');
        }
    } catch (error) {
        console.error('Error loading courses:', error);
        hideElement('courses-loading');
        showElement('no-courses-message');
    }
}

// تحميل إحصائيات الحضور
async function loadAttendanceStats() {
    try {
        const response = await fetch('/api/professor/attendance_stats');
        const data = await response.json();

        if (data.success) {
            // تحديث الإحصائيات النصية
            document.getElementById('attendance-stats').innerHTML = `
                <div class="text-center">
                    <h4 class="text-primary">${data.attendance_rate}%</h4>
                    <p class="text-muted">معدل الحضور</p>
                    <div class="row mt-3">
                        <div class="col-6">
                            <h6 class="text-success">${data.present_count}</h6>
                            <small>حاضر</small>
                        </div>
                        <div class="col-6">
                            <h6 class="text-danger">${data.absent_count}</h6>
                            <small>غائب</small>
                        </div>
                    </div>
                    <div class="row mt-3">
                        <div class="col-6">
                            <h6 class="text-warning">${data.late_count}</h6>
                            <small>متأخر</small>
                        </div>
                        <div class="col-6">
                            <h6 class="text-info">${data.total_students}</h6>
                            <small>إجمالي</small>
                        </div>
                    </div>
                </div>
            `;

            // إنشاء الرسم البياني
            if (attendanceChart) {
                attendanceChart.destroy();
            }

            const ctx = document.getElementById('attendanceChart').getContext('2d');
            attendanceChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['حاضر', 'غائب', 'متأخر'],
                    datasets: [{
                        data: [data.present_count, data.absent_count, data.late_count],
                        backgroundColor: ['#28a745', '#dc3545', '#ffc107'],
                        borderWidth: 2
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
    } catch (error) {
        console.error('Error loading attendance stats:', error);
    }
}

// فتح نموذج بدء الحصة
function openStartSessionModal(courseId, courseName) {
    currentCourseId = courseId;
    document.getElementById('course-name-modal').textContent = courseName;
    const modal = new bootstrap.Modal(document.getElementById('startSessionModal'));
    modal.show();
}

// بدء جلسة الحضور
async function startAttendanceSession() {
    try {
        const response = await fetch('/api/camera/start_session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                course_id: currentCourseId
            })
        });

        const data = await response.json();

        if (data.success) {
            // إغلاق النموذج
            const modal = bootstrap.Modal.getInstance(document.getElementById('startSessionModal'));
            modal.hide();

            // الانتقال إلى صفحة تسجيل الحضور
            window.location.href = '/professor/camera_attendance';
        } else {
            alert('خطأ: ' + data.error);
        }
    } catch (error) {
        console.error('Error starting session:', error);
        alert('حدث خطأ أثناء بدء الجلسة');
    }
}

// التحديث التلقائي
function startAutoRefresh() {
    setInterval(() => {
        loadAlerts();
        loadUpcomingSessions();
    }, 30000); // كل 30 ثانية
}

// وظائف المساعدة
function showElement(id) {
    document.getElementById(id).style.display = 'block';
}

function hideElement(id) {
    document.getElementById(id).style.display = 'none';
}