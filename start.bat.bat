@echo off
chcp 65001

cd /d "%~dp0"


pip install -r requirements.txt

python app.py

pause