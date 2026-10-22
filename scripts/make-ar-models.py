# Génère les modèles GLB des astres pour la réalité augmentée.
#
# Sortie : public/ar/<astre>.glb — une sphère texturée (2K) de 40 cm de
# diamètre, posée à hauteur de table dans le salon. <model-viewer> s'en sert
# pour WebXR / Scene Viewer (Android) et en dérive le USDZ de Quick Look (iOS).
#
#   python scripts/make-ar-models.py
import io
import json
import math
import os
import struct

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXTURES = os.path.join(ROOT, "public", "textures")
OUT = os.path.join(ROOT, "public", "ar")
RADIUS = 0.2  # mètres

# astre -> (texture, options)
BODIES = {
    "sun": ("sun", {"emissive": True}),
    "mercury": ("mercury", {}),
    "venus": ("venus", {}),
    "earth": ("earth-day", {}),
    "moon": ("moon", {}),
    "mars": ("mars", {}),
    "jupiter": ("jupiter", {}),
    "saturn": ("saturn", {"rings": True}),
    "uranus": ("uranus", {"tilt": 98}),
    "neptune": ("neptune", {}),
}


def jpeg_bytes(name, width=2048):
    path = os.path.join(TEXTURES, name, f"{width}.jpg")
    if not os.path.exists(path):
        path = os.path.join(TEXTURES, name, "512.jpg")
    with open(path, "rb") as f:
        return f.read(), "image/jpeg"


