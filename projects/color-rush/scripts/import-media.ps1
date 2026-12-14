$ErrorActionPreference='Stop'
if(!(Test-Path -LiteralPath 'game.json') -or (Get-Content -Raw game.json|ConvertFrom-Json).id -ne 'color-rush'){throw 'Run from color-rush'}
function Export-PackedResource($file,$name,$dest) {
  $entry=$file.GetEntry($name)
  if(!$entry -or $entry.Length -gt 16777216){throw "Unexpected input $name"}
  [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $PWD $dest),$true)
}
$audio=[System.IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'media/casino-audio.zip'))
foreach($sound in 'card-slide-1','card-place-1','card-shuffle','card-fan-1'){
  Export-PackedResource $audio "Audio/$sound.ogg" "resources/play/$sound.ogg"
}
$audio.Dispose()
$icons=[System.IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'media/board-game-icons.zip'))
Export-PackedResource $icons 'PNG/Default (64px)/cards_fan.png' 'resources/boot/fan.png'
$icons.Dispose()
$cloth=[System.IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'media/fabric.zip'))
Export-PackedResource $cloth 'Fabric030_1K-JPG_Color.jpg' 'media/cloth.jpg'
$cloth.Dispose()
Copy-Item -LiteralPath node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2 -Destination resources/boot/barlow.woff2
Copy-Item -LiteralPath node_modules/@fontsource/barlow-condensed/LICENSE -Destination BARLOW-OFL.txt
$faces=[System.IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'media/four.zip'))
foreach($entry in $faces.Entries){
  if($entry.FullName -match '/Individual/(Numbered|Special)/[^/]+_g([0-9]+)\.png$'){
    Export-PackedResource $faces $entry.FullName "media/$($Matches[1])$($Matches[2]).png"
  }
}
$faces.Dispose()
node scripts/media.mjs
