
---- =============================================
---- نظام تسجيل حضور الطلاب باستخدام التعرف على الوجوه
---- Student Attendance System using Face Recognition
---- Author: MiniMax Agent
---- Created: 2025-11-07
---- =============================================

---- إنشاء قاعدة البيانات
--IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'StudentAttendanceSystem')
--BEGIN
--    CREATE DATABASE StudentAttendanceSystem;
--END
--GO

--USE StudentAttendanceSystem;
--GO

---- =============================================
---- إنشاء الجداول / Create Tables
---- =============================================

---- جدول الكليات / Colleges Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Colleges')
--BEGIN
--    CREATE TABLE Colleges (
--        college_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE()
--    );
--END
--GO

---- جدول الأقسام / Departments Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Departments')
--BEGIN
--    CREATE TABLE Departments (
--        department_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        college_id INT NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (college_id) REFERENCES Colleges(college_id)
--    );
--END
--GO

---- جدول المستويات / Levels Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Levels')
--BEGIN
--    CREATE TABLE Levels (
--        level_id INT IDENTITY(1,1) PRIMARY KEY,
--        level_name NVARCHAR(100) NOT NULL,
--        level_number INT NOT NULL
--    );
--END
--GO

---- جدول المواد / Courses Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Courses')
--BEGIN
--    CREATE TABLE Courses (
--        course_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        course_type NVARCHAR(20) CHECK (course_type IN ('نظري', 'عملي')) NOT NULL,
--        credits INT DEFAULT 0,
--        department_id INT NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
--    );
--END
--GO

---- جدول رؤساء الأقسام / Department Heads Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DepartmentHeads')
--BEGIN
--    CREATE TABLE DepartmentHeads (
--        head_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        email NVARCHAR(100) NOT NULL UNIQUE,
--        head_code NVARCHAR(20) NOT NULL UNIQUE,
--        phone NVARCHAR(20),
--        department_id INT NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
--    );
--END
--GO

--SELECT head_id, name, department_id FROM DepartmentHeads;


---- جدول الأساتذة / Professors Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Professors')
--BEGIN
--    CREATE TABLE Professors (
--        professor_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        email NVARCHAR(100) NOT NULL UNIQUE,
--        professor_code NVARCHAR(20) NOT NULL UNIQUE,
--        phone NVARCHAR(20),
--        specialization NVARCHAR(100),
--        qualification NVARCHAR(100),
--        department_id INT NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
--    );
--END
--GO

---- جدول الطلاب / Students Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Students')
--BEGIN
--    CREATE TABLE Students (
--        student_id INT IDENTITY(1,1) PRIMARY KEY,
--        name NVARCHAR(100) NOT NULL,
--        phone NVARCHAR(20),
--        birth_date DATE,
--        college_id INT NOT NULL,
--        department_id INT NOT NULL,
--        level_id INT NOT NULL,
--        registration_date DATETIME2 DEFAULT GETDATE(),
--        face_embedding VARBINARY(MAX), -- بصمة الوجه للتعرف
--        photo NVARCHAR(255), -- مسار صورة الطالب
--        FOREIGN KEY (college_id) REFERENCES Colleges(college_id),
--        FOREIGN KEY (department_id) REFERENCES Departments(department_id),
--        FOREIGN KEY (level_id) REFERENCES Levels(level_id)
--    );
--END
--GO

---- جدول البرامج الدراسية / Study Programs Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StudyPrograms')
--BEGIN
--    CREATE TABLE StudyPrograms (
--        program_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        study_type NVARCHAR(20) CHECK (study_type IN ('صباحي', 'مسائي')) NOT NULL,
--        group_type NVARCHAR(10) NOT NULL, -- A, B, C, etc.
--        academic_year INT NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id)
--    );
--END
--GO

---- جدول توزيع المواد على الأساتذة / Course Professor Assignment Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CourseProfessor')
--BEGIN
--    CREATE TABLE CourseProfessor (
--        assignment_id INT IDENTITY(1,1) PRIMARY KEY,
--        course_id INT NOT NULL,
--        professor_id INT NOT NULL,
--        level_id INT NOT NULL,
--        academic_year INT NOT NULL,
--        semester NVARCHAR(20) NOT NULL, -- الفصل الأول، الثاني
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
--        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id),
--        FOREIGN KEY (level_id) REFERENCES Levels(level_id),
--        UNIQUE(course_id, professor_id, level_id, academic_year, semester)
--    );
--END
--GO

---- جدول الحضور والانصراف / Attendance Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Attendance')
--BEGIN
--    CREATE TABLE Attendance (
--        attendance_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        course_id INT NOT NULL,
--        professor_id INT NOT NULL,
--        attendance_date DATE NOT NULL,
--        attendance_time TIME NOT NULL,
--        exit_time TIME NULL,
--        status NVARCHAR(20) CHECK (status IN ('حاضر', 'غائب', 'متأخر')) NOT NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
--        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id)
--    );
--END
--GO

---- جدول الإجازات / Leaves Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Leaves')
--BEGIN
--    CREATE TABLE Leaves (
--        leave_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        course_id INT NOT NULL,
--        leave_date DATE NOT NULL,
--        reason NVARCHAR(255) NOT NULL,
--        approved_by INT NOT NULL,
--        status NVARCHAR(20) CHECK (status IN ('معتمدة', 'مرفوضة', 'معلقة')) NOT NULL DEFAULT 'معلقة',
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
--        FOREIGN KEY (approved_by) REFERENCES Professors(professor_id)
--    );
--END
--GO

---- جدول الغيابات / Absences Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Absences')
--BEGIN
--    CREATE TABLE Absences (
--        absence_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        course_id INT NOT NULL,
--        absence_date DATE NOT NULL,
--        has_excuse BIT DEFAULT 0, -- هل له عذر أم لا
--        excuse_reason NVARCHAR(255) NULL,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id)
--    );
--END
--GO

---- جدول المستخدمين / Users Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
--BEGIN
--    CREATE TABLE Users (
--        user_id INT IDENTITY(1,1) PRIMARY KEY,
--        username NVARCHAR(100) NOT NULL,
--        email NVARCHAR(100) NOT NULL UNIQUE,
--        password NVARCHAR(255) NOT NULL,
--        user_type NVARCHAR(20) CHECK (user_type IN ('department_head', 'professor', 'student')) NOT NULL,
--        department_id INT NULL,
--        professor_id INT NULL,
--        student_id INT NULL,
--        active BIT DEFAULT 1,
--        created_at DATETIME2 DEFAULT GETDATE(),
--        last_login DATETIME2 NULL,
--        FOREIGN KEY (department_id) REFERENCES Departments(department_id),
--        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id)
--    );
--END
--GO

