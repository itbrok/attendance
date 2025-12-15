// وظائف نظام الحضور الذكي

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    // تهيئة مبدل اللغة
    initLanguageSwitcher();
    
    // تهيئة عناصر واجهة المستخدم
    initUIComponents();
    
    // تعيين الحدث للرسائل التنبيهية
    initAlertMessages();
});

// تهيئة مبدل اللغة
function initLanguageSwitcher() {
    const languageSelect = document.getElementById('language-select');
    
    if (languageSelect) {
        // الحصول على اللغة الحالية من localStorage أو استخدام العربية كافتراضي
        const currentLang = localStorage.getItem('app-language') || 'ar';
        languageSelect.value = currentLang;
        
        // إضافة حدث تغيير اللغة
        languageSelect.addEventListener('change', function() {
            switchLanguage(this.value);
        });
    }
}

// تبديل اللغة
function switchLanguage(lang) {
    // حفظ اللغة المختارة في localStorage
    localStorage.setItem('app-language', lang);
    
    // عرض رسالة تأكيد
    showAlertMessage(`تم تغيير اللغة إلى ${lang === 'ar' ? 'العربية' : 'الإنجليزية'}`, 'info');
    
    // هنا يمكنك إضافة منطق لتحميل النصوص بلغة مختلفة
    // هذا يتطلب عادة نظام إدارة لغات مثل i18n
    // للتبسيط، سنقوم فقط بتحديث بعض العناصر كمثال
    
    if (lang === 'en') {
        // تغيير اتجاه الصفحة لليسار للغة الإنجليزية
        document.documentElement.dir = 'ltr';
        document.documentElement.lang = 'en';
        
        // تحديث نص الشريط العلوي (كمثال)
        const navbarBrand = document.querySelector('.navbar-brand');
        if (navbarBrand) {
            navbarBrand.innerHTML = '<i class="fas fa-camera me-2"></i>Smart Attendance System';
        }
        
        // تحديث نص مبدل اللغة
        const languageSelect = document.getElementById('language-select');
        if (languageSelect) {
            languageSelect.innerHTML = '<option value="ar">العربية</option><option value="en" selected>English</option>';
        }
    } else {
        // تغيير اتجاه الصفحة لليمين للغة العربية
        document.documentElement.dir = 'rtl';
        document.documentElement.lang = 'ar';
        
        // تحديث نص الشريط العلوي (كمثال)
        const navbarBrand = document.querySelector('.navbar-brand');
        if (navbarBrand) {
            navbarBrand.innerHTML = '<i class="fas fa-camera me-2"></i>نظام الحضور الذكي';
        }
        
        // تحديث نص مبدل اللغة
        const languageSelect = document.getElementById('language-select');
        if (languageSelect) {
            languageSelect.innerHTML = '<option value="ar" selected>العربية</option><option value="en">English</option>';
        }
    }
    
    // إعادة تهيئة عناصر واجهة المستخدم بعد تغيير اللغة
    initUIComponents();
}

// تهيئة عناصر واجهة المستخدم
function initUIComponents() {
    // تهيئة جميع أدوات Bootstrap
    initBootstrapComponents();
    
    // تهيئة الأزرار الخاصة بالتطبيق
    initAppButtons();
    
    // تهيئة النماذج
    initForms();
}

// تهيئة مكونات Bootstrap
function initBootstrapComponents() {
    // تهيئة الرسائل التنبيهية القابلة للإغلاق
    const alerts = document.querySelectorAll('.alert-dismissible');
    alerts.forEach(alert => {
        const closeBtn = alert.querySelector('.btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                alert.classList.remove('show');
                setTimeout(() => {
                    if (alert.parentNode) {
                        alert.parentNode.removeChild(alert);
                    }
                }, 300);
            });
        }
    });
    
    // تهيئة أدوات التلميح (tooltips)
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // تهيئة العناصر المنبثقة (popovers)
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
}

