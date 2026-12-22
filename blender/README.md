# The film set

The whole building is modelled by these scripts and path-traced with Blender's Cycles.

```bash
cd blender
pip install bpy==5.3.1 pillow numpy   # Python 3.13
B=https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models
mkdir -p m out
for m in SheenWoodLeatherSofa SheenChair DiffuseTransmissionPlant AnisotropyBarnLamp GlassVaseFlowers \
         DiffuseTransmissionTeacup SpecularSilkPouf BoomBox AntiqueCamera CarConcept; do
  curl -o m/$m.glb $B/$m/glTF-Binary/$m.glb
done
python textures.py                    # screens, dashboards, facades
python render.py                      # finished frames are skipped, so it can be resumed
bash encode.sh out ../public/film     # needs ffmpeg
```

- `lib.py`: materials and modelling helpers
- `stage.py`: the rooms, roof, street and tube
- `shoot.py`: camera shots, focus and render settings