---- جدول ترفيع الطلاب / Student Promotion Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StudentPromotions')
--BEGIN
--    CREATE TABLE StudentPromotions (
--        promotion_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        current_level_id INT NOT NULL,
--        new_level_id INT NOT NULL,
--        academic_year INT NOT NULL,
--        promotion_date DATETIME2 DEFAULT GETDATE(),
--        approved_by INT NOT NULL,
--        status NVARCHAR(20) CHECK (status IN ('موافق عليه', 'مرفوض', 'معلق')) NOT NULL DEFAULT 'معلق',
--        notes NVARCHAR(500) NULL,
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (current_level_id) REFERENCES Levels(level_id),
--        FOREIGN KEY (new_level_id) REFERENCES Levels(level_id),
--        FOREIGN KEY (approved_by) REFERENCES DepartmentHeads(head_id)
--    );
--END
--GO

---- جدول نتائج الطلاب / Student Results Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StudentResults')
--BEGIN
--    CREATE TABLE StudentResults (
--        result_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        course_id INT NOT NULL,
--        level_id INT NOT NULL,
--        academic_year INT NOT NULL,
--        semester NVARCHAR(20) NOT NULL,
--        group_type NVARCHAR(10) NOT NULL,
--        grade DECIMAL(5,2) NULL,
--        passed BIT DEFAULT 0,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
--        FOREIGN KEY (level_id) REFERENCES Levels(level_id)
--    );
--END
--GO

---- جدول المواد المكتملة / Completed Courses Table
--IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CompletedCourses')
--BEGIN
--    CREATE TABLE CompletedCourses (
--        completion_id INT IDENTITY(1,1) PRIMARY KEY,
--        student_id INT NOT NULL,
--        course_id INT NOT NULL,
--        level_id INT NOT NULL,
--        completion_date DATE NOT NULL,
--        completed_by INT NOT NULL,
--        attendance_required BIT DEFAULT 1,
--        created_date DATETIME2 DEFAULT GETDATE(),
--        FOREIGN KEY (student_id) REFERENCES Students(student_id),
--        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
--        FOREIGN KEY (level_id) REFERENCES Levels(level_id),
--        FOREIGN KEY (completed_by) REFERENCES DepartmentHeads(head_id)
--    );
--END
--GO

---- =============================================
---- إدراج البيانات الأولية / Insert Initial Data
---- =============================================

---- إدراج المستويات / Insert Levels
--IF NOT EXISTS (SELECT * FROM Levels)
--BEGIN
--    INSERT INTO Levels (level_name, level_number) VALUES
--    ('الأول / First', 1),
--    ('الثاني / Second', 2),
--    ('الثالث / Third', 3),
--    ('الرابع / Fourth', 4),
--    ('الخامس / Fifth', 5),
--    ('السادس / Sixth', 6);
--END
--GO

---- إدراج الكليات / Insert Colleges
--IF NOT EXISTS (SELECT * FROM Colleges)
--BEGIN
--    INSERT INTO Colleges (name) VALUES
--    ('كلية علوم الحاسوب / College of Computer Science'),
--    ('كلية الهندسة / College of Engineering'),
--    ('كلية إدارة الأعمال / College of Business Administration'),
--    ('كلية العلوم / College of Science');
--END
--GO

---- إدراج الأقسام / Insert Departments
--IF NOT EXISTS (SELECT * FROM Departments)
--BEGIN
--    INSERT INTO Departments (name, college_id) VALUES
--    ('قسم علوم الحاسوب / Computer Science Department', 1),
--    ('قسم هندسة البرمجيات / Software Engineering Department', 1),
--    ('قسم الشبكات / Networks Department', 1),
--    ('قسم هندسة الحاسوب / Computer Engineering Department', 2),
--    ('قسم الإلكترونيات / Electronics Department', 2);
--END
--GO

---- إدراج المواد / Insert Courses
--IF NOT EXISTS (SELECT * FROM Courses)
--BEGIN
--    INSERT INTO Courses (name, course_type, credits, department_id) VALUES
--    ('مقدمة في البرمجة / Introduction to Programming', 'نظري', 3, 1),
--    ('هياكل البيانات / Data Structures', 'نظري', 3, 1),
--    ('قواعد البيانات / Database Systems', 'عملي', 4, 1),
--    ('البرمجة الكائنية / Object Oriented Programming', 'عملي', 4, 1),
--    ('أنظمة التشغيل / Operating Systems', 'نظري', 3, 1),
--    ('الشبكات الحاسوبية / Computer Networks', 'نظري', 3, 3),
--    ('الأمن السيبراني / Cybersecurity', 'نظري', 3, 3);
--END
--GO

---- =============================================
---- إنشاء الفهارس / Create Indexes
---- =============================================

---- فهارس الأداء / Performance Indexes
----CREATE INDEX IX_Attendance_Student_Course ON Attendance(student_id, course_id);
----CREATE INDEX IX_Attendance_Date ON Attendance(attendance_date);
----CREATE INDEX IX_Students_Department_Level ON Students(department_id, level_id);
----CREATE INDEX IX_Users_Email ON Users(email);
----CREATE INDEX IX_Professors_Department ON Professors(department_id);
----CREATE INDEX IX_CourseProfessor_Professor ON CourseProfessor(professor_id);

---- =============================================
---- إنشاء الإجراءات المخزنة / Create Stored Procedures
---- =============================================

---- إجراء تسجيل الحضور / Procedure to Record Attendance
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_RecordAttendance')
--    DROP PROCEDURE sp_RecordAttendance;
--GO

--CREATE PROCEDURE sp_RecordAttendance
--    @student_id INT,
--    @course_id INT,
--    @professor_id INT,
--    @status NVARCHAR(20)
--AS
--BEGIN
--    DECLARE @current_date DATE = CAST(GETDATE() AS DATE);
--    DECLARE @current_time TIME = CAST(GETDATE() AS TIME);
    
--    -- التحقق من عدم وجود تسجيل مسبق لنفس اليوم
--    IF EXISTS (
--        SELECT 1 FROM Attendance 
--        WHERE student_id = @student_id 
--        AND course_id = @course_id 
--        AND attendance_date = @current_date
--    )
--    BEGIN
--        RAISERROR('تم تسجيل الحضور لهذا الطالب اليوم مسبقاً / Student attendance already recorded for today', 16, 1);
--        RETURN;
--    END
    