// تهيئة الأزرار الخاصة بالتطبيق
function initAppButtons() {
    // أزرار تسجيل الحضور (كمثال)
    const attendanceButtons = document.querySelectorAll('.attendance-btn');
    attendanceButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const studentId = this.getAttribute('data-student-id');
            const action = this.getAttribute('data-action'); // present أو absent
            
            if (studentId && action) {
                recordAttendance(studentId, action);
            }
        });
    });
    
    // أزرار التصدير (كمثال)
    const exportButtons = document.querySelectorAll('.export-btn');
    exportButtons.forEach(button => {
        button.addEventListener('click', function() {
            const format = this.getAttribute('data-format'); // pdf أو excel
            exportAttendanceData(format);
        });
    });
}

// تهيئة النماذج
function initForms() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        // التحقق من صحة النماذج قبل الإرسال
        form.addEventListener('submit', function(e) {
            if (!this.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            
            this.classList.add('was-validated');
        });
        
        // إضافة تحقق مخصص للحقول
        const inputs = form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('input', function() {
                validateField(this);
            });
            
            input.addEventListener('blur', function() {
                validateField(this);
            });
        });
    });
}

// التحقق من صحة الحقل
function validateField(field) {
    if (field.validity.valid) {
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
    } else {
        field.classList.remove('is-valid');
        field.classList.add('is-invalid');
        
        // عرض رسالة الخطأ
        let errorMessage = '';
        if (field.validity.valueMissing) {
            errorMessage = 'هذا الحقل مطلوب';
        } else if (field.validity.typeMismatch) {
            errorMessage = 'الرجاء إدخال قيمة صحيحة';
        } else if (field.validity.tooShort) {
            errorMessage = `القيمة قصيرة جداً (الحد الأدنى ${field.minLength} حرف)`;
        } else if (field.validity.tooLong) {
            errorMessage = `القيمة طويلة جداً (الحد الأقصى ${field.maxLength} حرف)`;
        }
        
        // عرض رسالة الخطأ
        showFieldError(field, errorMessage);
    }
}

// عرض رسالة الخطأ للحقل
function showFieldError(field, message) {
    // إزالة رسالة الخطأ السابقة
    const existingError = field.parentNode.querySelector('.invalid-feedback');
    if (existingError) {
        existingError.remove();
    }
    
    // إضافة رسالة الخطأ الجديدة
    if (message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'invalid-feedback';
        errorDiv.textContent = message;
        field.parentNode.appendChild(errorDiv);
    }
}

// تسجيل الحضور (وظيفة وهمية للتوضيح)
function recordAttendance(studentId, action) {
    // عرض رسالة تحميل
    showAlertMessage('جاري تسجيل الحضور...', 'info');
    
    // في التطبيق الحقيقي، هنا سيكون طلب AJAX إلى الخادم
    setTimeout(() => {
        const actionText = action === 'present' ? 'حضور' : 'غياب';
        showAlertMessage(`تم تسجيل ${actionText} للطالب رقم ${studentId} بنجاح`, 'success');
    }, 1000);
}

// تصدير بيانات الحضور (وظيفة وهمية للتوضيح)
function exportAttendanceData(format) {
    const formatText = format === 'pdf' ? 'PDF' : 'Excel';
    showAlertMessage(`جاري تحميل التقرير بصيغة ${formatText}...`, 'info');
    
    // في التطبيق الحقيقي، هنا سيكون طلب لتنزيل الملف
    setTimeout(() => {
        showAlertMessage(`تم تصدير التقرير بصيغة ${formatText} بنجاح`, 'success');
    }, 1500);
}

// تهيئة الرسائل التنبيهية
function initAlertMessages() {
    // إغلاق تلقائي للرسائل بعد 5 ثواني
    const alerts = document.querySelectorAll('.alert:not(.alert-permanent)');
    alerts.forEach(alert => {
        setTimeout(() => {
            if (alert.classList.contains('show')) {
                const closeBtn = alert.querySelector('.btn-close');
                if (closeBtn) {
                    closeBtn.click();
                }
            }
        }, 5000);
    });
}

