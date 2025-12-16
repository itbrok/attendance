from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify, send_file
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timezone, timedelta
import os
import pandas as pd
import pyodbc
import cv2
import numpy as np
from PIL import Image
import base64
import io
import shutil
import pickle
import json
import random
import time
import sys
from io import BytesIO
from flask import send_from_directory
import locale

# استيراد مكتبة face_recognition
try:
    import face_recognition
    FACE_RECOGNITION_AVAILABLE = True
    print("✅ تم تحميل مكتبة face_recognition بنجاح")
except ImportError as e:
    FACE_RECOGNITION_AVAILABLE = False
    print(f"❌ لم يتم تحميل face_recognition: {e}")

# =============================================
# إعدادات الترميز العربي الشاملة
# =============================================

def setup_arabic_encoding():
    """إعدادات شاملة لدعم الترميز العربي"""
    try:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')
        os.environ['PYTHONIOENCODING'] = 'utf-8'
        os.environ['LANG'] = 'ar_SA.UTF-8'
        print("✅ تم تهيئة الترميز العربي بنجاح")
    except Exception as e:
        print(f"⚠️  ملاحظة في إعداد الترميز: {e}")

setup_arabic_encoding()

def safe_print_arabic(text):
    """طباعة النصوص العربية بشكل آمن"""
    try:
        if isinstance(text, str):
            print(text)
        else:
            print(str(text))
    except UnicodeEncodeError:
        try:
            encoded_text = text.encode('utf-8', errors='replace').decode('utf-8')
            print(encoded_text)
        except:
            print("[نص عربي غير قابل للعرض]")

app = Flask(__name__)
app.secret_key = 'smart-attendance-system-2024'

# إعدادات SQL Server
app.config['SQLALCHEMY_DATABASE_URI'] = (
    'mssql+pyodbc://@DESKTOP-LJM7NFP/StudentAttendanceSystem?' 
    'trusted_connection=yes&driver=ODBC+Driver+17+for+SQL+Server&charset=utf8'
)

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    'pool_pre_ping': True,
    'pool_recycle': 300,
}
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['JSON_AS_ASCII'] = False

db = SQLAlchemy(app)

# =============================================
# تعريف النماذج المتكاملة
# =============================================

class College(db.Model):
    __tablename__ = 'Colleges'
    college_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    departments = db.relationship('Department', backref='college', lazy=True)
    students = db.relationship('Student', backref='college', lazy=True)

class Department(db.Model):
    __tablename__ = 'Departments'
    department_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    college_id = db.Column(db.Integer, db.ForeignKey('Colleges.college_id'))
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    courses = db.relationship('Course', backref='department', lazy=True)
    professors = db.relationship('Professor', backref='department', lazy=True)
    students = db.relationship('Student', backref='department', lazy=True)
    users = db.relationship('User', backref='department', lazy=True)

class Course(db.Model):
    __tablename__ = 'Courses'
    course_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    course_type = db.Column(db.String(20))
    credits = db.Column(db.Integer, default=0)
    department_id = db.Column(db.Integer, db.ForeignKey('Departments.department_id'))
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    attendance_records = db.relationship('Attendance', backref='course', lazy=True)
    absences = db.relationship('Absence', backref='course', lazy=True)
    assignments = db.relationship('CourseAssignment', backref='course', lazy=True)

class Professor(db.Model):
    __tablename__ = 'Professors'
    professor_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    professor_code = db.Column(db.String(20), unique=True, nullable=False)
    phone = db.Column(db.String(20))
    specialization = db.Column(db.String(100))
    qualification = db.Column(db.String(100))
    department_id = db.Column(db.Integer, db.ForeignKey('Departments.department_id'))
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    attendance_records = db.relationship('Attendance', backref='professor', lazy=True)
    assignments = db.relationship('CourseAssignment', backref='professor', lazy=True)
    users = db.relationship('User', backref='professor', lazy=True)

class Student(db.Model):
    __tablename__ = 'Students'
    student_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20))
    birth_date = db.Column(db.Date)
    college_id = db.Column(db.Integer, db.ForeignKey('Colleges.college_id'))
    department_id = db.Column(db.Integer, db.ForeignKey('Departments.department_id'))
    level_id = db.Column(db.Integer, db.ForeignKey('Levels.level_id'))
    registration_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    face_embedding = db.Column(db.LargeBinary)
    photo = db.Column(db.String(255))
    
    attendance_records = db.relationship('Attendance', backref='student', lazy=True)
    absences = db.relationship('Absence', backref='student', lazy=True)
    users = db.relationship('User', backref='student', lazy=True)
    study_programs = db.relationship('StudyPrograms', backref='student', lazy=True)

class Level(db.Model):
    __tablename__ = 'Levels'
    level_id = db.Column(db.Integer, primary_key=True)
    level_name = db.Column(db.String(100), nullable=False)
    level_number = db.Column(db.Integer, nullable=False)
    
    students = db.relationship('Student', backref='level', lazy=True)

class CourseAssignment(db.Model):
    __tablename__ = 'CourseAssignments'
    assignment_id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'), nullable=False)
    professor_id = db.Column(db.Integer, db.ForeignKey('Professors.professor_id'), nullable=False)
    semester = db.Column(db.String(50), nullable=False)
    academic_year = db.Column(db.String(20), nullable=False)
    assigned_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Attendance(db.Model):
    __tablename__ = 'Attendance'
    attendance_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'))
    professor_id = db.Column(db.Integer, db.ForeignKey('Professors.professor_id'))
    attendance_date = db.Column(db.Date, nullable=False)
    attendance_time = db.Column(db.Time, nullable=False)
    exit_time = db.Column(db.Time)
    status = db.Column(db.String(20))
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class Absence(db.Model):
    __tablename__ = 'Absences'
    absence_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'))
    absence_date = db.Column(db.Date, nullable=False)
    has_excuse = db.Column(db.Boolean, default=False)
    excuse_reason = db.Column(db.String(255))
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class User(db.Model):
    __tablename__ = 'Users'
    user_id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    user_type = db.Column(db.String(20), nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey('Departments.department_id'))
    professor_id = db.Column(db.Integer, db.ForeignKey('Professors.professor_id'))
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    last_login = db.Column(db.DateTime)

class StudyPrograms(db.Model):
    __tablename__ = 'StudyPrograms'
    program_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    study_type = db.Column(db.String(20))
    group_type = db.Column(db.String(10))
    academic_year = db.Column(db.Integer)

class StudentResults(db.Model):
    __tablename__ = 'StudentResults'
    result_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'))
    level_id = db.Column(db.Integer, db.ForeignKey('Levels.level_id'))
    academic_year = db.Column(db.Integer, nullable=False)
    semester = db.Column(db.String(20), nullable=False)
    group_type = db.Column(db.String(10), nullable=False)
    grade = db.Column(db.Float)
    passed = db.Column(db.Boolean, default=False)
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

class CompletedCourses(db.Model):
    __tablename__ = 'CompletedCourses'
    completion_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'))
    level_id = db.Column(db.Integer, db.ForeignKey('Levels.level_id'))
    completion_date = db.Column(db.Date, nullable=False)
    completed_by = db.Column(db.Integer)
    attendance_required = db.Column(db.Boolean, default=True)
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    student = db.relationship('Student', backref='completed_courses_list')
    course = db.relationship('Course', backref='completed_courses_list')
    level = db.relationship('Level', backref='completed_courses_list')

class StudentPromotions(db.Model):
    __tablename__ = 'StudentPromotions'
    promotion_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'))
    current_level_id = db.Column(db.Integer, db.ForeignKey('Levels.level_id'))
    new_level_id = db.Column(db.Integer, db.ForeignKey('Levels.level_id'))
    academic_year = db.Column(db.Integer, nullable=False)
    promotion_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    approved_by = db.Column(db.Integer)
    status = db.Column(db.String(20), default='معلق')
    notes = db.Column(db.String(500))
    
    student = db.relationship('Student', backref='promotions')
    current_level = db.relationship('Level', foreign_keys=[current_level_id], backref='current_promotions')
    new_level = db.relationship('Level', foreign_keys=[new_level_id], backref='new_promotions')

class StudentLeave(db.Model):
    __tablename__ = 'StudentLeaves'
    leave_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('Students.student_id'), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey('Courses.course_id'), nullable=False)
    leave_date = db.Column(db.Date, nullable=False)
    reason = db.Column(db.String(500), nullable=False)
    attachment = db.Column(db.String(255))
    status = db.Column(db.String(20), default='معلق')
    approved_by = db.Column(db.Integer, db.ForeignKey('Users.user_id'))
    approved_date = db.Column(db.DateTime)
    created_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    student = db.relationship('Student', backref='leaves')
    course = db.relationship('Course', backref='leaves')
    approver = db.relationship('User', foreign_keys=[approved_by])

# =============================================
# نظام التعرف الحقيقي على الوجوه باستخدام face_recognition
# =============================================

class RealFaceRecognition:
    def __init__(self):
        if not FACE_RECOGNITION_AVAILABLE:
            print("❌ مكتبة face_recognition غير متوفرة")
            return
        
        self.known_face_encodings = []
        self.known_face_names = []
        self.known_face_ids = []
        self.load_known_faces()
    
    def load_known_faces(self):
        """تحميل الوجوه المعروفة من قاعدة البيانات"""
        try:
            with app.app_context():
                students = Student.query.all()
                loaded_count = 0
                failed_count = 0
                
                print(f"🔍 جاري تحميل الوجوه من قاعدة البيانات...")
                print(f"📊 عدد الطلاب في النظام: {len(students)}")
                
                for student in students:
                    try:
                        if student.face_embedding:
                            face_encoding = pickle.loads(student.face_embedding)
                            
                            if isinstance(face_encoding, np.ndarray) and face_encoding.shape == (128,):
                                self.known_face_encodings.append(face_encoding)
                                self.known_face_names.append(student.name)
                                self.known_face_ids.append(student.student_id)
                                loaded_count += 1
                                print(f"✅ تم تحميل وجه الطالب: {student.name} (ID: {student.student_id})")
                            else:
                                print(f"⚠️  ترميز وجه غير صالح للطالب: {student.name}")
                                failed_count += 1
                        else:
                            print(f"❌ لا يوجد ترميز وجه للطالب: {student.name}")
                            failed_count += 1
                            
                    except Exception as e:
                        print(f"❌ خطأ في تحميل وجه الطالب {student.name}: {e}")
                        failed_count += 1
                
                print(f"🎯 تم تحميل {loaded_count} وجه بنجاح")
                print(f"❌ فشل تحميل {failed_count} وجه")
                
                if loaded_count == 0:
                    print("⚠️  لا توجد وجوه مسجلة في النظام")
                    print("💡 استخدم صفحة تسجيل الطلاب لإضافة وجوه جديدة")
                    
        except Exception as e:
            print(f"❌ خطأ عام في تحميل الوجوه: {e}")
    
    def detect_faces(self, image_path):
        """اكتشاف الوجوه في الصورة باستخدام face_recognition"""
        try:
            if not FACE_RECOGNITION_AVAILABLE:
                return False, []
                
            image = face_recognition.load_image_file(image_path)
            face_locations = face_recognition.face_locations(image)
            
            return len(face_locations) > 0, face_locations
            
        except Exception as e:
            print(f"❌ خطأ في اكتشاف الوجوه: {e}")
            return False, []
    
    def extract_face_encoding(self, image_path):
        """استخراج ترميز الوجه من الصورة باستخدام face_recognition"""
        try:
            if not FACE_RECOGNITION_AVAILABLE:
                return None
                
            image = face_recognition.load_image_file(image_path)
            face_encodings = face_recognition.face_encodings(image)
            
            if len(face_encodings) > 0:
                return face_encodings[0]
            else:
                return None
                
        except Exception as e:
            print(f"❌ خطأ في استخراج ترميز الوجه: {e}")
            return None
    
    def register_face(self, student_id, image_path):
        """تسجيل وجه جديد للطالب باستخدام face_recognition"""
        try:
            if not FACE_RECOGNITION_AVAILABLE:
                return False, "مكتبة face_recognition غير متوفرة"
            
            print(f"🔍 بدء تسجيل وجه للطالب {student_id}...")
            
            has_faces, face_locations = self.detect_faces(image_path)
            if not has_faces:
                return False, "لم يتم اكتشاف وجه في الصورة"
            
            print(f"✅ تم اكتشاف {len(face_locations)} وجه في الصورة")
            
            face_encoding = self.extract_face_encoding(image_path)
            if face_encoding is None:
                return False, "لم يتم استخراج ترميز الوجه"
            
            print(f"✅ تم استخراج ترميز الوجه بنجاح")
            
            upload_folder = app.config['UPLOAD_FOLDER']
            filename = f"student_{student_id}.jpg"
            filepath = os.path.join(upload_folder, 'students', filename)
            os.makedirs(os.path.dirname(filepath), exist_ok=True)
            
            shutil.copy2(image_path, filepath)
            print(f"✅ تم حفظ الصورة في: {filepath}")
            
            with app.app_context():
                student = db.session.get(Student, student_id)
                if student:
                    face_encoding_binary = pickle.dumps(face_encoding)
                    student.face_embedding = face_encoding_binary
                    student.photo = filepath
                    
                    db.session.commit()
                    
                    self.known_face_encodings.append(face_encoding)
                    self.known_face_names.append(student.name)
                    self.known_face_ids.append(student.student_id)
            
            print(f"✅ تم تسجيل وجه الطالب {student_id} بنجاح باستخدام face_recognition")
            return True, "تم التسجيل بنجاح"
            
        except Exception as e:
            print(f"❌ خطأ في تسجيل الوجه: {e}")
            return False, f"خطأ في التسجيل: {str(e)}"
    
    def recognize_face(self, image_path, tolerance=0.6):
        """التعرف على الوجه باستخدام face_recognition"""
        try:
            if not FACE_RECOGNITION_AVAILABLE:
                return None
                
            input_encoding = self.extract_face_encoding(image_path)
            if input_encoding is None:
                return None
            
            if not self.known_face_encodings:
                return None
            
            face_distances = face_recognition.face_distance(self.known_face_encodings, input_encoding)
            
            best_match_index = np.argmin(face_distances)
            best_distance = face_distances[best_match_index]
            
            confidence = max(0, (1 - best_distance) * 100)
            
            if best_distance <= tolerance:
                student_id = self.known_face_ids[best_match_index]
                student_name = self.known_face_names[best_match_index]
                
                print(f"🔍 تم التعرف على {student_name} بثقة {confidence:.2f}%")
                
                return {
                    'student_id': student_id,
                    'name': student_name,
                    'confidence': round(confidence, 2),
                    'distance': round(best_distance, 4)
                }
            else:
                print(f"❌ لم يتم التعرف على الوجه (أقرب مسافة: {best_distance:.4f})")
                return None
            
        except Exception as e:
            print(f"❌ خطأ في التعرف على الوجه: {e}")
            return None
    
    def recognize_face_from_frame(self, frame, tolerance=0.6):
        """التعرف على الوجه من إطار كاميرا مباشر"""
        try:
            if not FACE_RECOGNITION_AVAILABLE:
                return None
            
            if not self.known_face_encodings:
                return None
            
            rgb_frame = frame[:, :, ::-1]
            
            face_locations = face_recognition.face_locations(rgb_frame)
            face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)
            
            if not face_encodings:
                return None
            
            input_encoding = face_encodings[0]
            
            face_distances = face_recognition.face_distance(self.known_face_encodings, input_encoding)
            
            best_match_index = np.argmin(face_distances)
            best_distance = face_distances[best_match_index]
            
            confidence = max(0, (1 - best_distance) * 100)
            
            if best_distance <= tolerance:
                student_id = self.known_face_ids[best_match_index]
                student_name = self.known_face_names[best_match_index]
                
                return {
                    'student_id': student_id,
                    'name': student_name,
                    'confidence': round(confidence, 2),
                    'distance': round(best_distance, 4),
                    'face_location': face_locations[0]
                }
            else:
                return None
            
        except Exception as e:
            print(f"❌ خطأ في التعرف من الإطار: {e}")
            return None
    
    def get_registered_count(self):
        """الحصول على عدد الوجوه المسجلة"""
        return len(self.known_face_encodings)

face_system = RealFaceRecognition()

