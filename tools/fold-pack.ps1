#requires -Version 7.0
# Build the game before invoking this script. Only the verified archive is published.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if (-not $project.StartsWith('D:\')) { throw '心声发行包必须保存在 D 盘项目内' }
$temp = Join-Path $project '_render-temp'
$env:TEMP = $env:TMP = $env:TMPDIR = $temp
$output = Join-Path $project '心中之城·5.0·离线体验与源码.zip'
$partial = Join-Path $temp ('fold-pack-' + [guid]::NewGuid().ToString('N') + '.zip')

function Assert-ProjectItem([string]$Path) {
    $item = Get-Item -Force -LiteralPath $Path
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "不接受链接或挂载目录 $Path"
    }
    return $item
}

$null = Assert-ProjectItem $project
if (-not (Test-Path -LiteralPath $temp)) { $null = New-Item -ItemType Directory -Path $temp }
$null = Assert-ProjectItem $temp
if (Test-Path -LiteralPath $output) {
    if ((Assert-ProjectItem $output).PSIsContainer) { throw "输出位置是目录 $output" }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem

# The only playable file in this edition is dist/index.html. Use explicit
# assets and tools, and add only modules actually used by the city entry.
$required = @(
    'dist/index.html', 'dist/prompt.html', 'src/fold/page.html', 'src/fold/screen.css',
    'src/midnight/model.jpg','src/midnight/elise.png','src/fold/palette.mp3',
    'tools/build.mjs','tools/browser.mjs','tools/fold-pack.ps1',
    'package.json','pnpm-lock.yaml','README.md','配乐/十二响以后.wav',
    'prompts/README.md','prompts/from-scratch.txt','prompts/quick.txt','prompts/remix.txt','prompts/template.html',
    'preview/cover.jpg','preview/emotions.jpg','preview/elise.jpg','preview/feelings.jpg','preview/post.txt',
    '.gitignore','.gitattributes',
    '许可/CC0-1.0.txt','许可/Three-MIT.txt'
)
$names = [Collections.Generic.SortedSet[string]]::new([StringComparer]::Ordinal)
foreach ($name in $required) { $null = $names.Add($name) }
foreach ($dir in 'src', 'src/fold', 'src/midnight', 'tools', 'dist') {
    $null = Assert-ProjectItem (Join-Path $project $dir)
}
foreach ($tool in Get-ChildItem -LiteralPath (Join-Path $project 'tools') -File) {
    if ($tool.Name -cmatch '^fold-[^/\\]+\.(mjs|ps1)$') { $null = $names.Add('tools/' + $tool.Name) }
}
$manifest = Assert-ProjectItem (Join-Path $temp 'fold/sources.json')
$modules = Get-Content -Raw -Encoding utf8 -LiteralPath $manifest.FullName | ConvertFrom-Json -NoEnumerate
if ($modules -isnot [array] -or $modules.Count -eq 0) { throw '心声源码清单无效' }
$sources = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($module in $modules) {
    if ($module -isnot [string] -or
        $module -cnotmatch '\Asrc/(?:(?:fold|midnight)/[a-zA-Z0-9_-]+|atelier|score)\.js\z' -or
        $module -match '^src/midnight/(main|mind|views|world|story|crowd)\.js$' -or
        -not $sources.Add($module)) {
        throw "心声源码清单包含不允许或重复的模块 $module"
    }
    $null = $names.Add($module)
}
if (-not $sources.Contains('src/fold/main.js')) { throw '源码清单缺少心声入口' }

# Cross-check the manifest with a fresh dependency graph. esbuild writes
# nothing to disk. A stale or injected list must not silently change the ZIP.
$probe = @'
import { buildSync } from 'esbuild'
const { metafile } = buildSync({
  entryPoints: ['src/fold/main.js'], bundle: true, format: 'iife', target: 'es2020',
  minify: true, legalComments: 'inline', write: false, metafile: true
})
console.log(JSON.stringify(Object.keys(metafile.inputs).filter(file => !file.split('/').includes('node_modules'))))
'@
Push-Location -LiteralPath $project
try {
    $graph = & node --input-type=module --eval $probe
    if ($LASTEXITCODE -ne 0) { throw '未能核对心声源码依赖' }
} finally { Pop-Location }
$inputs = [string[]]($graph | ConvertFrom-Json -NoEnumerate)
if (-not $sources.SetEquals($inputs)) { throw '心声源码清单与实际依赖不符，请重新构建' }

$hashes = @{}
$total = 0L
foreach ($name in $names) {
    $source = Assert-ProjectItem (Join-Path $project $name)
    if ($source.PSIsContainer -or $source.Length -eq 0) { throw "文件缺失或为空 $name" }
    $total += $source.Length
    $hashes[$name] = (Get-FileHash -LiteralPath $source.FullName -Algorithm SHA256).Hash
}
if ((Get-PSDrive D).Free -lt ($total + 16MB)) { throw 'D 盘空间不足' }
$main = [IO.File]::ReadAllText((Join-Path $project 'dist/index.html'))
$template = [IO.File]::ReadAllText((Join-Path $project 'src/fold/page.html'))
$css = [IO.File]::ReadAllText((Join-Path $project 'src/fold/screen.css'))
$parts = $template.Replace('/*CSS*/', $css).Split('/*GAME*/', [StringSplitOptions]::None)
if ($parts.Count -ne 2 -or -not $main.StartsWith($parts[0], [StringComparison]::Ordinal) -or
    -not $main.Contains($parts[1]) -or -not $main.Contains('心中之城') -or
    -not $main.Contains('data:image/jpeg;base64,') -or -not $main.Contains('data:image/png;base64,') -or
    $main -cmatch '/\*(GAME|CSS)\*/|MODEL_TEXTURE|TAILOR_TEXTURE|SOUND_PALETTE') {
    throw '请先重新构建心声离线入口'
}

try {
    $archive = [IO.Compression.ZipFile]::Open($partial, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($name in $names) {
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $archive, (Join-Path $project $name), $name, [IO.Compression.CompressionLevel]::Optimal)
        }
    } finally { $archive.Dispose() }

    $archive = [IO.Compression.ZipFile]::OpenRead($partial)
    try {
        $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($entry in $archive.Entries) {
            $name = $entry.FullName
            if (-not $names.Contains($name) -or -not $seen.Add($name)) { throw "未知或重复条目 $name" }
            $stream = $entry.Open()
            try { $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
            finally { $stream.Dispose() }
            if ($hash -ne $hashes[$name]) { throw "SHA256 不匹配 $name" }
        }
        if (-not $seen.SetEquals($names)) { throw '压缩包缺少文件' }
    } finally { $archive.Dispose() }
    [IO.File]::Move($partial, $output, $true)
} finally {
    if (Test-Path -LiteralPath $partial -PathType Leaf) { Remove-Item -LiteralPath $partial -Force }
}
[pscustomobject]@{
    File = $output
    VerifiedEntries = $names.Count
    Bytes = (Get-Item -LiteralPath $output).Length
    SHA256 = (Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash
    MainSHA256 = $hashes['dist/index.html']
}
