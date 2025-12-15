#!/usr/bin/env python3
"""
نظام الحضور الذكي - ملف التشغيل
"""

import os
import sys
import subprocess

def install_requirements():
    """تثبيت المتطلبات"""
    print("📦 جاري تثبيت المتطلبات...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ تم تثبيت المتطلبات بنجاح")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ فشل تثبيت المتطلبات: {e}")
        return False

def create_folders():
    """إنشاء المجلدات الضرورية"""
    print("📁 جاري إنشاء المجلدات...")
    folders = [
        'static/uploads',
        'static/uploads/students',
        'static/images'
    ]
    
    for folder in folders:
        os.makedirs(folder, exist_ok=True)
        print(f"✅ تم إنشاء مجلد: {folder}")

def check_dependencies():
    """التحقق من المكاتب المطلوبة"""
    print("🔍 التحقق من المكاتب...")
    try:
        import flask
        import face_recognition
        import cv2
        import numpy as np
        print("✅ جميع المكاتب مثبتة بنجاح")
        return True
    except ImportError as e:
        print(f"❌ خطأ: {e}")
        return False

def main():
    """الدالة الرئيسية للتشغيل"""
    print("=" * 60)
    print("🎯 نظام الحضور الذكي - الإعداد والتشغيل")
    print("=" * 60)
    
    # تغيير الترميز لدعم العربية
    if os.name == 'nt':  # Windows
        os.system('chcp 65001')
    
    # التحقق من المكاتب
    if not check_dependencies():
        print("\n🔄 جاري تثبيت المتطلبات تلقائياً...")
        if not install_requirements():
            print("\n❌ فشل الإعداد. يرجى التثبيت يدوياً:")
            print("pip install -r requirements.txt")
            input("اضغط Enter للمتابعة...")
            return
    
    # إنشاء المجلدات
    create_folders()
    
    print("\n🎉 تم الإعداد بنجاح!")
    print("\n🌐 لتشغيل النظام:")
    print("1. python app.py")
    print("2. افتح المتصفح على: http://localhost:5000")
    print("\n🔑 بيانات الدخول الافتراضية:")
    print("👨‍🏫 رئيس القسم: head@university.edu / head123")
    print("\n📝 لإضافة أساتذة: سجل دخول كرئيس قسم ثم أضف أساتذة جدد")
    
    input("\nاضغط Enter لتشغيل النظام الآن...")
    
    # تشغيل التطبيق
    print("\n🚀 جاري تشغيل النظام...")
    os.system("python app.py")

if __name__ == "__main__":
    main()
