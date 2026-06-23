start docker-volume-watcher -v organize_zetk_in

if "%ZETKIN_USE_LOCAL_API%"=="" set ZETKIN_USE_LOCAL_API=1
if "%ZETKIN_LOGIN_URL%"=="" set ZETKIN_LOGIN_URL=/login
if "%ZETKIN_DOMAIN%"=="" set ZETKIN_DOMAIN=localhost
if "%ZETKIN_APP_URL%"=="" set ZETKIN_APP_URL=http://localhost:8080
if "%WEBPACK_HOST%"=="" set WEBPACK_HOST=127.0.0.1

docker run ^
    -v %cd%/static:/var/app/static ^
    -v %cd%/bin:/var/app/bin ^
    -v %cd%/locale:/var/app/locale ^
    -v %cd%/src:/var/app/src ^
    --name organize_zetk_in ^
    --env TOKEN_SECRET=012345678901234567890123 ^
    --env ZETKIN_USE_LOCAL_API=%ZETKIN_USE_LOCAL_API% ^
    --env ZETKIN_LOGIN_URL=%ZETKIN_LOGIN_URL% ^
    --env ZETKIN_APP_ID=d8f492433d0740ef89c5bfbc8b162bb0 ^
    --env ZETKIN_APP_KEY=MjQ2NGU2M2QtODdkZC00YjllLWE2MGMtNmQ0YzlhYjJmNTZh ^
    --env ZETKIN_DOMAIN=%ZETKIN_DOMAIN% ^
    --env ZETKIN_APP_URL=%ZETKIN_APP_URL% ^
    --env WEBPACK_HOST=%WEBPACK_HOST% ^
    -p 8080:80 ^
    -p 81:81 ^
    -t ^
    -i ^
    --rm ^
    www_zetk_in
