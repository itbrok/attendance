// =============================================
// JavaScript لإدارة إضافة مادة جديدة
// =============================================

// الكائن الرئيسي لتطبيق إضافة المادة
const CourseApp = {
    // تهيئة التطبيق
    init: function() {
        console.log('🚀 بدء تشغيل تطبيق إضافة المادة...');
        this.setupEventListeners();
        this.setupCharacterCounter();
        this.restoreFormValues();
        this.setupAutoComplete();
        this.setupKeyboardShortcuts();
        console.log('✅ تم تهيئة التطبيق بنجاح');
    },

    // إعداد مستمعي الأحداث
    setupEventListeners: function() {
        // إرسال النموذج
        $('#courseForm').on('submit', (e) => this.handleFormSubmit(e));
        
        // أزرار التحكم
        $('#btnResetForm').on('click', () => this.resetForm());
        $('#btnClearForm').on('click', () => this.clearForm());
        
        // حفظ البيانات عند الخروج
        $(window).on('beforeunload', () => this.saveFormValues());
        
        // حفظ البيانات أثناء الكتابة
        $('#courseForm input, #courseForm select, #courseForm textarea').on('input', () => {
            this.autoSaveForm();
            this.updateCharacterCounter();
        });
        
        // التحقق الفوري للحقول
        $('#courseForm input, #courseForm select, #courseForm textarea').on('blur', function() {
            CourseApp.validateField($(this));
        });
        
        // تحديث الحقول المتعلقة
        $('input[name="credits"]').on('input', () => this.updateMinAttendance());
        $('select[name="course_type"]').on('change', function() {
            CourseApp.updateHoursBasedOnType($(this).val());
        });
        
        // التحقق من اسم المادة
        $('input[name="name"]').on('blur', function() {
            if ($(this).val().trim().length >= 3) {
                CourseApp.checkCourseNameAvailability($(this).val());
            }
        });
    },

    // التعامل مع إرسال النموذج
    handleFormSubmit: function(e) {
        e.preventDefault();
        
        if (this.validateForm()) {
            this.showLoading(true, 'جاري حفظ المادة في قاعدة البيانات...');
            this.submitForm();
        }
    },

    // التحقق من صحة النموذج
    validateForm: function() {
        let isValid = true;
        const errors = [];
        
        // التحقق من الحقول الإلزامية
        const requiredFields = [
            { selector: 'input[name="name"]', label: 'اسم المادة', minLength: 3 },
            { selector: 'select[name="course_type"]', label: 'نوع المادة' },
            { selector: 'input[name="college"]', label: 'الكلية', minLength: 2 },
            { selector: 'input[name="level"]', label: 'المرحلة', minLength: 2 },
            { selector: 'input[name="department"]', label: 'القسم', minLength: 2 },
            { selector: 'input[name="credits"]', label: 'عدد الاعتمادات', isNumber: true, min: 1, max: 10 }
        ];
        
        requiredFields.forEach(field => {
            const $field = $(field.selector);
            const value = $field.val().trim();
            
            if (!value) {
                errors.push(`حقل "${field.label}" مطلوب`);
                this.highlightError($field);
                isValid = false;
            } else if (field.minLength && value.length < field.minLength) {
                errors.push(`حقل "${field.label}" يجب أن يكون ${field.minLength} أحرف على الأقل`);
                this.highlightError($field);
                isValid = false;
            } else if (field.isNumber) {
                const numValue = parseInt(value);
                if (isNaN(numValue) || (field.min && numValue < field.min) || (field.max && numValue > field.max)) {
                    errors.push(`حقل "${field.label}" يجب أن يكون بين ${field.min || 1} و ${field.max || 10}`);
                    this.highlightError($field);
                    isValid = false;
                }
            }
        });
        
        // التحقق من الحقول الاختيارية
        const weeklyHours = parseInt($('input[name="weekly_hours"]').val());
        if (weeklyHours && (weeklyHours < 1 || weeklyHours > 10)) {
            errors.push('عدد الساعات الأسبوعية يجب أن يكون بين 1 و 10');
            this.highlightError($('input[name="weekly_hours"]'));
            isValid = false;
        }
        
        const minAttendance = parseInt($('input[name="min_attendance"]').val());
        if (minAttendance && (minAttendance < 0 || minAttendance > 100)) {
            errors.push('الحد الأدنى للحضور يجب أن يكون بين 0% و 100%');
            this.highlightError($('input[name="min_attendance"]'));
            isValid = false;
        }
        
        const courseCode = $('input[name="course_code"]').val().trim();
        if (courseCode && courseCode.length > 20) {
            errors.push('رمز المادة يجب ألا يتجاوز 20 حرفاً');
            this.highlightError($('input[name="course_code"]'));
            isValid = false;
        }
        
        const description = $('textarea[name="description"]').val().trim();
        if (description && description.length > 1000) {
            errors.push('وصف المادة يجب ألا يتجاوز 1000 حرف');
            this.highlightError($('textarea[name="description"]'));
            isValid = false;
        }
        
        // عرض الأخطاء إذا وجدت
        if (errors.length > 0) {
            this.showErrors(errors);
        }
        
        return isValid;
    },

    // التحقق من حقل معين
    validateField: function($field) {
        const fieldName = $field.attr('name');
        const value = $field.val().trim();
        
        // إزالة علامات التحقق السابقة
        $field.removeClass('is-valid is-invalid');
        $field.next('.invalid-feedback').remove();
        
        let isValid = true;
        let errorMessage = '';
        
        switch (fieldName) {
            case 'name':
                if (value.length < 3) {
                    errorMessage = 'يجب أن يكون الاسم 3 أحرف على الأقل';
                    isValid = false;
                }
                break;
                
            case 'college':
            case 'level':
            case 'department':
                if (value.length < 2) {
                    errorMessage = 'يجب أن يكون الحقل حرفين على الأقل';
                    isValid = false;
                }
                break;
                
            case 'course_type':
                if (!value) {
                    errorMessage = 'هذا الحقل مطلوب';
                    isValid = false;
                }
                break;
                
            case 'credits':
                const credits = parseInt(value);
                if (isNaN(credits) || credits < 1 || credits > 10) {
                    errorMessage = 'يجب أن يكون بين 1 و 10';
                    isValid = false;
                }
                break;
                
            case 'weekly_hours':
                const hours = parseInt(value);
                if (hours && (hours < 1 || hours > 10)) {
                    errorMessage = 'يجب أن يكون بين 1 و 10 ساعات';
                    isValid = false;
                }
                break;
                
            case 'min_attendance':
                const attendance = parseInt(value);
                if (attendance && (attendance < 0 || attendance > 100)) {
                    errorMessage = 'يجب أن يكون بين 0% و 100%';
                    isValid = false;
                }
                break;
                
            case 'course_code':
                if (value && value.length > 20) {
                    errorMessage = 'يجب ألا يتجاوز 20 حرفاً';
                    isValid = false;
                }
                break;
                
            case 'description':
                if (value && value.length > 1000) {
                    errorMessage = 'تجاوز الحد الأقصى (1000 حرف)';
                    isValid = false;
                }
                break;
        }
        
        if (!isValid) {
            this.markFieldAsInvalid($field, errorMessage);
        } else {
            this.markFieldAsValid($field);
        }
    },

    // إرسال النموذج
    submitForm: function() {
        const formData = new FormData();
        
        // الحقول الإلزامية
        formData.append('name', $('input[name="name"]').val().trim());
        formData.append('course_type', $('select[name="course_type"]').val());
        formData.append('college', $('input[name="college"]').val().trim());
        formData.append('level', $('input[name="level"]').val().trim());
        formData.append('department', $('input[name="department"]').val().trim());
        
        // الحقول الرقمية مع قيم افتراضية
        formData.append('credits', $('input[name="credits"]').val() || '3');
        formData.append('weekly_hours', $('input[name="weekly_hours"]').val() || '3');
        formData.append('min_attendance', $('input[name="min_attendance"]').val() || '75');
        
        // الحقول الاختيارية
        const courseCode = $('input[name="course_code"]').val().trim();
        if (courseCode) formData.append('course_code', courseCode);
        
        const semester = $('select[name="semester"]').val();
        if (semester) formData.append('semester', semester);
        
        const description = $('textarea[name="description"]').val().trim();
        if (description) formData.append('description', description);
        
        // إرسال البيانات
        $.ajax({
            url: '/add_course',
            method: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            success: (response, status, xhr) => {
                if (xhr.responseText.includes('تم إضافة المادة')) {
                    this.showSuccess('تم إضافة المادة بنجاح إلى قاعدة البيانات');
                    this.clearForm();
                    localStorage.removeItem('courseFormDraft');
                    
                    setTimeout(() => {
                        window.location.href = '/head/dashboard';
                    }, 2000);
                } else {
                    const errorMatch = xhr.responseText.match(/alert-error[^>]*>([^<]+)/);
                    if (errorMatch) {
                        this.showError(errorMatch[1].trim());
                    } else {
                        this.showError('حدث خطأ غير معروف أثناء الإضافة');
                    }
                }
            },
            error: (xhr) => {
                let errorMsg = 'فشل الاتصال بالخادم';
                if (xhr.responseText) {
                    const errorMatch = xhr.responseText.match(/alert-error[^>]*>([^<]+)/);
                    if (errorMatch) {
                        errorMsg = errorMatch[1].trim();
                    }
                }
                this.showError(errorMsg);
            },
            complete: () => {
                this.showLoading(false);
            }
        });
    },

    // تحديث الحد الأدنى للحضور
    updateMinAttendance: function() {
        const credits = parseInt($('input[name="credits"]').val()) || 3;
        let minAttendance = 75;
        
        if (credits >= 4) minAttendance = 80;
        if (credits >= 5) minAttendance = 85;
        if (credits >= 6) minAttendance = 90;
        
        $('input[name="min_attendance"]').val(minAttendance);
    },

    // تحديث عدد الساعات بناءً على نوع المادة
    updateHoursBasedOnType: function(courseType) {
        let weeklyHours = 3;
        
        switch (courseType) {
            case 'عملي': weeklyHours = 4; break;
            case 'نظري/عملي': weeklyHours = 4; break;
            case 'مشروع': weeklyHours = 6; break;
            case 'بحث': weeklyHours = 2; break;
        }
        
        $('input[name="weekly_hours"]').val(weeklyHours);
    },

    // التحقق من اسم المادة
    checkCourseNameAvailability: function(courseName) {
        const department = $('input[name="department"]').val().trim();
        const college = $('input[name="college"]').val().trim();
        
        $.ajax({
            url: `/api/courses/check-name?name=${encodeURIComponent(courseName)}&department=${encodeURIComponent(department)}&college=${encodeURIComponent(college)}`,
            method: 'GET',
            success: (response) => {
                if (response.exists) {
                    this.markFieldAsInvalid($('input[name="name"]'), 'اسم المادة موجود مسبقاً في نفس الكلية والقسم');
                    this.showWarning('هذا الاسم مستخدم بالفعل في نفس الكلية والقسم. يرجى اختيار اسم آخر.');
                } else {
                    this.markFieldAsValid($('input[name="name"]'));
                }
            }
        });
    },

    // إعداد عداد الأحرف
    setupCharacterCounter: function() {
        const $description = $('textarea[name="description"]');
        const $counter = $('.char-counter');
        
        $description.on('input', () => {
            const length = $description.val().length;
            const remaining = 1000 - length;
            
            $counter.text(`${remaining} حرف متبقي`);
            
            if (remaining < 100) {
                $counter.addClass('warning');
                $counter.removeClass('danger');
            } else if (remaining < 0) {
                $counter.addClass('danger');
                $counter.removeClass('warning');
            } else {
                $counter.removeClass('warning danger');
            }
        });
    },

    // تحديث عداد الأحرف
    updateCharacterCounter: function() {
        const length = $('textarea[name="description"]').val().length;
        const remaining = 1000 - length;
        const $counter = $('.char-counter');
        
        $counter.text(`${remaining} حرف متبقي`);
        
        if (remaining < 100) {
            $counter.addClass('warning');
            $counter.removeClass('danger');
        } else if (remaining < 0) {
            $counter.addClass('danger');
            $counter.removeClass('warning');
        } else {
            $counter.removeClass('warning danger');
        }
    },

    // إعداد اختصارات لوحة المفاتيح
    setupKeyboardShortcuts: function() {
        $(document).on('keydown', (e) => {
            // Ctrl + S لحفظ النموذج
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                $('#courseForm').submit();
            }
            
            // Ctrl + R لإعادة تعيين النموذج
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.resetForm();
            }
            
            // Ctrl + L لمسح الحقول
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                this.clearForm();
            }
            
            // Tab للانتقال بين الحقول مع التحقق
            if (e.key === 'Tab') {
                const $current = $(':focus');
                if ($current.is('input, select, textarea')) {
                    setTimeout(() => {
                        this.validateField($current);
                    }, 100);
                }
            }
        });
    },

    // إعداد الإكمال التلقائي
    setupAutoComplete: function() {
        // إعداد الإكمال التلقائي للكلية
        this.setupFieldAutoComplete('college', this.getCollegeSuggestions.bind(this));
        
        // إعداد الإكمال التلقائي للمرحلة
        this.setupFieldAutoComplete('level', this.getLevelSuggestions.bind(this));
        
        // إعداد الإكمال التلقائي للقسم
        this.setupFieldAutoComplete('department', this.getDepartmentSuggestions.bind(this));
    },

    // إعداد الإكمال التلقائي لحقل معين
    setupFieldAutoComplete: function(fieldName, suggestionCallback) {
        const $input = $(`input[name="${fieldName}"]`);
        
        $input.on('input', function() {
            const query = $(this).val();
            if (query.length >= 2) {
                const suggestions = suggestionCallback(query);
                if (suggestions.length > 0) {
                    CourseApp.showSuggestions(fieldName, suggestions);
                }
            }
        });
        
        $input.on('keydown', function(e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
                CourseApp.handleKeyboardNavigation(e, fieldName);
            }
        });
    },

    // عرض الاقتراحات
    showSuggestions: function(fieldName, suggestions) {
        const $input = $(`input[name="${fieldName}"]`);
        const $suggestions = $('<div class="autocomplete-suggestions"></div>');
        
        suggestions.forEach(suggestion => {
            const $suggestion = $(`<div class="autocomplete-suggestion">${suggestion}</div>`);
            $suggestion.on('click', function() {
                $input.val(suggestion);
                $suggestions.remove();
                CourseApp.validateField($input);
            });
            $suggestions.append($suggestion);
        });
        
        $('.autocomplete-suggestions').remove();
        $input.after($suggestions);
    },

    // التعامل مع التنقل بلوحة المفاتيح
    handleKeyboardNavigation: function(e, fieldName) {
        const $suggestions = $('.autocomplete-suggestions');
        const $items = $suggestions.find('.autocomplete-suggestion');
        let currentIndex = -1;
        
        $items.each(function(index) {
            if ($(this).hasClass('active')) {
                currentIndex = index;
            }
        });
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            $items.removeClass('active');
            const nextIndex = (currentIndex + 1) % $items.length;
            $items.eq(nextIndex).addClass('active');
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            $items.removeClass('active');
            const prevIndex = currentIndex <= 0 ? $items.length - 1 : currentIndex - 1;
            $items.eq(prevIndex).addClass('active');
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const $active = $suggestions.find('.autocomplete-suggestion.active');
            if ($active.length) {
                $(`input[name="${fieldName}"]`).val($active.text());
                $suggestions.remove();
                this.validateField($(`input[name="${fieldName}"]`));
            }
        }
    },

    // الحصول على اقتراحات الكلية
    getCollegeSuggestions: function(query) {
        const commonColleges = [
            'كلية علوم الحاسوب',
            'كلية الهندسة',
            'كلية الطب',
            'كلية الصيدلة',
            'كلية العلوم',
            'كلية الآداب',
            'كلية التربية',
            'كلية الشريعة',
            'كلية إدارة الأعمال',
            'كلية القانون',
            'كلية الهندسة والتكنولوجيا',
            'كلية الطب البشري',
            'كلية طب الأسنان',
            'كلية الصحة العامة',
            'كلية التمريض'
        ];
        
        return commonColleges.filter(college => 
            college.toLowerCase().includes(query.toLowerCase())
        );
    },

    // الحصول على اقتراحات المرحلة
    getLevelSuggestions: function(query) {
        const commonLevels = [
            'السنة الأولى',
            'السنة الثانية',
            'السنة الثالثة',
            'السنة الرابعة',
            'السنة الخامسة',
            'المستوى الأول',
            'المستوى الثاني',
            'المستوى الثالث',
            'المستوى الرابع',
            'المستوى الخامس',
            'المستوى السادس',
            'الماجستير',
            'الدكتوراه',
            'المرحلة التمهيدية',
            'المرحلة الأساسية'
        ];
        
        return commonLevels.filter(level => 
            level.toLowerCase().includes(query.toLowerCase())
        );
    },

    // الحصول على اقتراحات القسم
    getDepartmentSuggestions: function(query) {
        const commonDepartments = [
            'قسم علوم الحاسوب',
            'قسم هندسة البرمجيات',
            'قسم نظم المعلومات',
            'قسم الذكاء الاصطناعي',
            'قسم الأمن السيبراني',
            'قسم الشبكات',
            'قسم الهندسة الكهربائية',
            'قسم الهندسة المدنية',
            'قسم الهندسة الميكانيكية',
            'قسم الهندسة الكيميائية',
            'قسم الطب البشري',
            'قسم الصيدلة',
            'قسم التمريض',
            'قسم الكيمياء',
            'قسم الفيزياء',
            'قسم الرياضيات',
            'قسم الأحياء',
            'قسم اللغة العربية',
            'قسم اللغة الإنجليزية',
            'قسم الشريعة الإسلامية',
            'قسم إدارة الأعمال',
            'قسم المحاسبة',
            'قسم التمويل',
            'قسم التسويق'
        ];
        
        return commonDepartments.filter(department => 
            department.toLowerCase().includes(query.toLowerCase())
        );
    },

    // حفظ البيانات تلقائياً
    autoSaveForm: function() {
        const formData = {
            name: $('input[name="name"]').val(),
            course_type: $('select[name="course_type"]').val(),
            college: $('input[name="college"]').val(),
            level: $('input[name="level"]').val(),
            department: $('input[name="department"]').val(),
            credits: $('input[name="credits"]').val(),
            weekly_hours: $('input[name="weekly_hours"]').val(),
            min_attendance: $('input[name="min_attendance"]').val(),
            course_code: $('input[name="course_code"]').val(),
            semester: $('select[name="semester"]').val(),
            description: $('textarea[name="description"]').val()
        };
        
        localStorage.setItem('courseFormDraft', JSON.stringify(formData));
    },

    // حفظ البيانات عند الخروج
    saveFormValues: function() {
        this.autoSaveForm();
    },

    // استعادة البيانات المحفوظة
    restoreFormValues: function() {
        try {
            const savedData = localStorage.getItem('courseFormDraft');
            if (savedData) {
                const formData = JSON.parse(savedData);
                
                Object.keys(formData).forEach(key => {
                    const $element = $(`[name="${key}"]`);
                    if ($element.length && formData[key]) {
                        $element.val(formData[key]);
                        
                        // تشغيل حدث التغيير للحقول الانتقائية
                        if ($element.is('select')) {
                            $element.trigger('change');
                        }
                    }
                });
                
                // تحديث عداد الأحرف
                this.updateCharacterCounter();
                
                this.showInfo('تم استعادة البيانات المحفوظة سابقاً');
            }
        } catch (error) {
            console.warn('⚠️ تعذر استعادة البيانات المحفوظة:', error);
            localStorage.removeItem('courseFormDraft');
        }
    },

    // إعادة تعيين النموذج
    resetForm: function() {
        if (confirm('هل أنت متأكد من رغبتك في إعادة تعيين النموذج؟ سيتم فقدان جميع البيانات.')) {
            $('#courseForm')[0].reset();
            $('.form-control-custom, .form-select-custom, textarea').removeClass('is-valid is-invalid');
            $('.invalid-feedback, .valid-feedback').remove();
            $('.char-counter').text('1000 حرف متبقي').removeClass('warning danger');
            localStorage.removeItem('courseFormDraft');
            $('.autocomplete-suggestions').remove();
            
            this.showSuccess('تم إعادة تعيين النموذج بنجاح');
            
            $('.main-card').addClass('animate__animated animate__flipInY');
            setTimeout(() => {
                $('.main-card').removeClass('animate__animated animate__flipInY');
            }, 1000);
        }
    },

    // مسح الحقول
    clearForm: function() {
        if (confirm('هل تريد مسح جميع الحقول؟')) {
            $('#courseForm')[0].reset();
            $('.form-control-custom, .form-select-custom, textarea').removeClass('is-valid is-invalid');
            $('.invalid-feedback, .valid-feedback').remove();
            $('.char-counter').text('1000 حرف متبقي').removeClass('warning danger');
            $('.autocomplete-suggestions').remove();
            
            this.showSuccess('تم مسح الحقول بنجاح');
        }
    },

    // =============================================
    // دوال مساعدة عامة
    // =============================================

    // وضع علامة على حقل غير صالح
    markFieldAsInvalid: function($field, message) {
        $field.addClass('is-invalid');
        const $feedback = $(`<div class="invalid-feedback">${message}</div>`);
        $field.after($feedback);
    },

    // وضع علامة على حقل صالح
    markFieldAsValid: function($field) {
        $field.addClass('is-valid');
        $field.removeClass('is-invalid');
    },

    // إبراز حقل فيه خطأ
    highlightError: function($field) {
        $field.addClass('is-invalid');
        $field.focus();
        
        $field.addClass('animate__animated animate__headShake');
        setTimeout(() => {
            $field.removeClass('animate__animated animate__headShake');
        }, 1000);
    },

    // عرض رسائل الخطأ
    showErrors: function(errors) {
        let errorHtml = '<div class="alert alert-danger alert-custom animate__animated animate__fadeIn">';
        errorHtml += '<h6 class="alert-heading"><i class="fas fa-exclamation-triangle me-2"></i>يوجد أخطاء في النموذج</h6>';
        errorHtml += '<ul class="mb-0">';
        
        errors.forEach(error => {
            errorHtml += `<li>${error}</li>`;
        });
        
        errorHtml += '</ul></div>';
        
        $('#alertContainer').html(errorHtml);
        
        setTimeout(() => {
            $('.alert-danger').fadeOut(500, function() {
                $(this).remove();
            });
        }, 10000);
    },

    // عرض رسالة نجاح
    showSuccess: function(message) {
        const successHtml = `
            <div class="alert alert-success alert-custom alert-dismissible fade show animate__animated animate__fadeIn">
                <i class="fas fa-check-circle me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('#alertContainer').html(successHtml);
    },

    // عرض رسالة خطأ
    showError: function(message) {
        const errorHtml = `
            <div class="alert alert-danger alert-custom alert-dismissible fade show animate__animated animate__fadeIn">
                <i class="fas fa-exclamation-circle me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('#alertContainer').html(errorHtml);
    },

    // عرض رسالة تحذير
    showWarning: function(message) {
        const warningHtml = `
            <div class="alert alert-warning alert-custom alert-dismissible fade show animate__animated animate__fadeIn">
                <i class="fas fa-exclamation-triangle me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('#alertContainer').html(warningHtml);
    },

    // عرض رسالة معلومات
    showInfo: function(message) {
        const infoHtml = `
            <div class="alert alert-info alert-custom alert-dismissible fade show animate__animated animate__fadeIn">
                <i class="fas fa-info-circle me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('#alertContainer').html(infoHtml);
    },

    // عرض/إخفاء نافذة التحميل
    showLoading: function(show, message = 'جاري المعالجة...') {
        const $overlay = $('#loadingOverlay');
        const $message = $('#loadingMessage');
        
        if (show) {
            $message.text(message);
            $overlay.fadeIn(300);
        } else {
            $overlay.fadeOut(300);
        }
    }
};

// بدء تشغيل التطبيق عند تحميل الصفحة
$(document).ready(function() {
    CourseApp.init();
});