param(
    [int]$Port = 8765
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = $PSScriptRoot
$DataDir = Join-Path $RootDir "data"
$StateFile = Join-Path $DataDir "state.json"

if (-not (Test-Path $DataDir)) {
    New-Item -ItemType Directory -Path $DataDir | Out-Null
}

$script:CurrentStateJson = ""
$script:CurrentRev = 0

if (Test-Path $StateFile) {
    try {
        $raw = Get-Content -Path $StateFile -Raw -Encoding UTF8
        if ($raw -and $raw.Trim().Length -gt 2) {
            $script:CurrentStateJson = $raw
            $parsed = $raw | ConvertFrom-Json
            if ($null -ne $parsed.rev) {
                $script:CurrentRev = [int]$parsed.rev
            }
        }
    } catch {
        $script:CurrentStateJson = ""
    }
}

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
}

$Listener = New-Object System.Net.HttpListener
$Prefix = "http://localhost:$Port/"
$Listener.Prefixes.Add($Prefix)

try {
    $Listener.Start()
} catch {
    Write-Host "Failed to bind $Prefix : $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " OBS Tournament Manager Dock Server is RUNNING!" -ForegroundColor Green
Write-Host "-----------------------------------------------------" -ForegroundColor DarkGray
Write-Host " Dock URL (OBS Custom Dock)  : http://localhost:$Port/dock.html" -ForegroundColor Yellow
Write-Host " Overlay URL (Browser Source): http://localhost:$Port/overlay.html" -ForegroundColor Yellow
Write-Host "-----------------------------------------------------" -ForegroundColor DarkGray
Write-Host " Keep this window open while streaming in OBS."
Write-Host " Press Ctrl+C to stop."
Write-Host "=====================================================" -ForegroundColor Cyan

try {
    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        $Request = $Context.Request
        $Response = $Context.Response

        try {
            $Response.Headers.Add("Access-Control-Allow-Origin", "*")
            $Response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            $Response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
            $Response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate")

            if ($Request.HttpMethod -eq "OPTIONS") {
                $Response.StatusCode = 204
                $Response.Close()
                continue
            }

            $Path = $Request.Url.AbsolutePath

            if ($Path -eq "/api/state") {
                if ($Request.HttpMethod -eq "GET") {
                    $AfterParam = $Request.QueryString["after"]
                    if ($script:CurrentStateJson -eq "") {
                        $Response.StatusCode = 200
                        $Response.ContentType = "application/json; charset=utf-8"
                        $Bytes = [System.Text.Encoding]::UTF8.GetBytes("{}")
                        $Response.ContentLength64 = $Bytes.Length
                        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
                    } elseif ($null -ne $AfterParam -and ($AfterParam -eq [string]$script:CurrentRev)) {
                        $Response.StatusCode = 204
                    } else {
                        $Response.StatusCode = 200
                        $Response.ContentType = "application/json; charset=utf-8"
                        $Bytes = [System.Text.Encoding]::UTF8.GetBytes($script:CurrentStateJson)
                        $Response.ContentLength64 = $Bytes.Length
                        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
                    }
                    $Response.Close()
                    continue
                }
                elseif ($Request.HttpMethod -eq "POST") {
                    $Reader = New-Object System.IO.StreamReader($Request.InputStream, [System.Text.Encoding]::UTF8)
                    $Body = $Reader.ReadToEnd()
                    $Reader.Close()

                    if ($Body -and $Body.Trim().StartsWith("{")) {
                        $script:CurrentStateJson = $Body
                        try {
                            $Parsed = $Body | ConvertFrom-Json
                            if ($null -ne $Parsed.rev) {
                                $script:CurrentRev = [int]$Parsed.rev
                            } else {
                                $script:CurrentRev++
                            }
                        } catch {
                            $script:CurrentRev++
                        }
                        [System.IO.File]::WriteAllText($StateFile, $Body, (New-Object System.Text.UTF8Encoding($false)))
                    }

                    $Response.StatusCode = 200
                    $Response.ContentType = "application/json; charset=utf-8"
                    $OkBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
                    $Response.ContentLength64 = $OkBytes.Length
                    $Response.OutputStream.Write($OkBytes, 0, $OkBytes.Length)
                    $Response.Close()
                    continue
                }
            }

            if ($Path -eq "/api/upload-template" -and $Request.HttpMethod -eq "POST") {
                $Reader = New-Object System.IO.StreamReader($Request.InputStream, [System.Text.Encoding]::UTF8)
                $Body = $Reader.ReadToEnd()
                $Reader.Close()

                $Parsed = $Body | ConvertFrom-Json
                $DataUrl = [string]$Parsed.dataUrl
                if ($DataUrl -match "^data:image/[^;]+;base64,(.+)$") {
                    $Base64 = $Matches[1]
                    $ImgBytes = [Convert]::FromBase64String($Base64)
                    $TemplateFile = Join-Path $DataDir "custom-scoreboard.png"
                    [System.IO.File]::WriteAllBytes($TemplateFile, $ImgBytes)

                    $Ver = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                    $RespJson = '{"ok":true,"url":"/data/custom-scoreboard.png?v=' + $Ver + '"}'
                    $RespBytes = [System.Text.Encoding]::UTF8.GetBytes($RespJson)
                    $Response.StatusCode = 200
                    $Response.ContentType = "application/json; charset=utf-8"
                    $Response.ContentLength64 = $RespBytes.Length
                    $Response.OutputStream.Write($RespBytes, 0, $RespBytes.Length)
                } else {
                    $Response.StatusCode = 400
                }
                $Response.Close()
                continue
            }

            if ($Path -eq "/") {
                $Path = "/dock.html"
            }

            $RelPath = $Path.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
            $FullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $RelPath))

            # Prevent directory traversal outside RootDir
            if (-not $FullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase)) {
                $Response.StatusCode = 403
                $Response.Close()
                continue
            }

            if (Test-Path $FullPath -PathType Leaf) {
                $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
                $Mime = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
                $FileBytes = [System.IO.File]::ReadAllBytes($FullPath)
                $Response.StatusCode = 200
                $Response.ContentType = $Mime
                $Response.ContentLength64 = $FileBytes.Length
                $Response.OutputStream.Write($FileBytes, 0, $FileBytes.Length)
            } else {
                $Response.StatusCode = 404
                $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $Response.ContentLength64 = $NotFound.Length
                $Response.OutputStream.Write($NotFound, 0, $NotFound.Length)
            }
            $Response.Close()
        } catch {
            try { $Response.Abort() } catch {}
        }
    }
} finally {
    $Listener.Stop()
    $Listener.Close()
}
