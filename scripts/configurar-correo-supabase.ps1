# Configura el correo de Supabase Auth con Resend para los códigos de Lets Go MyCar:
# SMTP (smtp.resend.com), plantillas con código de 6 dígitos y límite de envíos.
#
# Uso (en PowerShell, desde C:\Projects\CapitalGamesColombia):
#   powershell -ExecutionPolicy Bypass -File scripts\configurar-correo-supabase.ps1
#
# Pide un token personal de Supabase (https://supabase.com/dashboard/account/tokens) sin mostrarlo,
# y toma RESEND_API_KEY y CONTACT_FROM_EMAIL de .env.local. No guarda ni imprime ninguna clave.

$ErrorActionPreference = "Stop"
# El archivo va en UTF-8 con BOM: así PowerShell 5.1 lee bien las tildes del asunto.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ProjectRef = "meaqxggfisnpylqdesql"

$envFile = Join-Path $PSScriptRoot "..\.env.local"
if (-not (Test-Path $envFile)) { throw "No encontré .env.local en $envFile" }
$values = @{}
foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$') { $values[$Matches[1]] = $Matches[2].Trim().Trim('"') }
}
$resendKey = $values["RESEND_API_KEY"]
$from = $values["CONTACT_FROM_EMAIL"]
if (-not $resendKey -or -not $resendKey.StartsWith("re_")) { throw "RESEND_API_KEY no está en .env.local o no empieza por re_" }
if ($from -match '<([^>]+)>') { $senderEmail = $Matches[1] } else { $senderEmail = $from }
if ($senderEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') { throw "CONTACT_FROM_EMAIL no tiene un correo válido" }

$secure = Read-Host "Token personal de Supabase (no se muestra)" -AsSecureString
$token = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if (-not $token) { throw "Falta el token" }

$template = @'
<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:420px;margin:auto;padding:24px">
  <h2 style="margin:0 0 12px">Lets Go MyCar</h2>
  <p>Tu c&oacute;digo de seguridad es:</p>
  <p style="font-size:34px;font-weight:800;letter-spacing:8px;margin:16px 0">{{ .Token }}</p>
  <p style="color:#666">Vence en 1 hora. Si no lo pediste, ignora este correo.</p>
</div>
'@

$body = @{
    external_email_enabled               = $true
    smtp_admin_email                     = $senderEmail
    smtp_sender_name                     = "Lets Go MyCar"
    smtp_host                            = "smtp.resend.com"
    smtp_port                            = "465"
    smtp_user                            = "resend"
    smtp_pass                            = $resendKey
    smtp_max_frequency                   = 30
    rate_limit_email_sent                = 60
    mailer_otp_length                    = 6
    mailer_subjects_magic_link           = "Tu código de Lets Go MyCar"
    mailer_templates_magic_link_content  = $template
    mailer_subjects_email_change         = "Confirma tu correo en Lets Go MyCar"
    mailer_templates_email_change_content = $template
} | ConvertTo-Json -Depth 3

try {
    Invoke-RestMethod -Method Patch -Uri "https://api.supabase.com/v1/projects/$ProjectRef/config/auth" `
        -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json; charset=utf-8" `
        -Body ([Text.Encoding]::UTF8.GetBytes($body)) | Out-Null
    Write-Host "Listo: SMTP de Resend y plantillas con código configurados en $ProjectRef (remitente $senderEmail)." -ForegroundColor Green
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    Write-Host "No se pudo configurar (HTTP $status). Revisa que el token sea de la cuenta dueña del proyecto." -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    exit 1
} finally {
    $token = $null
    $resendKey = $null
}
