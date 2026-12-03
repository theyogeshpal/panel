@echo off
setlocal

if not defined JAVA_HOME (
    if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
    )
)
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"

if not defined ANDROID_HOME (
    if exist "%LOCALAPPDATA%\Android\Sdk" (
        set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
    )
)

set "ANDROID_DIR=%~dp0"
if "%ANDROID_DIR:~-1%"=="\" set "ANDROID_DIR=%ANDROID_DIR:~0,-1%"

cd /d "%ANDROID_DIR%"
echo Running gradlew assembleRelease from "%ANDROID_DIR%"...
call "%ANDROID_DIR%\gradlew.bat" assembleRelease --no-daemon -p "%ANDROID_DIR%"
