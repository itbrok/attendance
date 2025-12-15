let attendanceChart = null;

// تحميل بيانات الطالب عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadStudentData();
    loadLeaveRequests();
    loadCoursesForLeave();
    loadAttendanceStats();
    
    // تعيين تاريخ اليوم في الـ modal
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('leaveDate').min = today;
});

// تحميل بيانات الطالب
async function loadStudentData() {
    try {
        // تحميل حضور اليوم
        const attendanceResponse = await fetch('/api/student/today_attendance');
        const attendanceData = await attendanceResponse.json();
        
        if (attendanceData.success) {
            document.getElementById('todayAttendance').textContent = attendanceData.attendance.length;
            
            // عرض حضور اليوم
            const todayList = document.getElementById('todayAttendanceList');
            if (attendanceData.attendance.length > 0) {
                let html = '';
                attendanceData.attendance.forEach(att => {
                    const statusClass = att.status === 'حاضر' ? 'success' : 'warning';
                    
                    html += `
                        <div class="alert alert-${statusClass} mb-2">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <strong>${att.course_name}</strong><br>
                                    <small>${att.attendance_time} - ${att.status}</small>
                                </div>
                                <span class="badge bg-${statusClass}">${att.status}</span>
                            </div>
                        </div>
                    `;
                });
                todayList.innerHTML = html;
            } else {
                todayList.innerHTML = `
                    <div class="text-center py-3">
                        <i class="fas fa-calendar-times fa-2x text-muted mb-2"></i>
                        <p class="text-muted">لا يوجد حضور لهذا اليوم</p>
                    </div>
                `;
            }
        }

        // تحميل المواد
        const coursesResponse = await fetch('/api/student/courses');
        const coursesData = await coursesResponse.json();
        
        if (coursesData.success) {
            document.getElementById('totalCourses').textContent = coursesData.courses.length;
            
            // عرض قائمة المواد
            const coursesList = document.getElementById('coursesList');
            if (coursesData.courses.length > 0) {
                let html = '';
                coursesData.courses.forEach(course => {
                    const progressClass = course.attendance_percentage >= 75 ? 'success' : 
                                        course.attendance_percentage >= 50 ? 'warning' : 'danger';
                    
                    html += `
                        <div class="alert alert-light border mb-2">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <strong>${course.course_name}</strong><br>
                                    <small class="text-muted">${course.course_type}</small>
                                </div>
                                <div class="text-end">
                                    <span class="badge bg-${progressClass}">
                                        ${course.attendance_percentage}%
                                    </span><br>
                                    <small class="text-muted">${course.attendance_count}/${course.total_sessions}</small>
                                </div>
                            </div>
                        </div>
                    `;
                });
                coursesList.innerHTML = html;
            } else {
                coursesList.innerHTML = `
                    <div class="text-center py-3">
                        <i class="fas fa-book fa-2x text-muted mb-2"></i>
                        <p class="text-muted">لا توجد مواد مسجلة</p>
                    </div>
                `;
            }
        }

        // تحميل الإحصائيات
        const statsResponse = await fetch('/api/student/statistics');
        const statsData = await statsResponse.json();
        
        if (statsData.success) {
            document.getElementById('totalAbsences').textContent = statsData.total_absences;
            document.getElementById('studentGPA').textContent = statsData.gpa;
        }

    } catch (error) {
        console.error('Error loading student data:', error);
        showToast('error', 'حدث خطأ في تحميل البيانات');
    }
}

