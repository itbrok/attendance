<script>
$(document).ready(function() {
    // متغيرات التطبيق
    let currentAction = '';
    let currentItem = null;
    let colleges = [];
    let departments = [];
    let levels = [];
    
    // تحميل البيانات الأولية
    loadAllData();
    
    // ====== الخطوة 1: إضافة كلية ======
    $('#addCollegeForm').submit(function(e) {
        e.preventDefault();
        const collegeName = $('#collegeName').val().trim();
        
        if (!collegeName) {
            showAlert('يرجى إدخال اسم الكلية', 'warning');
            return;
        }
        
        // التحقق من عدم التكرار محلياً
        const existingCollege = colleges.find(c => c.name.toLowerCase() === collegeName.toLowerCase());
        if (existingCollege) {
            showAlert('الكلية موجودة مسبقاً في النظام', 'warning');
            return;
        }
        
        $.ajax({
            url: '/api/colleges/simple',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ name: collegeName }),
            success: function(response) {
                if (response.success) {
                    showAlert(response.message, 'success');
                    $('#collegeName').val('');
                    
                    // إضافة الكلية الجديدة للقائمة المحلية
                    if (response.college) {
                        colleges.push(response.college);
                    }
                    
                    // تحديث العرض
                    loadAllData();
                    populateCollegeSelects();
                } else {
                    showAlert(response.error, 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في إضافة الكلية:', error);
                showAlert('حدث خطأ في الاتصال بالخادم', 'error');
            }
        });
    });
    
    // ====== الخطوة 2: إضافة قسم ======
    $('#addDepartmentForm').submit(function(e) {
        e.preventDefault();
        const collegeId = $('#collegeSelect').val();
        const departmentName = $('#departmentName').val().trim();
        
        if (!collegeId || !departmentName) {
            showAlert('يرجى ملء جميع الحقول', 'warning');
            return;
        }
        
        // التحقق من عدم التكرار محلياً
        const existingDept = departments.find(d => 
            d.name.toLowerCase() === departmentName.toLowerCase() && 
            d.college_id == collegeId
        );
        if (existingDept) {
            showAlert('القسم موجود مسبقاً في هذه الكلية', 'warning');
            return;
        }
        
        $.ajax({
            url: '/api/departments',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ 
                name: departmentName, 
                college_id: parseInt(collegeId)
            }),
            success: function(response) {
                if (response.success) {
                    showAlert(response.message, 'success');
                    $('#departmentName').val('');
                    
                    // تحديث العرض
                    loadAllData();
                } else {
                    showAlert(response.error, 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في إضافة القسم:', error);
                showAlert('حدث خطأ في الاتصال بالخادم', 'error');
            }
        });
    });
    
    // ====== الخطوة 3: إضافة مرحلة ======
    // تحديث قائمة الأقسام عند تغيير الكلية
    $('#levelCollegeSelect').change(function() {
        const collegeId = $(this).val();
        if (collegeId) {
            loadDepartmentsForCollege(collegeId);
            $('#levelDepartmentSelect').prop('disabled', false);
        } else {
            $('#levelDepartmentSelect').prop('disabled', true);
            $('#levelDepartmentSelect').empty().append('<option value="">اختر القسم</option>');
        }
    });
    
    $('#addLevelForm').submit(function(e) {
        e.preventDefault();
        const levelName = $('#levelName').val().trim();
        const levelNumber = $('#levelNumber').val();
        
        if (!levelName || !levelNumber) {
            showAlert('يرجى ملء جميع الحقول', 'warning');
            return;
        }
        
        // التحقق من عدم تكرار رقم المرحلة
        const existingLevel = levels.find(l => l.level_number == levelNumber);
        if (existingLevel) {
            showAlert(`رقم المرحلة ${levelNumber} مستخدم مسبقاً للمرحلة "${existingLevel.level_name}"`, 'warning');
            return;
        }
        
        $.ajax({
            url: '/api/levels',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ 
                level_name: levelName,
                level_number: parseInt(levelNumber)
            }),
            success: function(response) {
                if (response.success) {
                    showAlert(response.message, 'success');
                    $('#levelName').val('');
                    $('#levelNumber').val('1');
                    
                    // تحديث العرض
                    loadAllData();
                } else {
                    showAlert(response.error, 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في إضافة المرحلة:', error);
                showAlert('حدث خطأ في الاتصال بالخادم', 'error');
            }
        });
    });
    
    // ====== دوال تحميل البيانات ======
    function loadAllData() {
        // جلب الكليات
        $.ajax({
            url: '/api/colleges',
            method: 'GET',
            success: function(response) {
                if (response.success) {
                    colleges = response.colleges;
                    populateCollegeSelects();
                    renderCollegesTable();
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في جلب الكليات:', error);
            }
        });
        
        // جلب الأقسام
        $.ajax({
            url: '/api/departments',
            method: 'GET',
            success: function(response) {
                if (response.success) {
                    departments = response.departments;
                    renderDepartmentsTable();
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في جلب الأقسام:', error);
            }
        });
        
        // جلب المراحل
        $.ajax({
            url: '/api/levels',
            method: 'GET',
            success: function(response) {
                if (response.success) {
                    levels = response.levels;
                    renderLevelsTable();
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في جلب المراحل:', error);
            }
        });
    }
    
    function loadDepartmentsForCollege(collegeId) {
        // استخدام البيانات المخزنة محلياً
        const collegeDepartments = departments.filter(d => d.college_id == collegeId);
        populateDepartmentSelect(collegeDepartments, '#levelDepartmentSelect');
    }
    
    // ====== دوال العرض ======
    function renderCollegesTable() {
        const $list = $('#allDataList');
        
        // مسح الصفوف القديمة من نوع "كلية"
        $list.find('tr[data-type="college"]').remove();
        
        let rowIndex = 1;
        
        colleges.forEach(item => {
            const row = `
                <tr data-type="college" data-id="${item.college_id}">
                    <td>${rowIndex++}</td>
                    <td>
                        <span class="badge bg-info">كلية</span>
                    </td>
                    <td><strong>${item.name}</strong></td>
                    <td>---</td>
                    <td>---</td>
                    <td>---</td>
                    <td>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-warning edit-item" 
                                    data-type="college" 
                                    data-id="${item.college_id}"
                                    data-name="${item.name}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger delete-item" 
                                    data-type="college" 
                                    data-id="${item.college_id}"
                                    data-name="${item.name}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            $list.append(row);
        });
    }
    
    function renderDepartmentsTable() {
        const $list = $('#allDataList');
        
        // مسح الصفوف القديمة من نوع "قسم"
        $list.find('tr[data-type="department"]').remove();
        
        let rowIndex = 1;
        
        departments.forEach(item => {
            const row = `
                <tr data-type="department" data-id="${item.department_id}">
                    <td>${rowIndex++}</td>
                    <td>
                        <span class="badge bg-success">قسم</span>
                    </td>
                    <td><strong>${item.name}</strong></td>
                    <td>${item.college_name}</td>
                    <td>---</td>
                    <td>---</td>
                    <td>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-warning edit-item" 
                                    data-type="department" 
                                    data-id="${item.department_id}"
                                    data-name="${item.name}"
                                    data-college-id="${item.college_id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger delete-item" 
                                    data-type="department" 
                                    data-id="${item.department_id}"
                                    data-name="${item.name}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            $list.append(row);
        });
    }
    
    function renderLevelsTable() {
        const $list = $('#allDataList');
        
        // مسح الصفوف القديمة من نوع "مرحلة"
        $list.find('tr[data-type="level"]').remove();
        
        let rowIndex = 1;
        
        levels.forEach(item => {
            const row = `
                <tr data-type="level" data-id="${item.level_id}">
                    <td>${rowIndex++}</td>
                    <td>
                        <span class="badge bg-warning text-dark">مرحلة</span>
                    </td>
                    <td><strong>${item.level_name}</strong></td>
                    <td>---</td>
                    <td>---</td>
                    <td><span class="badge bg-primary">${item.level_number}</span></td>
                    <td>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-warning edit-item" 
                                    data-type="level" 
                                    data-id="${item.level_id}"
                                    data-name="${item.level_name}"
                                    data-number="${item.level_number}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger delete-item" 
                                    data-type="level" 
                                    data-id="${item.level_id}"
                                    data-name="${item.level_name}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            $list.append(row);
        });
        
        // إضافة أحداث الحذف والتعديل
        addEventListeners();
    }
    
    function populateCollegeSelects() {
        const $select1 = $('#collegeSelect');
        const $select2 = $('#levelCollegeSelect');
        
        $select1.empty();
        $select2.empty();
        
        $select1.append('<option value="">اختر الكلية</option>');
        $select2.append('<option value="">اختر الكلية</option>');
        
        colleges.forEach(college => {
            $select1.append(`<option value="${college.college_id}">${college.name}</option>`);
            $select2.append(`<option value="${college.college_id}">${college.name}</option>`);
        });
    }
    
    function populateDepartmentSelect(departmentsArray, selectId) {
        const $select = $(selectId);
        $select.empty();
        $select.append('<option value="">اختر القسم</option>');
        
        departmentsArray.forEach(dept => {
            $select.append(`<option value="${dept.department_id}">${dept.name}</option>`);
        });
    }
    
    // ====== إضافة أحداث الحذف والتعديل ======
    function addEventListeners() {
        // إضافة حدث الحذف
        $('.delete-item').off('click').on('click', handleDelete);
        
        // إضافة حدث التعديل
        $('.edit-item').off('click').on('click', handleEdit);
    }
    
    function handleDelete() {
        currentAction = 'delete';
        currentItem = {
            type: $(this).data('type'),
            id: $(this).data('id'),
            name: $(this).data('name')
        };
        
        $('#modalTitle').html('<i class="fas fa-exclamation-triangle text-danger"></i> تأكيد الحذف');
        $('#modalMessage').html(`
            <div class="alert alert-danger">
                <strong>تحذير:</strong> هل أنت متأكد من حذف ${getTypeArabic(currentItem.type)} "<strong>${currentItem.name}</strong>"؟
                <br><small class="text-muted">هذا الإجراء لا يمكن التراجع عنه</small>
            </div>
        `);
        $('#modalConfirmBtn').html('<i class="fas fa-trash"></i> تأكيد الحذف').removeClass().addClass('btn btn-danger');
        
        $('#confirmModal').modal('show');
    }
    
    function handleEdit() {
        const type = $(this).data('type');
        const id = $(this).data('id');
        const name = $(this).data('name');
        
        switch(type) {
            case 'college':
                editCollege(id, name);
                break;
            case 'department':
                const collegeId = $(this).data('college-id');
                editDepartment(id, name, collegeId);
                break;
            case 'level':
                const levelNumber = $(this).data('number');
                editLevel(id, name, levelNumber);
                break;
        }
    }
    
    function editCollege(id, name) {
        currentAction = 'edit';
        currentItem = { type: 'college', id: id, name: name };
        
        $('#modalTitle').html('<i class="fas fa-edit text-primary"></i> تعديل الكلية');
        $('#modalMessage').html(`
            <div class="mb-3">
                <label class="form-label">اسم الكلية الجديد</label>
                <input type="text" class="form-control" id="editCollegeName" value="${name}" required>
            </div>
        `);
        $('#modalConfirmBtn').html('<i class="fas fa-save"></i> حفظ التغييرات').removeClass().addClass('btn btn-primary');
        
        $('#confirmModal').modal('show');
    }
    
    function editDepartment(id, name, collegeId) {
        currentAction = 'edit';
        currentItem = { type: 'department', id: id, name: name, college_id: collegeId };
        
        let collegeOptions = '';
        colleges.forEach(college => {
            const selected = college.college_id == collegeId ? 'selected' : '';
            collegeOptions += `<option value="${college.college_id}" ${selected}>${college.name}</option>`;
        });
        
        $('#modalTitle').html('<i class="fas fa-edit text-primary"></i> تعديل القسم');
        $('#modalMessage').html(`
            <div class="mb-3">
                <label class="form-label">اسم القسم الجديد</label>
                <input type="text" class="form-control" id="editDepartmentName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label class="form-label">الكلية</label>
                <select class="form-select" id="editDepartmentCollege">
                    ${collegeOptions}
                </select>
            </div>
        `);
        $('#modalConfirmBtn').html('<i class="fas fa-save"></i> حفظ التغييرات').removeClass().addClass('btn btn-primary');
        
        $('#confirmModal').modal('show');
    }
    
    function editLevel(id, name, levelNumber) {
        currentAction = 'edit';
        currentItem = { type: 'level', id: id, name: name, level_number: levelNumber };
        
        $('#modalTitle').html('<i class="fas fa-edit text-primary"></i> تعديل المرحلة');
        $('#modalMessage').html(`
            <div class="mb-3">
                <label class="form-label">اسم المرحلة الجديد</label>
                <input type="text" class="form-control" id="editLevelName" value="${name}" required>
            </div>
            <div class="mb-3">
                <label class="form-label">رقم المرحلة</label>
                <input type="number" class="form-control" id="editLevelNumber" value="${levelNumber}" min="1" max="10" required>
            </div>
        `);
        $('#modalConfirmBtn').html('<i class="fas fa-save"></i> حفظ التغييرات').removeClass().addClass('btn btn-primary');
        
        $('#confirmModal').modal('show');
    }
    
    $('#modalConfirmBtn').click(function() {
        if (currentAction === 'delete' && currentItem) {
            performDelete();
        } else if (currentAction === 'edit' && currentItem) {
            performEdit();
        }
    });
    
    function performDelete() {
        let url = '';
        
        switch(currentItem.type) {
            case 'college':
                url = `/api/colleges/${currentItem.id}`;
                break;
            case 'department':
                url = `/api/departments/${currentItem.id}`;
                break;
            case 'level':
                url = `/api/levels/${currentItem.id}`;
                break;
        }
        
        $.ajax({
            url: url,
            method: 'DELETE',
            success: function(response) {
                if (response.success) {
                    showAlert(response.message, 'success');
                    $('#confirmModal').modal('hide');
                    loadAllData();
                } else {
                    showAlert(response.error, 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في الحذف:', error);
                showAlert('حدث خطأ في الاتصال بالخادم', 'error');
            }
        });
    }
    
    function performEdit() {
        let url = '';
        let data = {};
        
        switch(currentItem.type) {
            case 'college':
                url = `/api/colleges/${currentItem.id}`;
                data = {
                    name: $('#editCollegeName').val().trim()
                };
                break;
            case 'department':
                url = `/api/departments/${currentItem.id}`;
                data = {
                    name: $('#editDepartmentName').val().trim(),
                    college_id: parseInt($('#editDepartmentCollege').val())
                };
                break;
            case 'level':
                url = `/api/levels/${currentItem.id}`;
                data = {
                    level_name: $('#editLevelName').val().trim(),
                    level_number: parseInt($('#editLevelNumber').val())
                };
                break;
        }
        
        if (!data.name || (data.college_id && !data.college_id) || (data.level_number && !data.level_number)) {
            showAlert('يرجى ملء جميع الحقول', 'warning');
            return;
        }
        
        $.ajax({
            url: url,
            method: 'PUT',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function(response) {
                if (response.success) {
                    showAlert(response.message, 'success');
                    $('#confirmModal').modal('hide');
                    loadAllData();
                } else {
                    showAlert(response.error, 'error');
                }
            },
            error: function(xhr, status, error) {
                console.error('خطأ في التعديل:', error);
                showAlert('حدث خطأ في الاتصال بالخادم', 'error');
            }
        });
    }
    
    // ====== دوال مساعدة ======
    function getTypeArabic(type) {
        const types = {
            'college': 'الكلية',
            'department': 'القسم', 
            'level': 'المرحلة'
        };
        return types[type] || type;
    }
    
    function showAlert(message, type) {
        const alertClass = type === 'success' ? 'alert-success' : 
                          type === 'warning' ? 'alert-warning' : 'alert-danger';
        
        // إزالة التنبيهات القديمة
        $('.alert-dismissible').alert('close');
        
        // إضافة تنبيه جديد
        const alertHtml = `
            <div class="alert ${alertClass} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3" 
                 style="z-index: 9999; max-width: 500px;" role="alert">
                <div class="d-flex align-items-center">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2"></i>
                    <div class="flex-grow-1">${message}</div>
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            </div>
        `;
        
        $('body').append(alertHtml);
        
        // إغلاق التنبيه تلقائياً بعد 5 ثواني
        setTimeout(() => {
            $('.alert-dismissible').alert('close');
        }, 5000);
    }
    
    // ====== إعدادات إضافية ======
    // إضافة loading spinner للجداول
    $(document).ajaxStart(function() {
        $('#allDataList').html(`
            <tr>
                <td colspan="7" class="text-center py-4">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">جاري التحميل...</span>
                    </div>
                    <p class="mt-2 text-muted">جاري تحميل البيانات...</p>
                </td>
            </tr>
        `);
    });
    
    // تحديث البيانات كل 30 ثانية
    setInterval(loadAllData, 30000);
    
    // تهيئة ناجحة
    console.log('نظام إدارة الكليات والأقسام والمراحل جاهز للعمل');
});
</script>