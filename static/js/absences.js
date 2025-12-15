/**
 * ملف JavaScript لإدارة الغيابات
 */

// إظهار رسائل النجاح
function showSuccessMessage(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-success alert-dismissible fade show position-fixed top-0 end-0 m-3';
    alertDiv.style.zIndex = '9999';
    alertDiv.innerHTML = `
        <strong>نجاح!</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.parentNode.removeChild(alertDiv);
        }
    }, 3000);
}

// إظهار رسائل الخطأ
function showErrorMessage(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-danger alert-dismissible fade show position-fixed top-0 end-0 m-3';
    alertDiv.style.zIndex = '9999';
    alertDiv.innerHTML = `
        <strong>خطأ!</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.parentNode.removeChild(alertDiv);
        }
    }, 5000);
}

// دالة تصفية البيانات
async function filterAbsences() {
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    const department = document.getElementById('departmentFilter').value;
    
    if (!fromDate || !toDate) {
        showErrorMessage('يرجى اختيار تاريخ البداية والنهاية');
        return;
    }
    
    try {
        showSuccessMessage('جارٍ تصفية البيانات...');
        
        const response = await fetch('/api/absences/filter', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from_date: fromDate,
                to_date: toDate,
                department_id: department || null
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateAbsencesTable(result.data);
            showSuccessMessage(`تم تصفية ${result.data.length} سجل`);
        } else {
            showErrorMessage('خطأ في تصفية البيانات: ' + result.error);
        }
    } catch (error) {
        console.error('خطأ في التصفية:', error);
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// دالة تحديث الجدول
function updateAbsencesTable(data) {
    const tbody = document.getElementById('absencesTableBody');
    
    if (!tbody) {
        console.error('لم يتم العثور على الجدول!');
        return;
    }
    
    tbody.innerHTML = '';
    
    if (!data || data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2"></i>
                    <br>
                    لا توجد بيانات غيابات للعرض
                    <br>
                    <small class="text-muted">جرب تغيير معايير البحث أو أضف بيانات غيابات جديدة</small>
                </td>
            </tr>
        `;
        return;
    }
    
    data.forEach((item) => {
        const row = document.createElement('tr');
        
        const statusBadge = item.status === 'معذور' ? 
            '<span class="badge bg-success"><i class="fas fa-check me-1"></i> معذور</span>' :
            '<span class="badge bg-danger"><i class="fas fa-times me-1"></i> غير معذور</span>';
        
        row.innerHTML = `
            <td>
                <div class="d-flex align-items-center">
                    <div class="rounded-circle bg-primary d-flex align-items-center justify-content-center me-3" style="width: 40px; height: 40px;">
                        <i class="fas fa-user text-white"></i>
                    </div>
                    <div>
                        <strong>${item.student_name}</strong>
                    </div>
                </div>
            </td>
            <td>${item.student_id}</td>
            <td>
                <span class="badge bg-primary">${item.course_name}</span>
            </td>
            <td>${item.department}</td>
            <td>
                <div class="text-center">
                    <strong>${item.absence_date}</strong>
                </div>
            </td>
            <td>${statusBadge}</td>
            <td>${item.excuse_reason || 'لا يوجد سبب'}</td>
        `;
        
        tbody.appendChild(row);
    });
}

// دالة تصدير إلى Excel
async function exportToExcel() {
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    const department = document.getElementById('departmentFilter').value;
    
    if (!fromDate || !toDate) {
        showErrorMessage('يرجى اختيار تاريخ البداية والنهاية');
        return;
    }
    
    try {
        showSuccessMessage('جارٍ تصدير البيانات...');
        const response = await fetch('/api/absences/export-excel', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from_date: fromDate,
                to_date: toDate,
                department_id: department || null
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage(result.message);
            window.open(result.download_url, '_blank');
        } else {
            showErrorMessage('خطأ في التصدير: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// دالة طباعة التقرير
async function printReport() {
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    const department = document.getElementById('departmentFilter').value;
    
    if (!fromDate || !toDate) {
        showErrorMessage('يرجى اختيار تاريخ البداية والنهاية');
        return;
    }
    
    try {
        showSuccessMessage('جارٍ إنشاء التقرير...');
        const response = await fetch('/api/absences/print-report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from_date: fromDate,
                to_date: toDate,
                department_id: department || null
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage('تم إنشاء التقرير بنجاح');
            const printWindow = window.open('', '_blank');
            printWindow.document.write(generatePrintHTML(result.report_data));
            printWindow.document.close();
            printWindow.print();
        } else {
            showErrorMessage('خطأ في إنشاء التقرير: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// دالة إشعار أولياء الأمور
async function parentNotification() {
    if (!confirm('هل تريد إرسال إشعارات لأولياء أمور الطلاب المتغيبين؟')) {
        return;
    }
    
    try {
        showSuccessMessage('جارٍ إرسال الإشعارات...');
        const response = await fetch('/api/absences/parent-notification', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage(result.message);
            showNotificationResults(result.notifications);
        } else {
            showErrorMessage('خطأ في إرسال الإشعارات: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// دالة تنبيهات الغياب
async function showAbsenceAlerts() {
    try {
        showSuccessMessage('جارٍ تحميل التنبيهات...');
        const response = await fetch('/api/absences/absence-alerts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage(`تم تحميل ${result.total_alerts} تنبيه`);
            showAlertsModal(result.alerts);
        } else {
            showErrorMessage('خطأ في جلب التنبيهات: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// تحميل البيانات الأولية
async function loadInitialData() {
    try {
        showSuccessMessage('جارٍ تحميل البيانات...');
        const response = await fetch('/api/absences/filter', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from_date: '2024-01-01',
                to_date: '2024-12-31',
                department_id: null
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            updateAbsencesTable(result.data);
            showSuccessMessage(`تم تحميل ${result.data.length} سجل`);
        } else {
            showErrorMessage('خطأ في تحميل البيانات: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// دوال مساعدة
function generatePrintHTML(reportData) {
    return `
    <!DOCTYPE html>
    <html dir="rtl">
    <head>
        <meta charset="UTF-8">
        <title>${reportData.title}</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; direction: rtl; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #333; padding-bottom: 20px; }
            .header h1 { color: #333; margin-bottom: 10px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: right; }
            .table th { background-color: #343a40; color: white; font-weight: bold; }
            .info { background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .info p { margin: 5px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
            @media print {
                body { margin: 0; }
                .header { border-bottom: 2px solid #000; }
                .table th { background-color: #000 !important; -webkit-print-color-adjust: exact; }
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>${reportData.title || 'تقرير الغيابات'}</h1>
            <div class="info">
                <p><strong>الفترة:</strong> من ${reportData.from_date || 'غير محدد'} إلى ${reportData.to_date || 'غير محدد'}</p>
                <p><strong>تم الإنشاء:</strong> ${reportData.generated_at || new Date().toLocaleString()}</p>
                <p><strong>إجمالي السجلات:</strong> ${reportData.total || 0}</p>
            </div>
        </div>
        
        <table class="table">
            <thead>
                <tr>
                    <th>اسم الطالب</th>
                    <th>رقم القيد</th>
                    <th>المادة</th>
                    <th>القسم</th>
                    <th>تاريخ الغياب</th>
                    <th>الحالة</th>
                    <th>سبب الغياب</th>
                </tr>
            </thead>
            <tbody>
                ${(reportData.data || []).map(item => `
                    <tr>
                        <td>${item.student_name || 'غير متوفر'}</td>
                        <td>${item.student_id || 'غير متوفر'}</td>
                        <td>${item.course_name || 'غير متوفر'}</td>
                        <td>${item.department || 'غير متوفر'}</td>
                        <td>${item.absence_date || 'غير متوفر'}</td>
                        <td>${item.status || 'غير متوفر'}</td>
                        <td>${item.excuse_reason || 'لا يوجد سبب'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        
        <div class="footer">
            <p>تم إنشاء التقرير بواسطة نظام إدارة الغيابات</p>
            <p>الصفحة <span class="pageNumber"></span></p>
        </div>
        
        <script>
            // ترقيم الصفحات
            document.addEventListener('DOMContentLoaded', function() {
                const pageCount = Math.ceil(document.body.scrollHeight / window.innerHeight);
                document.querySelector('.pageNumber').textContent = '1 من ' + pageCount;
            });
        </script>
    </body>
    </html>
    `;
}

function showNotificationResults(notifications) {
    let message = "تفاصيل الإشعارات المرسلة:\n\n";
    (notifications || []).forEach(notification => {
        message += `- ${notification.student_name || 'طالب'}: ${notification.absences || 0} غياب - ${notification.status || 'غير معروف'}\n`;
    });
    
    if (notifications && notifications.length > 0) {
        alert(message);
    } else {
        alert('لا توجد إشعارات مرسلة');
    }
}

function showAlertsModal(alerts) {
    let message = "تنبيهات الغياب:\n\n";
    (alerts || []).forEach(alert => {
        message += `- ${alert.student_name || 'طالب'} (${alert.department_name || 'قسم'}): ${alert.absence_count || 0} غياب - مستوى: ${alert.alert_level || 'غير محدد'}\n`;
        message += `  التوصية: ${alert.recommendation || 'لا توجد توصية'}\n\n`;
    });
    
    if (alerts && alerts.length > 0) {
        alert(message);
    } else {
        alert('لا توجد تنبيهات حالياً');
    }
}

// تهيئة الصفحة عند التحميل
document.addEventListener('DOMContentLoaded', function() {
    // تعيين التاريخ الافتراضي (آخر 30 يوم)
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    document.getElementById('fromDate').valueAsDate = thirtyDaysAgo;
    document.getElementById('toDate').valueAsDate = today;
    
    // ربط الأحداث بالأزرار
    document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);
    document.getElementById('parentNotificationBtn').addEventListener('click', parentNotification);
    document.getElementById('absenceAlertsBtn').addEventListener('click', showAbsenceAlerts);
    
    // تحميل البيانات الأولية بعد تأخير بسيط
    setTimeout(loadInitialData, 1000);
    
    // إضافة تأثيرات تفاعلية للحقول
    const inputs = document.querySelectorAll('.form-control, .form-select');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.classList.remove('focused');
        });
    });
    
    // إضافة تأثير للصفوف عند التمرير
    const tableRows = document.querySelectorAll('#absencesTableBody tr');
    tableRows.forEach(row => {
        row.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.01)';
        });
        
        row.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
        });
    });
});

/**
 * دوال إضافية للغيابات التلقائية
 */

// توليد الغيابات التلقائية
async function generateAutoAbsences() {
    if (!confirm('هل تريد توليد الغيابات التلقائية للطلاب الذين لم يحضروا ولم يطلبوا إجازة؟')) {
        return;
    }
    
    try {
        showSuccessMessage('جارٍ توليد الغيابات التلقائية...');
        const response = await fetch('/api/absences/auto_generate_now', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage(result.message);
            
            // تحديث الجدول
            setTimeout(() => {
                filterAbsences();
            }, 2000);
        } else {
            showErrorMessage('خطأ في توليد الغيابات: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// عرض تقرير اليوم
async function showTodaysAbsencesReport() {
    try {
        showSuccessMessage('جارٍ تحميل تقرير اليوم...');
        const response = await fetch('/api/absences/todays_report', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            let reportHTML = `
                <div class="report-container">
                    <h4 class="text-center mb-4">تقرير الغيابات ليوم ${result.date}</h4>
                    
                    <div class="row mb-4">
                        <div class="col-md-4">
                            <div class="card bg-light">
                                <div class="card-body text-center">
                                    <h5 class="card-title">إجمالي الغيابات</h5>
                                    <h2 class="text-primary">${result.total_absences}</h2>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="card bg-success text-white">
                                <div class="card-body text-center">
                                    <h5 class="card-title">غيابات معذرة</h5>
                                    <h2>${result.excused_absences}</h2>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="card bg-danger text-white">
                                <div class="card-body text-center">
                                    <h5 class="card-title">غيابات غير معذرة</h5>
                                    <h2>${result.unexcused_absences}</h2>
                                </div>
                            </div>
                        </div>
                    </div>
            `;
            
            // إحصائيات الأقسام
            if (result.department_stats && result.department_stats.length > 0) {
                reportHTML += `
                    <h5>توزيع الغيابات حسب الأقسام:</h5>
                    <div class="table-responsive">
                        <table class="table table-bordered">
                            <thead class="table-dark">
                                <tr>
                                    <th>القسم</th>
                                    <th>إجمالي الغيابات</th>
                                    <th>معذور</th>
                                    <th>غير معذور</th>
                                </tr>
                            </thead>
                            <tbody>
                `;
                
                result.department_stats.forEach(dept => {
                    reportHTML += `
                        <tr>
                            <td>${dept.department_name}</td>
                            <td>${dept.total_absences}</td>
                            <td class="text-success">${dept.excused_absences}</td>
                            <td class="text-danger">${dept.unexcused_absences}</td>
                        </tr>
                    `;
                });
                
                reportHTML += `
                            </tbody>
                        </table>
                    </div>
                `;
            }
            
            // قائمة الغيابات
            if (result.absences && result.absences.length > 0) {
                reportHTML += `
                    <h5 class="mt-4">تفاصيل الغيابات:</h5>
                    <div class="table-responsive">
                        <table class="table table-striped">
                            <thead>
                                <tr>
                                    <th>اسم الطالب</th>
                                    <th>المادة</th>
                                    <th>القسم</th>
                                    <th>الحالة</th>
                                    <th>السبب</th>
                                </tr>
                            </thead>
                            <tbody>
                `;
                
                result.absences.forEach(absence => {
                    reportHTML += `
                        <tr>
                            <td>${absence.student_name}</td>
                            <td>${absence.course_name}</td>
                            <td>${absence.department}</td>
                            <td><span class="badge bg-${absence.status_color}">${absence.status}</span></td>
                            <td>${absence.excuse_reason}</td>
                        </tr>
                    `;
                });
                
                reportHTML += `
                            </tbody>
                        </table>
                    </div>
                `;
            } else {
                reportHTML += `
                    <div class="alert alert-info text-center">
                        <i class="fas fa-check-circle fa-2x mb-2"></i>
                        <br>
                        لا توجد غيابات مسجلة لليوم
                    </div>
                `;
            }
            
            reportHTML += '</div>';
            
            // عرض التقرير في نافذة منبثقة
            showReportModal(reportHTML);
        } else {
            showErrorMessage('خطأ في جلب التقرير: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// عرض نافذة التقرير
function showReportModal(content) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'reportModal';
    modal.tabIndex = -1;
    modal.innerHTML = `
        <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">
                <div class="modal-header bg-primary text-white">
                    <h5 class="modal-title">تقرير الغيابات</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">إغلاق</button>
                    <button type="button" class="btn btn-primary" onclick="printReportContent()">
                        <i class="fas fa-print me-2"></i>طباعة
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    const modalInstance = new bootstrap.Modal(modal);
    modalInstance.show();
    
    modal.addEventListener('hidden.bs.modal', function () {
        document.body.removeChild(modal);
    });
}

// طباعة محتوى التقرير
function printReportContent() {
    const printContent = document.querySelector('#reportModal .modal-body').innerHTML;
    const printWindow = window.open('', '_blank');
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>تقرير الغيابات</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; direction: rtl; }
                .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
                .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                .table th { background-color: #f2f2f2; }
                .card { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
                .text-success { color: green; }
                .text-danger { color: red; }
                @media print {
                    body { margin: 0; }
                    .table th { background-color: #f2f2f2 !important; }
                }
            </style>
        </head>
        <body>
            ${printContent}
        </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.print();
}

// تحديث سبب الغياب
async function updateAbsenceExcuse(absenceId) {
    const hasExcuse = confirm('هل تريد تغيير حالة الغياب إلى "معذور"؟');
    const excuseReason = hasExcuse ? prompt('يرجى إدخال سبب العذر:', '') : '';
    
    if (hasExcuse && !excuseReason) {
        showErrorMessage('يجب إدخال سبب العذر');
        return;
    }
    
    try {
        const response = await fetch(`/api/absences/update_excuse/${absenceId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                has_excuse: hasExcuse,
                excuse_reason: excuseReason
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showSuccessMessage(result.message);
            
            // تحديث الصف في الجدول
            const row = document.querySelector(`tr[data-absence-id="${absenceId}"]`);
            if (row) {
                const statusCell = row.querySelector('.absence-status');
                const reasonCell = row.querySelector('.absence-reason');
                
                if (statusCell && reasonCell) {
                    if (hasExcuse) {
                        statusCell.innerHTML = '<span class="badge bg-success">معذور</span>';
                    } else {
                        statusCell.innerHTML = '<span class="badge bg-danger">غير معذور</span>';
                    }
                    reasonCell.textContent = excuseReason || '-';
                }
            }
        } else {
            showErrorMessage('خطأ في تحديث السبب: ' + result.error);
        }
    } catch (error) {
        showErrorMessage('خطأ في الاتصال: ' + error.message);
    }
}

// إضافة زر توليد الغيابات التلقائية إلى الصفحة
function addAutoGenerationButton() {
    const actionButtons = document.querySelector('.d-flex.justify-content-between');
    if (actionButtons) {
        const autoGenButton = document.createElement('button');
        autoGenButton.className = 'btn btn-warning';
        autoGenButton.innerHTML = '<i class="fas fa-robot me-2"></i> توليد الغيابات التلقائية';
        autoGenButton.onclick = generateAutoAbsences;
        
        actionButtons.querySelector('div:first-child').appendChild(autoGenButton);
    }
}

// إضافة زر عرض تقرير اليوم
function addTodaysReportButton() {
    const actionButtons = document.querySelector('.d-flex.justify-content-between');
    if (actionButtons) {
        const reportButton = document.createElement('button');
        reportButton.className = 'btn btn-info ms-2';
        reportButton.innerHTML = '<i class="fas fa-chart-bar me-2"></i> تقرير اليوم';
        reportButton.onclick = showTodaysAbsencesReport;
        
        actionButtons.querySelector('div:first-child').appendChild(reportButton);
    }
}

// تحديث تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // إضافة الأزرار الجديدة
    setTimeout(() => {
        addAutoGenerationButton();
        addTodaysReportButton();
    }, 1000);
    
    // بقية كود التهيئة الموجود...
});