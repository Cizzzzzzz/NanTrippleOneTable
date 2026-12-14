"""Select licensed models, audio, dice and pawns. No third-party scripts or binaries are run."""
from zipfile import ZipFile
from pathlib import Path
def copy(z, p, target):
    out=Path(target)
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_bytes(z.read(p))
with ZipFile("art-sources/kenney_pirate-kit_2.1.zip") as kit:
    for name in ["ship-large","ship-medium","ship-small","tower-complete-small","tower-complete-large","structure-platform-dock","structure","patch-sand","patch-grass","palm-detailed-bend","rocks-sand-b","crate","barrel","flag-high"]:
        copy(kit, "Models/GLB format/"+name+".glb","art-sources/models/"+name+".glb")
    copy(kit,"Models/GLB format/Textures/colormap.png","art-sources/models/Textures/colormap.png")
with ZipFile("art-sources/boardgamePack_v2.zip") as game:
    for n in range(1,7):
        copy(game, f"PNG/Dice/dieWhite_border{n}.png", f"resources/play/die{n}.png")
    for i,c in enumerate(["Yellow","Blue","Green","Purple","Red"]):
        copy(game, f"PNG/Pieces ({c})/piece{c}_border{2 if c == 'Blue' else 0:02d}.png", f"resources/play/pawn{i}.png")
with ZipFile("art-sources/kenney_casino-audio.zip") as audio:
    for key,src in [('die','dice-throw-1'),('pay','chips-collide-1'),('place','chip-lay-2')]:
        copy(audio,'Audio/'+src+'.ogg','resources/play/'+key+'.ogg')