def initialize_face_system():
    global face_system
    face_system = RealFaceRecognition()
    if FACE_RECOGNITION_AVAILABLE:
        print("✅ نظام التعرف الحقيقي على الوجوه باستخدام face_recognition جاهز للعمل!")
    else:
        print("❌ نظام التعرف على الوجوه غير متوفر")

# =============================================
# دوال مساعدة محسنة
# =============================================

def get_valid_professor_id():
    """الحصول على professor_id من قاعدة البيانات"""
    try:
        professor = Professor.query.first()
        if professor:
            return professor.professor_id
        else:
            return None
    except Exception as e:
        print(f"❌ خطأ في الحصول على professor_id: {e}")
        return None

def check_database_connection():
    """التحقق من اتصال قاعدة البيانات"""
    try:
        with app.app_context():
            result = db.session.execute(db.text('SELECT 1')).scalar()
            print("✅ الاتصال بـ SQL Server ناجح!")
            return True
    except Exception as e:
        print(f"❌ فشل الاتصال بـ SQL Server: {e}")
        return False

def sync_users_from_database():
    """مزامنة المستخدمين تلقائياً من قاعدة البيانات"""
    try:
        with app.app_context():
            print("🔄 جاري مزامنة المستخدمين من قاعدة البيانات...")
            
            professors = db.session.execute(db.text(
                "SELECT professor_id, name, email, department_id FROM Professors"
            )).fetchall()
            
            for professor in professors:
                professor_id, name, email, department_id = professor
                username = f"prof_{professor_id}"
                
                existing_user = User.query.filter_by(email=email).first()
                if not existing_user:
                    user = User(
                        username=username,
                        email=email,
                        password=generate_password_hash('prof123'),
                        user_type='professor',
                        professor_id=professor_id,
                        department_id=department_id
                    )
                    db.session.add(user)
                    print(f"✅ تم إنشاء حساب للأستاذ: {name}")
            
            students = db.session.execute(db.text(
                "SELECT student_id, name, department_id FROM Students"
            )).fetchall()
            
            for student in students:
                student_id, name, department_id = student
                username = f"stu_{student_id}"
                email = f"student{student_id}@university.edu"
                
                existing_user = User.query.filter_by(email=email).first()
                if not existing_user:
                    user = User(
                        username=username,
                        email=email,
                        password=generate_password_hash('stu123'),
                        user_type='student',
                        student_id=student_id,
                        department_id=department_id
                    )
                    db.session.add(user)
                    print(f"✅ تم إنشاء حساب للطالب: {name}")
            
            db.session.commit()
            print("🎉 اكتملت مزامنة المستخدمين من قاعدة البيانات")
            
    except Exception as e:
        print(f"❌ خطأ في مزامنة المستخدمين: {e}")
        db.session.rollback()

def create_admin_user():
    """إنشاء مستخدم مدير النظام إذا لم يكن موجوداً"""
    try:
        with app.app_context():
            admin_user = User.query.filter_by(user_type='department_head', email='admin@system.edu').first()
            if not admin_user:
                admin_user = User(
                    username='admin',
                    email='admin@system.edu',
                    password=generate_password_hash('admin123'),
                    user_type='department_head',
                    department_id=1
                )
                db.session.add(admin_user)
                db.session.commit()
                print("✅ تم إنشاء حساب المدير: admin@system.edu / admin123")
    except Exception as e:
        print(f"⚠️  ملاحظة في إنشاء حساب المدير: {e}")

def format_relative_time(dt):
    """تنسيق الوقت النسبي"""
    if not dt:
        return "منذ وقت غير محدد"
    
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    
    diff = now - dt
    
    if diff.days > 0:
        return f"منذ {diff.days} يوم"
    elif diff.seconds >= 3600:
        hours = diff.seconds // 3600
        return f"منذ {hours} ساعة"
    elif diff.seconds >= 60:
        minutes = diff.seconds // 60
        return f"منذ {minutes} دقيقة"
    else:
        return "الآن"

# =============================================
# Routes الأساسية
# =============================================

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']
        user_type = request.form['user_type']
        
        # تعيين نوع المستخدم للقيمة المخزنة في قاعدة البيانات
        user_type_map = {
            'head': 'department_head',
            'professor': 'professor', 
            'student': 'student',
            'registration': 'registration'
        }
        
        db_user_type = user_type_map.get(user_type, user_type)
        
        print(f"🔍 محاولة تسجيل الدخول:")
        print(f"   📧 البريد: {email}")
        print(f"   🔑 كلمة المرور: {password}")
        print(f"   👤 النوع المختار: {user_type}")
        print(f"   🗃️  النوع في DB: {db_user_type}")
        
        # البحث عن المستخدم - تصحيح مهم
        user = User.query.filter_by(email=email, user_type=db_user_type).first()
        
        if not user:
            print(f"❌ لم يتم العثور على مستخدم بالبريد {email} والنوع {db_user_type}")
            
            # للتصحيح: عرض جميع المستخدمين بهذا البريد
            all_users_with_email = User.query.filter_by(email=email).all()
            if all_users_with_email:
                print(f"🔍 يوجد {len(all_users_with_email)} مستخدم بهذا البريد:")
                for u in all_users_with_email:
                    print(f"   - {u.email} (النوع: {u.user_type})")
            
            flash('البريد الإلكتروني أو نوع المستخدم غير صحيح', 'error')
            return render_template('index.html')
        
        print(f"✅ تم العثور على المستخدم: {user.email}")
        print(f"   👤 النوع: {user.user_type}")
        print(f"   🆔 ID: {user.user_id}")
        print(f"   📞 الهاش المخزن: {user.password[:30]}...")
        
        # التحقق من كلمة المرور
        if check_password_hash(user.password, password):
            print(f"✅ كلمة المرور صحيحة")
            
            session['user_id'] = user.user_id
            session['user_type'] = user.user_type
            
            # تعيين اسم المستخدم حسب النوع
            if user.user_type == 'department_head':
                session['user_name'] = 'رئيس القسم'
                print(f"   👑 تسجيل دخول كرئيس قسم")
            elif user.user_type == 'professor' and user.professor_id:
                professor = db.session.get(Professor, user.professor_id)
                session['user_name'] = professor.name if professor else 'أستاذ'
                print(f"   👨‍🏫 تسجيل دخول كأستاذ: {session['user_name']}")
            elif user.user_type == 'student' and user.student_id:
                student = db.session.get(Student, user.student_id)
                session['user_name'] = student.name if student else 'طالب'
                print(f"   👨‍🎓 تسجيل دخول كطالب: {session['user_name']}")
            elif user.user_type == 'registration':
                session['user_name'] = 'موظف التسجيل'
                print(f"   📋 تسجيل دخول كموظف تسجيل")
            else:
                session['user_name'] = user.username
                print(f"   👤 تسجيل دخول باسم: {session['user_name']}")
            
            # تحديث آخر تسجيل دخول
            user.last_login = datetime.now(timezone.utc)
            db.session.commit()
            
            flash('تم تسجيل الدخول بنجاح!', 'success')
            
            # إعادة التوجيه حسب نوع المستخدم
            redirect_map = {
                'professor': 'professor_dashboard',
                'department_head': 'head_dashboard',
                'student': 'student_dashboard',
                'registration': 'registration_dashboard'
            }
            
            redirect_to = redirect_map.get(user.user_type, 'index')
            print(f"   🔀 إعادة التوجيه إلى: {redirect_to}")
            
            return redirect(url_for(redirect_to))
        else:
            print(f"❌ كلمة المرور غير صحيحة")
            print(f"   🔑 كلمة المرور المدخلة: {password}")
            print(f"   🔐 الهاش المدخل: {generate_password_hash(password)[:30]}...")
            
            flash('كلمة المرور غير صحيحة', 'error')
            return render_template('index.html')
    
    return render_template('index.html')

@app.route('/api/debug/test_password/<email>/<password>')
def api_test_password(email, password):
    """اختبار كلمة المرور لمستخدم معين"""
    try:
        user = User.query.filter_by(email=email).first()
        if not user:
            return jsonify({'success': False, 'error': 'المستخدم غير موجود'})
        
        is_correct = check_password_hash(user.password, password)
        
        return jsonify({
            'success': True,
            'email': user.email,
            'user_type': user.user_type,
            'password_correct': is_correct,
            'stored_hash': user.password,
            'input_hash': generate_password_hash(password)
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})
    
@app.route('/api/debug/reset_student_passwords')
def api_reset_student_passwords():
    """إعادة تعيين كلمات مرور جميع الطلاب إلى stu123"""
    try:
        students = User.query.filter_by(user_type='student').all()
        updated_count = 0
        
        for student in students:
            student.password = generate_password_hash('stu123')
            updated_count += 1
        
        # إعادة تعيين كلمة مرور قسم التسجيل
        registration = User.query.filter_by(user_type='registration').first()
        if registration:
            registration.password = generate_password_hash('reg123')
            updated_count += 1
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم إعادة تعيين كلمات مرور {updated_count} حساب',
            'student_password': 'stu123',
            'registration_password': 'reg123'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/logout')
def logout():
    session.clear()
    flash('تم تسجيل الخروج بنجاح', 'info')
    return redirect(url_for('index'))

# =============================================
# Routes جديدة لتسجيل الطلاب بالكاميرا
# =============================================
@app.route('/student_registration')
def student_registration():
    """صفحة تسجيل الطلاب الجدد"""
    if 'user_id' not in session or session['user_type'] not in ['department_head', 'registration']:
        flash('يجب تسجيل الدخول كمدير أو موظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    colleges = College.query.all()
    departments = Department.query.all()
    levels = Level.query.all()
    
    return render_template('student_registration.html',
                         colleges=colleges,
                         departments=departments,
                         levels=levels,
                         face_recognition_available=FACE_RECOGNITION_AVAILABLE)

@app.route('/api/student/register_with_camera', methods=['POST'])
def api_register_student_with_camera():
    """تسجيل طالب جديد مع التقاط الصورة بالكاميرا"""
    try:
        data = request.get_json()
        
        name = data.get('name')
        phone = data.get('phone')
        birth_date = data.get('birth_date')
        college_id = data.get('college_id')
        department_id = data.get('department_id')
        level_id = data.get('level_id')
        image_data = data.get('image_data')
        
        if not all([name, college_id, department_id, level_id, image_data]):
            return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
        
        image_data = image_data.split(',')[1]
        image_bytes = base64.b64decode(image_data)
        
        student = Student(
            name=name,
            phone=phone,
            birth_date=datetime.strptime(birth_date, '%Y-%m-%d').date() if birth_date else None,
            college_id=college_id,
            department_id=department_id,
            level_id=level_id,
            registration_date=datetime.now(timezone.utc)
        )
        
        db.session.add(student)
        db.session.flush()
        
        temp_image_path = f"temp_camera_{student.student_id}.jpg"
        with open(temp_image_path, 'wb') as f:
            f.write(image_bytes)
        
        success, message = face_system.register_face(student.student_id, temp_image_path)
        
        if os.path.exists(temp_image_path):
            os.remove(temp_image_path)
        
        if success:
            user = User(
                username=f"stu_{student.student_id}",
                email=f"student{student.student_id}@university.edu",
                password=generate_password_hash('stu123'),
                user_type='student',
                student_id=student.student_id,
                department_id=department_id
            )
            db.session.add(user)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم تسجيل الطالب {name} بنجاح وتفعيل التعرف على الوجه',
                'student_id': student.student_id
            })
        else:
            db.session.rollback()
            return jsonify({
                'success': False,
                'error': f'تم تسجيل الطالب ولكن فشل تسجيل الوجه: {message}'
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/student/register_without_face', methods=['POST'])
def api_register_student_without_face():
    """تسجيل طالب جديد بدون التعرف على الوجه"""
    try:
        data = request.get_json()
        
        name = data.get('name')
        phone = data.get('phone')
        birth_date = data.get('birth_date')
        college_id = data.get('college_id')
        department_id = data.get('department_id')
        level_id = data.get('level_id')
        
        if not all([name, college_id, department_id, level_id]):
            return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
        
        student = Student(
            name=name,
            phone=phone,
            birth_date=datetime.strptime(birth_date, '%Y-%m-%d').date() if birth_date else None,
            college_id=college_id,
            department_id=department_id,
            level_id=level_id,
            registration_date=datetime.now(timezone.utc)
        )
        
        db.session.add(student)
        db.session.flush()
        
        user = User(
            username=f"stu_{student.student_id}",
            email=f"student{student.student_id}@university.edu",
            password=generate_password_hash('stu123'),
            user_type='student',
            student_id=student.student_id,
            department_id=department_id
        )
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم تسجيل الطالب {name} بنجاح',
            'student_id': student.student_id,
            'note': 'يمكن إضافة التعرف على الوجه لاحقاً من صفحة إدارة الوجوه'
        })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/student/add_face_later', methods=['POST'])
def api_add_face_later():
    """إضافة وجه للطالب لاحقاً"""
    try:
        student_id = request.form.get('student_id')
        photo_file = request.files.get('photo')
        
        if not student_id or not photo_file:
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        temp_path = f"temp_face_{student_id}_{int(time.time())}.jpg"
        photo_file.save(temp_path)
        
        success, message = face_system.register_face(int(student_id), temp_path)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
        
        if success:
            return jsonify({
                'success': True,
                'message': message
            })
        else:
            return jsonify({
                'success': False,
                'error': message
            })
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# Routes لوحة تحكم الأستاذ
# =============================================

@app.route('/professor/dashboard')
def professor_dashboard():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    
    try:
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            flash('بيانات الأستاذ غير موجودة', 'error')
            return redirect(url_for('login'))
        
        professor_id = user.professor_id
        today = datetime.now().date()
        current_semester = "1"
        current_year = "2024-2025"
        
        assigned_courses_count = CourseAssignment.query.filter_by(
            professor_id=professor_id,
            semester=current_semester,
            academic_year=current_year
        ).count()
        
        total_students = db.session.query(Student).join(
            Course, Student.department_id == Course.department_id
        ).join(
            CourseAssignment, Course.course_id == CourseAssignment.course_id
        ).filter(
            CourseAssignment.professor_id == professor_id
        ).distinct().count()
        
        today_attendance = db.session.query(Attendance).join(
            CourseAssignment,
            Attendance.course_id == CourseAssignment.course_id
        ).filter(
            Attendance.attendance_date == today,
            CourseAssignment.professor_id == professor_id
        ).count()
        
        weekly_sessions = assigned_courses_count * 2
        
        return render_template('professor_dashboard.html',
                             total_students=total_students,
                             today_attendance=today_attendance,
                             assigned_courses_count=assigned_courses_count,
                             weekly_sessions=weekly_sessions)
                             
    except Exception as e:
        print(f"❌ خطأ في تحميل لوحة تحكم الأستاذ: {e}")
        flash('حدث خطأ في تحميل البيانات', 'error')
        return render_template('professor_dashboard.html',
                             total_students=0,
                             today_attendance=0,
                             assigned_courses_count=0,
                             weekly_sessions=0)

@app.route('/professor/camera_attendance')
def professor_camera_attendance():
    """صفحة تسجيل الحضور بالكاميرا للأستاذ"""
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    
    courses = Course.query.all()
    return render_template('camera_attendance.html', 
                         courses=courses,
                         face_recognition_available=FACE_RECOGNITION_AVAILABLE)

# =============================================
# APIs لوحة تحكم الأستاذ
# =============================================

