@echo off
setlocal

set "SOURCE=%~dp0..\src\Backend"
if defined APIVENTOSUCB_XAMPP_PATH (
    set "DESTINATION=%APIVENTOSUCB_XAMPP_PATH%"
) else (
    set "DESTINATION=C:\xampp\htdocs\apiventosucb"
)

if not exist "%DESTINATION%\" (
    echo XAMPP API directory not found: %DESTINATION%
    exit /b 1
)

robocopy "%SOURCE%" "%DESTINATION%" /E /COPY:DAT /DCOPY:DAT /R:2 /W:1 /XF local.php /XD .git
if errorlevel 8 exit /b %ERRORLEVEL%

echo Synchronized PHP API source to %DESTINATION%; local.php was excluded.
exit /b 0