--    -- إدراج سجل الحضور الجديد
--    INSERT INTO Attendance (student_id, course_id, professor_id, attendance_date, attendance_time, status)
--    VALUES (@student_id, @course_id, @professor_id, @current_date, @current_time, @status);
    
--    SELECT SCOPE_IDENTITY() as attendance_id;
--END
--GO

---- إجراء الحصول على إحصائيات الحضور / Procedure to Get Attendance Statistics
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_GetAttendanceStatistics')
--    DROP PROCEDURE sp_GetAttendanceStatistics;
--GO

--CREATE PROCEDURE sp_GetAttendanceStatistics
--    @professor_id INT = NULL,
--    @start_date DATE = NULL,
--    @end_date DATE = NULL
--AS
--BEGIN
--    SET @start_date = ISNULL(@start_date, DATEADD(day, -30, GETDATE()));
--    SET @end_date = ISNULL(@end_date, GETDATE());
    
--    SELECT 
--        COUNT(*) as total_records,
--        SUM(CASE WHEN status = 'حاضر' THEN 1 ELSE 0 END) as present_count,
--        SUM(CASE WHEN status = 'غائب' THEN 1 ELSE 0 END) as absent_count,
--        SUM(CASE WHEN status = 'متأخر' THEN 1 ELSE 0 END) as late_count,
--        CASE 
--            WHEN COUNT(*) > 0 THEN 
--                CAST((SUM(CASE WHEN status IN ('حاضر', 'متأخر') THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) AS DECIMAL(5,2))
--            ELSE 0 
--        END as attendance_percentage
--    FROM Attendance
--    WHERE attendance_date BETWEEN @start_date AND @end_date
--    AND (@professor_id IS NULL OR professor_id = @professor_id);
--END
--GO

---- إجراء الحصول على تقرير الحضور / Procedure to Get Attendance Report
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_GetAttendanceReport')
--    DROP PROCEDURE sp_GetAttendanceReport;
--GO

--CREATE PROCEDURE sp_GetAttendanceReport
--    @professor_id INT,
--    @course_id INT = NULL,
--    @start_date DATE = NULL,
--    @end_date DATE = NULL,
--    @status NVARCHAR(20) = NULL
--AS
--BEGIN
--    SET @start_date = ISNULL(@start_date, DATEADD(day, -7, GETDATE()));
--    SET @end_date = ISNULL(@end_date, GETDATE());
    
--    SELECT 
--        s.name as student_name,
--        c.name as course_name,
--        a.attendance_date,
--        a.attendance_time,
--        a.status
--    FROM Attendance a
--    INNER JOIN Students s ON a.student_id = s.student_id
--    INNER JOIN Courses c ON a.course_id = c.course_id
--    WHERE a.professor_id = @professor_id
--    AND a.attendance_date BETWEEN @start_date AND @end_date
--    AND (@course_id IS NULL OR a.course_id = @course_id)
--    AND (@status IS NULL OR a.status = @status)
--    ORDER BY a.attendance_date DESC, s.name;
--END
--GO

---- =============================================
---- إنشاء عرض للإحصائيات العامة / Create View for General Statistics
---- =============================================

--IF EXISTS (SELECT * FROM sys.views WHERE name = 'vw_GeneralStatistics')
--    DROP VIEW vw_GeneralStatistics;
--GO

--CREATE VIEW vw_GeneralStatistics AS
--SELECT 
--    (SELECT COUNT(*) FROM Professors) as total_professors,
--    (SELECT COUNT(*) FROM Students) as total_students,
--    (SELECT COUNT(*) FROM Courses) as total_courses,
--    (SELECT COUNT(*) FROM Attendance WHERE CAST(attendance_date AS DATE) = CAST(GETDATE() AS DATE)) as today_attendance,
--    (SELECT COUNT(*) FROM Students WHERE CAST(registration_date AS DATE) = CAST(GETDATE() AS DATE)) as today_registrations;
--GO

---- =============================================
---- إنشاء مستخدم رئيس القسم الافتراضي / Create Default Department Head User
---- =============================================

---- إضافة رئيس قسم افتراضي
--IF NOT EXISTS (SELECT * FROM DepartmentHeads WHERE email = 'head@department.edu')
--BEGIN
--    INSERT INTO DepartmentHeads (name, email, head_code, phone, department_id)
--    VALUES ('رئيس القسم / Department Head', 'head@department.edu', 'HEAD001', '00000000', 1);
    
--    -- إضافة حساب مستخدم
--    INSERT INTO Users (username, email, password, user_type, department_id, active)
--    VALUES ('head', 'head@department.edu', 'hashed_password_here', 'department_head', 1, 1);
--END
--GO

---- =============================================
---- إضافة أستاذ افتراضي / Add Default Professor
---- =============================================

--IF NOT EXISTS (SELECT * FROM Professors WHERE email = 'professor@department.edu')
--BEGIN
--    INSERT INTO Professors (name, email, professor_code, phone, specialization, qualification, department_id)
--    VALUES ('الأستاذ الافتراضي / Default Professor', 'professor@department.edu', 'PROF001', '0511111111', 'علوم الحاسوب / Computer Science', 'دكتوراه / PhD', 1);
    
--    -- إضافة حساب مستخدم للأستاذ
--    INSERT INTO Users (username, email, password, user_type, professor_id, active)
--    VALUES ('professor', 'professor@department.edu', 'hashed_password_here', 'professor', SCOPE_IDENTITY(), 1);
--END
--GO
---- =============================================
---- إكمال الإعداد / Complete Setup
---- =============================================

--PRINT 'Database StudentAttendanceSystem has been created successfully!';
--PRINT 'All tables, procedures, and initial data have been set up.';
--PRINT 'Default department head account: head@department.edu';
--GO
---- =============================================
---- إجراءات مخزنة جديدة للغيابات
---- =============================================

---- إجراء تصفية الغيابات
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_FilterAbsences')
--    DROP PROCEDURE sp_FilterAbsences;
--GO

--CREATE PROCEDURE sp_FilterAbsences
--    @from_date DATE = NULL,
--    @to_date DATE = NULL,
--    @department_id INT = NULL
--AS
--BEGIN
--    SET @from_date = ISNULL(@from_date, DATEADD(day, -30, GETDATE()));
--    SET @to_date = ISNULL(@to_date, GETDATE());
    
--    SELECT 
--        a.absence_id,
--        s.name as student_name,
--        s.student_id,
--        c.name as course_name,
--        a.absence_date,
--        CASE 
--            WHEN a.has_excuse = 1 THEN 'معذور'
--            ELSE 'غير معذور'
--        END as status,
--        ISNULL(a.excuse_reason, '-') as excuse_reason,
--        d.name as department_name
--    FROM Absences a
--    INNER JOIN Students s ON a.student_id = s.student_id
--    INNER JOIN Courses c ON a.course_id = c.course_id
--    INNER JOIN Departments d ON s.department_id = d.department_id
--    WHERE a.absence_date BETWEEN @from_date AND @to_date
--    AND (@department_id IS NULL OR s.department_id = @department_id)
--    ORDER BY a.absence_date DESC;
--END
--GO

---- إجراء تصدير Excel
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_ExportAbsencesToExcel')
--    DROP PROCEDURE sp_ExportAbsencesToExcel;
--GO

--CREATE PROCEDURE sp_ExportAbsencesToExcel
--    @from_date DATE = NULL,
--    @to_date DATE = NULL,
--    @department_id INT = NULL
--AS
--BEGIN
--    SET @from_date = ISNULL(@from_date, DATEADD(day, -30, GETDATE()));
--    SET @to_date = ISNULL(@to_date, GETDATE());
    
--    SELECT 
--        s.name as 'اسم الطالب',
--        s.student_id as 'رقم القيد',
--        c.name as 'المادة',
--        d.name as 'القسم',
--        a.absence_date as 'تاريخ الغياب',
--        CASE 
--            WHEN a.has_excuse = 1 THEN 'معذور'
--            ELSE 'غير معذور'
--        END as 'الحالة',
--        ISNULL(a.excuse_reason, '-') as 'سبب الغياب'
--    FROM Absences a
--    INNER JOIN Students s ON a.student_id = s.student_id
--    INNER JOIN Courses c ON a.course_id = c.course_id
--    INNER JOIN Departments d ON s.department_id = d.department_id
--    WHERE a.absence_date BETWEEN @from_date AND @to_date
--    AND (@department_id IS NULL OR s.department_id = @department_id)
--    ORDER BY a.absence_date DESC;
--END
--GO

---- إجراء إشعار أولياء الأمور
--IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_GetStudentsForParentNotification')
--    DROP PROCEDURE sp_GetStudentsForParentNotification;
--GO

--CREATE PROCEDURE sp_GetStudentsForParentNotification
--    @min_absences INT = 3
--AS
--BEGIN
--    SELECT 
--        s.student_id,
--        s.name as student_name,
--        s.phone,
--        d.name as department_name,
--        COUNT(a.absence_id) as total_absences
--    FROM Students s
--    INNER JOIN Departments d ON s.department_id = d.department_id
--    INNER JOIN Absences a ON s.student_id = a.student_id
--    WHERE a.absence_date >= DATEADD(day, -30, GETDATE())
--    GROUP BY s.student_id, s.name, s.phone, d.name
--    HAVING COUNT(a.absence_id) >= @min_absences
--    ORDER BY total_absences DESC;
--END
--GO

---- =============================================
---- إضافة بيانات شاملة للقاعدة البيانات (مصحح بدون أخطاء)
---- =============================================

--PRINT 'بدء إضافة البيانات الشاملة...';
--GO

---- التحقق من البيانات الموجودة أولاً
--PRINT '=== التحقق من البيانات الموجودة ===';
--GO

--DECLARE @existing_students INT, @existing_absences INT, @existing_professors INT;
--SELECT @existing_students = COUNT(*) FROM Students;
--SELECT @existing_absences = COUNT(*) FROM Absences;
--SELECT @existing_professors = COUNT(*) FROM Professors;

--PRINT 'الطلاب الموجودون: ' + CAST(@existing_students AS NVARCHAR(10));
--PRINT 'الغيابات الموجودة: ' + CAST(@existing_absences AS NVARCHAR(10));
--PRINT 'الأساتذة الموجودون: ' + CAST(@existing_professors AS NVARCHAR(10));
--GO

---- أولاً: إضافة طلاب جدد فقط إذا لم يكونوا موجودين
--PRINT '=== إضافة الطلاب ===';
--GO

--IF NOT EXISTS (SELECT * FROM Students WHERE name = 'علي حسن محمد')
--BEGIN
--    INSERT INTO Students (name, phone, birth_date, college_id, department_id, level_id) VALUES
--    ('علي حسن محمد', '07701111111', '2000-05-15', 1, 1, 2),
--    ('محمد أحمد سليمان', '07702222222', '2001-08-22', 1, 2, 3),
--    ('سارة محمود عبدالله', '07703333333', '2000-12-10', 1, 3, 2),
--    ('فاطمة يوسف إبراهيم', '07704444444', '2001-03-30', 1, 1, 4),
--    ('يوسف خالد حسن', '07705555555', '2002-07-18', 1, 2, 1);
    
--    PRINT '✅ تم إضافة 5 طلاب جدد';
--END
--ELSE
--BEGIN
--    PRINT '⚠️  الطلاب موجودون بالفعل';
--END
--GO

---- ثانياً: إضافة برامج دراسية
--PRINT '=== إضافة البرامج الدراسية ===';
--GO

--IF NOT EXISTS (SELECT * FROM StudyPrograms)
--BEGIN
--    INSERT INTO StudyPrograms (student_id, study_type, group_type, academic_year) VALUES
--    (1, 'صباحي', 'A', 2024),
--    (2, 'صباحي', 'B', 2024),
--    (3, 'مسائي', 'A', 2024),
--    (4, 'صباحي', 'C', 2024),
--    (5, 'مسائي', 'B', 2024);
    
--    PRINT '✅ تم إضافة البرامج الدراسية';
--END
--ELSE
--BEGIN
--    PRINT '⚠️  البرامج الدراسية موجودة بالفعل';
--END
--GO

---- ثالثاً: الحصول على أول أستاذ متاح
--PRINT '=== البحث عن أساتذة متاحين ===';
--GO

--DECLARE @available_professor_id INT;
--SELECT TOP 1 @available_professor_id = professor_id FROM Professors;
--PRINT '✅ تم العثور على أستاذ برقم: ' + CAST(@available_professor_id AS NVARCHAR(10));
--GO

---- رابعاً: إضافة بيانات الغيابات (الأهم لصفحة إدارة الغيابات)
--PRINT '=== إضافة بيانات الغيابات ===';
--GO

---- تنظيف الغيابات القديمة إذا كانت موجودة
--DELETE FROM Absences WHERE absence_id > 4;
--GO

---- إضافة غيابات جديدة
--DECLARE @today DATE = GETDATE();
--INSERT INTO Absences (student_id, course_id, absence_date, has_excuse, excuse_reason) VALUES
---- غيابات معذورة
--(1, 1, DATEADD(day, -2, @today), 1, 'مرض - نزلة برد'),
--(2, 2, DATEADD(day, -3, @today), 1, 'سفر عائلي طارئ'),
--(3, 3, DATEADD(day, -1, @today), 1, 'كسر في القدم'),
--(4, 4, DATEADD(day, -5, @today), 1, 'عملية جراحية'),
--(5, 5, DATEADD(day, -4, @today), 1, 'حرارة مرتفعة'),

---- غيابات غير معذورة
--(1, 2, DATEADD(day, -7, @today), 0, NULL),
--(2, 3, DATEADD(day, -6, @today), 0, NULL),
--(3, 4, DATEADD(day, -8, @today), 0, NULL),
--(4, 5, DATEADD(day, -9, @today), 0, NULL),
--(5, 1, DATEADD(day, -10, @today), 0, NULL),

---- غيابات إضافية متنوعة
--(1, 3, DATEADD(day, -12, @today), 1, 'زيارة طبيب الأسنان'),
--(2, 4, DATEADD(day, -11, @today), 0, NULL),
--(3, 5, DATEADD(day, -13, @today), 1, 'اشتراك في مسابقة رياضية'),
--(4, 1, DATEADD(day, -14, @today), 1, 'ظرف عائلي'),
--(5, 2, DATEADD(day, -15, @today), 0, NULL),

---- غيابات حديثة
--(1, 4, DATEADD(day, -1, @today), 1, 'مرض معدي'),
--(2, 5, DATEADD(day, -2, @today), 0, NULL),
--(3, 1, @today, 1, 'كشف طبي دوري'),
--(4, 2, DATEADD(day, -1, @today), 1, 'حفل تخرج أخ'),
--(5, 3, DATEADD(day, -3, @today), 0, NULL);
--GO

--PRINT '✅ تم إضافة 20 سجل غياب';
--GO

---- خامساً: إضافة بيانات الحضور
--PRINT '=== إضافة بيانات الحضور ===';
--GO

--IF NOT EXISTS (SELECT * FROM Attendance)
--BEGIN
--    DECLARE @current_date DATE = GETDATE();
--    DECLARE @prof_id INT;
--    SELECT TOP 1 @prof_id = professor_id FROM Professors;
    
--    INSERT INTO Attendance (student_id, course_id, professor_id, attendance_date, attendance_time, status) VALUES
--    -- حضور طالب 1
--    (1, 1, @prof_id, DATEADD(day, -5, @current_date), '08:00:00', 'حاضر'),
--    (1, 2, @prof_id, DATEADD(day, -4, @current_date), '08:15:00', 'متأخر'),
    
--    -- حضور طالب 2
--    (2, 3, @prof_id, DATEADD(day, -5, @current_date), '10:00:00', 'حاضر'),
--    (2, 4, @prof_id, DATEADD(day, -4, @current_date), '09:30:00', 'حاضر'),
    
--    -- حضور طالب 3
--    (3, 5, @prof_id, DATEADD(day, -2, @current_date), '14:00:00', 'حاضر'),
--    (3, 1, @prof_id, DATEADD(day, -1, @current_date), '15:00:00', 'متأخر'),
    
--    -- حضور طالب 4
--    (4, 2, @prof_id, DATEADD(day, -6, @current_date), '08:00:00', 'حاضر'),
--    (4, 3, @prof_id, DATEADD(day, -5, @current_date), '10:00:00', 'حاضر'),
    
--    -- حضور طالب 5
--    (5, 1, @prof_id, DATEADD(day, -4, @current_date), '08:00:00', 'غائب'),
--    (5, 4, @prof_id, DATEADD(day, -3, @current_date), '09:30:00', 'حاضر');
    
--    PRINT '✅ تم إضافة بيانات الحضور';
--END
--ELSE
--BEGIN
--    PRINT '⚠️  بيانات الحضور موجودة بالفعل';
--END
--GO

---- سادساً: إضافة بيانات إضافية
--PRINT '=== إضافة بيانات إضافية ===';
--GO

---- إجازات
--IF NOT EXISTS (SELECT * FROM Leaves)
--BEGIN
--    DECLARE @prof_id2 INT;
--    SELECT TOP 1 @prof_id2 = professor_id FROM Professors;
    
--    INSERT INTO Leaves (student_id, course_id, leave_date, reason, approved_by, status) VALUES
--    (1, 1, DATEADD(day, 5, GETDATE()), 'سفر للحج', @prof_id2, 'معتمدة'),
--    (2, 3, DATEADD(day, 10, GETDATE()), 'علاج خارج البلاد', @prof_id2, 'معلقة'),
--    (3, 5, DATEADD(day, 3, GETDATE()), 'مناسبة عائلية', @prof_id2, 'معتمدة'),
--    (4, 2, DATEADD(day, 7, GETDATE()), 'اشتراك في مؤتمر', @prof_id2, 'مرفوضة');
    
--    PRINT '✅ تم إضافة بيانات الإجازات';
--END
--GO

---- نتائج الطلاب
--IF NOT EXISTS (SELECT * FROM StudentResults)
--BEGIN
--    INSERT INTO StudentResults (student_id, course_id, level_id, academic_year, semester, group_type, grade, passed) VALUES
--    (1, 1, 1, 2023, 'الفصل الأول', 'A', 85.5, 1),
--    (1, 2, 2, 2023, 'الفصل الثاني', 'A', 78.0, 1),
--    (2, 3, 2, 2023, 'الفصل الأول', 'B', 92.3, 1),
--    (2, 4, 2, 2023, 'الفصل الثاني', 'B', 88.7, 1),
--    (3, 5, 3, 2023, 'الفصل الأول', 'A', 76.5, 1),
--    (4, 2, 2, 2023, 'الفصل الأول', 'C', 64.2, 1),
--    (5, 1, 1, 2023, 'الفصل الأول', 'B', 55.8, 0);
    
--    PRINT '✅ تم إضافة نتائج الطلاب';
--END
--GO

---- تقرير نهائي
--PRINT '=============================================';
--PRINT '🎉 تم الانتهاء من إضافة البيانات بنجاح!';
--PRINT '=============================================';
--PRINT 'البيانات الحالية في النظام:';
--PRINT '   👨‍🎓  ' + CAST((SELECT COUNT(*) FROM Students) AS NVARCHAR(10)) + ' طالب';
--PRINT '   👨‍🏫  ' + CAST((SELECT COUNT(*) FROM Professors) AS NVARCHAR(10)) + ' أستاذ';
--PRINT '   📊  ' + CAST((SELECT COUNT(*) FROM Absences) AS NVARCHAR(10)) + ' سجل غياب';
--PRINT '   ✅  ' + CAST((SELECT COUNT(*) FROM Attendance) AS NVARCHAR(10)) + ' سجل حضور';
--PRINT '   📋  ' + CAST((SELECT COUNT(*) FROM Leaves) AS NVARCHAR(10)) + ' إجازة';
--PRINT '   📈  ' + CAST((SELECT COUNT(*) FROM StudentResults) AS NVARCHAR(10)) + ' نتيجة';
--PRINT '=============================================';
--GO

---- عرض عينة من بيانات الغيابات للتحقق
--PRINT 'عينة من بيانات الغيابات المضافة:';
--SELECT TOP 5 
--    s.name as student_name,
--    c.name as course_name,
--    a.absence_date,
--    CASE 
--        WHEN a.has_excuse = 1 THEN 'معذور'
--        ELSE 'غير معذور'
--    END as status,
--    a.excuse_reason
--FROM Absences a
--INNER JOIN Students s ON a.student_id = s.student_id
--INNER JOIN Courses c ON a.course_id = c.course_id
--ORDER BY a.absence_date DESC;
--GO

--PRINT '🎯 الآن يمكنك فتح صفحة إدارة الغيابات في التطبيق!';
--GO
--USE StudentAttendanceSystem;
--SELECT * FROM Students ORDER BY student_id DESC;
---- إضافة فهارس لتحسين أداء الاستعلامات
--CREATE INDEX IX_Attendance_Student_Date ON Attendance(student_id, attendance_date);
--CREATE INDEX IX_Attendance_Course_Date ON Attendance(course_id, attendance_date);
--CREATE INDEX IX_Students_FaceEmbedding ON Students(face_embedding) WHERE face_embedding IS NOT NULL;

---- إضافة بيانات تجريبية للنتائج
--IF NOT EXISTS (SELECT * FROM StudentResults)
--BEGIN
--    INSERT INTO StudentResults (student_id, course_id, level_id, academic_year, semester, group_type, grade, passed) VALUES
--    (1, 1, 2, 2024, 'الفصل الأول', 'A', 85.5, 1),
--    (1, 2, 2, 2024, 'الفصل الأول', 'A', 78.0, 1),
--    (2, 3, 2, 2024, 'الفصل الأول', 'B', 92.3, 1),
--    (2, 4, 2, 2024, 'الفصل الأول', 'B', 88.7, 1),
--    (3, 5, 3, 2024, 'الفصل الأول', 'A', 76.5, 1),
--    (4, 2, 2, 2024, 'الفصل الأول', 'C', 64.2, 1),
--    (5, 1, 1, 2024, 'الفصل الأول', 'B', 55.8, 0);
--END
--GO

---- إضافة بيانات تجريبية للمواد المستوفية
--IF NOT EXISTS (SELECT * FROM CompletedCourses)
--BEGIN
--    INSERT INTO CompletedCourses (student_id, course_id, level_id, completion_date, attendance_required) VALUES
--    (1, 1, 1, '2024-01-20', 1),
--    (1, 2, 2, '2024-01-25', 1),
--    (2, 3, 2, '2024-01-22', 1),
--    (3, 5, 3, '2024-01-18', 1);
--END
--GO

---- إضافة بيانات تجريبية لترفيع الطلاب
--IF NOT EXISTS (SELECT * FROM StudentPromotions)
--BEGIN
--    INSERT INTO StudentPromotions (student_id, current_level_id, new_level_id, academic_year, status, notes) VALUES
--    (1, 1, 2, 2024, 'موافق عليه', 'الطالب مستوفي جميع الشروط'),
--    (2, 1, 2, 2024, 'موافق عليه', 'معدل ممتاز'),
--    (3, 2, 3, 2024, 'معلق', 'بحاجة لمراجعة بعض المواد');
--END
--GO

---- إنشاء فهارس لتحسين الأداء
--IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_StudentResults_Student_Course')
--BEGIN
--    CREATE INDEX IX_StudentResults_Student_Course ON StudentResults(student_id, course_id);
--END
--GO

--IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CompletedCourses_Student')
--BEGIN
--    CREATE INDEX IX_CompletedCourses_Student ON CompletedCourses(student_id);
--END
--GO

--IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_StudentPromotions_Student')
--BEGIN
--    CREATE INDEX IX_StudentPromotions_Student ON StudentPromotions(student_id);
--END
--GO

--PRINT '✅ تم تحديث قاعدة البيانات بنجاح بإضافة الجداول الجديدة!';
--GO



-- مسح البيانات القديمة أولاً (اختياري)
-- DELETE FROM Levels;

---- إدخال المستويات
--INSERT INTO Levels (level_name, level_number) VALUES
--('المستوى الأول', 1),
--('المستوى الثاني', 2), 
--('المستوى الثالث', 3),
--('المستوى الرابع', 4),
--('المستوى الخامس', 5),
--('المستوى السادس', 6);

---- التحقق من الإدخال
--SELECT * FROM Levels;

--INSERT INTO Colleges (name) VALUES
--('كلية الهندسة'),
--('كلية الطب'),
--('كلية العلوم'),
--('كلية إدارة الأعمال');

--SELECT * FROM Colleges;

--INSERT INTO Departments (name, college_id) VALUES
--('قسم هندسة الحاسوب', 1),
--('قسم الهندسة الكهربائية', 1),
--('قسم الطب البشري', 2),
--('قسم الصيدلة', 2),
--('قسم علوم الحاسوب', 3),
--('قسم الرياضيات', 3),
--('قسم إدارة الأعمال', 4),
--('قسم المحاسبة', 4);

--SELECT * FROM Departments;

--INSERT INTO Students (name, phone, college_id, department_id, level_id, registration_date) VALUES
--('أحمد محمد', '0512345678', 1, 1, 1, GETDATE()),
--('فاطمة عبدالله', '0512345679', 1, 1, 2, GETDATE()),
--('خالد سالم', '0512345680', 1, 2, 3, GETDATE()),
--('سارة علي', '0512345681', 2, 3, 4, GETDATE()),
--('محمد حسن', '0512345682', 3, 5, 5, GETDATE()),
--('نورة أحمد', '0512345683', 4, 7, 6, GETDATE());

--SELECT * FROM Students;

--INSERT INTO Courses (name, course_type, credits, department_id) VALUES
--('برمجة الحاسوب', 'إجباري', 3, 1),
--('هيكلة البيانات', 'إجباري', 3, 1),
--('قواعد البيانات', 'إجباري', 3, 1),
--('الشبكات الحاسوبية', 'اختياري', 2, 1),
--('الدوائر الكهربائية', 'إجباري', 3, 2),
--('الفيزياء الطبية', 'إجباري', 3, 3),
--('الكيمياء العضوية', 'إجباري', 3, 4);

--SELECT * FROM Courses;

---- إدخال رؤساء الأقسام
--INSERT INTO DepartmentHeads (head_name, email, department_id) VALUES
--('د. عبدالرحمن أحمد', 'abdrhman@university.edu', 1),
--('د. محمد السعيد', 'mohammed@university.edu', 2),
--('د. فاطمة العلي', 'fatima@university.edu', 3),
--('د. خالد المالكي', 'khaled@university.edu', 4);

--SELECT * FROM DepartmentHeads;

--INSERT INTO Professors (name, email, professor_code, phone, specialization, department_id) VALUES
--('د. أحمد الشمري', 'ahmed@university.edu', 'PROF001', '0511111111', 'هندسة البرمجيات', 1),
--('د. محمد العتيبي', 'mohammed@university.edu', 'PROF002', '0511111112', 'الشبكات الحاسوبية', 1),
--('د. سعيد القحطاني', 'saed@university.edu', 'PROF003', '0511111113', 'الطب الباطني', 3);

--SELECT * FROM Professors;

---- عرض إحصاءات البيانات
--SELECT 
--    (SELECT COUNT(*) FROM Levels) AS levels_count,
--    (SELECT COUNT(*) FROM Colleges) AS colleges_count,
--    (SELECT COUNT(*) FROM Departments) AS departments_count,
--    (SELECT COUNT(*) FROM Students) AS students_count,
--    (SELECT COUNT(*) FROM Courses) AS courses_count,
--    (SELECT COUNT(*) FROM DepartmentHeads) AS heads_count,
--    (SELECT COUNT(*) FROM Professors) AS professors_count;

---- البحث عن المفتاح الخارجي المسبب للمشكلة
--SELECT 
--    fk.name AS ForeignKeyName,
--    OBJECT_NAME(fk.parent_object_id) AS TableName,
--    COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS ColumnName,
--    OBJECT_NAME(fk.referenced_object_id) AS ReferenceTableName
--FROM sys.foreign_keys fk
--INNER JOIN sys.foreign_key_columns fkc ON fk.object_id = fkc.constraint_object_id
--WHERE OBJECT_NAME(fk.parent_object_id) = 'StudentPromotions';

---- إذا كان يشير إلى جدول غير موجود، يمكن إزالته:
---- ALTER TABLE StudentPromotions DROP CONSTRAINT [اسم_المفتاح_هنا];

-- =============================================
-- نظام تسجيل حضور الطلاب باستخدام التعرف على الوجوه
-- Student Attendance System using Face Recognition
-- =============================================

USE StudentAttendanceSystem;
GO

-- =============================================
-- إنشاء الجداول الأساسية
-- =============================================

-- جدول الكليات
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Colleges')
BEGIN
    CREATE TABLE Colleges (
        college_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        created_date DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- جدول الأقسام
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Departments')
BEGIN
    CREATE TABLE Departments (
        department_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        college_id INT NOT NULL,
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (college_id) REFERENCES Colleges(college_id)
    );
END
GO

-- جدول المستويات
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Levels')
BEGIN
    CREATE TABLE Levels (
        level_id INT IDENTITY(1,1) PRIMARY KEY,
        level_name NVARCHAR(100) NOT NULL,
        level_number INT NOT NULL
    );
END
GO

-- جدول المواد
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Courses')
BEGIN
    CREATE TABLE Courses (
        course_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        course_type NVARCHAR(20) CHECK (course_type IN ('نظري', 'عملي')) NOT NULL,
        credits INT DEFAULT 0,
        department_id INT NOT NULL,
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
    );
END
GO

-- جدول الأساتذة
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Professors')
BEGIN
    CREATE TABLE Professors (
        professor_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        email NVARCHAR(100) NOT NULL UNIQUE,
        professor_code NVARCHAR(20) NOT NULL UNIQUE,
        phone NVARCHAR(20),
        specialization NVARCHAR(100),
        qualification NVARCHAR(100),
        department_id INT NOT NULL,
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
    );
END
GO

-- جدول الطلاب
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Students')
BEGIN
    CREATE TABLE Students (
        student_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL,
        phone NVARCHAR(20),
        birth_date DATE,
        college_id INT NOT NULL,
        department_id INT NOT NULL,
        level_id INT NOT NULL,
        registration_date DATETIME2 DEFAULT GETDATE(),
        face_embedding VARBINARY(MAX),
        photo NVARCHAR(255),
        FOREIGN KEY (college_id) REFERENCES Colleges(college_id),
        FOREIGN KEY (department_id) REFERENCES Departments(department_id),
        FOREIGN KEY (level_id) REFERENCES Levels(level_id)
    );
END
GO

-- جدول توزيع المواد
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CourseAssignments')
BEGIN
    CREATE TABLE CourseAssignments (
        assignment_id INT IDENTITY(1,1) PRIMARY KEY,
        course_id INT NOT NULL,
        professor_id INT NOT NULL,
        semester NVARCHAR(50) NOT NULL,
        academic_year NVARCHAR(20) NOT NULL,
        assigned_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id)
    );
END
GO

-- جدول الحضور
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Attendance')
BEGIN
    CREATE TABLE Attendance (
        attendance_id INT IDENTITY(1,1) PRIMARY KEY,
        student_id INT NOT NULL,
        course_id INT NOT NULL,
        professor_id INT NOT NULL,
        attendance_date DATE NOT NULL,
        attendance_time TIME NOT NULL,
        exit_time TIME NULL,
        status NVARCHAR(20),
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (student_id) REFERENCES Students(student_id),
        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id)
    );
