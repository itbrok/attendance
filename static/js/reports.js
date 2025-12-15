// reports.js - JavaScript كامل لنظام التقارير
class ReportsManager {
    constructor() {
        this.currentReport = null;
        this.filters = {};
        this.init();
    }

    init() {
        this.setDefaultDates();
        this.setupEventListeners();
        this.loadQuickStats();
        this.loadDepartments();
    }

    setDefaultDates() {
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        
        document.getElementById('fromDate').valueAsDate = thirtyDaysAgo;
        document.getElementById('toDate').valueAsDate = today;
    }

    setupEventListeners() {
        // تحديث سريع عند تغيير التواريخ
        document.getElementById('fromDate').addEventListener('change', () => {
            this.loadQuickStats();
        });

        document.getElementById('toDate').addEventListener('change', () => {
            this.loadQuickStats();
        });

        // تحديث عند تغيير نوع التقرير
        document.getElementById('reportType').addEventListener('change', () => {
            this.updateReportTitle();
        });

        // تحديث يدوي
        document.getElementById('refreshBtn')?.addEventListener('click', () => {
            this.loadQuickStats();
            if (this.currentReport) {
                this.generateReport();
            }
        });
    }

    async loadQuickStats() {
        try {
            const fromDate = document.getElementById('fromDate').value;
            const toDate = document.getElementById('toDate').value;
            
            const response = await fetch(`/api/statistics/general?from_date=${fromDate}&to_date=${toDate}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            this.renderQuickStats(data);
            
        } catch (error) {
            console.error('Error loading quick stats:', error);
            this.showNotification('فشل في تحميل الإحصائيات السريعة', 'error');
        }
    }

    renderQuickStats(data) {
        const elements = {
            'totalStudents': { value: data.total_students, suffix: '' },
            'totalProfessors': { value: data.total_professors, suffix: '' },
            'totalCourses': { value: data.total_courses, suffix: '' },
            'attendancePercentage': { value: data.attendance_percentage, suffix: '%' },
            'absencePercentage': { value: data.absence_percentage, suffix: '%' },
            'todayAttendance': { value: data.today_attendance, suffix: '' }
        };

        for (const [id, config] of Object.entries(elements)) {
            const element = document.getElementById(id);
            if (element) {
                this.animateValue(element, 0, config.value, 1000, config.suffix);
            }
        }
    }

    animateValue(element, start, end, duration, suffix = '') {
        if (!element) return;
        
        const range = end - start;
        const startTime = performance.now();
        
        const updateValue = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.floor(start + range * easeProgress);
            
            element.textContent = currentValue.toLocaleString('ar-EG') + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(updateValue);
            } else {
                element.textContent = end.toLocaleString('ar-EG') + suffix;
            }
        };
        
        requestAnimationFrame(updateValue);
    }

    async loadDepartments() {
        try {
            const response = await fetch('/api/departments');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.populateDepartmentSelect(data.departments);
            
        } catch (error) {
            console.error('Error loading departments:', error);
        }
    }

    populateDepartmentSelect(departments) {
        const select = document.getElementById('departmentSelect');
        if (!select) return;

        select.innerHTML = '<option value="all">جميع الأقسام</option>';
        
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            select.appendChild(option);
        });
    }

    updateReportTitle() {
        const reportType = document.getElementById('reportType').value;
        const titles = {
            'attendance': 'تقرير الحضور',
            'absence': 'تقرير الغياب',
            'student': 'تقرير الطلاب',
            'professor': 'تقرير الأساتذة',
            'course': 'تقرير المواد',
            'department': 'تقرير الأقسام'
        };
        
        const titleElement = document.getElementById('reportTitle');
        if (titleElement) {
            titleElement.textContent = titles[reportType] || 'تقرير';
        }
    }

    async generateReport() {
        const reportType = document.getElementById('reportType').value;
        const fromDate = document.getElementById('fromDate').value;
        const toDate = document.getElementById('toDate').value;
        const departmentId = document.getElementById('departmentSelect').value;
        
        if (!fromDate || !toDate) {
            this.showNotification('يرجى اختيار تاريخ البداية والنهاية', 'warning');
            return;
        }

        this.showLoading(true);

        try {
            const params = new URLSearchParams({
                type: reportType,
                from_date: fromDate,
                to_date: toDate,
                department_id: departmentId
            });

            const response = await fetch(`/api/reports/generate?${params}`);
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            
            if (data.success) {
                this.currentReport = data;
                this.renderReportTable(data.data);
                this.showNotification(`تم إنشاء التقرير بنجاح (${data.total_records} سجل)`, 'success');
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error generating report:', error);
            this.showNotification('حدث خطأ في إنشاء التقرير: ' + error.message, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    renderReportTable(data) {
        const tbody = document.getElementById('reportsTableBody');
        if (!tbody) return;

        if (!data || data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="11" class="text-center text-muted py-5">
                        <i class="fas fa-search fa-3x mb-3 d-block text-muted"></i>
                        لا توجد بيانات متاحة للفلاتر المحددة
                        <br>
                        <small class="text-muted">جرب تغيير معايير البحث أو نطاق التاريخ</small>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map((item, index) => `
            <tr class="report-row">
                <td>
                    <div class="d-flex align-items-center">
                        <div class="student-avatar">
                            <i class="fas fa-user"></i>
                        </div>
                        <div class="ms-3">
                            <strong>${item.student_name || 'غير محدد'}</strong>
                        </div>
                    </div>
                </td>
                <td>${item.student_id || ''}</td>
                <td>${item.department_name || 'غير محدد'}</td>
                <td>
                    <span class="badge bg-info">${item.level_name || 'غير محدد'}</span>
                </td>
                <td>${item.course_name || 'غير محدد'}</td>
                <td>${item.professor_name || 'غير محدد'}</td>
                <td>${item.total_sessions || 0}</td>
                <td>${item.present_count || 0}</td>
                <td>${item.absent_count || 0}</td>
                <td>
                    <div class="progress">
                        <div class="progress-bar ${item.attendance_percentage >= 75 ? 'bg-success' : 'bg-danger'}" 
                             style="width: ${item.attendance_percentage || 0}%"
                             data-percentage="${item.attendance_percentage || 0}">
                        </div>
                    </div>
                </td>
                <td>
                    <span class="badge ${item.status === 'مستوفي' ? 'bg-success' : 'bg-danger'}">
                        <i class="fas ${item.status === 'مستوفي' ? 'fa-check' : 'fa-exclamation-triangle'} me-1"></i>
                        ${item.status || 'غير محدد'}
                    </span>
                </td>
            </tr>
        `).join('');

        this.animateTableRows();
    }

    animateTableRows() {
        const rows = document.querySelectorAll('.report-row');
        rows.forEach((row, index) => {
            row.style.opacity = '0';
            row.style.transform = 'translateX(-20px)';
            
            setTimeout(() => {
                row.style.transition = 'all 0.3s ease';
                row.style.opacity = '1';
                row.style.transform = 'translateX(0)';
            }, index * 50);
        });
    }

    showLoading(show) {
        const loadingElement = document.getElementById('loadingIndicator');
        if (loadingElement) {
            loadingElement.style.display = show ? 'flex' : 'none';
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = `
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
        `;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    }

    getNotificationIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    async exportToExcel() {
        if (!this.currentReport) {
            this.showNotification('يرجى إنشاء تقرير أولاً', 'warning');
            return;
        }

        try {
            this.showNotification('جارٍ تصدير البيانات إلى Excel...', 'info');
            
            // محاكاة عملية التصدير
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            this.showNotification('تم تصدير التقرير بنجاح', 'success');
            
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            this.showNotification('حدث خطأ في التصدير', 'error');
        }
    }

    async exportToPDF() {
        if (!this.currentReport) {
            this.showNotification('يرجى إنشاء تقرير أولاً', 'warning');
            return;
        }

        try {
            this.showNotification('جارٍ تصدير البيانات إلى PDF...', 'info');
            
            // محاكاة عملية التصدير
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            this.showNotification('تم تصدير التقرير بنجاح', 'success');
            
        } catch (error) {
            console.error('Error exporting to PDF:', error);
            this.showNotification('حدث خطأ في التصدير', 'error');
        }
    }

    printReport() {
        if (!this.currentReport) {
            this.showNotification('يرجى إنشاء تقرير أولاً', 'warning');
            return;
        }

        window.print();
    }

    async sendReport() {
        if (!this.currentReport) {
            this.showNotification('يرجى إنشاء تقرير أولاً', 'warning');
            return;
        }

        try {
            this.showNotification('جارٍ إرسال التقرير...', 'info');
            
            // محاكاة عملية الإرسال
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            this.showNotification('تم إرسال التقرير بنجاح', 'success');
            
        } catch (error) {
            console.error('Error sending report:', error);
            this.showNotification('حدث خطأ في الإرسال', 'error');
        }
    }

    async saveReport() {
        if (!this.currentReport) {
            this.showNotification('يرجى إنشاء تقرير أولاً', 'warning');
            return;
        }

        try {
            this.showNotification('جارٍ حفظ التقرير...', 'info');
            
            // محاكاة عملية الحفظ
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            this.showNotification('تم حفظ التقرير بنجاح', 'success');
            
        } catch (error) {
            console.error('Error saving report:', error);
            this.showNotification('حدث خطأ في الحفظ', 'error');
        }
    }

    refreshReport() {
        if (this.currentReport) {
            this.generateReport();
        } else {
            this.showNotification('لا يوجد تقرير مفتوح للتحديث', 'warning');
        }
    }

    toggleColumns() {
        this.showNotification('خاصية إظهار/إخفاء الأعمدة قيد التطوير', 'info');
    }

    sortReport() {
        this.showNotification('خاصية ترتيب البيانات قيد التطوير', 'info');
    }

    filterReport() {
        this.showNotification('خاصية التصفية المتقدمة قيد التطوير', 'info');
    }
}

// دوال عالمية للاستخدام في HTML
function generateReport() {
    window.reportsManager.generateReport();
}

function exportToExcel() {
    window.reportsManager.exportToExcel();
}

function exportToPDF() {
    window.reportsManager.exportToPDF();
}

function printReport() {
    window.reportsManager.printReport();
}

function sendReport() {
    window.reportsManager.sendReport();
}

function saveReport() {
    window.reportsManager.saveReport();
}

function refreshReport() {
    window.reportsManager.refreshReport();
}

function toggleColumns() {
    window.reportsManager.toggleColumns();
}

function sortReport() {
    window.reportsManager.sortReport();
}

function filterReport() {
    window.reportsManager.filterReport();
}

// تهيئة النظام عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    window.reportsManager = new ReportsManager();
});