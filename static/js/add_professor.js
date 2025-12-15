// ملف JavaScript منفصل لإضافة الأستاذ
document.addEventListener('DOMContentLoaded', function() {
    // المتغيرات العامة
    let colleges = [];
    let departments = [];
    
    // عناصر DOM
    const collegeSelect = document.getElementById('college_id');
    const departmentSelect = document.getElementById('department_id');
    const departmentHelp = document.getElementById('department-help');
    const addProfessorForm = document.getElementById('addProfessorForm');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const alertContainer = document.getElementById('alert-container');
    
    // جلب الكليات
    async function loadColleges() {
        try {
            const response = await fetch('/api/colleges');
            const data = await response.json();
            
            if (data.success) {
                colleges = data.colleges;
                updateCollegeSelect(colleges);
            } else {
                showAlert('خطأ في تحميل الكليات', 'danger');
            }
        } catch (error) {
            showAlert('فشل الاتصال بالخادم لتحميل الكليات', 'danger');
            console.error('Error loading colleges:', error);
        }
    }
    
    // تحديث قائمة الكليات
    function updateCollegeSelect(collegesList) {
        collegeSelect.innerHTML = '<option value="">-- اختر الكلية --</option>';
        
        collegesList.forEach(college => {
            const option = document.createElement('option');
            option.value = college.college_id;
            option.textContent = college.name;
            collegeSelect.appendChild(option);
        });
        
        // إذا كان هناك كلية واحدة فقط، حددها تلقائياً
        if (collegesList.length === 1) {
            collegeSelect.value = collegesList[0].college_id;
            collegeSelect.dispatchEvent(new Event('change'));
        }
    }
    
    // جلب الأقسام بناءً على الكلية
    async function loadDepartments(collegeId) {
        if (!collegeId) return;
        
        try {
            const response = await fetch(`/api/departments/by_college/${collegeId}`);
            const data = await response.json();
            
            if (data.success) {
                departments = data.departments;
                updateDepartmentSelect(departments);
            } else {
                showAlert('خطأ في تحميل الأقسام', 'danger');
            }
        } catch (error) {
            showAlert('فشل الاتصال بالخادم لتحميل الأقسام', 'danger');
            console.error('Error loading departments:', error);
        }
    }
    
    // تحديث قائمة الأقسام
    function updateDepartmentSelect(departmentsList) {
        departmentSelect.innerHTML = '<option value="">-- اختر القسم --</option>';
        
        if (departmentsList.length > 0) {
            departmentsList.forEach(dept => {
                const option = document.createElement('option');
                option.value = dept.department_id;
                option.textContent = dept.name;
                departmentSelect.appendChild(option);
            });
            
            departmentSelect.disabled = false;
            departmentHelp.textContent = 'اختر القسم التابع للأستاذ';
            departmentHelp.classList.remove('text-danger');
        } else {
            const option = document.createElement('option');
            option.value = "";
            option.textContent = 'لا توجد أقسام لهذه الكلية';
            departmentSelect.appendChild(option);
            
            departmentSelect.disabled = true;
            departmentHelp.textContent = 'هذه الكلية لا تحتوي على أقسام';
            departmentHelp.classList.add('text-danger');
        }
    }
    
    // عرض رسائل التنبيه
    function showAlert(message, type = 'info', duration = 5000) {
        const alertId = 'alert-' + Date.now();
        const iconClass = {
            'success': 'fa-check-circle',
            'danger': 'fa-exclamation-circle',
            'warning': 'fa-exclamation-triangle',
            'info': 'fa-info-circle'
        }[type] || 'fa-info-circle';
        
        const alertHtml = `
            <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show alert-custom">
                <i class="fas ${iconClass} me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        alertContainer.insertAdjacentHTML('afterbegin', alertHtml);
        
        if (duration > 0) {
            setTimeout(() => {
                const alertElement = document.getElementById(alertId);
                if (alertElement) {
                    const bsAlert = new bootstrap.Alert(alertElement);
                    bsAlert.close();
                }
            }, duration);
        }
    }
    
    // التحقق من كلمات المرور
    function validatePasswords() {
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm_password').value;
        
        if (password !== confirmPassword) {
            showAlert('كلمتا المرور غير متطابقتين', 'danger');
            return false;
        }
        
        if (password.length < 6) {
            showAlert('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'danger');
            return false;
        }
        
        return true;
    }
    
    // إظهار/إخفاء كلمة المرور
    function setupPasswordToggle() {
        document.getElementById('togglePassword').addEventListener('click', function() {
            const passwordField = document.getElementById('password');
            const icon = this.querySelector('i');
            
            if (passwordField.type === 'password') {
                passwordField.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                passwordField.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
        
        document.getElementById('toggleConfirmPassword').addEventListener('click', function() {
            const confirmField = document.getElementById('confirm_password');
            const icon = this.querySelector('i');
            
            if (confirmField.type === 'password') {
                confirmField.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                confirmField.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    }
    
    // إرسال النموذج
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        // التحقق من كلمات المرور
        if (!validatePasswords()) {
            return;
        }
        
        // جمع البيانات
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            code: document.getElementById('code').value,
            phone: document.getElementById('phone').value,
            specialization: document.getElementById('specialization').value,
            qualification: document.getElementById('qualification').value,
            department_id: departmentSelect.value,
            password: document.getElementById('password').value
        };
        
        // التحقق من البيانات المطلوبة
        if (!collegeSelect.value) {
            showAlert('يرجى اختيار الكلية', 'danger');
            return;
        }
        
        if (!formData.department_id) {
            showAlert('يرجى اختيار القسم', 'danger');
            return;
        }
        
        // إظهار نافذة التحميل
        loadingOverlay.style.display = 'flex';
        
        try {
            const response = await fetch('/api/add_professor', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            loadingOverlay.style.display = 'none';
            
            if (data.success) {
                showAlert(data.message, 'success');
                
                // إعادة تعيين النموذج
                addProfessorForm.reset();
                
                // عرض بيانات الأستاذ المضافة
                setTimeout(() => {
                    showAlert(`
                        <strong>تم إضافة الأستاذ بنجاح!</strong><br>
                        <small>البيانات المسجلة:</small><br>
                        - الاسم: ${formData.name}<br>
                        - البريد: ${formData.email}<br>
                        - الكود: ${formData.code}<br>
                        - القسم: ${departmentSelect.options[departmentSelect.selectedIndex].text}
                    `, 'success', 8000);
                }, 1000);
                
            } else {
                showAlert(data.error, 'danger');
            }
        } catch (error) {
            loadingOverlay.style.display = 'none';
            showAlert('حدث خطأ أثناء إضافة الأستاذ', 'danger');
            console.error('Error adding professor:', error);
        }
    }
    
    // توليد كلمة مرور عشوائية
    function setupPasswordGenerator() {
        document.getElementById('generatePassword').addEventListener('click', function() {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
            let password = '';
            
            for (let i = 0; i < 10; i++) {
                password += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            
            document.getElementById('password').value = password;
            document.getElementById('confirm_password').value = password;
        });
    }
    
    // إضافة البحث في القوائم المنسدلة
    function setupSelectSearch() {
        const selects = document.querySelectorAll('select');
        
        selects.forEach(select => {
            select.addEventListener('keyup', function() {
                const value = this.value.toLowerCase();
                const options = this.querySelectorAll('option');
                
                options.forEach(option => {
                    const text = option.textContent.toLowerCase();
                    if (text.includes(value)) {
                        option.style.display = '';
                    } else {
                        option.style.display = 'none';
                    }
                });
            });
        });
    }
    
    // تهيئة الأحداث
    function initializeEvents() {
        // تغيير الكلية
        collegeSelect.addEventListener('change', function() {
            if (this.value) {
                loadDepartments(this.value);
            } else {
                departmentSelect.innerHTML = '<option value="">-- اختر القسم --</option>';
                departmentSelect.disabled = true;
                departmentHelp.textContent = 'اختر الكلية أولاً لتظهر الأقسام';
                departmentHelp.classList.remove('text-danger');
            }
        });
        
        // إرسال النموذج
        addProfessorForm.addEventListener('submit', handleFormSubmit);
        
        // إعداد أزرار إظهار/إخفاء كلمة المرور
        setupPasswordToggle();
        
        // إعداد مولد كلمة المرور (إذا كان موجوداً)
        const generateBtn = document.getElementById('generatePassword');
        if (generateBtn) {
            setupPasswordGenerator();
        }
        
        // إعداد البحث في القوائم المنسدلة
        setupSelectSearch();
    }
    
    // تهيئة التطبيق
    async function initializeApp() {
        await loadColleges();
        initializeEvents();
    }
    
    // بدء التطبيق
    initializeApp();
});