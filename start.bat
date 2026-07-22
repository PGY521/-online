@echo off
cd /d "%~dp0"
start "" "C:\Users\jsb\.workbuddy\binaries\python\versions\3.13.12\python.exe" -m http.server 8011 --bind 127.0.0.1
timeout /t 1 >nul
start "" "http://localhost:8011"
exit