END
GO

-- جدول الغيابات
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Absences')
BEGIN
    CREATE TABLE Absences (
        absence_id INT IDENTITY(1,1) PRIMARY KEY,
        student_id INT NOT NULL,
        course_id INT NOT NULL,
        absence_date DATE NOT NULL,
        has_excuse BIT DEFAULT 0,
        excuse_reason NVARCHAR(255),
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (student_id) REFERENCES Students(student_id),
        FOREIGN KEY (course_id) REFERENCES Courses(course_id)
    );
END
GO

-- جدول المستخدمين
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        user_id INT IDENTITY(1,1) PRIMARY KEY,
        username NVARCHAR(100) NOT NULL,
        email NVARCHAR(100) NOT NULL UNIQUE,
        password NVARCHAR(255) NOT NULL,
        user_type NVARCHAR(20) CHECK (user_type IN ('department_head', 'professor', 'student')) NOT NULL,
        department_id INT NULL,
        professor_id INT NULL,
        student_id INT NULL,
        active BIT DEFAULT 1,
        created_at DATETIME2 DEFAULT GETDATE(),
        last_login DATETIME2 NULL,
        FOREIGN KEY (department_id) REFERENCES Departments(department_id),
        FOREIGN KEY (professor_id) REFERENCES Professors(professor_id),
        FOREIGN KEY (student_id) REFERENCES Students(student_id)
    );
