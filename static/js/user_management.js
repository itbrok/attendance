// إدارة المستخدمين - JavaScript
class UserManagement {
    constructor() {
        this.currentUser = null;
        this.users = [];
        this.init();
    }

    init() {
        console.log('🚀 تهيئة نظام إدارة المستخدمين...');
        this.bindEvents();
        this.loadUsers();
    }

    bindEvents() {
        // زر التعديل
        $(document).on('click', '.btn-edit-user', (e) => {
            const userId = $(e.currentTarget).data('user-id');
            this.editUser(userId);
        });

        // زر إعادة تعيين كلمة المرور
        $(document).on('click', '.btn-reset-password', (e) => {
            const userId = $(e.currentTarget).data('user-id');
            this.resetPassword(userId);
        });

        // زر الحذف
        $(document).on('click', '.btn-delete-user', (e) => {
            const userId = $(e.currentTarget).data('user-id');
            this.confirmDelete(userId);
        });

        // حفظ التعديلات
        $('#saveUserChanges').on('click', () => this.saveUserChanges());

        // حفظ كلمة المرور الجديدة
        $('#saveNewPassword').on('click', () => this.saveNewPassword());

        // تأكيد الحذف
        $('#confirmDelete').on('click', () => this.deleteUser());

        // تحديث القائمة
        $('#refreshUsers').on('click', () => this.loadUsers());

        // البحث
        $('#searchUsers').on('keyup', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            this.filterUsers(searchTerm);
        });

