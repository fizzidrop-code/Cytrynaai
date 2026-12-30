# Yuzu as a desktop app: a local file server plus an Edge window without browser UI.
# The server stops when the window is closed.
# Uses only what ships with Windows (PowerShell 5.1).
# Keep this file ASCII: PowerShell 5.1 misreads UTF-8 without BOM.
param([int]$Port = 4545, [switch]$Shortcut, [string]$Browser)
$ErrorActionPreference = 'Stop'

$url = "http://localhost:$Port/"
$root = Split-Path -Parent $PSScriptRoot
$types = @{
    '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.woff2' = 'font/woff2'
    '.mjs' = 'text/javascript; charset=utf-8'; '.wasm' = 'application/wasm'
}

# Only these files can be served; the request path is never used as a disk path.
$files = @{ '/yuzu.config.js' = (Join-Path $root 'yuzu.config.js') }
Get-ChildItem $PSScriptRoot -File | Where-Object { $types.ContainsKey($_.Extension) } | ForEach-Object { $files['/' + $_.Name] = $_.FullName }
Get-ChildItem (Join-Path $PSScriptRoot 'fonts') -File -Filter '*.woff2' | ForEach-Object { $files['/fonts/' + $_.Name] = $_.FullName }
Get-ChildItem (Join-Path $PSScriptRoot 'voice') -File | Where-Object { $types.ContainsKey($_.Extension) } | ForEach-Object { $files['/voice/' + $_.Name] = $_.FullName }
$files['/'] = $files['/index.html']

function Test-Url($address, $text) {
    try { return (Invoke-WebRequest $address -UseBasicParsing -TimeoutSec 3).Content -like "*$text*" } catch { return $false }
}
$onWindows = $env:OS -eq 'Windows_NT'
function Stop-WithMessage($message) {
    # The console is hidden, so problems must be shown in a dialog.
    if ($onWindows) {
        Add-Type -AssemblyName System.Windows.Forms
        [void][System.Windows.Forms.MessageBox]::Show($message, 'Yuzu')
    } else { Write-Host $message }
    exit 1
}

if (-not $Browser) {
    $Browser = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $Browser) { Stop-WithMessage 'Yuzu potrzebuje przegladarki Edge albo Chrome.' }
}

# Own profile next to the app: keeps chats off drive C and gives us a process to watch.
$data = Join-Path $root 'dane'
function Open-Yuzu {
    Start-Process $Browser -PassThru -ArgumentList "--app=$url --user-data-dir=`"$data`" --no-first-run --no-default-browser-check --disable-background-mode --window-size=1180,820"
}
function Test-WindowOpen($process) {
    if (-not $process.HasExited) { return $true }
    if (-not $onWindows) { return $false }
    # The browser may hand the window over to a process that already uses this profile.
    $name = [System.IO.Path]::GetFileName($Browser)
    return [bool](Get-CimInstance Win32_Process -Filter "Name='$name'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($data) })
}

if ($Shortcut -and $onWindows) {
    try {
        $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Yuzu.lnk'))
        $link.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
        $link.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`""
        $link.WorkingDirectory = $root
        $link.IconLocation = (Join-Path $PSScriptRoot 'icon.ico')
        $link.WindowStyle = 7
        $link.Save()
    } catch { Write-Host "Skrot: $($_.Exception.Message)" }
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
try { $listener.Start() } catch {
    if (Test-Url $url '<title>Yuzu</title>') { [void](Open-Yuzu); exit 0 }
    Stop-WithMessage "Nie moge uruchomic Yuzu na porcie ${Port}: $($_.Exception.Message)"
}

if (-not (Test-Url 'http://127.0.0.1:11434/' 'Ollama')) {
    if (Get-Command ollama -ErrorAction SilentlyContinue) {
        if ($onWindows) { Start-Process ollama -ArgumentList 'serve' -WindowStyle Hidden } else { Start-Process ollama -ArgumentList 'serve' }
    }   # otherwise the app itself tells the user what to do
}

$window = Open-Yuzu
$nextCheck = (Get-Date).AddSeconds(3)

try {
    while ($listener.IsListening) {
        $task = $listener.GetContextAsync()
        while (-not $task.Wait(200)) {
            if ((Get-Date) -gt $nextCheck) {
                if (-not (Test-WindowOpen $window)) { exit 0 }
                $nextCheck = (Get-Date).AddSeconds(3)
            }
        }
        $response = $task.Result.Response
        try {
            $file = $files[$task.Result.Request.Url.AbsolutePath]
            if ($file) {
                $bytes = [System.IO.File]::ReadAllBytes($file)
                $response.ContentType = $types[[System.IO.Path]::GetExtension($file)]
                $response.Headers.Add('Cache-Control', 'no-store')
                $response.Headers.Add('X-Content-Type-Options', 'nosniff')
                # Isolation lets speech recognition use several CPU threads.
                $response.Headers.Add('Cross-Origin-Opener-Policy', 'same-origin')
                $response.Headers.Add('Cross-Origin-Embedder-Policy', 'credentialless')
                $response.Headers.Add('Cross-Origin-Resource-Policy', 'cross-origin')
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else { $response.StatusCode = 404 }
        } catch { Write-Host "Blad: $($_.Exception.Message)" }
        finally { try { $response.Close() } catch { } }
    }
} finally { $listener.Close() }