@app.route('/api/professor/upcoming_sessions')
def api_professor_upcoming_sessions():
    """جلب الحصص القادمة للأستاذ"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        professor_id = user.professor_id
        
        current_semester = "1"
        current_year = "2024-2025"
        
        assignments = CourseAssignment.query.filter_by(
            professor_id=professor_id,
            semester=current_semester,
            academic_year=current_year
        ).all()
        
        sessions = []
        days_ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
        times = ['08:00 - 10:00', '10:00 - 12:00', '12:00 - 14:00', '14:00 - 16:00']
        
        for i, assignment in enumerate(assignments):
            course = db.session.get(Course, assignment.course_id)
            if course:
                day_index = i % len(days_ar)
                time_index = i % len(times)
                
                sessions.append({
                    'course_id': course.course_id,
                    'course_name': course.name,
                    'course_type': course.course_type,
                    'day': days_ar[day_index],
                    'time': times[time_index],
                    'room': f'قاعة {301 + i}' if course.course_type == 'نظري' else f'مختبر {101 + i}',
                    'room_type': 'نظري' if course.course_type == 'نظري' else 'عملي',
                    'credits': course.credits
                })
        
        return jsonify({'success': True, 'sessions': sessions})
        
    except Exception as e:
        print(f"❌ خطأ في جلب الحصص القادمة: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/professor/alerts')
def api_professor_alerts():
    """جلب التنبيهات للأستاذ - نسخة مصححة"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        professor_id = user.professor_id
        today = datetime.now().date()
        
        alerts = []
        
        # إصلاح استعلام الغيابات اليومية
        today_absences = db.session.query(Absence).join(
            CourseAssignment, 
            Absence.course_id == CourseAssignment.course_id
        ).filter(
            Absence.absence_date == today,
            CourseAssignment.professor_id == professor_id
        ).count()
        
        if today_absences > 0:
            alerts.append({
                'title': f'{today_absences} طالب متغيب اليوم',
                'time': format_relative_time(datetime.now()),
                'icon': 'fas fa-user-times',
                'icon_class': 'bg-danger',
                'type': 'غياب'
            })
        
        # إصلاح استعلام الطلاب ذوي الغياب المرتفع
        high_absence_query = db.session.query(
            Student.student_id
        ).join(
            Absence, Student.student_id == Absence.student_id
        ).join(
            CourseAssignment, Absence.course_id == CourseAssignment.course_id
        ).filter(
            CourseAssignment.professor_id == professor_id
        ).group_by(Student.student_id).having(
            db.func.count(Absence.absence_id) > 3
        )
        
        high_absence_students = high_absence_query.count()
        
        if high_absence_students > 0:
            alerts.append({
                'title': f'{high_absence_students} طالب تجاوز نسبة الغياب',
                'time': 'منذ أسبوع',
                'icon': 'fas fa-exclamation-triangle',
                'icon_class': 'bg-warning',
                'type': 'تحذير'
            })
        
        # إضافة تنبيهات افتراضية
        pending_leaves = 2
        if pending_leaves > 0:
            alerts.append({
                'title': f'{pending_leaves} طلب إجازة جديد',
                'time': 'منذ يوم',
                'icon': 'fas fa-calendar-check',
                'icon_class': 'bg-info',
                'type': 'إجازة'
            })
        
        unevaluated_courses = 1
        if unevaluated_courses > 0:
            alerts.append({
                'title': 'مواد تحتاج إدخال النتائج',
                'time': 'منذ 3 أيام',
                'icon': 'fas fa-clipboard-check',
                'icon_class': 'bg-primary',
                'type': 'نتيجة'
            })
        
        return jsonify({'success': True, 'alerts': alerts})
        
    except Exception as e:
        print(f"❌ خطأ في جلب التنبيهات: {e}")
        # إرجاع تنبيهات افتراضية في حالة الخطأ
        return jsonify({
            'success': True, 
            'alerts': [{
                'title': 'مرحباً في النظام',
                'time': 'الآن',
                'icon': 'fas fa-info-circle',
                'icon_class': 'bg-info',
                'type': 'معلومات'
            }]
        })
    