def rings_png():
    image = Image.open(os.path.join(ROOT, "public", "data", "textures", "saturnrings.png")).convert("RGBA")
    image = image.resize((1024, 64), Image.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue(), "image/png"


def sphere(segments=96, rings=64, radius=RADIUS):
    positions, normals, uvs, indices = [], [], [], []
    for y in range(rings + 1):
        v = y / rings
        theta = v * math.pi
        for x in range(segments + 1):
            u = x / segments
            phi = u * 2 * math.pi
            nx = -math.cos(phi) * math.sin(theta)
            ny = math.cos(theta)
            nz = math.sin(phi) * math.sin(theta)
            positions += [nx * radius, ny * radius, nz * radius]
            normals += [nx, ny, nz]
            uvs += [u, v]
    for y in range(rings):
        for x in range(segments):
            a = y * (segments + 1) + x
            b = a + segments + 1
            indices += [a, b, a + 1, b, b + 1, a + 1]
    return positions, normals, uvs, indices


def annulus(inner, outer, segments=128):
    """Anneau plat ; u va du bord intérieur au bord extérieur (texture radiale)."""
    positions, normals, uvs, indices = [], [], [], []
    for i in range(segments + 1):
        a = i / segments * 2 * math.pi
        c, s = math.cos(a), math.sin(a)
        positions += [c * inner, 0, s * inner, c * outer, 0, s * outer]
        normals += [0, 1, 0, 0, 1, 0]
        uvs += [0, 0.5, 1, 0.5]
    for i in range(segments):
        a = i * 2
        indices += [a, a + 2, a + 1, a + 1, a + 2, a + 3]
    return positions, normals, uvs, indices


class Builder:
    def __init__(self):
        self.bin = bytearray()
        self.gltf = {
            "asset": {"version": "2.0", "generator": "SpaceForAll make-ar-models.py"},
            "scene": 0,
            "scenes": [{"nodes": []}],
            "nodes": [],
            "meshes": [],
            "materials": [],
            "textures": [],
            "images": [],
            "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 33071}],
            "accessors": [],
            "bufferViews": [],
            "buffers": [],
        }

    def _view(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        offset = len(self.bin)
        self.bin += data
        view = {"buffer": 0, "byteOffset": offset, "byteLength": len(data)}
        if target:
            view["target"] = target
        self.gltf["bufferViews"].append(view)
        return len(self.gltf["bufferViews"]) - 1

    def _accessor(self, values, kind, components, target):
        if kind == "index":
            data = struct.pack(f"<{len(values)}I", *values)
            acc = {"componentType": 5125, "count": len(values), "type": "SCALAR"}
        else:
            data = struct.pack(f"<{len(values)}f", *values)
            acc = {"componentType": 5126, "count": len(values) // components, "type": {2: "VEC2", 3: "VEC3"}[components]}
            if kind == "position":
                xs, ys, zs = values[0::3], values[1::3], values[2::3]
                acc["min"] = [min(xs), min(ys), min(zs)]
                acc["max"] = [max(xs), max(ys), max(zs)]
        acc["bufferView"] = self._view(data, target)
        self.gltf["accessors"].append(acc)
        return len(self.gltf["accessors"]) - 1

    def texture(self, data, mime):
        self.gltf["images"].append({"bufferView": self._view(data), "mimeType": mime})
        self.gltf["textures"].append({"source": len(self.gltf["images"]) - 1, "sampler": 0})
        return len(self.gltf["textures"]) - 1

    def mesh(self, geometry, material, rotation=None, name=None):
        positions, normals, uvs, indices = geometry
        primitive = {
            "attributes": {
                "POSITION": self._accessor(positions, "position", 3, 34962),
                "NORMAL": self._accessor(normals, "normal", 3, 34962),
                "TEXCOORD_0": self._accessor(uvs, "uv", 2, 34962),
            },
            "indices": self._accessor(indices, "index", 1, 34963),
            "material": material,
        }
        self.gltf["meshes"].append({"primitives": [primitive], "name": name or "mesh"})
        node = {"mesh": len(self.gltf["meshes"]) - 1, "name": name or "node"}
        if rotation:
            node["rotation"] = rotation
        self.gltf["nodes"].append(node)
        return len(self.gltf["nodes"]) - 1

    def material(self, material):
        self.gltf["materials"].append(material)
        return len(self.gltf["materials"]) - 1

    def write(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.gltf["buffers"] = [{"byteLength": len(self.bin)}]
        payload = json.dumps(self.gltf, separators=(",", ":")).encode("utf-8")
        while len(payload) % 4:
            payload += b" "
        total = 12 + 8 + len(payload) + 8 + len(self.bin)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total))
            f.write(struct.pack("<II", len(payload), 0x4E4F534A))
            f.write(payload)
            f.write(struct.pack("<II", len(self.bin), 0x004E4942))
            f.write(self.bin)


def quat_z(degrees):
    a = math.radians(degrees) / 2
    return [0, 0, math.sin(a), math.cos(a)]


def quat_x(degrees):
    a = math.radians(degrees) / 2
    return [math.sin(a), 0, 0, math.cos(a)]


def main():
    os.makedirs(OUT, exist_ok=True)
    for body, (texture, options) in BODIES.items():
        b = Builder()
        tex = b.texture(*jpeg_bytes(texture))
        material = {
            "name": body,
            "pbrMetallicRoughness": {"baseColorTexture": {"index": tex}, "metallicFactor": 0, "roughnessFactor": 0.9},
        }
        if options.get("emissive"):
            material["emissiveTexture"] = {"index": tex}
            material["emissiveFactor"] = [1, 1, 1]
        tilt = quat_z(options["tilt"]) if options.get("tilt") else quat_x(-27) if options.get("rings") else None
        node = b.mesh(sphere(), b.material(material), rotation=tilt, name=body)
        b.gltf["scenes"][0]["nodes"].append(node)
        if options.get("rings"):
            ring_tex = b.texture(*rings_png())
            ring_material = b.material({
                "name": "rings",
                "pbrMetallicRoughness": {"baseColorTexture": {"index": ring_tex}, "metallicFactor": 0, "roughnessFactor": 1},
                "alphaMode": "BLEND",
                "doubleSided": True,
            })
            ring = b.mesh(annulus(RADIUS * 1.24, RADIUS * 2.27), ring_material, rotation=quat_x(-27), name="rings")
            b.gltf["scenes"][0]["nodes"].append(ring)
        target = os.path.join(OUT, f"{body}.glb")
        b.write(target)
        print(f"{body:8} {os.path.getsize(target) // 1024:6} Ko")


if __name__ == "__main__":
    main()