// عرض رسالة تنبيهية
function showAlertMessage(message, type = 'info') {
    // إنصراف رسالة تنبيهية
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.setAttribute('role', 'alert');
    
    // أيقونة حسب نوع الرسالة
    let iconClass = 'fas fa-info-circle';
    if (type === 'success') iconClass = 'fas fa-check-circle';
    if (type === 'warning') iconClass = 'fas fa-exclamation-triangle';
    if (type === 'danger') iconClass = 'fas fa-exclamation-circle';
    
    alertDiv.innerHTML = `
        <i class="${iconClass} me-2"></i>${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // إضافة الرسالة إلى الصفحة
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        
        // إعادة تهيئة مكون Bootstrap للرسالة الجديدة
        const closeBtn = alertDiv.querySelector('.btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                alertDiv.classList.remove('show');
                setTimeout(() => {
                    if (alertDiv.parentNode) {
                        alertDiv.parentNode.removeChild(alertDiv);
                    }
                }, 300);
            });
        }
        
        // إغلاق تلقائي بعد 5 ثواني
        setTimeout(() => {
            if (alertDiv.classList.contains('show') && closeBtn) {
                closeBtn.click();
            }
        }, 5000);
    }
}

// وظائف مساعدة إضافية
function formatDate(date) {
    // تنسيق التاريخ للعرض
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('ar-SA', options);
}

function formatTime(date) {
    // تنسيق الوقت للعرض
    const options = { hour: '2-digit', minute: '2-digit' };
    return new Date(date).toLocaleTimeString('ar-SA', options);
}

// دعم الطباعة
function printPage() {
    window.print();
}

// تحديث الوقت الحقيقي (إذا لزم الأمر)
function updateRealTime() {
    const timeElements = document.querySelectorAll('.real-time');
    if (timeElements.length > 0) {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ar-SA');
        
        timeElements.forEach(element => {
            element.textContent = timeString;
        });
    }
}

// تحديث الوقت كل ثانية
setInterval(updateRealTime, 1000);

// دعم لوحة المفاتيح
document.addEventListener('keydown', function(e) {
    // اختصار الطباعة: Ctrl+P
    if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        printPage();
    }
    
    // اختصار البحث: Ctrl+F
    if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.focus();
        }
    }
});

function switchLanguage(lang) {
    // سيتم تطبيق الترجمة في المرحلة الثانية
    alert('سيتم تفعيل الترجمة في النسخة النهائية');
}

// تحديث الوقت والتاريخ
function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'Asia/Riyadh'
    };
    const dateString = now.toLocaleDateString('ar-EG', options);
    const timeString = now.toLocaleTimeString('ar-EG');
    
    const dateElement = document.getElementById('current-date');
    const timeElement = document.getElementById('current-time');
    
    if (dateElement) dateElement.textContent = dateString;
    if (timeElement) timeElement.textContent = timeString;
}

// تحديث كل ثانية
setInterval(updateDateTime, 1000);
updateDateTime();

// تفعيل عناصر Bootstrap
document.addEventListener('DOMContentLoaded', function() {
    // تفعيل الأدوات
    var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'))
    var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl)
    });

    // تفعيل البوبオーバ
    var popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'))
    var popoverList = popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl)
    });
});

// وظيفة لعرض رسائل التنبيه
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        <i class="fas fa-${getAlertIcon(type)} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.querySelector('.container.mt-4').insertBefore(alertDiv, document.querySelector('.container.mt-4').firstChild);
    
    // إزالة التنبيه تلقائياً بعد 5 ثوان
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

// الحصول على الأيقونة المناسبة لنوع التنبيه
function getAlertIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-triangle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle',
        'danger': 'exclamation-circle'
    };
    return icons[type] || 'info-circle';
}