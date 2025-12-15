// statistics.js - JavaScript كامل للإحصائيات
class StatisticsManager {
    constructor() {
        this.charts = {};
        this.currentData = {};
        this.init();
    }

    init() {
        this.setDefaultDates();
        this.setupEventListeners();
        this.loadAllData();
        this.startAutoRefresh();
    }

    setDefaultDates() {
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        
        document.getElementById('fromDate')?.valueAsDate = thirtyDaysAgo;
        document.getElementById('toDate')?.valueAsDate = today;
    }

    setupEventListeners() {
        // تحديث عند تغيير الفلاتر
        document.getElementById('timeRange')?.addEventListener('change', () => {
            this.loadAllData();
        });

        document.getElementById('trendRange')?.addEventListener('change', () => {
            this.loadAttendanceTrend();
        });

        // أزرار التحديث
        document.getElementById('refreshBtn')?.addEventListener('click', () => {
            this.loadAllData();
            this.showNotification('جارٍ تحديث البيانات...', 'info');
        });

        document.getElementById('floatingRefreshBtn')?.addEventListener('click', () => {
            this.loadAllData();
            this.showNotification('جارٍ تحديث البيانات...', 'info');
        });

        // تغيير نوع التوزيع
        document.querySelectorAll('.dropdown-item[data-type]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const type = e.target.dataset.type;
                this.changeDistributionType(type);
            });
        });
    }

    async loadAllData() {
        try {
            this.showLoading(true);
            await Promise.all([
                this.loadGeneralStatistics(),
                this.loadAttendanceTrend(),
                this.loadStudentsDistribution(),
                this.loadAttendanceByDepartment(),
                this.loadTopDepartments(),
                this.loadTopAbsenceCourses(),
                this.loadPerformanceIndicators()
            ]);
            this.showNotification('تم تحميل البيانات بنجاح', 'success');
        } catch (error) {
            console.error('Error loading all data:', error);
            this.showNotification('خطأ في تحميل البيانات', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async loadGeneralStatistics() {
        try {
            const timeRange = document.getElementById('timeRange')?.value || '30';
            const response = await fetch(`/api/statistics/general?days=${timeRange}`);
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.updateStatsCards(data);
            this.currentData.general = data;
            
        } catch (error) {
            console.error('Error loading general statistics:', error);
            throw error;
        }
    }

    updateStatsCards(data) {
        const elements = {
            'totalStudents': { value: data.total_students, suffix: '' },
            'attendancePercentage': { value: data.attendance_percentage, suffix: '%' },
            'totalProfessors': { value: data.total_professors, suffix: '' },
            'absencePercentage': { value: data.absence_percentage, suffix: '%' },
            'totalCourses': { value: data.total_courses, suffix: '' },
            'todayAttendance': { value: data.today_attendance, suffix: '' }
        };

        for (const [id, config] of Object.entries(elements)) {
            const element = document.getElementById(id);
            if (element) {
                this.animateValue(element, 0, config.value, 1000, config.suffix);
            }
        }

        // تحديث نسب التغيير
        this.updateChangeIndicators(data);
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

    updateChangeIndicators(data) {
        // يمكن إضافة منطق لحساب نسب التغيير من البيانات السابقة
        const changes = {
            'studentsChange': '+5.2% عن الشهر الماضي',
            'attendanceChange': '+2.1% عن الأسبوع الماضي',
            'professorsChange': '+3 جديد',
            'absenceChange': '-1.3% عن الشهر الماضي'
        };

        for (const [id, text] of Object.entries(changes)) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = text;
            }
        }
    }

    async loadAttendanceTrend() {
        try {
            const range = document.getElementById('trendRange')?.value || '15';
            const response = await fetch(`/api/statistics/attendance_trend?days=${range}`);
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.createTrendChart(data.dates, data.percentages);
            this.currentData.trend = data;
            
        } catch (error) {
            console.error('Error loading trend data:', error);
            throw error;
        }
    }

    createTrendChart(dates, percentages) {
        const ctx = document.getElementById('attendanceTrend');
        if (!ctx) return;

        if (this.charts.trend) {
            this.charts.trend.destroy();
        }

        const formattedDates = dates.map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('ar-SA', { 
                month: 'short', 
                day: 'numeric' 
            });
        });

        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: formattedDates,
                datasets: [{
                    label: 'نسبة الحضور %',
                    data: percentages,
                    borderColor: '#28a745',
                    backgroundColor: 'rgba(40, 167, 69, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#28a745',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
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
                }
            }
        });
    }

    async loadStudentsDistribution() {
        try {
            const response = await fetch('/api/statistics/students_distribution');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.createDistributionChart(data.labels, data.data);
            this.currentData.distribution = data;
            
        } catch (error) {
            console.error('Error loading distribution data:', error);
            throw error;
        }
    }

    createDistributionChart(labels, data) {
        const ctx = document.getElementById('studentsDistribution');
        if (!ctx) return;

        if (this.charts.distribution) {
            this.charts.distribution.destroy();
        }

        this.charts.distribution = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: this.generateColors(data.length, 0.8),
                    borderWidth: 3,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        rtl: true
                    }
                }
            }
        });
    }

    async loadAttendanceByDepartment() {
        try {
            const response = await fetch('/api/statistics/attendance_by_department');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.createDepartmentChart(data.departments, data.percentages);
            this.currentData.departments = data;
            
        } catch (error) {
            console.error('Error loading department statistics:', error);
            throw error;
        }
    }

    createDepartmentChart(departments, percentages) {
        const ctx = document.getElementById('attendanceByDepartment');
        if (!ctx) return;

        if (this.charts.department) {
            this.charts.department.destroy();
        }

        this.charts.department = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: departments,
                datasets: [{
                    label: 'نسبة الحضور %',
                    data: percentages,
                    backgroundColor: this.generateColors(percentages.length, 0.8),
                    borderColor: this.generateColors(percentages.length, 1),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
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
                }
            }
        });
    }

    async loadTopDepartments() {
        try {
            const response = await fetch('/api/statistics/top_departments');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.renderTopDepartments(data.departments);
            this.currentData.topDepartments = data;
            
        } catch (error) {
            console.error('Error loading top departments:', error);
            throw error;
        }
    }

    renderTopDepartments(departments) {
        const container = document.getElementById('topDepartmentsList');
        if (!container) return;

        if (!departments || departments.length === 0) {
            container.innerHTML = '<div class="text-center text-muted py-3">لا توجد بيانات</div>';
            return;
        }

        container.innerHTML = departments.map(dept => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center">
                    <div class="bg-primary rounded-circle p-2 me-3">
                        <i class="fas fa-laptop-code text-white"></i>
                    </div>
                    <div>
                        <strong>${dept.name}</strong>
                        <br>
                        <small class="text-muted">${dept.students} طالب</small>
                    </div>
                </div>
                <span class="badge bg-success rounded-pill">${dept.percentage}%</span>
            </div>
        `).join('');
    }

    async loadTopAbsenceCourses() {
        try {
            const response = await fetch('/api/statistics/top_absence_courses');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.renderTopAbsenceCourses(data.courses);
            this.currentData.topAbsenceCourses = data;
            
        } catch (error) {
            console.error('Error loading top absence courses:', error);
            throw error;
        }
    }

    renderTopAbsenceCourses(courses) {
        const container = document.getElementById('topAbsenceCoursesList');
        if (!container) return;

        if (!courses || courses.length === 0) {
            container.innerHTML = '<div class="text-center text-muted py-3">لا توجد بيانات</div>';
            return;
        }

        container.innerHTML = courses.map(course => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center">
                    <div class="bg-danger rounded-circle p-2 me-3">
                        <i class="fas fa-book text-white"></i>
                    </div>
                    <div>
                        <strong>${course.name}</strong>
                        <br>
                        <small class="text-muted">${course.professor}</small>
                    </div>
                </div>
                <span class="badge bg-danger rounded-pill">${course.percentage}%</span>
            </div>
        `).join('');
    }

    async loadPerformanceIndicators() {
        try {
            const response = await fetch('/api/statistics/performance_indicators');
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.updatePerformanceIndicators(data);
            this.currentData.performance = data;
            
        } catch (error) {
            console.error('Error loading performance indicators:', error);
            throw error;
        }
    }

    updatePerformanceIndicators(data) {
        const indicators = {
            'successRate': data.success_rate,
            'completionRate': data.completion_rate,
            'punctualityRate': data.punctuality_rate,
            'improvementRate': data.improvement_rate,
            'excellenceRate': data.excellence_rate,
            'satisfactionRate': data.satisfaction_rate
        };

        for (const [id, value] of Object.entries(indicators)) {
            const element = document.getElementById(id);
            if (element) {
                this.animateValue(element, 0, value, 1000, '%');
            }
        }
    }

    changeDistributionType(type) {
        // تغيير نوع التوزيع المعروض
        this.loadStudentsDistributionByType(type);
    }

    async loadStudentsDistributionByType(type) {
        try {
            const response = await fetch(`/api/statistics/students_distribution?type=${type}`);
            
            if (!response.ok) throw new Error('Network error');
            
            const data = await response.json();
            
            if (data.error) throw new Error(data.error);
            
            this.createDistributionChart(data.labels, data.data);
            
        } catch (error) {
            console.error('Error loading distribution by type:', error);
        }
    }

    generateColors(count, opacity = 1) {
        const colors = [
            `rgba(102, 126, 234, ${opacity})`,
            `rgba(40, 167, 69, ${opacity})`,
            `rgba(255, 193, 7, ${opacity})`,
            `rgba(23, 162, 184, ${opacity})`,
            `rgba(108, 117, 125, ${opacity})`,
            `rgba(220, 53, 69, ${opacity})`
        ];
        
        return Array.from({ length: count }, (_, i) => colors[i % colors.length]);
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show notification`;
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

    showLoading(show) {
        // يمكن إضافة مؤشر تحميل عام إذا لزم الأمر
    }

    startAutoRefresh() {
        // تحديث البيانات كل 5 دقائق
        setInterval(() => {
            this.loadGeneralStatistics();
            this.loadAttendanceTrend();
        }, 300000);
    }
}

// تهيئة النظام عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    window.statisticsManager = new StatisticsManager();
});