END
GO

-- جدول نتائج الطلاب
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StudentResults')
BEGIN
    CREATE TABLE StudentResults (
        result_id INT IDENTITY(1,1) PRIMARY KEY,
        student_id INT NOT NULL,
        course_id INT NOT NULL,
        level_id INT NOT NULL,
        academic_year INT NOT NULL,
        semester NVARCHAR(20) NOT NULL,
        group_type NVARCHAR(10) NOT NULL,
        grade DECIMAL(5,2),
        passed BIT DEFAULT 0,
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (student_id) REFERENCES Students(student_id),
        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
        FOREIGN KEY (level_id) REFERENCES Levels(level_id)
    );
END
GO

-- جدول المواد المستوفية
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CompletedCourses')
BEGIN
    CREATE TABLE CompletedCourses (
        completion_id INT IDENTITY(1,1) PRIMARY KEY,
        student_id INT NOT NULL,
        course_id INT NOT NULL,
        level_id INT NOT NULL,
        completion_date DATE NOT NULL,
        completed_by INT,
        attendance_required BIT DEFAULT 1,
        created_date DATETIME2 DEFAULT GETDATE(),
        FOREIGN KEY (student_id) REFERENCES Students(student_id),
        FOREIGN KEY (course_id) REFERENCES Courses(course_id),
        FOREIGN KEY (level_id) REFERENCES Levels(level_id)
    );
