# Assemble les pages internes du site : _src\pages\<page>.html (métadonnées + contenu) dans le gabarit commun.
# Usage : powershell -ExecutionPolicy Bypass -File _src\build.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$layout = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'layout.html'))
$eAcute = [char]0x00E9
$nav = @(
  @('fonctionnalites.html', "Fonctionnalit${eAcute}s"),
  @('tarifs.html', 'Tarifs'),
  @('cabinets.html', 'Cabinets'),
  @('grands-comptes.html', 'Grands comptes'),
  @('securite.html', "S${eAcute}curit${eAcute}"),
  @('telecharger.html', "T${eAcute}l${eAcute}charger")
)
foreach ($f in Get-ChildItem (Join-Path $PSScriptRoot 'pages') -Filter *.html) {
  $src = [IO.File]::ReadAllText($f.FullName)
  $meta = @{}
  foreach ($m in [regex]::Matches($src, '(?m)^<!--\s*(\w+):\s*(.+?)\s*-->\s*$')) { $meta[$m.Groups[1].Value] = $m.Groups[2].Value }
  $body = [regex]::Replace($src, '(?m)^<!--\s*\w+:.*-->\s*\r?\n', '')
  $links = ($nav | ForEach-Object {
      $cur = if ($_[0] -eq $f.Name) { ' aria-current="page"' } else { '' }
      "      <li><a href=`"$($_[0])`"$cur>$($_[1])</a></li>"
    }) -join "`n"
  $robots = if ($meta.ContainsKey('robots') -and $meta.robots) { $meta.robots } else { 'index, follow' }
  $page = $layout.Replace('{{title}}', $meta.title).Replace('{{description}}', $meta.description).
    Replace('{{path}}', $f.Name).Replace('{{nav}}', $links).Replace('{{content}}', $body.Trim()).
    Replace('{{robots}}', $robots)
  $spa = [regex]::Match($page, '<script id="efatoura-app-spa">.*?</script>')
  if ($spa.Success) {
    $page = $page.Remove($spa.Index, $spa.Length).Replace('<head>', '<head>' + "`n  " + $spa.Value)
  }
  [IO.File]::WriteAllText((Join-Path $root $f.Name), $page, (New-Object Text.UTF8Encoding $false))
  Write-Host "Page : $($f.Name)"
}