        // عند تغيير نوع المستخدم في النموذج
        $(document).on('change', '#editUserType', () => this.handleUserTypeChange());
    }

    async loadUsers() {
        try {
            console.log('📥 جاري تحميل بيانات المستخدمين...');
            const response = await fetch('/api/users');
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();

            if (data.success) {
                this.users = data.users;
                this.renderUsersTable(data.users);
                this.updateStats(data.users);
                console.log('✅ تم تحميل بيانات المستخدمين بنجاح');
            } else {
                this.showError('فشل في تحميل بيانات المستخدمين: ' + (data.error || ''));
            }
        } catch (error) {
            console.error('❌ خطأ في تحميل المستخدمين:', error);
            this.showError('خطأ في الاتصال بالخادم: ' + error.message);
        }
    }

    async loadDepartments() {
        try {
            console.log('📥 جاري تحميل الأقسام...');
            const response = await fetch('/api/departments');
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                const select = $('#editDepartment');
                select.empty().append('<option value="">اختر القسم</option>');
                
                data.departments.forEach(dept => {
                    select.append(`<option value="${dept.department_id}">${dept.name}</option>`);
                });
                console.log('✅ تم تحميل الأقسام بنجاح');
            } else {
                console.warn('⚠️ فشل في تحميل الأقسام:', data.error);
            }
        } catch (error) {
            console.warn('⚠️ لم يتم تحميل الأقسام:', error.message);
        }
    }

    async loadProfessors() {
        try {
            console.log('📥 جاري تحميل الأساتذة...');
            const response = await fetch('/api/professors');
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                const select = $('#editProfessor');
                select.empty().append('<option value="">اختر الأستاذ</option>');
                
                data.professors.forEach(prof => {
                    select.append(`<option value="${prof.professor_id}">${prof.name}</option>`);
                });
                console.log('✅ تم تحميل الأساتذة بنجاح');
            } else {
                console.warn('⚠️ فشل في تحميل الأساتذة:', data.error);
            }
        } catch (error) {
            console.warn('⚠️ لم يتم تحميل الأساتذة:', error.message);
        }
    }

    async loadStudents() {
        try {
            console.log('📥 جاري تحميل الطلاب...');
            const response = await fetch('/api/students');
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                const select = $('#editStudent');
                select.empty().append('<option value="">اختر الطالب</option>');
                
                data.students.forEach(student => {
                    select.append(`<option value="${student.student_id}">${student.name}</option>`);
                });
                console.log('✅ تم تحميل الطلاب بنجاح');
            } else {
                console.warn('⚠️ فشل في تحميل الطلاب:', data.error);
            }
        } catch (error) {
            console.warn('⚠️ لم يتم تحميل الطلاب:', error.message);
        }
    }

    renderUsersTable(users) {
        const tbody = $('#usersTable tbody');
        tbody.empty();

        if (users.length === 0) {
            tbody.append(`
                <tr>
                    <td colspan="8" class="text-center text-muted py-4">
                        <i class="fas fa-users fa-2x mb-3"></i>
                        <br>
                        لا توجد بيانات للمستخدمين
                    </td>
                </tr>
            `);
            return;
        }

        users.forEach(user => {
            const row = `
                <tr>
                    <td>${user.user_id}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="user-avatar bg-primary text-white d-flex align-items-center justify-content-center me-2" style="width: 35px; height: 35px; border-radius: 50%; font-size: 0.8rem;">
                                <i class="fas fa-user"></i>
                            </div>
                            <strong>${this.escapeHtml(user.username)}</strong>
                        </div>
                    </td>
                    <td>${this.escapeHtml(user.email)}</td>
                    <td>
                        <span class="badge ${this.getUserTypeBadge(user.user_type)}">
                            ${this.getUserTypeText(user.user_type)}
                        </span>
                    </td>
                    <td>${this.escapeHtml(user.professor_name || user.student_name || '---')}</td>
                    <td>
                        <span class="badge ${user.active ? 'bg-success' : 'bg-danger'}">
                            <i class="fas ${user.active ? 'fa-check' : 'fa-times'} me-1"></i>
                            ${user.active ? 'نشط' : 'غير نشط'}
                        </span>
                    </td>
                    <td>${user.last_login ? this.formatDate(user.last_login) : 'لم يسجل دخول'}</td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-warning btn-edit-user" 
                                    data-user-id="${user.user_id}" 
                                    title="تعديل">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-info btn-reset-password" 
                                    data-user-id="${user.user_id}"
                                    title="إعادة تعيين كلمة المرور">
                                <i class="fas fa-key"></i>
                            </button>
                            <button class="btn btn-danger btn-delete-user" 
                                    data-user-id="${user.user_id}"
                                    title="حذف">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            tbody.append(row);
        });
    }

    updateStats(users) {
        const totalUsers = users.length;
        const totalProfessors = users.filter(u => u.user_type === 'professor').length;
        const totalStudents = users.filter(u => u.user_type === 'student').length;
        const totalHeads = users.filter(u => u.user_type === 'department_head').length;

        $('#totalUsers').text(totalUsers);
        $('#totalProfessors').text(totalProfessors);
        $('#totalStudents').text(totalStudents);
        $('#totalHeads').text(totalHeads);
    }

    filterUsers(searchTerm) {
        if (!searchTerm) {
            this.renderUsersTable(this.users);
            return;
        }

        const filteredUsers = this.users.filter(user => 
            user.username.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm) ||
            (user.professor_name && user.professor_name.toLowerCase().includes(searchTerm)) ||
            (user.student_name && user.student_name.toLowerCase().includes(searchTerm)) ||
            this.getUserTypeText(user.user_type).toLowerCase().includes(searchTerm)
        );
        
        this.renderUsersTable(filteredUsers);
    }

    getUserTypeBadge(userType) {
        const badges = {
            'department_head': 'bg-primary',
            'professor': 'bg-success',
            'student': 'bg-info',
            'admin': 'bg-warning'
        };
        return badges[userType] || 'bg-secondary';
    }

    getUserTypeText(userType) {
        const types = {
            'department_head': 'رئيس قسم',
            'professor': 'أستاذ',
            'student': 'طالب',
            'admin': 'مدير النظام'
        };
        return types[userType] || userType;
    }

    async editUser(userId) {
        try {
            console.log(`📥 جاري تحميل بيانات المستخدم ${userId}...`);
            const response = await fetch(`/api/user/${userId}`);
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();

            if (data.success) {
                this.currentUser = data.user;
                
                // تحميل البيانات الإضافية فقط عند فتح النموذج
                await this.loadFormData();
                this.populateEditForm(data.user);
                $('#editUserModal').modal('show');
                console.log('✅ تم تحميل بيانات المستخدم بنجاح');
            } else {
                this.showError('فشل في تحميل بيانات المستخدم: ' + (data.error || ''));
            }
        } catch (error) {
            console.error('❌ خطأ في تحميل بيانات المستخدم:', error);
            this.showError('خطأ في الاتصال بالخادم: ' + error.message);
        }
    }

    async loadFormData() {
        // تحميل البيانات بشكل متوازي
        await Promise.all([
            this.loadDepartments(),
            this.loadProfessors(), 
            this.loadStudents()
        ]);
    }

    populateEditForm(user) {
        $('#editUserId').val(user.user_id);
        $('#editUsername').val(user.username);
        $('#editEmail').val(user.email);
        $('#editUserType').val(user.user_type);
        $('#editDepartment').val(user.department_id || '');
        $('#editProfessor').val(user.professor_id || '');
        $('#editStudent').val(user.student_id || '');
        $('#editActive').prop('checked', user.active);
        
        // تحديث واجهة النموذج بناءً على نوع المستخدم
        this.handleUserTypeChange();
    }

    handleUserTypeChange() {
        const userType = $('#editUserType').val();
        const professorField = $('#editProfessor').closest('.mb-3');
        const studentField = $('#editStudent').closest('.mb-3');
        
        if (userType === 'professor') {
            professorField.show();
            studentField.hide();
        } else if (userType === 'student') {
            professorField.hide();
            studentField.show();
        } else {
            professorField.hide();
            studentField.hide();
        }
    }

    async saveUserChanges() {
        const formData = {
            username: $('#editUsername').val(),
            email: $('#editEmail').val(),
            user_type: $('#editUserType').val(),
            department_id: $('#editDepartment').val() || null,
            professor_id: $('#editProfessor').val() || null,
            student_id: $('#editStudent').val() || null,
            active: $('#editActive').is(':checked')
        };

        // التحقق من صحة البيانات
        if (!formData.username || !formData.email) {
            this.showError('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        if (formData.username.length < 3) {
            this.showError('اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
            return;
        }

        try {
            console.log('💾 جاري حفظ التغييرات...');
            const response = await fetch(`/api/user/${this.currentUser.user_id}/update`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (data.success) {
                $('#editUserModal').modal('hide');
                this.showSuccess('تم تحديث بيانات المستخدم بنجاح');
                this.loadUsers(); // إعادة تحميل القائمة
            } else {
                this.showError(data.error || 'فشل في تحديث البيانات');
            }
        } catch (error) {
            console.error('❌ خطأ في حفظ التغييرات:', error);
            this.showError('خطأ في الاتصال بالخادم: ' + error.message);
        }
    }

    resetPassword(userId) {
        const user = this.users.find(u => u.user_id === userId);
        if (user) {
            this.currentUser = user;
            $('#resetPasswordModal').modal('show');
            $('#newPassword').val('');
            $('#confirmPassword').val('');
        }
    }

    async saveNewPassword() {
        const newPassword = $('#newPassword').val();
        const confirmPassword = $('#confirmPassword').val();

        if (!newPassword || !confirmPassword) {
            this.showError('يرجى إدخال كلمة المرور وتأكيدها');
            return;
        }

        if (newPassword.length < 6) {
            this.showError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showError('كلمتا المرور غير متطابقتين');
            return;
        }

        try {
            console.log('🔑 جاري إعادة تعيين كلمة المرور...');
            const response = await fetch(`/api/user/${this.currentUser.user_id}/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ new_password: newPassword })
            });

            const data = await response.json();

            if (data.success) {
                $('#resetPasswordModal').modal('hide');
                this.showSuccess('تم إعادة تعيين كلمة المرور بنجاح');
            } else {
                this.showError(data.error || 'فشل في إعادة تعيين كلمة المرور');
            }
        } catch (error) {
            console.error('❌ خطأ في إعادة تعيين كلمة المرور:', error);
            this.showError('خطأ في الاتصال بالخادم: ' + error.message);
        }
    }

    confirmDelete(userId) {
        const user = this.users.find(u => u.user_id === userId);
        if (user) {
            this.currentUser = user;
            $('#deleteUserInfo').html(`
                <strong>اسم المستخدم:</strong> ${this.escapeHtml(user.username)}<br>
                <strong>البريد الإلكتروني:</strong> ${this.escapeHtml(user.email)}<br>
                <strong>نوع المستخدم:</strong> ${this.getUserTypeText(user.user_type)}
            `);
            $('#deleteConfirmModal').modal('show');
        }
    }

    async deleteUser() {
        try {
            console.log('🗑️ جاري حذف المستخدم...');
            const response = await fetch(`/api/user/${this.currentUser.user_id}/delete`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                $('#deleteConfirmModal').modal('hide');
                this.showSuccess('تم حذف المستخدم بنجاح');
                this.loadUsers(); // إعادة تحميل القائمة
            } else {
                this.showError(data.error || 'فشل في حذف المستخدم');
            }
        } catch (error) {
            console.error('❌ خطأ في حذف المستخدم:', error);
            this.showError('خطأ في الاتصال بالخادم: ' + error.message);
        }
    }

    // دوال مساعدة
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleString('ar-EG');
        } catch (error) {
            return dateString;
        }
    }

    showSuccess(message) {
        Swal.fire({
            icon: 'success',
            title: 'نجح',
            text: message,
            timer: 3000,
            showConfirmButton: false
        });
    }

    showError(message) {
        Swal.fire({
            icon: 'error',
            title: 'خطأ',
            text: message,
            timer: 5000
        });
    }
}

// تهيئة نظام إدارة المستخدمين عند تحميل الصفحة
$(document).ready(function() {
    // التحقق من توفر المكتبات المطلوبة
    if (typeof $ === 'undefined') {
        console.error('❌ jQuery غير محمل!');
        alert('خطأ: jQuery غير محمل. يرجى تحديث الصفحة.');
        return;
    }
    
    if (typeof bootstrap === 'undefined') {
        console.error('❌ Bootstrap غير محمل!');
        alert('خطأ: Bootstrap غير محمل. يرجى تحديث الصفحة.');
        return;
    }
    
    if (typeof Swal === 'undefined') {
        console.error('❌ SweetAlert غير محمل!');
        alert('خطأ: SweetAlert غير محمل. يرجى تحديث الصفحة.');
        return;
    }
    
    window.userManagement = new UserManagement();
    console.log('✅ نظام إدارة المستخدمين جاهز للعمل');
});