END
GO

-- جدول ترفيع الطلاب
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StudentPromotions')
BEGIN
    CREATE TABLE StudentPromotions (
        promotion_id INT IDENTITY(1,1) PRIMARY KEY,
        student_id INT NOT NULL,
        current_level_id INT NOT NULL,
        new_level_id INT NOT NULL,
        academic_year INT NOT NULL,
        promotion_date DATETIME2 DEFAULT GETDATE(),
        status NVARCHAR(20) DEFAULT 'معلق',
        notes NVARCHAR(500),
        FOREIGN KEY (student_id) REFERENCES Students(student_id),
        FOREIGN KEY (current_level_id) REFERENCES Levels(level_id),
        FOREIGN KEY (new_level_id) REFERENCES Levels(level_id)
    );
END
GO

-- =============================================
-- إنشاء الفهارس لتحسين الأداء
-- =============================================

--CREATE INDEX IX_Attendance_Student_Date ON Attendance(student_id, attendance_date);
--CREATE INDEX IX_Attendance_Course_Date ON Attendance(course_id, attendance_date);
--CREATE INDEX IX_Students_Department ON Students(department_id);
--CREATE INDEX IX_Students_Level ON Students(level_id);
--CREATE INDEX IX_Absences_Student_Date ON Absences(student_id, absence_date);
--CREATE INDEX IX_Users_Email ON Users(email);
--GO