@app.route('/api/professor/assigned_courses')
def api_professor_assigned_courses():
    """جلب المواد الموكلة للأستاذ"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        professor_id = user.professor_id
        current_semester = "1"
        current_year = "2024-2025"
        
        assignments = CourseAssignment.query.filter_by(
            professor_id=professor_id,
            semester=current_semester,
            academic_year=current_year
        ).all()
        
        courses_data = []
        for assignment in assignments:
            course = db.session.get(Course, assignment.course_id)
            if course:
                student_count = Student.query.filter_by(
                    department_id=course.department_id
                ).count()
                
                today_attendance = Attendance.query.filter(
                    Attendance.course_id == course.course_id,
                    Attendance.attendance_date == datetime.now().date()
                ).count()
                
                courses_data.append({
                    'course_id': course.course_id,
                    'course_name': course.name,
                    'course_type': course.course_type,
                    'credits': course.credits,
                    'student_count': student_count,
                    'today_attendance': today_attendance,
                    'attendance_rate': round((today_attendance / student_count * 100), 1) if student_count > 0 else 0,
                    'semester': assignment.semester,
                    'academic_year': assignment.academic_year
                })
        
        return jsonify({'success': True, 'courses': courses_data})
        
    except Exception as e:
        print(f"❌ خطأ في جلب المواد الموكلة: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/professor/attendance_stats')
def api_professor_attendance_stats():
    """إحصائيات الحضور للأستاذ"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        professor_id = user.professor_id
        today = datetime.now().date()
        
        today_attendance = db.session.query(Attendance).join(
            CourseAssignment,
            Attendance.course_id == CourseAssignment.course_id
        ).filter(
            Attendance.attendance_date == today,
            CourseAssignment.professor_id == professor_id
        ).count()
        
        total_assigned_students = db.session.query(Student).join(
            Course, Student.department_id == Course.department_id
        ).join(
            CourseAssignment, Course.course_id == CourseAssignment.course_id
        ).filter(
            CourseAssignment.professor_id == professor_id
        ).distinct().count()
        
        today_absences = db.session.query(Absence).join(
            CourseAssignment,
            Absence.course_id == CourseAssignment.course_id
        ).filter(
            Absence.absence_date == today,
            CourseAssignment.professor_id == professor_id
        ).count()
        
        attendance_rate = 0
        if total_assigned_students > 0:
            attendance_rate = round((today_attendance / total_assigned_students) * 100, 1)
        
        return jsonify({
            'success': True,
            'present_count': today_attendance,
            'absent_count': today_absences,
            'attendance_rate': attendance_rate,
            'total_students': total_assigned_students,
            'attendance_percentage': attendance_rate
        })
        
    except Exception as e:
        print(f"❌ خطأ في جلب إحصائيات الحضور: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/professor/statistics')
def api_professor_statistics():
    """إحصائيات عامة للأستاذ"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        user = db.session.get(User, session['user_id'])
        if not user or not user.professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        professor_id = user.professor_id
        today = datetime.now().date()
        current_semester = "1"
        current_year = "2024-2025"
        
        assigned_courses = CourseAssignment.query.filter_by(
            professor_id=professor_id,
            semester=current_semester,
            academic_year=current_year
        ).count()
        
        total_students = db.session.query(Student).join(
            Course, Student.department_id == Course.department_id
        ).join(
            CourseAssignment, Course.course_id == CourseAssignment.course_id
        ).filter(
            CourseAssignment.professor_id == professor_id
        ).distinct().count()
        
        today_attendance = db.session.query(Attendance).join(
            CourseAssignment,
            Attendance.course_id == CourseAssignment.course_id
        ).filter(
            Attendance.attendance_date == today,
            CourseAssignment.professor_id == professor_id
        ).count()
        
        weekly_sessions = assigned_courses * 2
        
        monthly_absences = db.session.query(Absence).join(
            CourseAssignment,
            Absence.course_id == CourseAssignment.course_id
        ).filter(
            Absence.absence_date >= datetime.now().date().replace(day=1),
            CourseAssignment.professor_id == professor_id
        ).count()
        
        return jsonify({
            'success': True,
            'total_students': total_students,
            'today_attendance': today_attendance,
            'assigned_courses': assigned_courses,
            'weekly_sessions': weekly_sessions,
            'monthly_absences': monthly_absences
        })
        
    except Exception as e:
        print(f"❌ خطأ في جلب الإحصائيات: {e}")
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# APIs إضافية مطلوبة
# =============================================

@app.route('/api/students')
def api_students():
    """جلب قائمة الطلاب"""
    try:
        students = Student.query.all()
        students_data = []
        for student in students:
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'phone': student.phone,
                'department_id': student.department_id
            })
        
        return jsonify({
            'success': True,
            'students': students_data
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        })

@app.route('/api/attendance/live_list')
def api_live_attendance_list():
    """قائمة الحضور المباشرة"""
    try:
        course_id = session.get('current_course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة'})
        
        today = datetime.now().date()
        attendance_records = db.session.query(
            Attendance, Student, Course
        ).join(Student, Attendance.student_id == Student.student_id
        ).join(Course, Attendance.course_id == Course.course_id
        ).filter(
            Attendance.attendance_date == today,
            Attendance.course_id == course_id
        ).order_by(Attendance.attendance_time.desc()).all()
        
        attendance_list = []
        for attendance, student, course in attendance_records:
            student_photo = student.photo if student.photo and os.path.exists(student.photo) else None
            
            attendance_list.append({
                'attendance_id': attendance.attendance_id,
                'student_id': student.student_id,
                'student_name': student.name,
                'student_photo': student_photo,
                'course_name': course.name,
                'attendance_time': attendance.attendance_time.strftime('%H:%M:%S'),
                'status': attendance.status,
                'confidence': '95%'
            })
        
        total_attendance = len(attendance_list)
        course_obj = db.session.get(Course, course_id)
        total_students = Student.query.filter_by(department_id=course_obj.department_id).count() if course_obj else 0
        attendance_percentage = (total_attendance / total_students * 100) if total_students > 0 else 0
        
        return jsonify({
            'success': True,
            'attendance_list': attendance_list,
            'total_count': total_attendance,
            'statistics': {
                'total_attendance': total_attendance,
                'total_students': total_students,
                'attendance_percentage': round(attendance_percentage, 2),
                'last_update': datetime.now().strftime('%H:%M:%S')
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/face/recognize_fast', methods=['POST'])
def api_recognize_face_fast():
    """التعرف السريع على الوجه - للتوافق مع الكود السابق"""
    try:
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'لم يتم إرسال صورة'})
        
        image_file = request.files['image']
        
        temp_path = f"temp_recognition_{int(time.time())}.jpg"
        image_file.save(temp_path)
        
        recognized_student = face_system.recognize_face(temp_path)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
        
        if recognized_student:
            return jsonify({
                'success': True,
                'recognized': True,
                'student': recognized_student,
                'message': f'تم التعرف على {recognized_student["name"]} بثقة {recognized_student["confidence"]}%'
            })
        else:
            return jsonify({
                'success': True,
                'recognized': False,
                'message': 'لم يتم التعرف على أي طالب'
            })
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/refresh')
def refresh_attendance_data():
    """تحديث بيانات الحضور"""
    try:
        course_id = session.get('current_course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة'})
        
        today = datetime.now().date()
        attendance_records = db.session.query(
            Attendance, Student, Course
        ).join(Student, Attendance.student_id == Student.student_id
        ).join(Course, Attendance.course_id == Course.course_id
        ).filter(
            Attendance.attendance_date == today,
            Attendance.course_id == course_id
        ).order_by(Attendance.attendance_time.desc()).all()
        
        attendance_list = []
        for attendance, student, course in attendance_records:
            student_photo = student.photo if student.photo and os.path.exists(student.photo) else None
            
            attendance_list.append({
                'attendance_id': attendance.attendance_id,
                'student_id': student.student_id,
                'student_name': student.name,
                'student_photo': student_photo,
                'course_name': course.name,
                'attendance_time': attendance.attendance_time.strftime('%H:%M:%S'),
                'status': attendance.status,
                'confidence': '95%'
            })
        
        total_attendance = len(attendance_list)
        course = db.session.get(Course, course_id)
        total_students = Student.query.filter_by(department_id=course.department_id).count() if course else 0
        attendance_percentage = (total_attendance / total_students * 100) if total_students > 0 else 0
        
        return jsonify({
            'success': True,
            'attendance_list': attendance_list,
            'total_count': total_attendance,
            'statistics': {
                'total_attendance': total_attendance,
                'total_students': total_students,
                'attendance_percentage': round(attendance_percentage, 2),
                'last_update': datetime.now().strftime('%H:%M:%S')
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/delete_all')
def delete_all_attendance():
    """حذف جميع سجلات الحضور للجلسة الحالية"""
    try:
        course_id = session.get('current_course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة'})
        
        today = datetime.now().date()
        deleted_count = Attendance.query.filter(
            Attendance.attendance_date == today,
            Attendance.course_id == course_id
        ).delete()
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم حذف {deleted_count} سجل حضور',
            'deleted_count': deleted_count
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/delete_attendance/<int:attendance_id>', methods=['DELETE'])
def api_delete_attendance(attendance_id):
    """حذف سجل حضور"""
    try:
        attendance = db.session.get(Attendance, attendance_id)
        if not attendance:
            return jsonify({'success': False, 'error': 'سجل الحضور غير موجود'})
        
        db.session.delete(attendance)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'تم حذف سجل الحضور بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/export_excel')
def export_attendance_excel():
    """تصدير قائمة الحضور إلى Excel"""
    try:
        course_id = request.args.get('course_id', session.get('current_course_id'))
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة أو لم يتم تحديد المادة'})
        
        today = datetime.now().date()
        attendance_records = db.session.query(
            Attendance, Student, Course, Professor
        ).join(Student, Attendance.student_id == Student.student_id
        ).join(Course, Attendance.course_id == Course.course_id
        ).join(Professor, Attendance.professor_id == Professor.professor_id
        ).filter(
            Attendance.attendance_date == today,
            Attendance.course_id == course_id
        ).order_by(Attendance.attendance_time.desc()).all()
        
        data = []
        for attendance, student, course, professor in attendance_records:
            data.append({
                'رقم التسلسل': attendance.attendance_id,
                'اسم الطالب': student.name,
                'الرقم الجامعي': student.student_id,
                'المادة': course.name,
                'تاريخ الحضور': attendance.attendance_date.strftime('%Y-%m-%d'),
                'وقت الحضور': attendance.attendance_time.strftime('%H:%M:%S'),
                'الحالة': attendance.status,
                'الأستاذ': professor.name,
                'طريقة التسجيل': 'التعرف الذكي'
            })
        
        if not data:
            return jsonify({'success': False, 'error': 'لا توجد بيانات للتصدير'})
        
        df = pd.DataFrame(data)
        
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='قائمة الحضور', index=False)
            
            worksheet = writer.sheets['قائمة الحضور']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = (max_length + 2)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        course_name = course.name.replace('/', '-') if course else 'الحضور'
        filename = f"قائمة_الحضور_{today}_{course_name}.xlsx"
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ خطأ في تصدير Excel: {e}")
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# دوال التصحيح والإصلاح
# =============================================

@app.route('/api/debug/students')
def api_debug_students():
    """تصحيح: عرض جميع الطلاب والوجوه المسجلة"""
    try:
        students = Student.query.all()
        students_data = []
        
        for student in students:
            has_face = student.face_embedding is not None and student.photo is not None
            photo_exists = student.photo and os.path.exists(student.photo)
            
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'has_face_embedding': student.face_embedding is not None,
                'has_photo': student.photo is not None,
                'photo_path': student.photo,
                'photo_exists': photo_exists,
                'face_data_size': len(student.face_embedding) if student.face_embedding else 0
            })
        
        return jsonify({
            'success': True,
            'total_students': len(students),
            'students_with_faces': sum(1 for s in students_data if s['has_face_embedding']),
            'students': students_data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/face/reload', methods=['POST'])
def api_reload_faces():
    """إعادة تحميل الوجوه من قاعدة البيانات"""
    try:
        global face_system
        face_system = RealFaceRecognition()
        
        return jsonify({
            'success': True,
            'message': f'تم إعادة تحميل {face_system.get_registered_count()} وجه',
            'loaded_count': face_system.get_registered_count()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/debug')
def debug_page():
    """صفحة تصحيح النظام"""
    return render_template('debug.html')

# =============================================
# Routes أخرى
# =============================================

@app.route('/head/dashboard')
def head_dashboard():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    
    total_students = Student.query.count()
    total_professors = Professor.query.count()
    total_courses = Course.query.count()
    
    today = datetime.now().date()
    today_attendance = Attendance.query.filter(
        Attendance.attendance_date == today
    ).count()
    
    return render_template('head_dashboard.html',
                         total_students=total_students,
                         total_professors=total_professors,
                         total_courses=total_courses,
                         today_attendance=today_attendance)

@app.route('/student/dashboard')
def student_dashboard():
    if 'user_id' not in session or session['user_type'] != 'student':
        flash('يجب تسجيل الدخول كطالب', 'error')
        return redirect(url_for('login'))
    
    try:
        # الحصول على بيانات الطالب المسجل
        user = db.session.get(User, session['user_id'])
        if not user or not user.student_id:
            flash('بيانات الطالب غير موجودة', 'error')
            return redirect(url_for('login'))
        
        student = db.session.get(Student, user.student_id)
        if not student:
            flash('الطالب غير موجود', 'error')
            return redirect(url_for('login'))
        
        # جلب المواد المسجل فيها الطالب
        today = datetime.now().date()
        
        # جلب حضور اليوم
        today_attendance = Attendance.query.filter(
            Attendance.student_id == student.student_id,
            Attendance.attendance_date == today
        ).count()
        
        # جلب الغيابات الشهرية
        start_of_month = today.replace(day=1)
        monthly_absences = Absence.query.filter(
            Absence.student_id == student.student_id,
            Absence.absence_date >= start_of_month
        ).count()
        
        # جلب المواد
        courses = Course.query.filter_by(department_id=student.department_id).all()
        
        # جلب آخر الحضور
        recent_attendance = Attendance.query.filter_by(
            student_id=student.student_id
        ).order_by(Attendance.attendance_date.desc()).limit(5).all()
        
        # تمرير التاريخ الحالي للقالب
        current_date = datetime.now()
        
        return render_template('student_dashboard.html',
                             student=student,
                             today_attendance=today_attendance,
                             monthly_absences=monthly_absences,
                             courses=courses,
                             recent_attendance=recent_attendance,
                             current_date=current_date)
                             
    except Exception as e:
        print(f"❌ خطأ في تحميل لوحة تحكم الطالب: {e}")
        flash('حدث خطأ في تحميل البيانات', 'error')
        return render_template('student_dashboard.html',
                             student=None,
                             today_attendance=0,
                             monthly_absences=0,
                             courses=[],
                             recent_attendance=[],
                             current_date=datetime.now())
    
@app.route('/registration/dashboard')
def registration_dashboard():
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    try:
        total_students = Student.query.count()
        today = datetime.now().date()
        
        # طلاب مسجلين اليوم
        new_students_today = Student.query.filter(
            Student.registration_date >= today
        ).count()
        
        # طلاب بدون وجوه
        students_without_faces = Student.query.filter(
            Student.face_embedding.is_(None)
        ).count()
        
        return render_template('registration_dashboard.html',
                             total_students=total_students,
                             new_students_today=new_students_today,
                             students_without_faces=students_without_faces)
                             
    except Exception as e:
        print(f"❌ خطأ في تحميل لوحة تحكم التسجيل: {e}")
        return render_template('registration_dashboard.html',
                             total_students=0,
                             new_students_today=0,
                             students_without_faces=0)
    
@app.route('/camera_attendance')
def camera_attendance():
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    courses = Course.query.all()
    return render_template('camera_attendance.html', 
                         courses=courses,
                         face_recognition_available=FACE_RECOGNITION_AVAILABLE)
#هذه متكرر ويجب ان تبقى ولاخر تحذف
@app.route('/face_registration')
def face_registration():
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    students = Student.query.all()
    return render_template('face_registration.html', 
                         students=students,
                         face_recognition_available=FACE_RECOGNITION_AVAILABLE)

# =============================================
# APIs التعرف على الوجوه والحضور
# =============================================

@app.route('/api/face/register', methods=['POST'])
def api_register_face():
    """تسجيل وجه طالب جديد باستخدام face_recognition"""
    try:
        student_id = request.form.get('student_id')
        photo_file = request.files.get('photo')
        
        if not student_id or not photo_file:
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        temp_path = f"temp_face_{student_id}_{int(time.time())}.jpg"
        photo_file.save(temp_path)
        
        success, message = face_system.register_face(int(student_id), temp_path)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
        
        if success:
            return jsonify({
                'success': True,
                'message': message
            })
        else:
            return jsonify({
                'success': False,
                'error': message
            })
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/face/recognize', methods=['POST'])
def api_recognize_face():
    """التعرف على وجه من الصورة باستخدام face_recognition"""
    try:
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'لم يتم إرسال صورة'})
        
        image_file = request.files['image']
        
        temp_path = f"temp_recognition_{int(time.time())}.jpg"
        image_file.save(temp_path)
        
        recognized_student = face_system.recognize_face(temp_path)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
        
        if recognized_student:
            return jsonify({
                'success': True,
                'recognized': True,
                'student': recognized_student,
                'message': f'تم التعرف على {recognized_student["name"]} بثقة {recognized_student["confidence"]}%'
            })
        else:
            return jsonify({
                'success': True,
                'recognized': False,
                'message': 'لم يتم التعرف على أي طالب'
            })
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/face/recognize_live', methods=['POST'])
def api_recognize_face_live():
    """التعرف على وجه من إطار كاميرا مباشر"""
    try:
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'لم يتم إرسال صورة'})
        
        image_file = request.files['image']
        
        image_array = np.frombuffer(image_file.read(), np.uint8)
        frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)
        
        if frame is None:
            return jsonify({'success': False, 'error': 'خطأ في معالجة الصورة'})
        
        recognized_student = face_system.recognize_face_from_frame(frame)
        
        if recognized_student:
            return jsonify({
                'success': True,
                'recognized': True,
                'student': recognized_student,
                'message': f'تم التعرف على {recognized_student["name"]} بثقة {recognized_student["confidence"]}%'
            })
        else:
            return jsonify({
                'success': True,
                'recognized': False,
                'message': 'لم يتم التعرف على أي طالب'
            })
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/record_from_face', methods=['POST'])
def api_record_attendance_from_face():
    """تسجيل الحضور تلقائياً بعد التعرف على الوجه"""
    try:
        data = request.get_json()
        student_id = data.get('student_id')
        confidence = data.get('confidence', 0)
        
        course_id = session.get('current_course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة'})
        
        if not student_id:
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        professor_id = get_valid_professor_id()
        if not professor_id:
            return jsonify({'success': False, 'error': 'لا يوجد أساتذة مسجلين في النظام'})
        
        student = db.session.get(Student, student_id)
        course = db.session.get(Course, course_id)
        
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        today = datetime.now().date()
        
        existing_attendance = Attendance.query.filter(
            Attendance.student_id == student_id,
            Attendance.course_id == course_id,
            Attendance.attendance_date == today
        ).first()
        
        if existing_attendance:
            return jsonify({
                'success': False,
                'error': f'تم تسجيل حضور {student.name} مسبقاً اليوم'
            })
        
        current_time = datetime.now().time()
        attendance = Attendance(
            student_id=student_id,
            course_id=course_id,
            professor_id=professor_id,
            attendance_date=today,
            attendance_time=current_time,
            status='حاضر',
            created_date=datetime.now(timezone.utc)
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        print(f"✅ تم تسجيل حضور {student.name} للمادة {course.name} باستخدام التعرف على الوجه")
        
        return jsonify({
            'success': True,
            'message': f'تم تسجيل حضور {student.name} بنجاح',
            'student_name': student.name,
            'course_name': course.name,
            'attendance_time': current_time.strftime('%H:%M:%S'),
            'confidence': confidence
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/camera/start_session', methods=['POST'])
def start_camera_session():
    """بدء جلسة تسجيل الحضور"""
    try:
        data = request.get_json()
        course_id = data.get('course_id')
        
        if not course_id:
            return jsonify({'success': False, 'error': 'يرجى اختيار المادة'})
        
        session['current_course_id'] = course_id
        session['attendance_session_started'] = True
        
        course = db.session.get(Course, course_id)
        course_name = course.name if course else "المادة المختارة"
        
        return jsonify({
            'success': True,
            'message': f'بدأت جلسة تسجيل الحضور للمادة: {course_name}',
            'course_id': course_id
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/system/status')
def api_system_status():
    """حالة النظام"""
    try:
        course_id = session.get('current_course_id')
        today = datetime.now().date()
        
        total_students = Student.query.count()
        registered_faces = face_system.get_registered_count()
        
        today_attendance = 0
        if course_id:
            today_attendance = Attendance.query.filter(
                Attendance.attendance_date == today,
                Attendance.course_id == course_id
            ).count()
        
        return jsonify({
            'success': True,
            'status': {
                'total_students': total_students,
                'registered_faces': registered_faces,
                'today_attendance': today_attendance,
                'recognition_ready': registered_faces > 0,
                'session_active': course_id is not None,
                'face_recognition_available': FACE_RECOGNITION_AVAILABLE
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/record_fast', methods=['POST'])
def api_record_attendance_fast():
    """تسجيل حضور سريع - للتوافق مع الكود السابق"""
    try:
        data = request.get_json()
        student_id = data.get('student_id')
        confidence = data.get('confidence', 0)
        
        course_id = session.get('current_course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'لا توجد جلسة نشطة'})
        
        if not student_id:
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        professor_id = get_valid_professor_id()
        if not professor_id:
            return jsonify({'success': False, 'error': 'لا يوجد أساتذة مسجلين في النظام'})
        
        student = db.session.get(Student, student_id)
        course = db.session.get(Course, course_id)
        
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        today = datetime.now().date()
        
        # التحقق من عدم وجود تسجيل مسبق
        existing_attendance = Attendance.query.filter(
            Attendance.student_id == student_id,
            Attendance.course_id == course_id,
            Attendance.attendance_date == today
        ).first()
        
        if existing_attendance:
            return jsonify({
                'success': False,
                'error': f'تم تسجيل حضور {student.name} مسبقاً اليوم'
            })
        
        current_time = datetime.now().time()
        attendance = Attendance(
            student_id=student_id,
            course_id=course_id,
            professor_id=professor_id,
            attendance_date=today,
            attendance_time=current_time,
            status='حاضر',
            created_date=datetime.now(timezone.utc)
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        print(f"✅ تم تسجيل حضور {student.name} للمادة {course.name}")
        
        return jsonify({
            'success': True,
            'message': f'تم تسجيل حضور {student.name} بنجاح',
            'student_name': student.name,
            'course_name': course.name,
            'attendance_time': current_time.strftime('%H:%M:%S'),
            'confidence': confidence
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/manual_add', methods=['POST'])
def api_manual_attendance_add():
    """إضافة حضور يدوي بواسطة الأستاذ"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح - يجب تسجيل الدخول كأستاذ'})
        
        data = request.get_json()
        student_id = data.get('student_id')
        course_id = data.get('course_id')
        attendance_time = data.get('attendance_time')
        notes = data.get('notes', '')
        
        if not all([student_id, course_id]):
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        # التحقق من وجود الطالب والمادة
        student = db.session.get(Student, student_id)
        course = db.session.get(Course, course_id)
        
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        # الحصول على professor_id من المستخدم المسجل
        user = db.session.get(User, session['user_id'])
        professor_id = user.professor_id if user else None
        
        if not professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        today = datetime.now().date()
        
        # التحقق من عدم وجود تسجيل مسبق
        existing_attendance = Attendance.query.filter(
            Attendance.student_id == student_id,
            Attendance.course_id == course_id,
            Attendance.attendance_date == today
        ).first()
        
        if existing_attendance:
            return jsonify({
                'success': False,
                'error': f'تم تسجيل حضور {student.name} مسبقاً اليوم'
            })
        
        # استخدام الوقت المحدد أو الوقت الحالي
        if attendance_time:
            try:
                attendance_datetime = datetime.strptime(attendance_time, '%Y-%m-%dT%H:%M')
                attendance_date = attendance_datetime.date()
                attendance_time_obj = attendance_datetime.time()
            except ValueError:
                attendance_date = today
                attendance_time_obj = datetime.now().time()
        else:
            attendance_date = today
            attendance_time_obj = datetime.now().time()
        
        # إنشاء سجل الحضور
        attendance = Attendance(
            student_id=student_id,
            course_id=course_id,
            professor_id=professor_id,
            attendance_date=attendance_date,
            attendance_time=attendance_time_obj,
            status='حاضر',
            created_date=datetime.now(timezone.utc)
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        print(f"✅ تم إضافة حضور يدوي للطالب {student.name} للمادة {course.name}")
        
        return jsonify({
            'success': True,
            'message': f'تم تسجيل حضور {student.name} يدوياً بنجاح',
            'student_name': student.name,
            'course_name': course.name,
            'attendance_time': attendance_time_obj.strftime('%H:%M:%S'),
            'method': 'يدوي'
        })
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في الإضافة اليدوية: {e}")
        return jsonify({'success': False, 'error': str(e)})

# إضافة هذه الـ APIs إلى ملف app.py

@app.route('/api/attendance/bulk_session/start', methods=['POST'])
def api_start_bulk_session():
    """بدء جلسة تسجيل الحضور الجماعي"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        data = request.get_json()
        course_id = data.get('course_id')
        method = data.get('method', 'automatic')
        duration = data.get('duration', 15)
        
        if not course_id:
            return jsonify({'success': False, 'error': 'يرجى اختيار المادة'})
        
        course = db.session.get(Course, course_id)
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        # حفظ إعدادات الجلسة
        session['bulk_session'] = {
            'course_id': course_id,
            'method': method,
            'duration': duration,
            'start_time': datetime.now(timezone.utc).isoformat()
        }
        
        return jsonify({
            'success': True,
            'session': session['bulk_session'],
            'course_name': course.name,
            'message': 'بدأت جلسة التسجيل الجماعي'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/class_students')
def api_class_students():
    """جلب قائمة طلاب الصف للمادة المحددة"""
    try:
        course_id = request.args.get('course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'يرجى تحديد المادة'})
        
        course = db.session.get(Course, course_id)
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        # جلب الطلاب الذين ينتمون لنفس قسم المادة
        students = Student.query.filter_by(department_id=course.department_id).all()
        
        today = datetime.now().date()
        students_data = []
        
        for student in students:
            # التحقق من وجود تسجيل حضور اليوم
            attendance = Attendance.query.filter(
                Attendance.student_id == student.student_id,
                Attendance.course_id == course_id,
                Attendance.attendance_date == today
            ).first()
            
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'photo': student.photo,
                'attendance_recorded': attendance is not None,
                'attendance_time': attendance.attendance_time.strftime('%H:%M') if attendance else None
            })
        
        return jsonify({
            'success': True,
            'students': students_data,
            'total_count': len(students_data)
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/bulk_mark_present', methods=['POST'])
def api_bulk_mark_present():
    """تسجيل حضور مجموعة طلاب دفعة واحدة"""
    try:
        if 'user_id' not in session or session['user_type'] != 'professor':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        data = request.get_json()
        student_ids = data.get('student_ids', [])
        course_id = data.get('course_id')
        
        if not student_ids or not course_id:
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        professor_id = get_valid_professor_id()
        if not professor_id:
            return jsonify({'success': False, 'error': 'بيانات الأستاذ غير موجودة'})
        
        today = datetime.now().date()
        current_time = datetime.now().time()
        registered_count = 0
        
        for student_id in student_ids:
            # التحقق من عدم وجود تسجيل مسبق
            existing = Attendance.query.filter(
                Attendance.student_id == student_id,
                Attendance.course_id == course_id,
                Attendance.attendance_date == today
            ).first()
            
            if not existing:
                attendance = Attendance(
                    student_id=student_id,
                    course_id=course_id,
                    professor_id=professor_id,
                    attendance_date=today,
                    attendance_time=current_time,
                    status='حاضر',
                    created_date=datetime.now(timezone.utc)
                )
                db.session.add(attendance)
                registered_count += 1
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'registered_count': registered_count,
            'message': f'تم تسجيل {registered_count} طالب كحاضرين'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/attendance/export_bulk_report')
def api_export_bulk_report():
    """تصدير تقرير الحضور الجماعي"""
    try:
        course_id = request.args.get('course_id')
        if not course_id:
            return jsonify({'success': False, 'error': 'يرجى تحديد المادة'})
        
        course = db.session.get(Course, course_id)
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        today = datetime.now().date()
        
        # جلب جميع طلاب القسم
        students = Student.query.filter_by(department_id=course.department_id).all()
        
        data = []
        for student in students:
            attendance = Attendance.query.filter(
                Attendance.student_id == student.student_id,
                Attendance.course_id == course_id,
                Attendance.attendance_date == today
            ).first()
            
            data.append({
                'الرقم التسلسلي': student.student_id,
                'اسم الطالب': student.name,
                'رقم الهاتف': student.phone or 'غير متوفر',
                'الحالة': 'حاضر' if attendance else 'غائب',
                'وقت التسجيل': attendance.attendance_time.strftime('%H:%M:%S') if attendance else '--:--:--',
                'طريقة التسجيل': attendance.status if attendance else 'لم يسجل'
            })
        
        if not data:
            return jsonify({'success': False, 'error': 'لا توجد بيانات للتصدير'})
        
        df = pd.DataFrame(data)
        
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='تقرير الحضور', index=False)
            
            worksheet = writer.sheets['تقرير الحضور']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = (max_length + 2)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        filename = f"تقرير_الحضور_{today}_{course.name.replace('/', '-')}.xlsx"
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ خطأ في تصدير التقرير: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/bulk_attendance')
def bulk_attendance():
    """صفحة تسجيل الحضور الجماعي"""
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    
    courses = Course.query.all()
    current_date = datetime.now().strftime('%Y-%m-%d')
    
    return render_template('bulk_attendance.html',
                         courses=courses,
                         current_date=current_date,
                         face_recognition_available=FACE_RECOGNITION_AVAILABLE)

@app.route('/completed_courses')
def completed_courses():
    """صفحة المواد المستوفية"""
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    students = Student.query.all()
    courses = Course.query.all()
    levels = Level.query.all()
    
    completed_courses_data = db.session.query(
        CompletedCourses,
        Student,
        Course,
        Level
    ).join(Student, CompletedCourses.student_id == Student.student_id
    ).join(Course, CompletedCourses.course_id == Course.course_id
    ).join(Level, CompletedCourses.level_id == Level.level_id
    ).all()
    
    return render_template('completed_courses.html',
                         students=students,
                         courses=courses,
                         levels=levels,
                         completed_courses=completed_courses_data)

@app.route('/student_promotion')
def student_promotion():
    """صفحة ترفيع الطلاب"""
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    students = Student.query.all()
    levels = Level.query.all()
    
    promotions = StudentPromotions.query.all()
    
    promotions_data = []
    for promotion in promotions:
        student = db.session.get(Student, promotion.student_id)
        current_level = db.session.get(Level, promotion.current_level_id)
        new_level = db.session.get(Level, promotion.new_level_id)
        
        promotions_data.append({
            'promotion': promotion,
            'student': student,
            'current_level': current_level,
            'new_level': new_level
        })
    
    return render_template('student_promotion.html',
                         students=students,
                         levels=levels,
                         promotions=promotions_data)

@app.route('/student_results')
def student_results():
    """صفحة نتائج الطلاب"""
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    students = Student.query.all()
    courses = Course.query.all()
    levels = Level.query.all()
    
    results_data = db.session.query(
        StudentResults,
        Student,
        Course,
        Level
    ).join(Student, StudentResults.student_id == Student.student_id
    ).join(Course, StudentResults.course_id == Course.course_id
    ).join(Level, StudentResults.level_id == Level.level_id
    ).all()
    
    return render_template('student_results.html',
                         students=students,
                         courses=courses,
                         levels=levels,
                         results=results_data)


@app.route('/reports')
def reports():
    return render_template('reports.html')

@app.route('/register_student')
def register_student():
    colleges = College.query.all()
    departments = Department.query.all()
    levels = Level.query.all()
    return render_template('register_student.html', 
                         colleges=colleges, 
                         departments=departments, 
                         levels=levels)

@app.route('/absences')
def absences():
    departments = Department.query.all()
    students = Student.query.all()
    courses = Course.query.all()
    return render_template('absences.html', 
                         departments=departments,
                         students=students,
                         courses=courses)

@app.route('/add_course', methods=['GET', 'POST'])
def add_course():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    
    if request.method == 'POST':
        try:
            name = request.form['name']
            course_type = request.form['type']
            credits = int(request.form['credits'])
            department_id = int(request.form['department_id'])
            
            allowed_types = ['نظري', 'عملي']
            if course_type not in allowed_types:
                flash('نوع المادة غير مسموح. المسموح: نظري، عملي', 'error')
                return redirect('/add_course')
            
            course = Course(
                name=name,
                course_type=course_type,
                credits=credits,
                department_id=department_id
            )
            
            db.session.add(course)
            db.session.commit()
            
            flash('تم إضافة المادة بنجاح', 'success')
            return redirect('/head/dashboard')
            
        except Exception as e:
            db.session.rollback()
            flash(f'حدث خطأ أثناء إضافة المادة: {str(e)}', 'error')
    
    departments = Department.query.all()
    allowed_types = ['نظري', 'عملي']
    
    return render_template('add_course.html', 
                         departments=departments, 
                         allowed_types=allowed_types)

@app.route('/add_professor', methods=['GET', 'POST'])
def add_professor():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    
    if request.method == 'POST':
        try:
            name = request.form['name']
            email = request.form['email']
            code = request.form['code']
            phone = request.form['phone']
            specialization = request.form['specialization']
            qualification = request.form['qualification']
            department_id = request.form['department_id']
            password = request.form['password']

            existing_professor = Professor.query.filter_by(professor_code=code).first()
            if existing_professor:
                flash('رقم الكود مسجل مسبقاً', 'error')
                return redirect('/add_professor')

            existing_email = Professor.query.filter_by(email=email).first()
            if existing_email:
                flash('البريد الإلكتروني مسجل مسبقاً', 'error')
                return redirect('/add_professor')

            professor = Professor(
                name=name,
                email=email,
                professor_code=code,
                phone=phone,
                specialization=specialization,
                qualification=qualification,
                department_id=department_id
            )
            
            db.session.add(professor)
            db.session.commit()

            user = User(
                username=code,
                email=email,
                password=generate_password_hash(password),
                user_type='professor',
                professor_id=professor.professor_id,
                department_id=department_id
            )
            
            db.session.add(user)
            db.session.commit()

            flash('تم إضافة الأستاذ بنجاح', 'success')
            return redirect('/head/dashboard')

        except Exception as e:
            db.session.rollback()
            flash(f'حدث خطأ أثناء إضافة الأستاذ: {str(e)}', 'error')
            return redirect('/add_professor')
    
    departments = Department.query.all()
    return render_template('add_professor.html', departments=departments)

@app.route('/course_assignment')
def course_assignment():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    
    professors = Professor.query.all()
    courses = Course.query.all()
    
    assignments = db.session.query(CourseAssignment).options(
        db.joinedload(CourseAssignment.course),
        db.joinedload(CourseAssignment.professor)
    ).all()
    
    return render_template('course_assignment.html', 
                         professors=professors, 
                         courses=courses,
                         assignments=assignments)

@app.route('/settings')
def settings():
    return render_template('settings.html')

@app.route('/statistics')
def statistics():
    return render_template('statistics.html')

@app.route('/leave_management')
def leave_management():
    return render_template('leave_management.html')

@app.route('/user_management')
def user_management():
    users = User.query.all()
    return render_template('user_management.html', users=users)

@app.route('/student_management')
def student_management():
    """إدارة الطلاب - صفحة جديدة"""
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    students = Student.query.all()
    departments = Department.query.all()
    colleges = College.query.all()
    levels = Level.query.all()
    
    return render_template('student_management.html',
                         students=students,
                         departments=departments,
                         colleges=colleges,
                         levels=levels)

@app.route('/api/student_promotions')
def api_student_promotions():
    """جلب بيانات ترفيع الطلاب"""
    try:
        promotions = StudentPromotions.query.all()
        
        data = []
        for promotion in promotions:
            student = db.session.get(Student, promotion.student_id)
            current_level = db.session.get(Level, promotion.current_level_id)
            new_level = db.session.get(Level, promotion.new_level_id)
            
            data.append({
                'promotion_id': promotion.promotion_id,
                'student_name': student.name if student else 'غير معروف',
                'student_id': student.student_id if student else 0,
                'current_level': current_level.level_name if current_level else 'غير محدد',
                'new_level': new_level.level_name if new_level else 'غير محدد',
                'academic_year': promotion.academic_year,
                'status': promotion.status,
                'notes': promotion.notes or '',
                'promotion_date': promotion.promotion_date.strftime('%Y-%m-%d') if promotion.promotion_date else ''
            })
        
        return jsonify({'success': True, 'data': data})
        
    except Exception as e:
        print(f"❌ خطأ في جلب بيانات الترفيع: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/promote_student', methods=['POST'])
def api_promote_student():
    """ترفيع طالب - الحل النهائي"""
    try:
        data = request.get_json()
        student_id = data.get('student_id')
        current_level_id = data.get('current_level_id')
        new_level_id = data.get('new_level_id')
        academic_year = data.get('academic_year', datetime.now().year)
        
        print(f"🔍 بيانات الاستلام: student_id={student_id}, current_level={current_level_id}, new_level={new_level_id}")
        
        if not all([student_id, current_level_id, new_level_id]):
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        student = db.session.get(Student, student_id)
        current_level = db.session.get(Level, current_level_id)
        new_level = db.session.get(Level, new_level_id)
        
        if not student:
            return jsonify({'success': False, 'error': f'الطالب غير موجود (ID: {student_id})'})
        if not current_level:
            return jsonify({'success': False, 'error': f'المستوى الحالي غير موجود (ID: {current_level_id})'})
        if not new_level:
            return jsonify({'success': False, 'error': f'المستوى الجديد غير موجود (ID: {new_level_id})'})
        
        if int(current_level_id) >= int(new_level_id):
            return jsonify({'success': False, 'error': 'المستوى الجديد يجب أن يكون أعلى من المستوى الحالي'})
        
        try:
            db.session.execute(
                db.text("UPDATE Students SET level_id = :new_level WHERE student_id = :student_id"),
                {"new_level": new_level_id, "student_id": student_id}
            )
            
            try:
                insert_query = """
                INSERT INTO StudentPromotions 
                (student_id, current_level_id, new_level_id, academic_year, promotion_date, status, notes) 
                VALUES (:student_id, :current_level_id, :new_level_id, :academic_year, GETDATE(), :status, :notes)
                """
                
                db.session.execute(
                    db.text(insert_query),
                    {
                        "student_id": student_id,
                        "current_level_id": current_level_id,
                        "new_level_id": new_level_id,
                        "academic_year": academic_year,
                        "status": "موافق عليه",
                        "notes": f"تم الترفيع من {current_level.level_name} إلى {new_level.level_name}"
                    }
                )
                print("✅ تم إضافة سجل الترفيع بنجاح")
            except Exception as insert_error:
                print(f"⚠️  لم يتم إضافة سجل الترفيع: {insert_error}")
            
            db.session.commit()
            
            print(f"✅ تم ترفيع الطالب {student.name} بنجاح")
            
            return jsonify({
                'success': True,
                'message': f'تم ترفيع الطالب {student.name} من {current_level.level_name} إلى {new_level.level_name} بنجاح'
            })
            
        except Exception as sql_error:
            db.session.rollback()
            print(f"❌ خطأ SQL: {sql_error}")
            return jsonify({'success': False, 'error': f'خطأ في قاعدة البيانات: {str(sql_error)}'})
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ عام في ترفيع الطالب: {e}")
        return jsonify({'success': False, 'error': f'خطأ في النظام: {str(e)}'})

@app.route('/api/student_results')
def api_student_results():
    """جلب نتائج الطلاب"""
    try:
        results = db.session.query(
            StudentResults,
            Student,
            Course,
            Level
        ).join(Student, StudentResults.student_id == Student.student_id
        ).join(Course, StudentResults.course_id == Course.course_id
        ).join(Level, StudentResults.level_id == Level.level_id
        ).all()
        
        data = []
        for result, student, course, level in results:
            grade_text = get_grade_text(result.grade)
            status = 'ناجح' if result.passed else 'راسب'
            
            data.append({
                'result_id': result.result_id,
                'student_name': student.name,
                'student_id': student.student_id,
                'course_name': course.name,
                'level_name': level.level_name,
                'semester': result.semester,
                'group_type': result.group_type,
                'grade': result.grade,
                'grade_text': grade_text,
                'status': status,
                'academic_year': result.academic_year
            })
        
        return jsonify({'success': True, 'data': data})
        
    except Exception as e:
        print(f"❌ خطأ في جلب النتائج: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/add_student_result', methods=['POST'])
def api_add_student_result():
    """إضافة نتيجة طالب"""
    try:
        data = request.get_json()
        student_id = data.get('student_id')
        course_id = data.get('course_id')
        level_id = data.get('level_id')
        grade = data.get('grade')
        semester = data.get('semester')
        group_type = data.get('group_type')
        academic_year = data.get('academic_year', datetime.now().year)
        
        if not all([student_id, course_id, level_id, grade, semester]):
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        student = db.session.get(Student, student_id)
        course = db.session.get(Course, course_id)
        level = db.session.get(Level, level_id)
        
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        if not level:
            return jsonify({'success': False, 'error': 'المستوى غير موجود'})
        
        existing = StudentResults.query.filter_by(
            student_id=student_id,
            course_id=course_id,
            semester=semester,
            academic_year=academic_year
        ).first()
        
        if existing:
            return jsonify({'success': False, 'error': 'النتيجة مسجلة مسبقاً لنفس الفصل الدراسي'})
        
        passed = float(grade) >= 60
        
        result = StudentResults(
            student_id=student_id,
            course_id=course_id,
            level_id=level_id,
            academic_year=academic_year,
            semester=semester,
            group_type=group_type,
            grade=float(grade),
            passed=passed
        )
        
        db.session.add(result)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم إضافة نتيجة الطالب {student.name} في مادة {course.name} بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في إضافة النتيجة: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/completed_courses')
def api_completed_courses():
    """جلب بيانات المواد المستوفية"""
    try:
        completed_courses = db.session.query(
            CompletedCourses,
            Student,
            Course,
            Level
        ).join(Student, CompletedCourses.student_id == Student.student_id
        ).join(Course, CompletedCourses.course_id == Course.course_id
        ).join(Level, CompletedCourses.level_id == Level.level_id
        ).all()
        
        data = []
        for completed, student, course, level in completed_courses:
            data.append({
                'completion_id': completed.completion_id,
                'student_name': student.name,
                'student_id': student.student_id,
                'course_name': course.name,
                'level_name': level.level_name,
                'completion_date': completed.completion_date.strftime('%Y-%m-%d') if completed.completion_date else '',
                'attendance_required': 'نعم' if completed.attendance_required else 'لا',
                'status': 'مكتمل'
            })
        
        return jsonify({'success': True, 'data': data})
        
    except Exception as e:
        print(f"❌ خطأ في جلب المواد المستوفية: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/complete_course', methods=['POST'])
def api_complete_course():
    """إكمال مادة للطالب"""
    try:
        data = request.get_json()
        student_id = data.get('student_id')
        course_id = data.get('course_id')
        level_id = data.get('level_id')
        
        if not all([student_id, course_id, level_id]):
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})
        
        student = db.session.get(Student, student_id)
        course = db.session.get(Course, course_id)
        level = db.session.get(Level, level_id)
        
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        if not level:
            return jsonify({'success': False, 'error': 'المستوى غير موجود'})
        
        existing = CompletedCourses.query.filter_by(
            student_id=student_id,
            course_id=course_id,
            level_id=level_id
        ).first()
        
        if existing:
            return jsonify({'success': False, 'error': 'المادة مكتملة مسبقاً للطالب'})
        
        completed_course = CompletedCourses(
            student_id=student_id,
            course_id=course_id,
            level_id=level_id,
            completion_date=datetime.now().date(),
            completed_by=session.get('user_id'),
            attendance_required=True
        )
        
        db.session.add(completed_course)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم إكمال المادة {course.name} للطالب {student.name} بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في إكمال المادة: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/register_student', methods=['POST'])
def api_register_student():
    """تسجيل طالب جديد"""
    try:
        name = request.form['name']
        phone = request.form['phone']
        birth_date = datetime.strptime(request.form['birth_date'], '%Y-%m-%d').date()
        college_id = request.form.get('college_id', 1)
        department_id = request.form.get('department_id', 1)
        level_id = request.form.get('level_id', 1)
        
        student = Student(
            name=name,
            phone=phone,
            birth_date=birth_date,
            college_id=college_id,
            department_id=department_id,
            level_id=level_id
        )
        
        db.session.add(student)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'تم تسجيل الطالب بنجاح!',
            'student_id': student.student_id
        })
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'حدث خطأ أثناء التسجيل: {str(e)}'
        })

@app.route('/api/student/<int:student_id>')
def api_get_student(student_id):
    """الحصول على تفاصيل طالب محدد"""
    try:
        student = db.session.get(Student, student_id)
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        college_name = "غير محدد"
        department_name = "غير محدد" 
        level_name = "غير محدد"
        
        if student.college_id:
            college = db.session.get(College, student.college_id)
            college_name = college.name if college else "غير محدد"
        
        if student.department_id:
            department = db.session.get(Department, student.department_id)
            department_name = department.name if department else "غير محدد"
        
        if student.level_id:
            level = db.session.get(Level, student.level_id)
            level_name = level.level_name if level else "غير محدد"
        
        student_data = {
            'student_id': student.student_id,
            'name': student.name,
            'phone': student.phone or '',
            'birth_date': student.birth_date.strftime('%Y-%m-%d') if student.birth_date else '',
            'college_id': student.college_id,
            'college_name': college_name,
            'department_id': student.department_id,
            'department_name': department_name,
            'level_id': student.level_id,
            'level_name': level_name,
            'registration_date': student.registration_date.strftime('%Y-%m-%d') if student.registration_date else '',
            'has_photo': bool(student.photo and os.path.exists(student.photo))
        }
        
        return jsonify({
            'success': True,
            'student': student_data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/update_student/<int:student_id>', methods=['PUT'])
def api_update_student(student_id):
    """تحديث بيانات الطالب"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'لا توجد بيانات للتحديث'})
        
        student = db.session.get(Student, student_id)
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        update_fields = []
        
        if 'name' in data and data['name']:
            student.name = data['name']
            update_fields.append('الاسم')
        
        if 'phone' in data:
            student.phone = data['phone'] if data['phone'] else None
            update_fields.append('الهاتف')
        
        if 'birth_date' in data and data['birth_date']:
            try:
                student.birth_date = datetime.strptime(data['birth_date'], '%Y-%m-%d').date()
                update_fields.append('تاريخ الميلاد')
            except ValueError:
                return jsonify({'success': False, 'error': 'صيغة تاريخ الميلاد غير صحيحة'})
        
        if 'college_id' in data and data['college_id']:
            student.college_id = int(data['college_id'])
            update_fields.append('الكلية')
        
        if 'department_id' in data and data['department_id']:
            student.department_id = int(data['department_id'])
            update_fields.append('القسم')
        
        if 'level_id' in data and data['level_id']:
            student.level_id = int(data['level_id'])
            update_fields.append('المستوى')
        
        if not update_fields:
            return jsonify({'success': False, 'error': 'لم يتم تحديد أي حقول للتحديث'})
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم تحديث {", ".join(update_fields)} بنجاح',
            'updated_fields': update_fields,
            'student': {
                'student_id': student.student_id,
                'name': student.name,
                'phone': student.phone,
                'birth_date': student.birth_date.strftime('%Y-%m-%d') if student.birth_date else None,
                'college_id': student.college_id,
                'department_id': student.department_id,
                'level_id': student.level_id
            }
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': f'خطأ في التحديث: {str(e)}'})

@app.route('/api/delete_student/<int:student_id>', methods=['DELETE'])
def api_delete_student(student_id):
    """حذف طالب - نسخة محسنة"""
    try:
        student = db.session.get(Student, student_id)
        if not student:
            return jsonify({'success': False, 'error': 'الطالب غير موجود'})
        
        student_name = student.name
        
        attendance_count = Attendance.query.filter_by(student_id=student_id).count()
        absence_count = Absence.query.filter_by(student_id=student_id).count()
        user_count = User.query.filter_by(student_id=student_id).count()
        
        if attendance_count > 0 or absence_count > 0 or user_count > 0:
            return jsonify({
                'success': False, 
                'error': 'لا يمكن حذف الطالب لأنه لديه سجلات مرتبطة',
                'dependencies': {
                    'attendance_records': attendance_count,
                    'absence_records': absence_count,
                    'user_accounts': user_count
                }
            })
        
        if student.photo and os.path.exists(student.photo):
            try:
                os.remove(student.photo)
                print(f"🗑️  تم حذف صورة الطالب: {student.photo}")
            except Exception as e:
                print(f"⚠️  لم يتم حذف الصورة: {e}")
        
        student_key = f"{student_id}_{student.name}"
        if student_key in face_system.known_faces:
            del face_system.known_faces[student_key]
            print(f"🗑️  تم حذف الطالب من نظام التعرف على الوجوه")
        
        db.session.delete(student)
        db.session.commit()
        
        safe_print_arabic(f"✅ تم حذف الطالب: {student_name}")
        
        return jsonify({
            'success': True,
            'message': f'تم حذف الطالب {student_name} بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': f'خطأ في الحذف: {str(e)}'})

@app.route('/api/students/export')
def api_export_students():
    """تصدير قائمة الطلاب إلى Excel"""
    try:
        students = Student.query.all()
        
        data = []
        for student in students:
            department_name = "غير محدد"
            college_name = "غير محدد"
            level_name = "غير محدد"
            
            if student.department_id:
                department = db.session.get(Department, student.department_id)
                department_name = department.name if department else "غير محدد"
                
                if department and department.college_id:
                    college = db.session.get(College, department.college_id)
                    college_name = college.name if college else "غير محدد"
            
            if student.level_id:
                level = db.session.get(Level, student.level_id)
                level_name = level.level_name if level else "غير محدد"
            
            data.append({
                'رقم القيد': student.student_id,
                'اسم الطالب': student.name,
                'الهاتف': student.phone or '-',
                'تاريخ الميلاد': student.birth_date.strftime('%Y-%m-%d') if student.birth_date else '-',
                'الكلية': college_name,
                'القسم': department_name,
                'المستوى': level_name,
                'تاريخ التسجيل': student.registration_date.strftime('%Y-%m-%d') if student.registration_date else '-',
                'لديه صورة': 'نعم' if student.photo else 'لا'
            })
        
        if not data:
            return jsonify({'success': False, 'error': 'لا توجد بيانات للتصدير'})
        
        df = pd.DataFrame(data)
        
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='قائمة الطلاب', index=False)
            
            worksheet = writer.sheets['قائمة الطلاب']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = (max_length + 2)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        filename = f"قائمة_الطلاب_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ خطأ في تصدير الطلاب: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/statistics')
def api_statistics():
    """إحصائيات النظام"""
    try:
        total_students = Student.query.count()
        total_professors = Professor.query.count()
        total_courses = Course.query.count()
        
        today_attendance = Attendance.query.filter(
            Attendance.attendance_date == datetime.now().date()
        ).count()
        
        attendance_rate = (today_attendance / total_students * 100) if total_students > 0 else 0
        
        return jsonify({
            'total_students': total_students,
            'total_professors': total_professors,
            'total_courses': total_courses,
            'today_attendance': today_attendance,
            'attendance_rate': round(attendance_rate, 2)
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/absences/filter', methods=['POST'])
def filter_absences():
    """تصفية الغيابات"""
    try:
        data = request.get_json()
        from_date = data.get('from_date')
        to_date = data.get('to_date')
        department_id = data.get('department_id')
        
        query = db.session.query(
            Absence,
            Student,
            Course,
            Department
        ).join(
            Student, Absence.student_id == Student.student_id
        ).join(
            Course, Absence.course_id == Course.course_id
        ).join(
            Department, Student.department_id == Department.department_id
        )
        
        if from_date:
            from_date_obj = datetime.strptime(from_date, '%Y-%m-%d').date()
            query = query.filter(Absence.absence_date >= from_date_obj)
        
        if to_date:
            to_date_obj = datetime.strptime(to_date, '%Y-%m-%d').date()
            query = query.filter(Absence.absence_date <= to_date_obj)
        
        if department_id and department_id != "":
            query = query.filter(Student.department_id == department_id)
        
        results = query.order_by(Absence.absence_date.desc()).all()
        
        absences_data = []
        for absence, student, course, department in results:
            absences_data.append({
                'absence_id': absence.absence_id,
                'student_name': student.name,
                'student_id': student.student_id,
                'course_name': course.name,
                'absence_date': absence.absence_date.strftime('%Y-%m-%d'),
                'status': 'معذور' if absence.has_excuse else 'غير معذور',
                'excuse_reason': absence.excuse_reason or '-',
                'department': department.name
            })
        
        return jsonify({'success': True, 'data': absences_data, 'total': len(absences_data)})
        
    except Exception as e:
        print(f"Error in filter_absences: {str(e)}")
        return jsonify({'success': False, 'error': str(e), 'data': []})

@app.route('/api/course_assignments')
def api_course_assignments():
    try:
        semester = request.args.get('semester', '1')
        academic_year = request.args.get('academic_year', '2024-2025')

        assignments = CourseAssignment.query.filter_by(
            semester=semester,
            academic_year=academic_year
        ).all()

        assignments_data = []
        for assignment in assignments:
            course = db.session.get(Course, assignment.course_id)
            professor = db.session.get(Professor, assignment.professor_id)
            
            if course and professor:
                assignments_data.append({
                    'assignment_id': assignment.assignment_id,
                    'course_id': course.course_id,
                    'course_name': course.name,
                    'course_type': course.course_type,
                    'professor_id': professor.professor_id,
                    'professor_name': professor.name,
                    'semester': assignment.semester,
                    'academic_year': assignment.academic_year,
                    'assigned_date': assignment.assigned_date.strftime('%Y-%m-%d')
                })

        return jsonify({'success': True, 'assignments': assignments_data})

    except Exception as e:
        print(f"❌ خطأ في جلب توزيعات المواد: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/assign_course', methods=['POST'])
def api_assign_course():
    try:
        data = request.json
        course_id = data.get('course_id')
        professor_id = data.get('professor_id')
        semester = data.get('semester', '1')
        academic_year = data.get('academic_year', '2024-2025')

        if not all([course_id, professor_id]):
            return jsonify({'success': False, 'error': 'بيانات غير مكتملة'})

        course = db.session.get(Course, course_id)
        professor = db.session.get(Professor, professor_id)
        
        if not course:
            return jsonify({'success': False, 'error': 'المادة غير موجودة'})
        
        if not professor:
            return jsonify({'success': False, 'error': 'الأستاذ غير موجود'})

        existing_assignment = CourseAssignment.query.filter_by(
            course_id=course_id,
            semester=semester,
            academic_year=academic_year
        ).first()

        if existing_assignment:
            existing_assignment.professor_id = professor_id
            message = 'تم تحديث تعيين المادة بنجاح'
        else:
            assignment = CourseAssignment(
                course_id=course_id,
                professor_id=professor_id,
                semester=semester,
                academic_year=academic_year
            )
            db.session.add(assignment)
            message = 'تم تعيين المادة بنجاح'

        db.session.commit()

        return jsonify({'success': True, 'message': message})

    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في تعيين المادة: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/users')
def api_get_users():
    """جلب قائمة المستخدمين"""
    try:
        users = User.query.all()
        users_data = []
        for user in users:
            # الحصول على معلومات إضافية بناءً على نوع المستخدم
            user_info = {
                'user_id': user.user_id,
                'username': user.username,
                'email': user.email,
                'user_type': user.user_type,
                'user_type_arabic': get_user_type_arabic(user.user_type),
                'active': user.active,
                'created_at': user.created_at.isoformat() if user.created_at else None,
                'last_login': user.last_login.isoformat() if user.last_login else None
            }
            
            # إضافة معلومات إضافية بناءً على نوع المستخدم
            if user.user_type == 'professor' and user.professor_id:
                professor = db.session.get(Professor, user.professor_id)
                if professor:
                    user_info['professor_name'] = professor.name
                    user_info['professor_code'] = professor.professor_code
            
            elif user.user_type == 'student' and user.student_id:
                student = db.session.get(Student, user.student_id)
                if student:
                    user_info['student_name'] = student.name
                    user_info['student_id'] = student.student_id
            
            elif user.user_type == 'department_head':
                user_info['head_name'] = 'رئيس القسم'
            
            users_data.append(user_info)
        
        return jsonify({'success': True, 'users': users_data})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/users', methods=['POST'])
def api_add_user():
    """إضافة مستخدم جديد"""
    try:
        data = request.get_json()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['username', 'email', 'password', 'user_type']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'success': False, 'error': f'حقل {field} مطلوب'})
        
        # التحقق من البريد الإلكتروني المكرر
        existing_user = User.query.filter_by(email=data['email']).first()
        if existing_user:
            return jsonify({'success': False, 'error': 'البريد الإلكتروني مسجل مسبقاً'})
        
        # التحقق من اسم المستخدم المكرر
        existing_username = User.query.filter_by(username=data['username']).first()
        if existing_username:
            return jsonify({'success': False, 'error': 'اسم المستخدم مسجل مسبقاً'})
        
        user = User(
            username=data['username'],
            email=data['email'],
            password=generate_password_hash(data['password']),
            user_type=data['user_type'],
            department_id=data.get('department_id'),
            professor_id=data.get('professor_id'),
            student_id=data.get('student_id'),
            active=data.get('active', True)
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'تم إضافة المستخدم بنجاح',
            'user_id': user.user_id
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# Routes إضافية للصفحات المفقودة
# =============================================

@app.route('/head/student_management')
def head_student_management():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('student_management.html')

@app.route('/head/reports')
def head_reports():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('reports.html')

@app.route('/head/statistics')
def head_statistics():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('statistics.html')

@app.route('/head/absences')
def head_absences():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('absences.html')

@app.route('/head/student_results')
def head_student_results():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('student_results.html')

@app.route('/head/completed_courses')
def head_completed_courses():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('completed_courses.html')

@app.route('/head/student_promotion')
def head_student_promotion():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('student_promotion.html')

@app.route('/head/leave_management')
def head_leave_management():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('leave_management.html')

@app.route('/head/user_management')
def head_user_management():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('user_management.html')

@app.route('/head/add_professor')
def head_add_professor():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('add_professor.html')

@app.route('/head/add_course')
def head_add_course():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('add_course.html')

@app.route('/head/course_assignment')
def head_course_assignment():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('course_assignment.html')

@app.route('/head/settings')
def head_settings():
    if 'user_id' not in session or session['user_type'] != 'department_head':
        flash('يجب تسجيل الدخول كرئيس قسم', 'error')
        return redirect(url_for('login'))
    return render_template('settings.html')

# Routes للأساتذة
@app.route('/professor/leave_management')
def professor_leave_management():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('leave_management.html')

@app.route('/professor/student_results')
def professor_student_results():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('student_results.html')

@app.route('/professor/absences')
def professor_absences():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('absences.html')

@app.route('/professor/reports')
def professor_reports():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('reports.html')

@app.route('/api/head/pending_leaves')
def api_head_pending_leaves():
    """طلبات الإجازة المعلقة للرئيس"""
    try:
        if 'user_id' not in session or session['user_type'] != 'department_head':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        pending_leaves = StudentLeave.query.filter_by(status='معلق').count()
        
        return jsonify({
            'success': True,
            'pending_leaves': pending_leaves
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/head/students_by_level')
def api_head_students_by_level():
    """توزيع الطلاب حسب المستوى"""
    try:
        if 'user_id' not in session or session['user_type'] != 'department_head':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        levels_data = db.session.query(
            Level.level_name,
            db.func.count(Student.student_id)
        ).join(Student, Level.level_id == Student.level_id
        ).group_by(Level.level_name).all()
        
        data = [{'level': level, 'count': count} for level, count in levels_data]
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/head/recent_activities')
def api_head_recent_activities():
    """الأنشطة الحديثة"""
    try:
        if 'user_id' not in session or session['user_type'] != 'department_head':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        # بيانات افتراضية
        activities = [
            {'action': 'تسجيل حضور', 'details': '25 طالب', 'time': 'منذ 5 دقائق'},
            {'action': 'تسجيل غياب', 'details': '3 طلاب', 'time': 'منذ ساعة'},
            {'action': 'إضافة طالب', 'details': 'طالب جديد', 'time': 'منذ يوم'}
        ]
        
        return jsonify({
            'success': True,
            'activities': activities
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/head/weekly_attendance')
def api_head_weekly_attendance():
    """الحضور الأسبوعي"""
    try:
        if 'user_id' not in session or session['user_type'] != 'department_head':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        # بيانات افتراضية
        weekly_data = [
            {'day': 'الإثنين', 'attendance': 85},
            {'day': 'الثلاثاء', 'attendance': 78},
            {'day': 'الأربعاء', 'attendance': 92},
            {'day': 'الخميس', 'attendance': 88},
            {'day': 'الجمعة', 'attendance': 82}
        ]
        
        return jsonify({
            'success': True,
            'weekly_data': weekly_data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

def get_user_type_arabic(user_type):
    """تحويل نوع المستخدم إلى عربي"""
    type_map = {
        'department_head': 'رئيس قسم',
        'professor': 'أستاذ', 
        'student': 'طالب',
        'registration': 'موظف تسجيل'
    }
    return type_map.get(user_type, user_type)

# =============================================
# APIs إضافية للوظائف المفقودة
# =============================================

@app.route('/api/students/with_faces')
def api_students_with_faces():
    """جلب الطلاب الذين لديهم وجوه مسجلة"""
    try:
        students = Student.query.filter(Student.face_embedding.isnot(None)).all()
        students_data = []
        for student in students:
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'has_face': True,
                'photo': student.photo
            })
        
        return jsonify({
            'success': True,
            'students': students_data,
            'count': len(students_data)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        })

@app.route('/api/absences/export-excel', methods=['POST'])
def api_export_absences_excel():
    """تصدير الغيابات إلى Excel"""
    try:
        data = request.get_json()
        from_date = data.get('from_date')
        to_date = data.get('to_date')
        department_id = data.get('department_id')
        
        # بناء الاستعلام
        query = db.session.query(
            Absence, Student, Course, Department
        ).join(Student, Absence.student_id == Student.student_id
        ).join(Course, Absence.course_id == Course.course_id
        ).join(Department, Student.department_id == Department.department_id)
        
        if from_date:
            from_date_obj = datetime.strptime(from_date, '%Y-%m-%d').date()
            query = query.filter(Absence.absence_date >= from_date_obj)
        
        if to_date:
            to_date_obj = datetime.strptime(to_date, '%Y-%m-%d').date()
            query = query.filter(Absence.absence_date <= to_date_obj)
        
        if department_id and department_id != "":
            query = query.filter(Student.department_id == department_id)
        
        results = query.order_by(Absence.absence_date.desc()).all()
        
        # تحضير البيانات
        data_list = []
        for absence, student, course, department in results:
            data_list.append({
                'رقم التسلسل': absence.absence_id,
                'اسم الطالب': student.name,
                'الرقم الجامعي': student.student_id,
                'المادة': course.name,
                'تاريخ الغياب': absence.absence_date.strftime('%Y-%m-%d'),
                'الحالة': 'معذور' if absence.has_excuse else 'غير معذور',
                'سبب العذر': absence.excuse_reason or '-',
                'القسم': department.name,
                'تاريخ التسجيل': absence.created_date.strftime('%Y-%m-%d %H:%M') if absence.created_date else '-'
            })
        
        if not data_list:
            return jsonify({'success': False, 'error': 'لا توجد بيانات للتصدير'})
        
        # إنشاء ملف Excel
        df = pd.DataFrame(data_list)
        
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='قائمة الغيابات', index=False)
            
            worksheet = writer.sheets['قائمة الغيابات']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = (max_length + 2)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        filename = f"قائمة_الغيابات_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        print(f"❌ خطأ في تصدير الغيابات: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/leaves')
def api_get_leaves():
    """جلب طلبات الإجازة"""
    try:
        from_date = request.args.get('from_date')
        to_date = request.args.get('to_date')
        status = request.args.get('status')
        
        query = StudentLeave.query
        
        if from_date:
            from_date_obj = datetime.strptime(from_date, '%Y-%m-%d').date()
            query = query.filter(StudentLeave.leave_date >= from_date_obj)
        
        if to_date:
            to_date_obj = datetime.strptime(to_date, '%Y-%m-%d').date()
            query = query.filter(StudentLeave.leave_date <= to_date_obj)
        
        if status:
            query = query.filter(StudentLeave.status == status)
        
        leaves = query.order_by(StudentLeave.leave_date.desc()).all()
        
        leaves_data = []
        for leave in leaves:
            student = db.session.get(Student, leave.student_id)
            course = db.session.get(Course, leave.course_id)
            
            leaves_data.append({
                'leave_id': leave.leave_id,
                'student_name': student.name if student else 'غير معروف',
                'student_id': student.student_id if student else 0,
                'course_name': course.name if course else 'غير معروف',
                'leave_date': leave.leave_date.strftime('%Y-%m-%d'),
                'reason': leave.reason,
                'status': leave.status,
                'created_date': leave.created_date.strftime('%Y-%m-%d') if leave.created_date else ''
            })
        
        return jsonify({'success': True, 'leaves': leaves_data})
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/leaves/statistics')
def api_leaves_statistics():
    """إحصائيات طلبات الإجازة"""
    try:
        total_leaves = StudentLeave.query.count()
        pending_leaves = StudentLeave.query.filter_by(status='معلق').count()
        approved_leaves = StudentLeave.query.filter_by(status='موافق').count()
        rejected_leaves = StudentLeave.query.filter_by(status='مرفوض').count()
        
        return jsonify({
            'success': True,
            'statistics': {
                'total': total_leaves,
                'pending': pending_leaves,
                'approved': approved_leaves,
                'rejected': rejected_leaves
            }
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/leaves/<int:leave_id>', methods=['PUT'])
def api_update_leave_status(leave_id):
    """تحديث حالة طلب الإجازة"""
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        data = request.get_json()
        status = data.get('status')
        notes = data.get('notes', '')
        
        if status not in ['موافق', 'مرفوض', 'معلق']:
            return jsonify({'success': False, 'error': 'حالة غير صالحة'})
        
        leave = db.session.get(StudentLeave, leave_id)
        if not leave:
            return jsonify({'success': False, 'error': 'طلب الإجازة غير موجود'})
        
        leave.status = status
        leave.approved_by = session['user_id']
        leave.approved_date = datetime.now(timezone.utc)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم {status} طلب الإجازة بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/user/<int:user_id>')
def api_get_user(user_id):
    """جلب بيانات مستخدم محدد"""
    try:
        user = db.session.get(User, user_id)
        if not user:
            return jsonify({'success': False, 'error': 'المستخدم غير موجود'})
        
        user_data = {
            'user_id': user.user_id,
            'username': user.username,
            'email': user.email,
            'user_type': user.user_type,
            'user_type_arabic': get_user_type_arabic(user.user_type),
            'active': user.active,
            'created_at': user.created_at.isoformat() if user.created_at else None,
            'last_login': user.last_login.isoformat() if user.last_login else None
        }
        
        # إضافة معلومات إضافية بناءً على نوع المستخدم
        if user.user_type == 'professor' and user.professor_id:
            professor = db.session.get(Professor, user.professor_id)
            if professor:
                user_data['professor_name'] = professor.name
                user_data['professor_code'] = professor.professor_code
        
        elif user.user_type == 'student' and user.student_id:
            student = db.session.get(Student, user.student_id)
            if student:
                user_data['student_name'] = student.name
                user_data['student_id'] = student.student_id
        
        return jsonify({'success': True, 'user': user_data})
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/user/<int:user_id>', methods=['PUT'])
def api_update_user(user_id):
    """تحديث بيانات المستخدم"""
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        data = request.get_json()
        user = db.session.get(User, user_id)
        
        if not user:
            return jsonify({'success': False, 'error': 'المستخدم غير موجود'})
        
        if 'username' in data:
            user.username = data['username']
        
        if 'email' in data:
            # التحقق من البريد الإلكتروني المكرر
            existing_user = User.query.filter_by(email=data['email']).first()
            if existing_user and existing_user.user_id != user_id:
                return jsonify({'success': False, 'error': 'البريد الإلكتروني مسجل مسبقاً'})
            user.email = data['email']
        
        if 'password' in data and data['password']:
            user.password = generate_password_hash(data['password'])
        
        if 'active' in data:
            user.active = data['active']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'تم تحديث بيانات المستخدم بنجاح'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# Routes إضافية للصفحات
# =============================================

@app.route('/professor/statistics')
def professor_statistics():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('statistics.html')

@app.route('/professor/settings')
def professor_settings():
    if 'user_id' not in session or session['user_type'] != 'professor':
        flash('يجب تسجيل الدخول كأستاذ', 'error')
        return redirect(url_for('login'))
    return render_template('settings.html')

# =============================================
# دوال مساعدة إضافية
# =============================================

def get_grade_text(grade):
    """تحويل الدرجة إلى نص"""
    if grade >= 90:
        return 'ممتاز'
    elif grade >= 80:
        return 'جيد جداً'
    elif grade >= 70:
        return 'جيد'
    elif grade >= 60:
        return 'مقبول'
    else:
        return 'راسب'

# =============================================
# Routes إضافية لموظف التسجيل
# =============================================

@app.route('/registration/add_head')
def registration_add_head():
    """صفحة إضافة رئيس قسم"""
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    departments = Department.query.all()
    colleges = College.query.all()
    return render_template('add_head.html', 
                         departments=departments,
                         colleges=colleges)

@app.route('/registration/add_professor', methods=['GET', 'POST'])
def registration_add_professor():
    """إضافة أستاذ بواسطة موظف التسجيل"""
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    if request.method == 'POST':
        try:
            name = request.form['name']
            email = request.form['email']
            code = request.form['code']
            phone = request.form['phone']
            specialization = request.form['specialization']
            qualification = request.form['qualification']
            department_id = request.form['department_id']
            password = request.form['password']

            # التحقق من عدم تكرار الكود
            existing_professor = Professor.query.filter_by(professor_code=code).first()
            if existing_professor:
                flash('رقم الكود مسجل مسبقاً', 'error')
                return redirect('/registration/add_professor')

            # التحقق من عدم تكرار البريد
            existing_email = Professor.query.filter_by(email=email).first()
            if existing_email:
                flash('البريد الإلكتروني مسجل مسبقاً', 'error')
                return redirect('/registration/add_professor')

            # إضافة الأستاذ
            professor = Professor(
                name=name,
                email=email,
                professor_code=code,
                phone=phone,
                specialization=specialization,
                qualification=qualification,
                department_id=department_id
            )
            
            db.session.add(professor)
            db.session.commit()

            # إضافة المستخدم
            user = User(
                username=code,
                email=email,
                password=generate_password_hash(password),
                user_type='professor',
                professor_id=professor.professor_id,
                department_id=department_id
            )
            
            db.session.add(user)
            db.session.commit()

            flash('تم إضافة الأستاذ بنجاح', 'success')
            return redirect('/registration/dashboard')

        except Exception as e:
            db.session.rollback()
            flash(f'حدث خطأ أثناء إضافة الأستاذ: {str(e)}', 'error')
    
    departments = Department.query.all()
    return render_template('add_professor.html', departments=departments)

@app.route('/registration/user_management')
def registration_user_management():
    """إدارة المستخدمين - نسخة موظف التسجيل"""
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    # جلب جميع المستخدمين
    users = User.query.all()
    
    # تحضير بيانات المستخدمين
    users_data = []
    for user in users:
        user_info = {
            'user_id': user.user_id,
            'username': user.username,
            'email': user.email,
            'user_type': user.user_type,
            'user_type_arabic': get_user_type_arabic(user.user_type),
            'active': user.active,
            'created_at': user.created_at.isoformat() if user.created_at else None,
            'last_login': user.last_login.isoformat() if user.last_login else None
        }
        
        # إضافة معلومات إضافية بناءً على نوع المستخدم
        if user.user_type == 'professor' and user.professor_id:
            professor = db.session.get(Professor, user.professor_id)
            if professor:
                user_info['real_name'] = professor.name
                user_info['code'] = professor.professor_code
        elif user.user_type == 'student' and user.student_id:
            student = db.session.get(Student, user.student_id)
            if student:
                user_info['real_name'] = student.name
                user_info['code'] = student.student_id
        elif user.user_type == 'department_head':
            user_info['real_name'] = 'رئيس القسم'
        
        users_data.append(user_info)
    
    return render_template('user_management.html', users=users_data)

# =============================================
# APIs إضافية لموظف التسجيل
# =============================================

@app.route('/api/registration/dashboard_stats')
def api_registration_dashboard_stats():
    """إحصائيات لوحة تحكم موظف التسجيل"""
    try:
        if 'user_id' not in session or session['user_type'] != 'registration':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        total_students = Student.query.count()
        today = datetime.now().date()
        new_students_today = Student.query.filter(
            Student.registration_date >= today
        ).count()
        
        students_without_faces = Student.query.filter(
            Student.face_embedding.is_(None)
        ).count()
        
        return jsonify({
            'success': True,
            'stats': {
                'total_students': total_students,
                'new_students_today': new_students_today,
                'students_without_faces': students_without_faces,
                'students_with_faces': total_students - students_without_faces
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/registration/recent_registrations')
def api_registration_recent_registrations():
    """الطلاب المسجلين حديثاً"""
    try:
        if 'user_id' not in session or session['user_type'] != 'registration':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        recent_students = Student.query.order_by(
            Student.registration_date.desc()
        ).limit(10).all()
        
        students_data = []
        for student in recent_students:
            department_name = "غير محدد"
            if student.department_id:
                department = db.session.get(Department, student.department_id)
                department_name = department.name if department else "غير محدد"
            
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'registration_date': student.registration_date.strftime('%Y-%m-%d %H:%M') if student.registration_date else '',
                'department': department_name,
                'has_face': student.face_embedding is not None
            })
        
        return jsonify({
            'success': True,
            'recent_registrations': students_data
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/registration/students_without_faces')
def api_registration_students_without_faces():
    """الطلاب بدون وجوه مسجلة"""
    try:
        if 'user_id' not in session or session['user_type'] != 'registration':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        students = Student.query.filter(
            Student.face_embedding.is_(None)
        ).limit(20).all()
        
        students_data = []
        for student in students:
            department_name = "غير محدد"
            if student.department_id:
                department = db.session.get(Department, student.department_id)
                department_name = department.name if department else "غير محدد"
            
            students_data.append({
                'student_id': student.student_id,
                'name': student.name,
                'department': department_name,
                'registration_date': student.registration_date.strftime('%Y-%m-%d') if student.registration_date else ''
            })
        
        return jsonify({
            'success': True,
            'students_without_faces': students_data
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# تعديل القالب base.html
# =============================================

@app.route('/registration/add_head.html')
def registration_add_head_page():
    """صفحة إضافة رئيس قسم"""
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    departments = Department.query.all()
    return render_template('add_head.html', departments=departments)

@app.route('/registration/add_professor.html')
def registration_add_professor_page():
    """صفحة إضافة أستاذ"""
    if 'user_id' not in session or session['user_type'] != 'registration':
        flash('يجب تسجيل الدخول كموظف تسجيل', 'error')
        return redirect(url_for('login'))
    
    departments = Department.query.all()
    return render_template('add_professor.html', departments=departments)

@app.route('/very_simple_system')
def very_simple_system():
    """النظام الأبسط للغاية"""
    return render_template('very_simple_system.html')

# =============================================
# APIs إدارة الكليات والأقسام والمراحل
# =============================================

@app.route('/college_management')
def college_management():
    """صفحة إدارة الكليات والأقسام والمراحل"""
    if 'user_id' not in session:
        flash('يجب تسجيل الدخول أولاً', 'error')
        return redirect(url_for('login'))
    
    return render_template('college_management.html')

@app.route('/api/colleges', methods=['GET', 'POST'])
def api_colleges():
    """الحصول على قائمة الكليات أو إضافة كلية جديدة"""
    try:
        if request.method == 'GET':
            colleges = College.query.all()
            colleges_data = []
            for college in colleges:
                # حساب عدد الأقسام
                department_count = Department.query.filter_by(college_id=college.college_id).count()
                
                # حساب عدد الطلاب
                student_count = Student.query.filter_by(college_id=college.college_id).count()
                
                colleges_data.append({
                    'college_id': college.college_id,
                    'name': college.name,
                    'department_count': department_count,
                    'student_count': student_count,
                    'created_date': college.created_date.strftime('%Y-%m-%d') if college.created_date else None
                })
            
            return jsonify({'success': True, 'colleges': colleges_data})
        
        elif request.method == 'POST':
            if 'user_id' not in session:
                return jsonify({'success': False, 'error': 'غير مصرح'})
            
            data = request.get_json()
            name = data.get('name')
            
            if not name:
                return jsonify({'success': False, 'error': 'اسم الكلية مطلوب'})
            
            # التحقق من عدم التكرار
            existing_college = College.query.filter_by(name=name).first()
            if existing_college:
                return jsonify({'success': False, 'error': 'الكلية موجودة مسبقاً'})
            
            college = College(name=name)
            db.session.add(college)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم إضافة الكلية "{name}" بنجاح',
                'college_id': college.college_id
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})


@app.route('/api/departments', methods=['GET', 'POST'])
def api_departments():
    """الحصول على قائمة الأقسام أو إضافة قسم جديد"""
    try:
        if request.method == 'GET':
            departments = Department.query.all()
            departments_data = []
            
            for dept in departments:
                college_name = "غير محدد"
                if dept.college_id:
                    college = db.session.get(College, dept.college_id)
                    college_name = college.name if college else "غير محدد"
                
                # حساب الإحصائيات
                professor_count = Professor.query.filter_by(department_id=dept.department_id).count()
                student_count = Student.query.filter_by(department_id=dept.department_id).count()
                course_count = Course.query.filter_by(department_id=dept.department_id).count()
                
                departments_data.append({
                    'department_id': dept.department_id,
                    'name': dept.name,
                    'college_id': dept.college_id,
                    'college_name': college_name,
                    'professor_count': professor_count,
                    'student_count': student_count,
                    'course_count': course_count,
                    'created_date': dept.created_date.strftime('%Y-%m-%d') if dept.created_date else None
                })
            
            return jsonify({'success': True, 'departments': departments_data})
        
        elif request.method == 'POST':
            if 'user_id' not in session:
                return jsonify({'success': False, 'error': 'غير مصرح'})
            
            data = request.get_json()
            name = data.get('name')
            college_id = data.get('college_id')
            
            if not name or not college_id:
                return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
            
            # التحقق من وجود الكلية
            college = db.session.get(College, college_id)
            if not college:
                return jsonify({'success': False, 'error': 'الكلية غير موجودة'})
            
            # التحقق من عدم التكرار
            existing_dept = Department.query.filter_by(name=name, college_id=college_id).first()
            if existing_dept:
                return jsonify({'success': False, 'error': 'القسم موجود مسبقاً في هذه الكلية'})
            
            department = Department(name=name, college_id=college_id)
            db.session.add(department)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم إضافة القسم "{name}" بنجاح',
                'department_id': department.department_id
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})


@app.route('/api/levels', methods=['GET', 'POST'])
def api_levels():
    """الحصول على قائمة المراحل أو إضافة مرحلة جديدة"""
    try:
        if request.method == 'GET':
            levels = Level.query.order_by(Level.level_number).all()
            levels_data = []
            
            for level in levels:
                # حساب عدد الطلاب في هذه المرحلة
                student_count = Student.query.filter_by(level_id=level.level_id).count()
                
                levels_data.append({
                    'level_id': level.level_id,
                    'level_name': level.level_name,
                    'level_number': level.level_number,
                    'student_count': student_count
                })
            
            return jsonify({'success': True, 'levels': levels_data})
        
        elif request.method == 'POST':
            if 'user_id' not in session:
                return jsonify({'success': False, 'error': 'غير مصرح'})
            
            data = request.get_json()
            level_name = data.get('level_name')
            level_number = data.get('level_number')
            
            if not level_name or not level_number:
                return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
            
            # التحقق من عدم تكرار رقم المرحلة
            existing_level = Level.query.filter_by(level_number=level_number).first()
            if existing_level:
                return jsonify({'success': False, 'error': f'رقم المرحلة {level_number} مستخدم مسبقاً'})
            
            level = Level(level_name=level_name, level_number=level_number)
            db.session.add(level)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم إضافة المرحلة "{level_name}" بنجاح',
                'level_id': level.level_id
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})


@app.route('/college_management_full')
def college_management_full():
    """صفحة إدارة الكليات والأقسام والمراحل - النسخة الكاملة"""
    return render_template('college_management_full.html')

@app.route('/api/colleges/simple', methods=['GET', 'POST'])
def api_college_management():
    """إدارة الكليات - نسخة مبسطة"""
    try:
        if request.method == 'GET':
            colleges = College.query.all()
            colleges_data = []
            for college in colleges:
                colleges_data.append({
                    'college_id': college.college_id,
                    'name': college.name,
                    'created_date': college.created_date.strftime('%Y-%m-%d') if college.created_date else None
                })
            
            return jsonify({'success': True, 'colleges': colleges_data})
        
        elif request.method == 'POST':
            data = request.get_json()
            name = data.get('name')
            
            if not name:
                return jsonify({'success': False, 'error': 'اسم الكلية مطلوب'})
            
            existing_college = College.query.filter_by(name=name).first()
            if existing_college:
                return jsonify({'success': False, 'error': 'الكلية موجودة مسبقاً'})
            
            college = College(name=name)
            db.session.add(college)
            db.session.flush()  # للحصول على ID قبل الـ commit
            
            # الحصول على بيانات الكلية المضافة
            college_data = {
                'college_id': college.college_id,
                'name': college.name
            }
            
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم إضافة الكلية "{name}" بنجاح',
                'college': college_data
            })
            
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في إضافة الكلية: {e}")
        return jsonify({'success': False, 'error': str(e)})

# =============================================
# APIs لإدارة الكليات والأقسام والمراحل
# =============================================

@app.route('/api/colleges/simple', methods=['GET', 'POST'])
def api_colleges_simple():
    """إدارة الكليات - نسخة مبسطة"""
    try:
        if request.method == 'GET':
            colleges = College.query.all()
            colleges_data = []
            for college in colleges:
                colleges_data.append({
                    'college_id': college.college_id,
                    'name': college.name,
                    'created_date': college.created_date.strftime('%Y-%m-%d') if college.created_date else None
                })
            
            return jsonify({'success': True, 'colleges': colleges_data})
        
        elif request.method == 'POST':
            data = request.get_json()
            name = data.get('name')
            
            if not name:
                return jsonify({'success': False, 'error': 'اسم الكلية مطلوب'})
            
            existing_college = College.query.filter_by(name=name).first()
            if existing_college:
                return jsonify({'success': False, 'error': 'الكلية موجودة مسبقاً'})
            
            college = College(name=name)
            db.session.add(college)
            db.session.flush()
            
            college_data = {
                'college_id': college.college_id,
                'name': college.name
            }
            
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم إضافة الكلية "{name}" بنجاح',
                'college': college_data
            })
            
    except Exception as e:
        db.session.rollback()
        print(f"❌ خطأ في إدارة الكليات: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/departments/by_college/<int:college_id>')
def api_departments_by_college(college_id):
    """جلب أقسام كلية معينة"""
    try:
        departments = Department.query.filter_by(college_id=college_id).all()
        departments_data = []
        
        for dept in departments:
            departments_data.append({
                'department_id': dept.department_id,
                'name': dept.name
            })
        
        return jsonify({
            'success': True,
            'departments': departments_data
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/college_management/all_data')
def api_college_management_all_data():
    """جلب جميع بيانات الكليات والأقسام والمراحل معاً"""
    try:
        # جلب الكليات
        colleges = College.query.all()
        colleges_data = []
        for college in colleges:
            colleges_data.append({
                'college_id': college.college_id,
                'name': college.name,
                'created_date': college.created_date.strftime('%Y-%m-%d') if college.created_date else None
            })
        
        # جلب الأقسام
        departments = Department.query.all()
        departments_data = []
        for dept in departments:
            college_name = "غير محدد"
            if dept.college_id:
                college = db.session.get(College, dept.college_id)
                college_name = college.name if college else "غير محدد"
            
            departments_data.append({
                'department_id': dept.department_id,
                'name': dept.name,
                'college_id': dept.college_id,
                'college_name': college_name,
                'created_date': dept.created_date.strftime('%Y-%m-%d') if dept.created_date else None
            })
        
        # جلب المراحل
        levels = Level.query.all()
        levels_data = []
        for level in levels:
            levels_data.append({
                'level_id': level.level_id,
                'level_name': level.level_name,
                'level_number': level.level_number
            })
        
        return jsonify({
            'success': True,
            'colleges': colleges_data,
            'departments': departments_data,
            'levels': levels_data
        })
        
    except Exception as e:
        print(f"❌ خطأ في جلب جميع البيانات: {e}")
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/colleges/<int:college_id>', methods=['GET', 'PUT', 'DELETE'])
def api_college_detail(college_id):
    """التعامل مع كلية محددة"""
    try:
        college = db.session.get(College, college_id)
        if not college:
            return jsonify({'success': False, 'error': 'الكلية غير موجودة'})
        
        if request.method == 'GET':
            return jsonify({
                'success': True,
                'college': {
                    'college_id': college.college_id,
                    'name': college.name,
                    'created_date': college.created_date.strftime('%Y-%m-%d') if college.created_date else None
                }
            })
        
        elif request.method == 'PUT':
            data = request.get_json()
            name = data.get('name')
            
            if not name:
                return jsonify({'success': False, 'error': 'اسم الكلية مطلوب'})
            
            college.name = name
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم تحديث الكلية بنجاح'
            })
        
        elif request.method == 'DELETE':
            # التحقق من وجود أقسام مرتبطة
            departments_count = Department.query.filter_by(college_id=college_id).count()
            if departments_count > 0:
                return jsonify({
                    'success': False,
                    'error': f'لا يمكن حذف الكلية لأنها تحتوي على {departments_count} قسم'
                })
            
            db.session.delete(college)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم حذف الكلية "{college.name}" بنجاح'
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/departments/<int:department_id>', methods=['GET', 'PUT', 'DELETE'])
def api_department_detail(department_id):
    """التعامل مع قسم محدد"""
    try:
        department = db.session.get(Department, department_id)
        if not department:
            return jsonify({'success': False, 'error': 'القسم غير موجود'})
        
        if request.method == 'GET':
            college_name = "غير محدد"
            if department.college_id:
                college = db.session.get(College, department.college_id)
                college_name = college.name if college else "غير محدد"
            
            return jsonify({
                'success': True,
                'department': {
                    'department_id': department.department_id,
                    'name': department.name,
                    'college_id': department.college_id,
                    'college_name': college_name,
                    'created_date': department.created_date.strftime('%Y-%m-%d') if department.created_date else None
                }
            })
        
        elif request.method == 'PUT':
            data = request.get_json()
            name = data.get('name')
            college_id = data.get('college_id')
            
            if not name or not college_id:
                return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
            
            # التحقق من وجود الكلية
            college = db.session.get(College, college_id)
            if not college:
                return jsonify({'success': False, 'error': 'الكلية غير موجودة'})
            
            department.name = name
            department.college_id = college_id
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': 'تم تحديث القسم بنجاح'
            })
        
        elif request.method == 'DELETE':
            # التحقق من وجود بيانات مرتبطة
            professor_count = Professor.query.filter_by(department_id=department_id).count()
            student_count = Student.query.filter_by(department_id=department_id).count()
            course_count = Course.query.filter_by(department_id=department_id).count()
            
            if professor_count > 0 or student_count > 0 or course_count > 0:
                return jsonify({
                    'success': False,
                    'error': f'لا يمكن حذف القسم لأنه يحتوي على: {professor_count} أستاذ، {student_count} طالب، {course_count} مادة'
                })
            
            db.session.delete(department)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم حذف القسم "{department.name}" بنجاح'
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/levels/<int:level_id>', methods=['GET', 'PUT', 'DELETE'])
def api_level_detail(level_id):
    """التعامل مع مرحلة محددة"""
    try:
        level = db.session.get(Level, level_id)
        if not level:
            return jsonify({'success': False, 'error': 'المرحلة غير موجودة'})
        
        if request.method == 'GET':
            return jsonify({
                'success': True,
                'level': {
                    'level_id': level.level_id,
                    'level_name': level.level_name,
                    'level_number': level.level_number
                }
            })
        
        elif request.method == 'PUT':
            data = request.get_json()
            level_name = data.get('level_name')
            level_number = data.get('level_number')
            
            if not level_name or not level_number:
                return jsonify({'success': False, 'error': 'جميع الحقول مطلوبة'})
            
            # التحقق من عدم تكرار رقم المرحلة (إذا تم تغييره)
            if level.level_number != int(level_number):
                existing_level = Level.query.filter_by(level_number=level_number).first()
                if existing_level:
                    return jsonify({'success': False, 'error': f'رقم المرحلة {level_number} مستخدم مسبقاً'})
            
            level.level_name = level_name
            level.level_number = level_number
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': 'تم تحديث المرحلة بنجاح'
            })
        
        elif request.method == 'DELETE':
            # التحقق من وجود طلاب في هذه المرحلة
            student_count = Student.query.filter_by(level_id=level_id).count()
            if student_count > 0:
                return jsonify({
                    'success': False,
                    'error': f'لا يمكن حذف المرحلة لأنها تحتوي على {student_count} طالب'
                })
            
            db.session.delete(level)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': f'تم حذف المرحلة "{level.level_name}" بنجاح'
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/head/add', methods=['POST'])
def api_add_head():
    """إضافة رئيس قسم جديد"""
    try:
        if 'user_id' not in session or session['user_type'] != 'registration':
            return jsonify({'success': False, 'error': 'غير مصرح'})
        
        data = request.get_json()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['name', 'email', 'code', 'department_id', 'password']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'success': False, 'error': f'حقل {field} مطلوب'})
        
        # التحقق من البريد الإلكتروني المكرر
        existing_user = User.query.filter_by(email=data['email']).first()
        if existing_user:
            return jsonify({'success': False, 'error': 'البريد الإلكتروني مسجل مسبقاً'})
        
        # التحقق من الكود المكرر
        existing_code = User.query.filter_by(username=data['code']).first()
        if existing_code:
            return jsonify({'success': False, 'error': 'الرمز مسجل مسبقاً'})
        
        # التحقق من وجود القسم
        department = db.session.get(Department, data['department_id'])
        if not department:
            return jsonify({'success': False, 'error': 'القسم غير موجود'})
        
        # إنشاء المستخدم كرئيس قسم
        user = User(
            username=data['code'],
            email=data['email'],
            password=generate_password_hash(data['password']),
            user_type='department_head',
            department_id=data['department_id'],
            active=True
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'تم إضافة رئيس القسم {data["name"]} بنجاح',
            'user_id': user.user_id
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/users/recent_heads')
def api_recent_heads():
    """جلب رؤساء الأقسام المضافة حديثاً"""
    try:
        # جلب آخر 5 رؤساء أقسام
        heads = User.query.filter_by(user_type='department_head')\
                         .order_by(User.created_at.desc())\
                         .limit(5)\
                         .all()
        
        heads_data = []
        for head in heads:
            department_name = "غير محدد"
            if head.department_id:
                department = db.session.get(Department, head.department_id)
                department_name = department.name if department else "غير محدد"
            
            heads_data.append({
                'user_id': head.user_id,
                'username': head.username,
                'email': head.email,
                'real_name': 'رئيس القسم',  # يمكن تعديله ليكون اسم المستخدم
                'department_name': department_name,
                'created_at': head.created_at.strftime('%Y-%m-%d') if head.created_at else None
            })
        
        return jsonify({'success': True, 'heads': heads_data})
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})
    
    
# =============================================
# تشغيل التطبيق
# =============================================

