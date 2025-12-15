// static/js/course_assignment.js

// المتغيرات العامة
let totalCoursesCount = 0;

// تهيئة الصفحة
function initializePage() {
    console.log('✅ تهيئة صفحة توزيع المواد...');
    
    // الحصول على عدد المواد من العنصر المخفي
    const totalCoursesElement = document.getElementById('totalCourses');
    if (totalCoursesElement) {
        totalCoursesCount = parseInt(totalCoursesElement.textContent) || 0;
        console.log('عدد المواد الإجمالي:', totalCoursesCount);
    }
    
    // إضافة event listeners
    const refreshBtn = document.getElementById('refreshBtn');
    const assignBtn = document.getElementById('assignBtn');
    
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadAssignments);
    }
    
    if (assignBtn) {
        assignBtn.addEventListener('click', assignCourse);
    }
    
    // إضافة event listener لأزرار الإلغاء
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('unassign-btn')) {
            const row = event.target.closest('tr');
            const assignmentId = row.getAttribute('data-assignment-id');
            unassignCourse(assignmentId);
        }
    });
    
    // تحميل التوزيعات عند فتح الصفحة
    loadAssignments();
}

// دالة تحميل التوزيعات
async function loadAssignments() {
    console.log('🔄 جاري تحميل التوزيعات...');
    try {
        const semester = document.getElementById('semester').value;
        const academicYear = document.getElementById('academicYear').value;
        
        console.log('الفصل:', semester, 'السنة:', academicYear);
        
        const response = await fetch(`/api/course_assignments?semester=${semester}&academic_year=${academicYear}`);
        const data = await response.json();
        
        console.log('البيانات المستلمة:', data);
        
        if (data.success) {
            displayAssignments(data.assignments);
            updateStats(data.assignments);
        } else {
            alert('خطأ في تحميل البيانات: ' + data.error);
        }
    } catch (error) {
        console.error('Error loading assignments:', error);
        alert('حدث خطأ أثناء تحميل البيانات');
    }
}

// دالة عرض التوزيعات
function displayAssignments(assignments) {
    console.log('عرض التوزيعات:', assignments);
    const tbody = document.getElementById('assignmentsTable');
    if (!tbody) {
        console.error('❌ لم يتم العثور على الجدول');
        return;
    }
    
    tbody.innerHTML = '';

    if (assignments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4"><i class="fas fa-inbox fa-2x mb-3"></i><br>لا توجد توزيعات للعرض</td></tr>';
        return;
    }

    assignments.forEach(assignment => {
        const row = document.createElement('tr');
        row.setAttribute('data-assignment-id', assignment.assignment_id);
        row.innerHTML = `
            <td>${assignment.course_name || 'غير معروف'}</td>
            <td>${assignment.course_type || '-'}</td>
            <td>${assignment.professor_name || 'غير معروف'}</td>
            <td>${assignment.semester || '-'}</td>
            <td>${assignment.academic_year || '-'}</td>
            <td>${assignment.assigned_date || '-'}</td>
            <td>
                <button class="btn btn-danger btn-sm unassign-btn">
                    <i class="fas fa-times me-1"></i> إلغاء
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    console.log('✅ تم عرض التوزيعات بنجاح');
}

// دالة تعيين مادة لأستاذ
async function assignCourse() {
    console.log('🔄 جاري تعيين المادة...');
    try {
        const courseId = document.getElementById('courseSelect').value;
        const professorId = document.getElementById('professorSelect').value;
        const semester = document.getElementById('semester').value;
        const academicYear = document.getElementById('academicYear').value;

        console.log('بيانات التعيين:', { courseId, professorId, semester, academicYear });

        if (!courseId || !professorId) {
            alert('يرجى اختيار المادة والأستاذ');
            return;
        }

        const response = await fetch('/api/assign_course', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                course_id: parseInt(courseId),
                professor_id: parseInt(professorId),
                semester: semester,
                academic_year: academicYear
            })
        });

        const data = await response.json();
        console.log('استجابة الخادم:', data);

        if (data.success) {
            alert(data.message);
            // إعادة تعيين النموذج
            document.getElementById('courseSelect').value = '';
            document.getElementById('professorSelect').value = '';
            // إعادة تحميل التوزيعات
            loadAssignments();
        } else {
            alert('خطأ: ' + data.error);
        }
    } catch (error) {
        console.error('Error assigning course:', error);
        alert('حدث خطأ أثناء تعيين المادة');
    }
}

// دالة إلغاء التعيين
async function unassignCourse(assignmentId) {
    console.log('🔄 جاري إلغاء التعيين:', assignmentId);
    if (!confirm('هل تريد إلغاء تعيين هذه المادة؟')) {
        return;
    }

    try {
        const response = await fetch('/api/unassign_course', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                assignment_id: parseInt(assignmentId)
            })
        });

        const data = await response.json();
        console.log('استجابة الإلغاء:', data);

        if (data.success) {
            alert(data.message);
            loadAssignments();
        } else {
            alert('خطأ: ' + data.error);
        }
    } catch (error) {
        console.error('Error unassigning course:', error);
        alert('حدث خطأ أثناء إلغاء التعيين');
    }
}

// دالة تحديث الإحصائيات
function updateStats(assignments) {
    console.log('🔄 تحديث الإحصائيات...');
    const assignedCount = assignments.length;
    const unassignedCount = totalCoursesCount - assignedCount;
    const completionRate = totalCoursesCount > 0 ? Math.round((assignedCount / totalCoursesCount) * 100) : 0;

    console.log('الإحصائيات:', { assignedCount, unassignedCount, completionRate });

    const totalElem = document.getElementById('totalCourses');
    const assignedElem = document.getElementById('assignedCourses');
    const unassignedElem = document.getElementById('unassignedCourses');
    const rateElem = document.getElementById('completionRate');

    if (totalElem) totalElem.textContent = totalCoursesCount;
    if (assignedElem) assignedElem.textContent = assignedCount;
    if (unassignedElem) unassignedElem.textContent = unassignedCount;
    if (rateElem) rateElem.textContent = completionRate + '%';
}

// تحميل البيانات عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 DOM جاهز - بدء التهيئة...');
    initializePage();
});

// جعل الدوال متاحة globally للتصحيح
window.initializePage = initializePage;
window.loadAssignments = loadAssignments;
window.assignCourse = assignCourse;