-- =============================================
-- إنشاء الإجراءات المخزنة
-- =============================================

-- إجراء تسجيل الحضور
IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_RecordAttendance')
    DROP PROCEDURE sp_RecordAttendance;
GO

CREATE PROCEDURE sp_RecordAttendance
    @student_id INT,
    @course_id INT,
    @professor_id INT,
    @status NVARCHAR(20) = 'حاضر'
AS
BEGIN
    DECLARE @current_date DATE = CAST(GETDATE() AS DATE);
    DECLARE @current_time TIME = CAST(GETDATE() AS TIME);
    
    -- التحقق من عدم وجود تسجيل مسبق
    IF NOT EXISTS (
        SELECT 1 FROM Attendance 
        WHERE student_id = @student_id 
        AND course_id = @course_id 
        AND attendance_date = @current_date
    )
    BEGIN
        INSERT INTO Attendance (student_id, course_id, professor_id, attendance_date, attendance_time, status)
        VALUES (@student_id, @course_id, @professor_id, @current_date, @current_time, @status);
        
        SELECT SCOPE_IDENTITY() as attendance_id;
    END
    ELSE
    BEGIN
        SELECT -1 as attendance_id;
    END
END
GO

-- إجراء الحصول على إحصائيات الحضور
IF EXISTS (SELECT * FROM sys.procedures WHERE name = 'sp_GetAttendanceStatistics')
    DROP PROCEDURE sp_GetAttendanceStatistics;
