import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-2024'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///attendance.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    UPLOAD_FOLDER = 'static/uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size
    
    # إعدادات التعرف على الوجه
    FACE_RECOGNITION_THRESHOLD = 0.6
    FACE_DETECTION_MODEL = 'hog'  # أو 'cnn' للأجهزة القوية
    
    # إعدادات الحضور
    ALLOWED_LATE_MINUTES = 15
    REQUIRED_ATTENDANCE_PERCENTAGE = 75

class DevelopmentConfig(Config):
    DEBUG = True
    TESTING = False

class ProductionConfig(Config):
    DEBUG = False
    TESTING = False

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
