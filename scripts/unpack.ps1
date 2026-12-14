$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath 'media').Path
if((Get-Content -Raw game.json|ConvertFrom-Json).id -ne 'gem-ateliers'){throw 'Unexpected project'}
function Copy-AssetGroup([string]$archive,[string]$folder,[string]$pattern){
  $zip=[IO.Compression.ZipFile]::OpenRead((Join-Path $root "downloads/$archive"))
  $dest=Join-Path $root $folder
  try{
    foreach($item in $zip.Entries){
      if($item.FullName -notmatch $pattern){continue}
      if($item.Name -notmatch '^[A-Za-z0-9_.-]+\.(svg|png|ogg)$' -or $item.Length -gt 2MB){throw 'Unexpected asset'}
      if($item.Name.EndsWith('.svg')){
        $reader=[IO.StreamReader]::new($item.Open())
        try{if($reader.ReadToEnd() -match '(?i)<script|onload\s*=|<foreignObject|<image\b|href\s*=\s*["''][^#]'){throw 'Unsafe SVG'}}finally{$reader.Dispose()}
      }
      [IO.Compression.ZipFileExtensions]::ExtractToFile($item,(Join-Path $dest $item.Name),$true)
    }
  }finally{$zip.Dispose()}
}
Copy-AssetGroup 'gem-ocal-scalable_0.zip' 'pieces' '^scalable/(diamond|ruby|emerald|birthstone_(onyx|sapphire|emerald|ruby)_01)\.svg$'
Copy-AssetGroup 'ingot-ocal-scalable_20201227.zip' 'pieces' '^scalable/gold_bar\.svg$'
Copy-AssetGroup 'boardgamePack_v2.zip' 'pieces' '^PNG/(Chips/.*|Cards/cardBack_.*)\.png$'
Copy-AssetGroup 'boardgamePack_v2.zip' 'sounds' '^Bonus/(cardPlace|cardSlide|chipsCollide)\d\.ogg$'
Copy-AssetGroup 'Update.zip' 'pieces' '^Update/\d\.png$'
Copy-AssetGroup 'Card_0.zip' 'pieces' '^Card\.png$'
Copy-AssetGroup 'Gems_-_No_Background.zip' 'pieces' '^(6|7|8|9)_(1|3|5|6|8)\.png$'
Copy-AssetGroup 'assetsgemstonesv2.zip' 'pieces' '^GemStonesV2/128x128px/(01|02|04|06|10|14)\.png$'