GO

CREATE PROCEDURE sp_GetAttendanceStatistics
    @course_id INT = NULL,
    @start_date DATE = NULL,
    @end_date DATE = NULL
AS
BEGIN
    SET @start_date = ISNULL(@start_date, DATEADD(day, -30, GETDATE()));
    SET @end_date = ISNULL(@end_date, GETDATE());
    
    SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'حاضر' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN status = 'غائب' THEN 1 ELSE 0 END) as absent_count,
        CASE 
            WHEN COUNT(*) > 0 THEN 
                CAST((SUM(CASE WHEN status = 'حاضر' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)) AS DECIMAL(5,2))
            ELSE 0 
        END as attendance_percentage
    FROM Attendance
    WHERE attendance_date BETWEEN @start_date AND @end_date
    AND (@course_id IS NULL OR course_id = @course_id);
END
GO

-- =============================================
-- إنشاء مدير النظام الافتراضي
-- =============================================

-- إضافة مستخدم مدير النظام
IF NOT EXISTS (SELECT * FROM Users WHERE email = 'admin@system.edu')
BEGIN
    INSERT INTO Users (username, email, password, user_type, department_id, active)
    VALUES ('admin', 'admin@system.edu', 
            '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj89tiM1F8SS', -- admin123
            'department_head', NULL, 1);
END
GO

PRINT '✅ تم إنشاء قاعدة البيانات والجداول بنجاح!';
PRINT '🔑 حساب المدير: admin@system.edu / admin123';
GO