if __name__ == '__main__':
    with app.app_context():
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
        os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'students'), exist_ok=True)
        os.makedirs(os.path.join('static', 'exports'), exist_ok=True)
        
        if check_database_connection():
            create_admin_user()
            sync_users_from_database()
            initialize_face_system()
            
            print("🚀 نظام الحضور الذكي الحقيقي يعمل الآن مع face_recognition!")
            print("🌐 افتح المتصفح على: http://localhost:5000")
            print("")
            print("🔑 بيانات الدخول:")
            print("   - المدير: admin@system.edu / admin123")
            print("   - الأساتذة: prof123")
            print("   - الطلاب: stu123")
            print("")
            print("🎯 المميزات:")
            print("   ✅ نظام التعرف الحقيقي على الوجوه باستخدام face_recognition")
            print("   ✅ تسجيل الحضور التلقائي بالتعرف على الوجه")
            print("   ✅ تسجيل الطلاب الجدد بالكاميرا")
            print("   ✅ دعم الكاميرا المباشرة")
            print("   ✅ إدارة متكاملة للطلاب والأساتذة")
            print("   ✅ واجهة عربية كاملة")
            print("   ✅ لوحة تحكم الأستاذ المتكاملة")
            print("   ✅ جميع الـ APIs المطلوبة")
            print("   ✅ صفحة تصحيح النظام: http://localhost:5000/debug")
            
            app.run(debug=True, host='0.0.0.0', port=5000)
        else:
            print("❌ فشل تشغيل التطبيق بسبب مشكلة في الاتصال بقاعدة البيانات")
