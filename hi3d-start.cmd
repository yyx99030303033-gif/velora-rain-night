@echo off
title VELORA - Rain Night
pushd "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Please install Node.js 18+ from https://nodejs.org and try again.
  pause
  popd
  exit /b 1
)
node "hi3d-server.mjs" %*
if errorlevel 1 pause
popd