// تحميل طلبات الإجازة
async function loadLeaveRequests() {
    try {
        const response = await fetch('/api/student/leave_requests');
        const data = await response.json();
        
        const tableBody = document.getElementById('leavesTableBody');
        
        if (data.success && data.leaves.length > 0) {
            let html = '';
            data.leaves.forEach(leave => {
                const statusBadge = getStatusBadge(leave.status);
                const actions = getLeaveActions(leave.status, leave.id);
                
                html += `
                    <tr>
                        <td>${leave.leave_date}</td>
                        <td>${leave.course_name}</td>
                        <td>${leave.reason}</td>
                        <td>${statusBadge}</td>
                        <td>${leave.request_date}</td>
                        <td>${actions}</td>
                    </tr>
                `;
            });
            tableBody.innerHTML = html;
        } else {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4">
                        <i class="fas fa-inbox fa-2x text-muted mb-2"></i>
                        <p class="text-muted">لا توجد طلبات إجازة</p>
                    </td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error loading leave requests:', error);
        showToast('error', 'حدث خطأ في تحميل طلبات الإجازة');
    }
}

// تحميل المواد لقائمة الاختيار
async function loadCoursesForLeave() {
    try {
        const response = await fetch('/api/student/courses');
        const data = await response.json();
        
        if (data.success) {
            const courseSelect = document.getElementById('leaveCourse');
            let html = '<option value="">اختر المادة</option>';
            data.courses.forEach(course => {
                html += `<option value="${course.course_id}">${course.course_name}</option>`;
            });
            courseSelect.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading courses for leave:', error);
    }
}

// تحميل إحصائيات الحضور
async function loadAttendanceStats() {
    try {
        const response = await fetch('/api/student/attendance_stats');
        const data = await response.json();
        
        if (data.success) {
            // تحديث الإحصائيات النصية
            document.getElementById('attendanceStats').innerHTML = `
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
                </div>
            `;

            // إنشاء الرسم البياني
            const ctx = document.getElementById('attendanceChart').getContext('2d');
            
            if (attendanceChart) {
                attendanceChart.destroy();
            }

            attendanceChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.weekly_data.map(item => item.day),
                    datasets: [{
                        label: 'الحضور',
                        data: data.weekly_data.map(item => item.attended ? 100 : 0),
                        backgroundColor: data.weekly_data.map(item => 
                            item.attended ? '#28a745' : '#dc3545'
                        ),
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                callback: function(value) {
                                    return value + '%';
                                }
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return context.parsed.y > 0 ? 'حاضر' : 'غائب';
                                }
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading attendance stats:', error);
    }
}

// تقديم طلب إجازة جديد
async function submitLeaveRequest() {
    const leaveDate = document.getElementById('leaveDate').value;
    const courseId = document.getElementById('leaveCourse').value;
    const reason = document.getElementById('leaveReason').value;
    
    if (!leaveDate || !courseId || !reason) {
        showToast('error', 'يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    try {
        const formData = new FormData();
        formData.append('leave_date', leaveDate);
        formData.append('course_id', courseId);
        formData.append('reason', reason);

        const response = await fetch('/api/student/leave_request', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            // إغلاق المودال وإعادة التحميل
            bootstrap.Modal.getInstance(document.getElementById('leaveModal')).hide();
            document.getElementById('leaveRequestForm').reset();
            loadLeaveRequests();
            
            // عرض رسالة نجاح
            showToast('success', data.message);
        } else {
            showToast('error', data.error);
        }
    } catch (error) {
        console.error('Error submitting leave request:', error);
        showToast('error', 'حدث خطأ في تقديم الطلب');
    }
}

// الحصول على badge الحالة
function getStatusBadge(status) {
    const statusMap = {
        'معلق': { class: 'bg-warning', text: 'قيد المراجعة' },
        'موافق': { class: 'bg-success', text: 'مقبول' },
        'مرفوض': { class: 'bg-danger', text: 'مرفوض' }
    };
    
    const statusInfo = statusMap[status] || { class: 'bg-secondary', text: status };
    return `<span class="badge ${statusInfo.class}">${statusInfo.text}</span>`;
}

// الحصول على الإجراءات المتاحة
function getLeaveActions(status, leaveId) {
    if (status === 'معلق') {
        return `
            <button class="btn btn-sm btn-outline-danger" onclick="cancelLeaveRequest(${leaveId})" title="إلغاء الطلب">
                <i class="fas fa-times"></i>
            </button>
        `;
    }
    return '<span class="text-muted">-</span>';
}

// إلغاء طلب الإجازة
async function cancelLeaveRequest(leaveId) {
    if (confirm('هل أنت متأكد من إلغاء طلب الإجازة؟')) {
        try {
            const response = await fetch(`/api/student/leave_request/${leaveId}`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (data.success) {
                loadLeaveRequests();
                showToast('success', data.message);
            } else {
                showToast('error', data.error);
            }
        } catch (error) {
            console.error('Error canceling leave request:', error);
            showToast('error', 'حدث خطأ في إلغاء الطلب');
        }
    }
}

// عرض رسائل التنبيه
function showToast(type, message) {
    // إنشاء عنصر الـ toast
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toastId = 'toast-' + Date.now();
    const toastHTML = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-${type === 'success' ? 'check' : 'exclamation-triangle'} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
    
    // إزالة الـ toast بعد إخفائه
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// إنشاء حاوية الـ toasts
function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}