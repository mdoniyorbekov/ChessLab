param([Parameter(Mandatory)][string]$WasiSdk)
$ErrorActionPreference = 'Stop'
$modulePath = Join-Path ([System.IO.Path]::GetTempPath()) 'oe-index-reactor.wasm'
$exports = 'malloc','free','add_line','find_prefix','find_position','result_data','push_state','pop_state','restored_fen','restored_label','clear_states','accepted_move','add_lesson','find_lesson'
$linkFlags = @($exports | ForEach-Object { "-Wl,--export=$_" })
& (Join-Path $WasiSdk 'bin/clang++.exe') "-isysroot" (Join-Path $WasiSdk 'share/wasi-sysroot') -std=c++17 -O2 -fno-exceptions -mexec-model=reactor '-Wl,--strip-all' @linkFlags (Join-Path $PSScriptRoot 'bindings.cpp') -o $modulePath
if ($LASTEXITCODE -ne 0) { throw 'C++ compilation failed' }
node (Join-Path $PSScriptRoot 'build-records.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Opening data validation failed' }
node (Join-Path $PSScriptRoot 'bundle.cjs') $modulePath
if ($LASTEXITCODE -ne 0) { throw 'Bundle generation failed' }
node (Join-Path $PSScriptRoot 'test-browser.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Browser module verification failed' }
