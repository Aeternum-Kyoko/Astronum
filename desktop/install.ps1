param([switch]$SkipBuild)
$ErrorActionPreference="Stop"
$dir=Join-Path $env:LOCALAPPDATA "Astronum"
New-Item -ItemType Directory -Path $dir -Force |Out-Null
$env:RUSTUP_HOME="$dir\rustup"
$env:CARGO_HOME="$dir\cargo"
$rust="$dir\cargo\bin\rustc.exe"
if(!(Test-Path $rust)){
  curl.exe -fsSL https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-gnu/rustup-init.exe -o "$dir\rustup-init.exe"
  if($LASTEXITCODE){throw "Rust download failed"}
  & "$dir\rustup-init.exe" -y --no-modify-path --profile minimal --default-host x86_64-pc-windows-gnu --default-toolchain stable
  if($LASTEXITCODE){throw "Rust setup failed"}
}
$hash="3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597"
if(!(Test-Path "$dir\model.gguf")){
  curl.exe -fLsS --retry 3 -o "$dir\model.partial" https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf
  if($LASTEXITCODE -or (Get-FileHash "$dir\model.partial").Hash -ne $hash){throw "Model verification failed"}
  Rename-Item -LiteralPath "$dir\model.partial" -NewName model.gguf
}
if((Get-FileHash "$dir\model.gguf").Hash -ne $hash){throw "Invalid model checksum"}
if(!(Test-Path "$dir\node_modules\node-llama-cpp")){
  npm install --prefix $dir --ignore-scripts --no-audit --no-fund node-llama-cpp@3.22.4 @node-llama-cpp/win-x64-vulkan@3.22.4
  if($LASTEXITCODE){throw "Inference engine installation failed"}
}
Push-Location "$PSScriptRoot\.."
try{
 if(!$SkipBuild){
   $env:ASTRONUM_PACKAGE="1"
   npm run build
   if($LASTEXITCODE){throw "Build failed"}
 }
 if(!(Test-Path .next/standalone/server.js)){throw "Missing standalone build"}
 & $rust --edition 2021 -O desktop/main.rs -o "$dir\Astronum.exe"
 if($LASTEXITCODE){throw "Rust compilation failed"}
 Copy-Item (Get-Command node.exe).Source "$dir\node.exe"
 Copy-Item desktop/ask.mjs "$dir\ask.mjs"
 function Copy-AstronumFiles($source,$destination){
   robocopy $source $destination /E /XF ".env*" /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
   if($LASTEXITCODE -ge 8){throw "Failed to copy $source"}
 }
 Copy-AstronumFiles ".next\standalone" "$dir\app"
 Copy-AstronumFiles ".next\static" "$dir\app\.next\static"
 Copy-AstronumFiles "public" "$dir\app\public"
 $shortcut=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath("DesktopDirectory")) "Astronum.lnk"))
 $shortcut.TargetPath="$dir\Astronum.exe"
 $shortcut.WorkingDirectory=$dir
 $shortcut.Description="Astronum offline Kundli and local AI"
 $shortcut.Save()
}finally{Pop-Location}
