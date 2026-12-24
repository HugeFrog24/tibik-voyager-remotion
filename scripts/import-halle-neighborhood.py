from lib.private_evidence import private_root, public_source_manifest

"""Import a metric, offline neighborhood around Oebisfelder Weg 2.

Run with Python 3.14 and scripts/neighborhood-requirements.txt installed.
Only this acquisition tool needs Python/network access. Preview needs npm only.
Raw downloads are cached under renders/halle-research; --refresh replaces them.
"""

import argparse
import hashlib
import json
import re
import shutil

# Standard ElementTree is used only for construction/serialization; SafeET parses.
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from email import policy
from email.parser import BytesParser
from pathlib import Path

import numpy as np
import rasterio
import requests
from defusedxml import ElementTree as SafeET
from PIL import Image
from pyproj import Proj, Transformer
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon, box

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "renders/halle-research"
OUT = ROOT / "public/neighborhood/halle-oebisfelder"
(private_root() / "neighborhood/sources").mkdir(parents=True, exist_ok=True)
LAT, LON = 51.4741160, 11.9173178
SIZE = 500
TO_METERS = Transformer.from_crs(4326, 25832, always_xy=True)
CX, CY = TO_METERS.transform(LON, LAT)
BOUNDS = [CX - SIZE / 2, CY - SIZE / 2, CX + SIZE / 2, CY + SIZE / 2]
AREA = box(*BOUNDS)
GML = "{http://www.opengis.net/gml}"
BLDG = "{http://www.opengis.net/citygml/building/1.0}"
BASE_URL = "https://www.geodatenportal.sachsen-anhalt.de"
WMS = BASE_URL + "/wss/service/ST_LVermGeo_DOP_WMS_OpenData/guest"
SESSION = requests.Session()
SESSION.headers["User-Agent"] = "HalleNeighborhoodScene/1.0 (local 3D visualization)"
REQUESTS = []

# Inner wall polygons, identified against the four aerial courtyard footprints.
# Window profiles are photographic/type-plan interpretations, not surveyed openings.
COURTYARD_WALLS = {
    118: ("north-west", "teaching-two"),
    14: ("north-west", "teaching-three-low"),
    64: ("north-west", "link-north"),
    97: ("north-west", "stair-end"),
    99: ("north-west", "link-north"),
    101: ("north-west", "link-north"),
    69: ("north-west", "stair-end"),
    121: ("north-east", "teaching-two"),
    10: ("north-east", "teaching-three-low"),
    100: ("north-east", "link-north"),
    70: ("north-east", "stair-end"),
    75: ("north-east", "link-north"),
    67: ("north-east", "stair-end"),
    77: ("south-west", "teaching-three"),
    55: ("south-west", "teaching-one-low"),
    0: ("south-west", "link-south"),
    3: ("south-west", "link-south"),
    5: ("south-west", "link-south"),
    85: ("south-east", "teaching-three"),
    58: ("south-east", "teaching-one-low"),
    4: ("south-east", "link-south"),
    108: ("south-east", "link-south"),
}

# East oblique reference: blank teaching gables, central upper glazing and the
# user-confirmed Turnhalle. Opening/entrance dimensions remain image estimates.
EAST_WALLS = {
    41: "blank-gable",
    73: "blank-gable",
    87: "upper-glazed-gable",
    106: "link-south",
    110: "gym-hall",
}

# South approach: the two-band teaching front with three glazed double-door
# entrances, exposed middle-block faces and solid hall-end returns.
SOUTH_WALLS = {
    25: "hall-return",
    72: "teaching-front",
    84: "teaching-three",
    88: "teaching-three",
    90: "teaching-upper",
    92: "teaching-upper",
    96: "teaching-upper",
    112: "hall-return",
}

# User-annotated west view: Aula curtain wall/terrace, exposed corridor entrance,
# and mostly solid teaching gables. Preserve separate source return faces.
WEST_WALLS = {
    2: "link-entry",
    7: "blank-gable",
    23: "aula",
    38: "blank-gable",
    51: "van-high-strip",
    59: "blank-gable",
    71: "blank-gable",
    82: "blank-gable",
    123: "blank-gable",
}

# Leaf-shaped 2020 AWO wing and adjoining foyer/older wing, matched by DOP20
# footprint and source elevations. Photo-derived openings are not survey data.
AWO_WALLS = {
    "DEST_DESTLIKA00098Y3z": {
        **{
            i: "green-curve"
            for i in [56, 57, 58, 81, 85, 86, 88, 89, 90, 91, 93, 94, 95, 96, 98]
        },
        **{i: "courtyard" for i in [59, 60, 61, 80, 83, 84, 87, 97, 100]},
        **{i: "white-wing" for i in [92, 99, 102]},
        **{i: "pavilion" for i in [111, 112, 113, 114, 116, 117, 118, 119, 121, 123]},
    },
    "DEST_DESTLIKA00098Y3x": {i: "legacy" for i in [17, 21, 56, 57, 66, 68, 73, 82]},
    "DEST_DESTLIKA00098Y3B": {i: "legacy" for i in [0, 3, 4, 5]},
}

RESIDENTIAL_IDS = [
    "DEST_DESTLIKA0000SG17",
    "DEST_DESTLIKA0000SG19",
    "DEST_DESTLIKA0000SG1g",
    "DEST_DESTLIKA0000SG1j",
    "DEST_DESTLIKA0000SG1k",
    "DEST_DESTLIKA0003SCeX",
    "DEST_DESTLIKA0000SG1v",
]


def acquire(name, url, params=None, refresh=False):
    path = CACHE / name
    prepared = requests.Request("GET", url, params=params).prepare().url
    REQUESTS.append({"cacheFile": name, "url": prepared})
    if refresh or not path.exists():
        response = SESSION.get(url, params=params, timeout=90)
        response.raise_for_status()
        path.write_bytes(response.content)
    return path


def coverage(name, endpoint, coverage_id, refresh):
    path = acquire(
        name + "-response.bin",
        endpoint,
        [
            ("service", "WCS"),
            ("version", "2.0.1"),
            ("request", "GetCoverage"),
            ("coverageid", coverage_id),
            ("subset", f"x({BOUNDS[0]},{BOUNDS[2]})"),
            ("subset", f"y({BOUNDS[1]},{BOUNDS[3]})"),
            ("format", "image/tiff"),
        ],
        refresh,
    )
    data = path.read_bytes()
    if data.startswith((b"II", b"MM")):
        tiff = data
    else:
        message = BytesParser(policy=policy.default).parsebytes(
            b'Content-Type: multipart/related; boundary="wcs"\r\n'
            b"MIME-Version: 1.0\r\n\r\n" + data
        )
        parts = [
            p.get_payload(decode=True)
            for p in message.iter_parts()
            if p.get_content_type() == "image/tiff"
        ]
        if len(parts) != 1:
            raise ValueError(f"Expected a GeoTIFF from {endpoint}: {data[:300]!r}")
        tiff = parts[0]
    result = OUT / "sources" / (name + ".tif")
    result.write_bytes(tiff)
    return rasterio.open(result)


def rings(polygon):
    result = []
    for boundary in [
        polygon.find(GML + "exterior"),
        *polygon.findall(GML + "interior"),
    ]:
        if boundary is None:
            continue
        pos = boundary.find(".//" + GML + "posList")
        if pos is None or not pos.text:
            continue
        points = np.asarray(list(map(float, pos.text.split()))).reshape(-1, 3)
        if np.allclose(points[0], points[-1]):
            points = points[:-1]
        if len(points) >= 3:
            result.append(points)
    return result


def triangulate(surface_rings):
    outer = surface_rings[0]
    normal = np.zeros(3)
    for a, b in zip(outer, np.roll(outer, -1, axis=0), strict=True):
        normal += np.cross(a - outer[0], b - outer[0])
    if np.linalg.norm(normal) < 1e-8:
        return []
    drop = int(np.argmax(np.abs(normal)))
    keep = [i for i in range(3) if i != drop]
    projected = [r[:, keep] for r in surface_rings]
    poly = Polygon(projected[0], projected[1:])
    if not poly.is_valid or poly.area < 1e-7:
        raise ValueError(
            "Invalid source surface; repair explicitly instead of guessing"
        )
    lookup = {tuple(p[keep]): p for ring in surface_rings for p in ring}
    triangles = []
    for tri in constrained_delaunay_triangles(poly).geoms:
        points = []
        for uv in list(tri.exterior.coords)[:3]:
            if uv in lookup:
                point = lookup[uv].copy()
            else:
                point = outer[0].copy()
                point[keep] = uv
                point[drop] -= (
                    np.dot(normal[keep], point[keep] - outer[0, keep]) / normal[drop]
                )
            points.append(point)
        if np.dot(np.cross(points[1] - points[0], points[2] - points[0]), normal) < 0:
            points.reverse()
        triangles.extend(points)
    return triangles


def main():
    refresh = argparse.ArgumentParser()
    refresh.add_argument("--refresh", action="store_true")
    refresh = refresh.parse_args().refresh
    CACHE.mkdir(parents=True, exist_ok=True)
    (OUT / "sources").mkdir(parents=True, exist_ok=True)

    image = acquire(
        "orthophoto.jpg",
        WMS,
        {
            "service": "WMS",
            "version": "1.1.1",
            "request": "GetMap",
            "layers": "lsa_lvermgeo_dop20_2",
            "styles": "",
            "srs": "EPSG:25832",
            "bbox": ",".join(map(str, BOUNDS)),
            "width": 2500,
            "height": 2500,
            "format": "image/jpeg",
        },
        refresh,
    )
    with Image.open(image) as check:
        if not (check.size == (2500, 2500)):
            raise ValueError("Source validation failed: check.size == (2500, 2500)")
    shutil.copyfile(image, OUT / "orthophoto.jpg")
    # Keep the original rasters and derive a 2 m render mesh from the 1 m source.
    dem = coverage(
        "dgm1",
        "https://geodatenportal.sachsen-anhalt.de/ows_WCS_ST_DGM1",
        "ST_DGM1",
        refresh,
    )
    dom = coverage(
        "dom1",
        "https://geodatenportal.sachsen-anhalt.de/ows_WCS_ST_DOM1",
        "Coverage1",
        refresh,
    )
    if not (str(dem.crs) == "EPSG:25832"):
        raise ValueError("Source validation failed: str(dem.crs) == 'EPSG:25832'")
    heights = dem.read(1)
    if not (np.isfinite(heights).all() and heights.min() > 0):
        raise ValueError(
            "Source validation failed: np.isfinite(heights).all() and heights.min() > 0"
        )
    base = float(np.floor(heights.min() / 5) * 5)

    def ground(x, y):
        # Bilinear, clamped only at the crop boundary.
        col, row = (~dem.transform) * (x, y)
        col = np.clip(col - 0.5, 0, dem.width - 1)
        row = np.clip(row - 0.5, 0, dem.height - 1)
        i, j = int(col), int(row)
        u, v = col - i, row - j
        i1, j1 = min(i + 1, dem.width - 1), min(j + 1, dem.height - 1)
        return float(
            (1 - v) * ((1 - u) * heights[j, i] + u * heights[j, i1])
            + v * ((1 - u) * heights[j1, i] + u * heights[j1, i1])
        )

    divisions = 250
    terrain = [
        round(
            ground(BOUNDS[0] + SIZE * c / divisions, BOUNDS[3] - SIZE * r / divisions)
            - base,
            3,
        )
        for r in range(divisions + 1)
        for c in range(divisions + 1)
    ]

    # Find the published 2 km LoD2 tile, rather than relying on a temporary download URL.
    html = acquire(
        "lod2-downloader.html",
        BASE_URL + "/gfds/de/gdp-download-lod2.html",
        refresh=refresh,
    ).read_text(encoding="utf-8")
    match = re.search(r"'(\{\"type\": \"FeatureCollection\".*?)',", html, re.S)
    tiles = json.loads(match.group(1))["features"]
    tiles = [
        t
        for t in tiles
        if box(*t["geometry"]["bbox"]).intersects(
            box(BOUNDS[0] + 32000000, BOUNDS[1], BOUNDS[2] + 32000000, BOUNDS[3])
        )
    ]
    if not (len(tiles) == 1):
        raise ValueError(
            "This importer expects one 2 km source tile for the 500 m crop"
        )
    api = re.search(r"'(https://[^']+/ajax/1/prepare/\?)'", html[match.end() :]).group(
        1
    )
    archive_path = CACHE / "lod2.zip"
    if refresh or not archive_path.exists():
        url = SESSION.get(
            api,
            params={"items": tiles[0]["properties"]["id"], "format": "zip"},
            timeout=40,
        )
        url.raise_for_status()
        archive_path.write_bytes(SESSION.get(url.text.strip(), timeout=90).content)
    REQUESTS.append(
        {
            "cacheFile": "lod2.zip",
            "url": api + "items=" + tiles[0]["properties"]["id"] + "&format=zip",
        }
    )
    archive = zipfile.ZipFile(archive_path)
    gml_name = next(n for n in archive.namelist() if n.endswith(".gml"))
    source_gml = CACHE / Path(gml_name).name
    if refresh or not source_gml.exists():
        source_gml.write_bytes(archive.read(gml_name))
    for name in archive.namelist():
        if name.endswith(".pdf"):
            (OUT / "sources" / "lvermgeo-terms.pdf").write_bytes(archive.read(name))

    buildings = []
    courtyard_facades = []
    roof_step_facades = []
    east_facades = []
    south_facades = []
    west_facades = []
    alternative_entrance = None
    side_access_facade = None
    awo_facades = []
    residential_facades = []
    zerbster_south_facade = None
    subset = ET.Element("{http://www.opengis.net/citygml/1.0}CityModel")
    for _, building in SafeET.iterparse(source_gml, events=["end"]):
        if building.tag != BLDG + "Building":
            continue
        surfaces = []
        for element in building.iter():
            kind = element.tag.rsplit("}", 1)[-1]
            if kind not in [
                "WallSurface",
                "RoofSurface",
                "GroundSurface",
                "ClosureSurface",
            ]:
                continue
            for poly in element.findall(".//" + GML + "Polygon"):
                surface_rings = rings(poly)
                if surface_rings:
                    surfaces.append((kind, surface_rings))
        if not surfaces:
            building.clear()
            continue
        all_points = np.concatenate([r for _, rs in surfaces for r in rs])
        bounds = [
            float(all_points[:, 0].min()),
            float(all_points[:, 1].min()),
            float(all_points[:, 0].max()),
            float(all_points[:, 1].max()),
        ]
        if not AREA.intersects(box(*bounds)):
            building.clear()
            continue
        mesh = {"walls": [], "roofs": [], "ground": []}
        source_wall_offsets = []
        for kind, rs in surfaces:
            group = (
                "roofs"
                if kind == "RoofSurface"
                else "ground"
                if kind == "GroundSurface"
                else "walls"
            )
            start_offset = len(mesh["walls"])
            for x, y, z in triangulate(rs):
                mesh[group].extend(
                    [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                )
            if kind == "WallSurface":
                source_wall_offsets.append(
                    list(range(start_offset, len(mesh["walls"]), 9))
                )
        function = building.findtext(BLDG + "function", "")
        metadata = {
            "id": building.attrib[GML + "id"],
            "function": function,
            "bounds": [
                round(bounds[0] - CX, 3),
                round(CY - bounds[3], 3),
                round(bounds[2] - CX, 3),
                round(CY - bounds[1], 3),
            ],
            "height": round(float(all_points[:, 2].max() - all_points[:, 2].min()), 3),
            "source": "LVermGeo ST LoD2 04/2026",
            **mesh,
        }
        if metadata["id"] == "DEST_DESTLIKA0000SG35":
            source_walls = [rs for kind, rs in surfaces if kind == "WallSurface"]
            for index in [47, 74, 94]:
                roof_step_facades.append(
                    {
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "glazed": index != 74,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
            alternative_entrance = {
                "sourceWallIndex": 33,
                "sourceTriangleOffsets": source_wall_offsets[33],
                "points": [
                    [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                    for x, y, z in source_walls[33][0]
                ],
            }
            side_access_facade = {
                "sourceWallIndex": 22,
                "sourceTriangleOffsets": source_wall_offsets[22],
                "points": [
                    [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                    for x, y, z in source_walls[22][0]
                ],
            }
            for index, (court, profile) in COURTYARD_WALLS.items():
                courtyard_facades.append(
                    {
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "courtyard": court,
                        "profile": profile,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
            for index, profile in EAST_WALLS.items():
                east_facades.append(
                    {
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "profile": profile,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
            for index, profile in SOUTH_WALLS.items():
                south_facades.append(
                    {
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "profile": profile,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
            for index, profile in WEST_WALLS.items():
                west_facades.append(
                    {
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "profile": profile,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
        if metadata["id"] in AWO_WALLS:
            source_walls = [rs for kind, rs in surfaces if kind == "WallSurface"]
            for index, profile in AWO_WALLS[metadata["id"]].items():
                awo_facades.append(
                    {
                        "buildingId": metadata["id"],
                        "sourceWallIndex": index,
                        "sourceTriangleOffsets": source_wall_offsets[index],
                        "profile": profile,
                        "points": [
                            [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                            for x, y, z in source_walls[index][0]
                        ],
                    }
                )
        if metadata["id"] in RESIDENTIAL_IDS:
            source_walls = [rs for kind, rs in surfaces if kind == "WallSurface"]
            for index, rs in enumerate(source_walls):
                points = np.asarray([[x - CX, z - base, CY - y] for x, y, z in rs[0]])
                normal = np.zeros(3)
                for a, b in zip(points, np.roll(points, -1, axis=0), strict=True):
                    normal += np.cross(a - points[0], b - points[0])
                normal /= np.linalg.norm(normal)
                if normal[2] < -0.5:
                    residential_facades.append(
                        {
                            "buildingId": metadata["id"],
                            "sourceWallIndex": index,
                            "sourceTriangleOffsets": source_wall_offsets[index],
                            "profile": "glass-stair"
                            if abs(normal[0]) > 0.3
                            else "north",
                            "points": np.round(points, 3).tolist(),
                        }
                    )
        if metadata["id"] == "DEST_DESTLIKA0000SG2W":
            source_walls = [rs for kind, rs in surfaces if kind == "WallSurface"]
            index = 4
            zerbster_south_facade = {
                "buildingId": metadata["id"],
                "sourceWallIndex": index,
                "sourceTriangleOffsets": source_wall_offsets[index],
                "points": [
                    [round(x - CX, 3), round(z - base, 3), round(CY - y, 3)]
                    for x, y, z in source_walls[index][0]
                ],
            }
        buildings.append(metadata)
        member = ET.SubElement(
            subset, "{http://www.opengis.net/citygml/1.0}cityObjectMember"
        )
        # Preserve source building, including IDs, roof types and original measurement metadata.
        member.append(SafeET.fromstring(ET.tostring(building)))
        building.clear()
    ET.ElementTree(subset).write(
        OUT / "sources/buildings-lod2.gml", encoding="utf-8", xml_declaration=True
    )

    # This published WGS84 query envelope fully surrounds the metric crop.
    bbox = "51.4714,11.9130,51.4770,11.9217"
    query = f"[out:json][timeout:35];(nwr[building]({bbox});way[highway]({bbox});nwr[landuse]({bbox});nwr[natural]({bbox}););out geom;"
    osm_path = acquire(
        "osm.json", "https://overpass-api.de/api/interpreter", {"data": query}, refresh
    )
    osm = json.loads(osm_path.read_text(encoding="utf-8"))
    if "elements" not in osm:
        raise ValueError("Source validation failed: 'elements' in osm")
    shutil.copyfile(
        osm_path, private_root() / "neighborhood/sources/openstreetmap.json"
    )
    # Separate OSM map extract retains the campus/fence ways missing from the
    # original thematic query. Original geometry and tags remain in the XML.
    perimeter_path = acquire(
        "perimeter-osm.xml",
        "https://api.openstreetmap.org/api/0.6/map",
        {"bbox": "11.9157,51.4733,11.9208,51.4751"},
        refresh,
    )
    shutil.copyfile(
        perimeter_path,
        private_root() / "neighborhood/sources/perimeter-openstreetmap.xml",
    )
    perimeter_root = SafeET.parse(perimeter_path).getroot()
    perimeter_nodes = {n.get("id"): n for n in perimeter_root.findall("node")}
    perimeter_ways = []
    for way in perimeter_root.findall("way"):
        if way.get("id") not in ["178706076", "203934727"]:
            continue
        points = []
        for ref in way.findall("nd"):
            node = perimeter_nodes[ref.get("ref")]
            x, y = TO_METERS.transform(float(node.get("lon")), float(node.get("lat")))
            points.append([round(x - CX, 3), round(CY - y, 3)])
        perimeter_ways.append(
            {
                "id": int(way.get("id")),
                "tags": {t.get("k"): t.get("v") for t in way.findall("tag")},
                "points": points,
            }
        )
    trees, paths = [], []
    for element in osm["elements"]:
        tags = element.get("tags", {})
        if tags.get("natural") == "tree" and "lat" in element:
            x, y = TO_METERS.transform(element["lon"], element["lat"])
            if not (
                BOUNDS[0] + 3 < x < BOUNDS[2] - 3 and BOUNDS[1] + 3 < y < BOUNDS[3] - 3
            ):
                continue
            points = [(x + dx, y + dy) for dx in [-2, 0, 2] for dy in [-2, 0, 2]]
            surface = [float(z[0]) for z in dom.sample(points)]
            canopy = max(surface) - ground(x, y)
            # Missing/low canopy evidence is omitted, never replaced with an invented mature tree.
            if not 3 < canopy < 35:
                continue
            trees.append(
                {
                    "id": element["id"],
                    "position": [
                        round(x - CX, 2),
                        round(ground(x, y) - base, 2),
                        round(CY - y, 2),
                    ],
                    "height": round(canopy, 2),
                    "heightSource": "DOM1 minus DGM1 near OSM tree point",
                    "crownRadius": round(min(6, max(1.4, canopy * 0.24)), 2),
                    "crownSource": "visual approximation",
                }
            )
        if "highway" in tags and "geometry" in element:
            line = []
            for point in element["geometry"]:
                x, y = TO_METERS.transform(point["lon"], point["lat"])
                line.append(
                    [
                        round(x - CX, 3),
                        round(ground(x, y) - base + 0.12, 3),
                        round(CY - y, 3),
                    ]
                )
            paths.append(
                {
                    "id": element["id"],
                    "kind": tags["highway"],
                    "name": tags.get("name", ""),
                    "points": line,
                }
            )

    registration = json.loads(
        (
            ROOT / ".private/neighborhood/references/west-landscape-registration.json"
        ).read_text(encoding="utf-8")
    )
    west_trees = []
    for index, (px, py, radius) in enumerate(registration["crowns"]):
        lx, lz = (px - 1250) * 0.2, (py - 1250) * 0.2
        x, y = CX + lx, CY - lz
        points = [
            (x + dx, y + dy)
            for dx in [-2, -1, 0, 1, 2]
            for dy in [-2, -1, 0, 1, 2]
            if dx * dx + dy * dy <= 5
        ]
        canopy = max(float(z[0]) for z in dom.sample(points)) - ground(x, y)
        if not 3 < canopy < 35:
            continue
        west_trees.append(
            {
                "id": f"west-crown-{index}",
                "aerialPixel": [px, py],
                "position": [round(lx, 3), round(ground(x, y) - base, 3), round(lz, 3)],
                "height": round(canopy, 2),
                "crownRadius": round(radius * 0.2, 2),
                "heightSource": "DOM1 peak within 2 m of visually registered crown center minus DGM1",
            }
        )
    # Interpreted planting candidates inside mapped west/south/east boundaries.
    # Heights require local DOM1 canopy evidence; these are not surveyed trunks.
    campus = next(w["points"] for w in perimeter_ways if w["id"] == 178706076)
    dog = next(w["points"] for w in perimeter_ways if w["id"] == 203934727)
    planting_edges = [
        ("west", campus[6], campus[7]),
        ("west", campus[7], campus[0]),
        ("south", dog[1], campus[5]),
        ("south", campus[5], campus[6]),
        ("east", dog[4], dog[0]),
        ("east", dog[0], dog[1]),
    ]
    perimeter_trees = []
    for side, a, b in planting_edges:
        dx, dz = b[0] - a[0], b[1] - a[1]
        length = float(np.hypot(dx, dz))
        nx, nz = -dz / length, dx / length
        for row, inset in enumerate([1.2, 4.8]):
            for i in range(max(1, int(length / 5.5))):
                t = (i + 0.5 + row * 0.25) / max(1, int(length / 5.5))
                lx, lz = a[0] + dx * t + nx * inset, a[1] + dz * t + nz * inset
                x, y = CX + lx, CY - lz
                samples = [(x + ex, y + ey) for ex in [-2, 0, 2] for ey in [-2, 0, 2]]
                canopy = max(float(v[0]) for v in dom.sample(samples)) - ground(x, y)
                if not 4 < canopy < 30:
                    continue
                perimeter_trees.append(
                    {
                        "id": f"perimeter-{side}-{len(perimeter_trees)}",
                        "side": side,
                        "position": [
                            round(lx, 3),
                            round(ground(x, y) - base, 3),
                            round(lz, 3),
                        ],
                        "height": round(canopy, 2),
                        "crownRadius": round(min(5.5, max(2.6, canopy * 0.27)), 2),
                        "heightSource": "DOM1 local neighborhood peak around interpreted border candidate minus DGM1",
                    }
                )
    scene = {
        "address": "Oebisfelder Weg 2, 06124 Halle (Saale)",
        "center": {"lat": LAT, "lon": LON, "easting": CX, "northing": CY},
        "crs": "EPSG:25832",
        "gridNorthConvergenceDegrees": Proj("EPSG:25832")
        .get_factors(LON, LAT)
        .meridian_convergence,
        "verticalDatum": "DHHN2016 (source CityGML)",
        "baseElevation": base,
        "sizeMeters": SIZE,
        "terrain": {"divisions": divisions, "heights": terrain},
        "buildings": buildings,
        "trees": trees,
        "paths": paths,
        "schoolCourtyardFacades": courtyard_facades,
        "schoolEastFacades": east_facades,
        "schoolSouthFacades": south_facades,
        "schoolWestFacades": west_facades,
        "awoFacades": awo_facades,
        "residentialFacades": residential_facades,
        "zerbsterSouthFacade": zerbster_south_facade,
    }
    scene["westGroundTrees"] = west_trees
    scene["perimeterTrees"] = perimeter_trees
    # Approved additions are separate from the unchanged, pre-audit tree arrays.
    from shapely.geometry import Point

    tree_registration = json.loads(
        (
            ROOT
            / ".private/neighborhood/references/courtyard-north-tree-registration.json"
        ).read_text(encoding="utf-8")
    )
    roof_polygons = []
    for building in buildings:
        coords = building["roofs"]
        for i in range(0, len(coords), 9):
            poly = Polygon([(coords[i + j], coords[i + j + 2]) for j in [0, 3, 6]])
            if poly.is_valid and poly.area > 0.01:
                roof_polygons.append(poly.buffer(0.3))
    approved_trees = []
    for item in tree_registration["trees"]:
        lx, lz = item["centerLocalXZ"]
        x, y = CX + lx, CY - lz
        sample_points = [
            (ax + dx, az + dz)
            for ax, az in item["heightAnchors"]
            for dx in [-2, -1, 0, 1, 2]
            for dz in [-2, -1, 0, 1, 2]
            if dx * dx + dz * dz <= 5
            and not any(p.contains(Point(ax + dx, az + dz)) for p in roof_polygons)
        ]
        top = max(
            float(v[0])
            for v in dom.sample([(CX + sx, CY - sz) for sx, sz in sample_points])
        )
        floor = ground(x, y)
        height = top - floor
        if not 3 < height < 35:
            raise ValueError(
                f"Invalid source-derived height for {item['id']}: {height}"
            )
        approved_trees.append(
            {
                **item,
                "position": [lx, round(floor - base, 3), lz],
                "height": round(height, 2),
                "heightSource": "DOM1 local peak near registered canopy apex minus DGM1 at interpreted root; roof samples excluded",
                "domTopElevation": round(top, 3),
                "dgmRootElevation": round(floor, 3),
                "aerialPixel": [1250 + lx * 5, 1250 + lz * 5],
            }
        )
    scene["approvedTreeAdditions"] = approved_trees
    (
        ROOT / ".private/neighborhood/references/courtyard-north-tree-heights.json"
    ).write_text(
        json.dumps(
            {"trees": approved_trees, "limitations": tree_registration["limitations"]},
            indent=2,
        ),
        encoding="utf-8",
    )
    scene["schoolAlternativeEntrance"] = alternative_entrance
    scene["schoolNorthSideAccessFacade"] = side_access_facade
    scene["perimeterWays"] = perimeter_ways
    scene["schoolRoofStepFacades"] = roof_step_facades
    scene["westGrassBoundary"] = [
        [round((px - 1250) * 0.2, 3), round((py - 1250) * 0.2, 3)]
        for px, py in registration["grassBoundaryPixels"]
    ]
    (OUT / "scene.json").write_text(
        json.dumps(scene, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    manifest = {
        "retrievedAt": datetime.now(timezone.utc).isoformat(),
        "boundsUTM32": BOUNDS,
        "requests": REQUESTS,
        "stateAttribution": "© GeoBasis-DE / LVermGeo ST, dl-de/by-2-0",
        "stateLicense": "https://www.govdata.de/dl-de/by-2-0",
        "osmAttribution": "© OpenStreetMap contributors, ODbL 1.0",
        "osmLicense": "https://www.openstreetmap.org/copyright",
        "westGroundsReconstruction": {
            "sources": [
                "orthophoto.jpg",
                "references/west-entrance-reference.png",
                "user-annotated west oblique image",
            ],
            "registration": "local 2500 x 2500 DOP20, 0.2 m/pixel; original browser annotations retained separately",
            "sandAerialPolygons": [
                [
                    [987, 1291],
                    [1062, 1295],
                    [1062, 1339],
                    [1049, 1344],
                    [1055, 1364],
                    [1039, 1379],
                    [987, 1379],
                    [978, 1353],
                    [978, 1311],
                ],
                [
                    [988, 1380],
                    [1022, 1377],
                    [1039, 1383],
                    [1058, 1390],
                    [1064, 1412],
                    [1052, 1422],
                    [988, 1422],
                    [980, 1407],
                ],
            ],
            "boundaryUncertaintyMeters": [0.6, 1.0],
            "pavingCourtApproximatePixelBounds": [1076, 1280, 1150, 1420],
            "observed": "pale slab grid, darker small-stone fields, red-brown insets, two beige sand areas and green shade over southern area",
            "estimated": "tree-obscured outlines, paving bands, tile sizes, material albedos, timber profiles, sail geometry and post positions/heights",
            "pavingSamplesMeters": {
                "slab": [0.5, 0.5],
                "sett": [0.14, 0.14],
                "redPaver": [0.20, 0.10],
            },
            "surfaceOffsetMeters": 0.003,
            "grade": "clipped to actual rendered terrain triangles; doorway and relocated stair-foot connections checked",
            "materials": "rough nonmetal PBR with deterministic bump textures; warm beige sand, weathered timber, mint-green sail",
            "differentImageDates": "green shade is visible in user oblique reference, unresolved in state aerial",
            "notModeled": "other obscured apparatus beyond the user-sketched climbing frame",
            "implementation": "SchoolWestGrounds.tsx, schoolWestGroundsLayout.ts, groundSurfaceGeometry.ts",
            "documentation": [
                "https://www.remotion.dev/docs/three-canvas",
                "https://threejs.org/docs/pages/MeshStandardMaterial.html",
                "https://threejs.org/docs/pages/BufferGeometry.html",
                "https://threejs.org/docs/pages/InstancedMesh.html",
                "https://threejs.org/manual/pages/color-management.html",
            ],
        },
        "westPlaygroundReconstruction": {
            "source": "references/climbing-frame-sketch.png and explicit user annotations on HalleSchoolWestGrounds",
            "sandbox": "northern, unshaded sand polygon in westGroundsReconstruction",
            "towerCenterLocalXZ": [-41.7, 18.3],
            "orientation": "tower on east (+X), ladder immediately west, red rope grid farther west (-X); slide exits north (-Z), slightly east",
            "modeled": "timber posts and beams, boxed standing platform, pitched roof, ladder rungs, red rope grid/knots, curved metal slide with raised sides",
            "estimatedDimensionsMeters": {
                "tower": [1.8, 1.8],
                "platformAboveSand": 1.35,
                "roofAboveSand": 3.35,
                "climbingFrameHeight": 2.45,
                "slideRun": 3.8,
            },
            "tableTennis": {
                "source": "later user annotation identifying the rectangle as a flush paved platform with a rectangular table in the middle",
                "centerLocalXZ": [-54.4, -6.6],
                "padLocalXZ": [
                    [-60.3, -11.9],
                    [-48.5, -11.9],
                    [-48.5, -1.3],
                    [-60.3, -1.3],
                ],
                "padGrade": "same DGM triangles and 3 mm paving offset as other paths; no elevated plinth",
                "interpretedTableSizeMeters": [2.74, 1.525, 0.76],
                "finish": "weathered gray-blue concrete table, white court markings, rigid mesh net and concrete supports",
            },
            "accuracy": "user sketch establishes form and cardinal orientation; dimensions, precise sandbox placement, material tones and joinery are reconstruction estimates, not surveyed or construction-ready specifications",
            "implementation": ["schoolPlaygroundLayout.ts", "SchoolPlayground.tsx"],
            "inspectionView": "HalleSchoolPlayground",
        },
        "sceneOrganization": {
            "rootFolder": "Halle",
            "subfolders": ["School", "AWO", "Residential", "Interiors"],
            "overview": "HalleNeighborhood remains directly under Halle",
            "compositionIds": "unchanged for existing compositions",
            "documentation": "https://www.remotion.dev/docs/folder",
        },
        "westGroundsUserCorrections": {
            "source": "seven user annotations on HalleSchoolWestGrounds, 845 x 889 CSS viewport",
            "southSandOffsetLocalXZ": [-0.6, 3.4],
            "registration": "retain original DOP20 pixel outlines; apply this explicit user-directed offset to the southern outline and shade supports together",
            "minimumSandGapMeters": 3.0,
            "paving": "gray entrance apron, west garden loop, diagonal connection, crosspaths and Aula-front route; interpreted from DOP20 and annotations",
            "raisedBeds": [
                {
                    "centerLocalXZ": [-31.31, -9.79],
                    "sizeMeters": [3.4, 1.3, 0.6],
                    "material": "red brick with pale coping",
                },
                {
                    "centerLocalXZ": [-28.45, -5.55],
                    "sizeMeters": [2.2, 1.1, 0.4],
                    "material": "weathered red brick with pale coping",
                },
            ],
            "hedge": {
                "startLocalXZ": [-36.1, 3.6],
                "endLocalXZ": [-58.0, 2.65],
                "approximateHeightMeters": 1.0,
            },
            "accuracy": "tree-obscured edges, path widths, bed dimensions, planting and hedge endpoints are visual estimates, not measured construction details",
            "inspectionCamera": "HalleSchoolWestGrounds widened to include the full garden, hedge and both sand areas",
        },
        "schoolWindowGrouping": {
            "source": "references/window-grouping-reference.png",
            "userConfirmedSides": ["west", "south", "east"],
            "layout": "four tall upper lights over two wide lower lights, full-height center stile and inset leaf frames",
            "scope": "regular exterior classroom and connector units; north facade unchanged; special hall, stair-gable and entrance glazing retain separate photo-specific designs",
            "accuracy": "user sketch corroborates west entrance photo; frame sections and lower-light height fraction remain estimates",
        },
        "neighborFacadeReferences": {
            "building": "AWO Psychiatriezentrum Halle, south of the school across Zscherbener Strasse (user identified)",
            "status": "photo-guided facade reconstruction applied to the matched local LoD2 building parts; source geometry and roof outlines retained",
            "references": [
                {
                    "url": "https://dubisthalle.de/informationscafe-im-awo-psychiatriezentrum-halle-am-montag-die-tagesklinik-stellt-sich-vor/",
                    "observed": "completed curved green wing: three window rows, variable-width vertical panel strips in lime, grass and darker greens, charcoal frames, mixed narrow and paired openings, dark plinth",
                },
                {
                    "url": "https://www.google.com/search?q=awo+psychiatrie+halle&ie=UTF-8#lpg=ik:CAoSF0NJSE0wb2dLRUlDQWdJRFMzdC1MNEFF",
                    "credit": "Thomas Lochny (visible Google gallery attribution)",
                    "observed": "curved green wing, pale blank return, narrow tall glazing band and low dark flat-roof entrance pavilion with exterior access rails",
                },
                {
                    "url": "https://dubisthalle.de/awo-psychiatriezentrum-in-halle-neustadt-nach-sanierung-offiziell-uebergeben/",
                    "observed": "pale adjoining wing, dark-framed grouped horizontal windows and wider ground-level glazing",
                },
                {
                    "url": "https://www.awo-sachsenanhalt.de/awo-psychiatriezentrum-halle/karriere",
                    "observed": "pale courtyard elevations, dark multi-light horizontal window groups, broad ground-level glazing, paved court and planting",
                },
                {
                    "url": "https://www.akg-architekten.de/architektenprofile/bueros/prz-architekten/neubau-awo-psychiatriezentrum-halle",
                    "kind": "PRZ + Architekten architectural rendering",
                    "use": "relationship of curved green wing, white return and low connector; completed-building photographs take precedence for as-built colors and openings",
                },
            ],
            "accuracy": "building parts matched against DOP20 footprint and source elevations; no measured opening schedule",
            "googleGeometryOrImageryEmbedded": False,
        },
        "eastResidentialBlockReference": {
            "building": "residential block east of AWO, south of the school; visible entrance plaque Zscherbener Str. 3",
            "url": "https://www.google.com/maps/@51.4734715,11.9196317,85a,83.6y,172.34h,120.86t/data=!3m7!1e1!3m5!1s08bj9h9u76EE4toAdybDTg!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D-30.85596691805098%26panoid%3D08bj9h9u76EE4toAdybDTg%26yaw%3D172.3444144450982!7i16384!8i8192",
            "panoramaId": "08bj9h9u76EE4toAdybDTg",
            "imageryDate": "2022-07",
            "inspection": "computer-use rotation of the supplied panorama; original angle restored afterward",
            "observedHeadingsDegrees": [172.34, 175.60, 229.80, 116.41],
            "observed": [
                "five window rows above a lower basement/vent band",
                "pale green-beige rough render, taupe foundation and flat roof edge",
                "white-framed mixed two- and three-pane rectangular windows with inset reveals and sills; some roller shutters",
                "repeated full-height projecting triangular glass stair towers with blue-green framing, half-level divisions and visible yellow stair rails",
                "glazed entrance door and transom beneath the Zscherbener Str. 3 plaque",
                "gray interlocking paved approaches, low pale-brick planting edges, hedges and aggregate-concrete refuse enclosures with white metal gates",
            ],
            "surveyMatch": {
                "entranceBuildingId": "DEST_DESTLIKA0000SG1v",
                "panoramaLocalXZ": [163.518, 65.248],
                "projectionApexLocalXZ": [163.528, 71.766],
                "projectionBaseLocalXZ": [[162.232, 73.014], [164.782, 73.021]],
                "projectionSourceWallIndices": [3, 4],
                "sourceWallIndexOrder": "WallSurface traversal in retained buildings-lod2.gml, zero-based",
                "wallBaseAndRoofLocalY": [8.345, 25.255],
                "method": "heading ray intersects this source footprint; its north-facing triangular projection aligns with the pictured stair tower",
            },
            "adjoiningRowBuildingIds": RESIDENTIAL_IDS,
            "status": "north facade reconstructed on the seven matched LoD2 row parts; original footprints, triangular projections and roofs retained",
            "uncertainties": "exact opening dimensions, shutter schedule, threshold elevation behind foreground screens, unseen rear/ends and later renovations; imagery date is not survey date",
            "googleGeometryOrImageryEmbedded": False,
        },
        "westLandscapeReconstruction": {
            "registration": "references/west-landscape-registration.json",
            "imagery": "registered local DOP20, 0.2 m/pixel",
            "treeCandidates": len(registration["crowns"]),
            "heightSupportedCandidates": len(west_trees),
            "treeHeights": "DOM1 peak within 2 m of visually interpreted crown center minus DGM1; 3–35 m accepted; candidates with low/missing surface evidence omitted",
            "treePlacement": "visible crown centers/radii; trunks only on modeled lawn, never paving, sand or buildings; neighboring OSM tree points within 3 m suppressed to avoid duplicates",
            "lawns": "terrain-following polygons cut against paving, sand, planter footprints and building bounds; short deterministic grass tufts and procedural turf material",
            "bedPaths": "0.78 m wide borders, 0.10 m from each brick bed; both path contours and sett grid share the bed rotation -0.55 radians; short links reconnect the garden",
            "additionalNorthAccessPath": {
                "localXZ": [[-29.8, -38.8], [-34, -15]],
                "widthMeters": 1.3,
                "source": "latest user-marked horizontal screen region in HalleSchoolWestGrounds; projected onto the registered terrain",
            },
            "uncertainties": "trunk/species identification, canopy shape, tree-obscured lawn boundaries and path dimensions are interpretations; aerial and elevation acquisition dates may differ; not an arboricultural survey",
        },
        "fordTransitReconstruction": {
            "variant": "2006–2013-era Transit MWB medium roof FWD, chosen as a working variant; exact photographed trim not confirmed",
            "technicalReference": "https://xr793.org/wp-content/uploads/2022/09/2007-Ford-Panel-Vans-Specs-UK.pdf#page=5",
            "referenceDescription": "Ford period specifications and public orthographic side/rear dimension drawings, printed pp. 8–9",
            "referenceDimensionsMeters": {
                "length": 5.230,
                "widthWithoutMirrors": 1.974,
                "widthWithMirrors": 2.360,
                "wheelbase": 3.300,
                "frontOverhang": 0.933,
                "rearOverhang": 0.997,
                "unladenHeightWorkingValue": 2.363,
            },
            "parking": {
                "localXZ": [-4.4, 17.5],
                "previousLocalXZ": [-13.5, 18.1],
                "yawRadians": -1.5707963267948966,
                "correction": "latest roof-view marker at frame 420 moves the van east nearer the school windows; full mirror envelope stays south of local Z 16.3 and outside the source building footprint",
            },
            "implementation": "original procedural beveled body with wheel arches, wheels, cab glazing, mirrors, rear door glass, red finish, bumpers, lamps, hinges, handles and roof ribs; no external model or blueprint pixels embedded",
            "cabGlazingCorrection": "windshield moved clear of the 6 cm rounded body bevel; enlarged side panes outside the shell, blue-gray glass and dark seals; actual body-ray clearance regression test",
            "passengerDoorRefinement": {
                "source": "later user-marked HalleSchoolWestVan side and request for a further glass panel",
                "visibleSideLocalX": -1,
                "estimatedDoorWidthHeightMeters": [1.75, 1.57],
                "doorLongitudinalZ": [-0.28, 1.47],
                "doorWindowLongitudinalZ": [-0.14, 1.33],
                "additionalRearWindowLongitudinalZ": [1.62, 2.33],
                "windowHeightMeters": 0.71,
                "construction": "red outlined sliding leaf with rear wheel-arch relief, rubber seals, blue-gray glazing, handle and rear sliding track",
                "accuracy": "door and window dimensions and hardware are user-guided visual estimates; glass stays outside the beveled shell",
            },
            "limits": "body curvature, hardware, tire size and trim are approximate; proportions follow reference dimensions, not a CAD reproduction; plate is blank",
        },
        "nestSwingReconstruction": {
            "referenceFile": "references/nest-swing-reference.png",
            "source": "user-supplied photo and marked west-grounds region",
            "centerLocalXZ": [-25.7, 41.4],
            "sandboxSizeEW_NS_Meters": [6, 5],
            "beamAxis": "north-south, local Z",
            "swingTravel": "east-west, local X",
            "estimated": {
                "beamHeightMeters": 2.65,
                "frameSpanMeters": 3.4,
                "footSpreadMeters": 2.4,
                "basketRadiusMeters": 0.65,
                "seatHeightMeters": 0.57,
            },
            "colors": {
                "wood": "#b58b51",
                "suspensionRed": "#d63732",
                "basketBlue": "#0679bc",
                "net": "#202d32",
            },
            "removedTreeId": "west-crown-16",
            "removedOsmTreeId": 7114172540,
            "treeRemovalReason": "explicit user instruction to remove the canopy obstructing the new swing; OSM point inside the new sand footprint is suppressed too; original registrations retained",
            "model": "terrain-following sand and timber edging, four round timber legs, north-south top beam, chain sections, four red slings, blue hoop and concave black radial/concentric net",
            "bench": {
                "centerLocalXZ": [-19.3, 44.7],
                "lengthMeters": 1.8,
                "seatHeightMeters": 0.45,
                "facing": "north into the school yard, with backrest to the south toward Zscherbener Strasse",
                "source": "later user-marked nest-swing view",
                "construction": "five timber seat slats, three backrest slats, dark metal frames; dimensions and wood finish interpreted",
            },
            "limitations": "photo-inspired visual reconstruction, not measured equipment plans; basket rests at center",
        },
        "northAlternativeEntranceReference": {
            "url": "https://www.google.com/maps/@51.4745037,11.9178742,85a,44.9y,182.07h,95.02t/data=!3m7!1e1!3m5!1si6Bg2Gid8M7HAYGIpWeOng!2e0",
            "panoramaId": "i6Bg2Gid8M7HAYGIpWeOng",
            "imageryDate": "2022-07",
            "headingDegrees": 182.07,
            "observed": "alternative north entrance; two white-framed double doors, two large upper panes, red handles, projecting canopy, shallow tiled steps and brick approach",
            "status": "modeled on source WallSurface 33, matching the north front of the measured projecting vestibule",
            "surveyed": {
                "sourceWallIndex": 33,
                "sourceTriangleOffsets": alternative_entrance["sourceTriangleOffsets"],
                "widthMeters": 3.813,
                "frontLocalXZ": [[34.098, -29.886], [37.910, -29.977]],
                "baseLocalY": 8.185,
                "topLocalY": 12.160,
            },
            "estimated": {
                "landingLocalY": 8.67,
                "doorWidthMeters": 3.353,
                "doorHeightMeters": 2.10,
                "doorLeaves": 4,
                "upperPanes": 2,
                "upperGlazingHeightMeters": 0.98,
                "stepCount": 3,
                "treadMeters": 0.30,
            },
            "distinction": "separate from the mural entrance and from the user's flush west/south entrances",
            "googleGeometryOrImageryEmbedded": False,
        },
        "northApproachUserRefinements": {
            "imageryDate": "2022-07",
            "sources": [
                {
                    "panoramaId": "2Blw0QiBu4EGgJSsdZpwXw",
                    "headingsDegrees": [208.48, 146.67],
                    "observed": "compact bike pads and lavender beds",
                },
                {
                    "panoramaId": "7QF5xx3dRvMcYF-VfND0tA",
                    "headingDegrees": 184,
                    "observed": "additional western lavender strips",
                },
                {
                    "panoramaId": "77AQWYjegGo53H94QucQRw",
                    "headingsDegrees": [169.3, 172.62],
                    "observed": "four yellow-capped bollards, separate descending and near-level ramps, dividing handrail, red-brick borders, small barred window and one glass door",
                },
            ],
            "bikePads": {
                "coordinates": "local north-facade axes",
                "centerX": [-5.35, 5.35],
                "halfWidthMeters": 1.1,
                "frontZ": -7.65,
                "backZ": -3.4,
                "hoopsPerSide": 4,
                "hoopStartZ": -7.3,
                "hoopPitchMeters": 0.98,
                "rockAndManholeRegistrationUnchanged": True,
            },
            "lavender": {
                "coordinates": "local north-facade axes",
                "stripCenterX": [-16.6, -10, 10.3, 14.5, 30.5],
                "frontZ": -8.7,
                "backZ": 2.05,
                "widthMeters": 0.78,
                "heightMeters": [0.30, 0.54],
                "finish": "gray-green foliage with purple flower spikes and low stone edging",
                "clearance": "easternmost strip stays beside the alternative entrance approach",
            },
            "bollards": {
                "coordinates": "local north-facade axes",
                "x": [-23.3, -21.7, -20.1, -18.5],
                "z": -8,
                "bodySectionMeters": 0.14,
                "yellowCubeMeters": 0.17,
            },
            "sideAccess": {
                "anchorSourceWallIndex": 22,
                "orientation": "north-south, attached to Aula north end; upper lane west/right, descending lane east/left",
                "rampLengthMeters": 12.0,
                "descendingLaneDropMeters": 2.65,
                "lowerLandingLengthMeters": 1.1,
                "upperDoorFloorLocalY": 8.50,
                "smallWindowMeters": [0.67, 0.90],
                "singleLeafDoorMeters": [0.96, 2.10],
                "lowerDoor": "left-hand school wall, facing west into the lower landing; not at the north-facing end of the ramp",
                "lowerDoorMeters": [0.90, 2.02],
                "terrace": "existing Aula terrace immediately west, with interpreted square louvered vent in the north return",
                "method": "localized terrain material clipping only inside the lower lane, separate paved ramp surfaces and retaining walls; original terrain and source building assets retained",
                "basement": "depth, left return and exact lower doorway position are photo/user estimates, not a measured basement plan",
            },
            "accuracy": "all fixture dimensions, plant schedules, access lanes and below-ground continuation are photo/user interpretations; the gable outline remains surveyed; no accessibility or construction compliance survey",
            "googleGeometryOrImageryEmbedded": False,
        },
        "aulaTerraceParasols": {
            "sourcePanoramaId": "GKRYHKV-85c-9HX-F969xg",
            "imageryDate": "2022-07",
            "headingDegrees": 133.83,
            "observed": "four large closed blue parasols along the outer terrace edge",
            "estimated": {
                "heightMeters": 3.08,
                "edgeInsetMeters": 1.0,
                "frontageFractions": [0.18, 0.40, 0.62, 0.84],
            },
            "finish": "folded blue fabric, metal poles and square bases",
            "googleGeometryOrImageryEmbedded": False,
        },
        "eastConnectorDoorRefinement": {
            "sourceWallIndex": 106,
            "position": "middle lower bay of the eastern connector, user-marked in HalleSchoolEast",
            "leaves": 2,
            "estimatedWidthMeters": 2.50,
            "estimatedHeightMeters": 2.40,
            "threshold": "terrain-following and flush, 3 mm paving offset",
            "joinery": "white frame, two glazed leaves, cross rails, kick plates and silver pulls; surrounding ordinary windows retain four-over-two grouping",
        },
        "courtyardEntranceRefinement": {
            "source": "later user-annotated east oblique aerial",
            "sourceWallIndices": [64, 99, 100, 75, 3, 5, 4, 108],
            "entranceGroups": 8,
            "configuration": "two glazed leaves with one large fixed sidelight each side, matching existing west/south joinery",
            "estimatedOpeningMeters": [3.24, 2.40],
            "ground": "flush thresholds and terrain-following slab approaches at 3 mm offset; no steps or platforms",
            "association": "one group on each opposing corridor face in all four yards; narrow split returns 0 and 101 retain their window schedules",
            "googleGeometryOrImageryEmbedded": False,
        },
        "courtyardStairGlazingRefinement": {
            "source": "later user-annotated oblique aerial",
            "sourceWallIndices": [97, 69, 70, 67],
            "lightsPerStairFace": 8,
            "arrangement": "four rows of two large lights, with the upper row cut to each surveyed roof rake",
            "measured": "source stair-face outline and slope retained",
            "estimated": "opening margins, four-row subdivision and frame profiles",
            "googleGeometryOrImageryEmbedded": False,
        },
        "northUtilityEnclosure": {
            "sourcePanoramaId": "77AQWYjegGo53H94QucQRw",
            "imageryDate": "2022-07",
            "headingDegrees": 203.34,
            "observed": "roofed louvered waste-bin enclosure with gray paired gates, metal frame, ivy, and adjacent gray/red distribution cabinet",
            "estimated": {
                "enclosureCenterLocalXZ": [-20.1, -34.9],
                "enclosureEW_NS_H_Meters": [4.3, 2.6, 2.45],
                "cabinetCenterLocalXZ": [-22.8, -36.3],
                "cabinetBodyEW_NS_H_Meters": [0.92, 0.42, 1.30],
            },
            "limits": "footprint, elevations, bins and ivy are visual estimates; no matching structure in retained LoD2; graffiti text not reproduced",
            "googleGeometryOrImageryEmbedded": False,
        },
        "balanceWalkwayRefinement": {
            "referenceFile": "references/wooden-balance-playground-sketch.png",
            "source": "user top/side sketch and later roof-view alignment correction, checked against retained DOP20",
            "centralDeckAerialPixel": [1391, 1409],
            "centerLocalXZ": [28.2, 31.8],
            "previousCenterLocalXZ": [25, 40],
            "arms": "west at north end, east at south end; arms slope down from central deck",
            "estimated": {
                "surfaceEW_NS_Meters": [12, 8],
                "centralDeckHeightMeters": 0.80,
                "railHeightMeters": 0.73,
                "greenSafetyPadsMeters": [2.8, 2.8],
            },
            "scope": "structure, rails, supports and safety pads registered together; footprint boundaries obscured by shadows",
            "googleGeometryOrImageryEmbedded": False,
        },
        "groundBellRefinement": {
            "referenceFile": "references/ground-bells-hedge-sketch.png",
            "centerLocalXZ": [-8.8, 31.8],
            "keys": 9,
            "arrangement": "3 by 3 silver keys, flush at 3 mm offset, slight gloss, 14 cm perimeter rain grate",
            "estimatedSizeMeters": 1.8,
            "hedges": {
                "westLocalXZ": [[-11, 31.6], [-14, 31.6], [-14, 34.7]],
                "laterEasternLocalXZ": [[-6.6, 31.6], [-3.6, 31.6], [-3.6, 34.7]],
                "interpretedHeightMeters": 0.85,
                "easternPavedLoopWidthMeters": 0.55,
            },
            "ground": "terrain-following, no step or elevated platform",
            "accuracy": "visual interpretation from user sketch and marked regions; dimensions, foliage and materials unmeasured",
        },
        "playHillsRefinement": {
            "referenceFile": "references/play-hills-sketch.png",
            "source": "user sketch, later hillside/pavement markers, retained DOP20",
            "centerLocalXZ": [46, 32],
            "previousCenterLocalXZ": [41.2, 32],
            "footprintBoundsLocalXZ": [36.8, 28.7, 55.2, 35.3],
            "easternPavementAerialPixelX": 1526,
            "hills": 3,
            "tube": {
                "axis": "north-south",
                "estimatedInnerDiameterMeters": 1.0,
                "estimatedOuterDiameterMeters": 1.1,
                "floor": "surrounding ground at both portals, not top of the pre-existing DGM bump",
                "mouths": "each angular edge intersected with the hillside, trimmed flush to the slope; uncapped passage",
                "terrain": "local cylindrical shader aperture in rendered DGM plus clipped grass triangles; original source heights unchanged",
            },
            "accuracy": "footprint aligned with aerial and user pavement limit; crest heights, slopes and tube dimensions are sketch estimates",
            "googleGeometryOrImageryEmbedded": False,
        },
        "easternSportsRefinement": {
            "source": "later user-marked satellite view compared with retained DOP20",
            "table": {
                "centerLocalXZ": [69.8, 3.0],
                "aerialPixel": [1599, 1265],
                "longAxis": "north-south",
                "estimatedSizeMeters": [2.74, 1.525, 0.76],
                "pavedIslandLocalXZ": [
                    [66.6, -1.2],
                    [74.1, -1.2],
                    [74.1, 6.8],
                    [66.6, 6.8],
                ],
                "benchesLocalXZ": [[73.3, 0.9], [73.3, 4.6]],
                "benchFacing": "west toward table",
            },
            "basketball": {
                "courtBoundsLocalXZ": [64.8, -24.4, 84.2, -15.0],
                "observed": "light ground markings and basket poles at opposite ends",
                "model": "terrain-following court and paint, boundary, center line/circle, keys/arcs, two inward-facing backboards with open rims and rope nets",
            },
            "accuracy": "footprints aerial-guided; detailed fixture dimensions and line geometry interpreted, not a normative competition court",
            "googleGeometryOrImageryEmbedded": False,
            "redGravelCourt": {
                "fieldBoundsLocalXZ": [64.4, -13.1, 84.6, 7.8],
                "playingBoundsLocalXZ": [64.8, -12.5, 84.2, -3.3],
                "ground": "red pebble/gravel, terrain-following surface with fine procedural bump grain, surrounding the separate table island",
                "paint": "white rectangular perimeter and central divider into two halves",
                "accuracy": "aerial footprint and user material annotation; exact aggregate and dimensions interpreted",
            },
        },
        "apronGardenRefinement": {
            "source": "later user-marked roof view and satellite reference, then no-gap wall correction",
            "boundsLocalXZ": [-14, 20, -7.70, 25.8],
            "eastBoundary": "follows surveyed west facade walls 59/71, with no paved strip between soil and school",
            "treeCenterLocalXZ": [-10.85, 22.9],
            "estimatedTreeHeightMeters": 5.7,
            "ground": "rough soil with low shrubs, adjoining apron paving cut around planting",
            "accuracy": "species, planting density, crown and bed boundaries interpreted; original DGM and building shell retained",
            "googleGeometryOrImageryEmbedded": False,
        },
        "benchGroveRefinement": {
            "referenceFile": "references/shaded-bench-group-sketch.png",
            "source": "later user-annotated satellite region between ground bells and S-shaped walkway, checked against retained DOP20",
            "centerLocalXZ": [11.5, 33.2],
            "estimatedGroundEW_NS_Meters": [17.6, 7.4],
            "ground": "five-sided dirt/mud floor, short dirt connections at west/east ends",
            "trees": {
                "rowsLocalZ": [30.3, 36.1],
                "columnsLocalX": [5, 11.5, 18],
                "count": 6,
                "estimatedHeightMeters": [6.38, 7.1],
                "canopy": "crowns lean inward over seats; dense hanging foliage wraps pentagon and reaches nearly to ground, outside the two entry gaps",
            },
            "benches": {
                "count": 4,
                "centerLocalX": [7.3, 15.7],
                "rowsLocalZ": [31.3, 35.1],
                "facing": "four inward-facing benches angled plus/minus 30 degrees around an open hexagon",
                "estimatedLengthMeters": 2.0,
            },
            "passage": "narrow east/west openings with approximately 1.3 m clear central passage; bushes close the remaining ends",
            "accuracy": "overall canopy region aerial-guided; exact trunk positions, bench dimensions, species and canopy shapes follow user sketch, not a planting survey",
            "googleGeometryOrImageryEmbedded": False,
            "bushOutlineLocalXZ": [
                [3, 29.5],
                [17.6, 29.5],
                [20.6, 33.2],
                [17.6, 36.9],
                [3, 36.9],
            ],
        },
        "fanBenchRefinement": {
            "referenceFile": "references/fan-bench-sketch.png",
            "source": "user sketch and annotated aerial, registered against retained DOP20",
            "aerialPixel": [1183.5, 1271.5],
            "centerLocalXZ": [-13.3, 4.3],
            "trunkHeightMeters": 1.9,
            "armsClockNorthUp": ["3:00", "4:30", "6:00", "7:30"],
            "armLengthsMeters": [2.15, 1.9, 1.45, 1.6],
            "seatHeightsMeters": [0.76, 0.62, 0.48, 0.34],
            "reservedBed": {
                "centerLocalXZ": [-11.6, 1.95],
                "sideMeters": 3,
                "finish": "unplanted soil with low stone border, reserved for later flower/hedge planting",
            },
            "accuracy": "hub aerial-registered; trunk, four bench profiles, height steps and planting dimensions interpreted from user sketch",
        },
        "aulaCellarAccessRefinement": {
            "source": "user-described cellar access and later marked alignment correction",
            "aulaSourceWallIndex": 23,
            "localAxes": "U south along Aula facade, Out west from wall",
            "estimatedBoundsU_Out": [0.15, 3.934861444, 3.55, 4.95],
            "estimatedDropMeters": 2.5,
            "steps": 13,
            "landingEndU": 1.35,
            "door": {
                "leaves": 1,
                "glazing": False,
                "estimatedWidthHeightMeters": [0.95, 2.02],
                "handle": "left when viewed from stairs looking north",
            },
            "alignment": "cellar mouth and upward terrace stair foot share the cross-line through fan-bench hub (-13.3,4.3); terrace stair run approximately 3.785 m",
            "terrain": "localized rendered DGM, grass, dirt and paving shader aperture only; source elevation and LoD2 files retained",
            "accuracy": "basement depth, step count, widths and hidden construction are user-guided estimates; no measured basement plan",
        },
        "yardPaintRefinement": {
            "source": "user-marked satellite area and retained DOP20",
            "fieldColumnsLocalX": [[-33.5, -28.3], [-26.8, -21.3]],
            "fieldRowsLocalZ": [[14, 19], [20.5, 26]],
            "finish": "faded blue-gray squares, rose northeast corner, six gray bars in opposite northwest/southeast corners, pale existing paving bands retained",
            "colors": {"blueGray": "#8b9b9b", "rose": "#9d827c", "stripe": "#6d7773"},
            "accuracy": "paint color and obscured boundaries are visual estimates, not surveyed markings",
        },
        "turnhalleStairSheltersRefinement": {
            "source": "user-marked HalleSchoolSports entrance",
            "sourceWallIndex": 110,
            "railColor": "#557c9c",
            "model": "two thin concrete tread/riser flights on slim inclined stringers, open shelter recesses underneath; central landing block remains solid",
            "inspectionComposition": "HalleSchoolEastEntrance",
            "accuracy": "blue finish and open recesses user-confirmed; slab, stringer dimensions and hidden supports interpreted",
        },
        "companionSandboxRefinement": {
            "source": "user-marked HalleSchoolWestGrounds placement, left/north of swing sandbox",
            "centerLocalXZ": [-25.7, 35.9],
            "estimatedSizeEW_NS_Meters": [4.6, 3],
            "polygonLocalXZ": [[-28, 34.4], [-23.4, 34.4], [-23.4, 37.4], [-28, 37.4]],
            "grassGapToSwingSandboxMeters": 1.5,
            "finish": "warm loose sand with matching timber edging, lawn cut out beneath the sand only",
            "accuracy": "fitted to marked space while retaining existing yard paving; dimensions and edging interpreted",
        },
        "perimeterFenceRefinement": {
            "referenceFile": "references/perimeter-fence-layout-reference.png",
            "sourceMapFile": "sources/perimeter-openstreetmap.xml",
            "sourceMapUrl": "https://api.openstreetmap.org/api/0.6/map?bbox=11.9157,51.4733,11.9208,51.4751",
            "schoolCampusWayId": 178706076,
            "grassFenceWayId": 203934727,
            "enclosures": 2,
            "commonDivider": "rendered once",
            "streetView": {
                "panoramaId": "3rv-5KJ7-8wIGPKqFlVuzg",
                "imageryDate": "2022-07",
                "headingDegrees": 124.26,
                "observed": "fifteen vertical bars between posts, horizontal rails and dense triangular spike comb on top",
            },
            "barsPerPanel": 15,
            "estimatedNominalPanelLengthMeters": 2.0,
            "panelFitting": "integer bays fitted to map boundary segments, original DGM heights retained",
            "estimatedTopRailHeightMeters": 1.72,
            "estimatedSpikeHeightMeters": 0.065,
            "estimatedPostHeightMeters": 1.84,
            "northForecourtOpeningLocalX": [-23.2, 45],
            "openingReason": "north entrance, alternate entrance, side access and lavender field remain open",
            "accuracy": "map outlines register enclosures, not individual posts; panel length, height and profiles are image estimates, not measured fence dimensions",
            "googleGeometryOrImageryEmbedded": False,
        },
        "southernCourtyardUpperWallRefinement": {
            "referenceFile": "references/inward-upper-wall-reference.png",
            "sourceWallIndices": [55, 58],
            "clarification": "only southern block inward-facing upper walls are blank; left/middle inner-yard block keeps windows",
            "lowerWindows": "four grouped openings retained on each corrected panel",
            "upperFinish": "solid white rendered source-wall polygon",
            "preserved": "other courtyard window rows, connector doors, stair glazing and roof clerestories",
            "originalSurveyAssetsModified": False,
        },
        "movieClockAndSolarRefinement": {
            "source": "user request for date-based movie time and astronomical sunlight",
            "implementation": "movieClock.ts, solarLighting.ts, AstronomicalLighting.tsx; deterministic frame/FPS mapping",
            "exampleStart": "2026-05-13T11:20:00+02:00",
            "timeZone": "Europe/Berlin",
            "solarLibrary": "suncalc 2.1.4",
            "coordinates": [LAT, LON],
            "bearingCorrection": "subtract local EPSG:25832 meridian convergence, computed by PROJ; X grid east and -Z grid north",
            "exampleReference": {
                "url": "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-05-13&coords=51.474116,11.9173178&tz=2",
                "localSunrise": "05:24",
                "localSunset": "20:54",
                "referenceOffsetHours": 2,
                "testToleranceSeconds": 90,
            },
            "solarDirections": "astronomical; twilight, sky colors and intensities are illustrative, not historical weather",
            "groundLimitation": "retained aerial texture contains baked photographic shadows",
            "calendar": {
                "coverageYear": 2026,
                "implementation": "schoolCalendar2026.ts",
                "sources": [
                    "https://mb.sachsen-anhalt.de/api/media/Ferienregelung_2024_bis_2030.pdf?collection=document",
                    "https://www.landtag.sachsen-anhalt.de/fileadmin/Downloads/Terminuebersicht/2027_Terminuebersicht_Ausschusssitzungen/Terminuebersicht_LT_Ausschuesse_2026.pdf",
                ],
                "filters": "weekends, state-wide public holidays and inclusive school breaks; unknown years explicit",
                "schoolSource": "https://www.sos-helmholtz.bildung-lsa.de/veranstaltungen-termine-/",
                "knownSchoolClosures": ["2026-11-30"],
                "uncertainty": "earlier 2025/26 movable closure days unverified; additional dates configurable",
                "bellTimetableSource": "user-provided eight-lesson table",
                "lessonsLocalTimes": [
                    ["07:30", "08:15"],
                    ["08:25", "09:10"],
                    ["09:30", "10:15"],
                    ["10:25", "11:10"],
                    ["11:20", "12:05"],
                    ["12:15", "13:00"],
                    ["13:30", "14:15"],
                    ["14:25", "15:10"],
                ],
                "bellEventsPerSchoolDay": 16,
                "audio": {
                    "asset": "school-bell.wav",
                    "source": "user-supplied school_bell.wav, authorized for project inclusion",
                    "sha256": "db79d91b9e8055f9c0711112bfbd000d9a2e0556193ab4643852e8ae0f892b37",
                    "copy": "byte-identical original; no conversion, normalization or processing",
                    "sampleFrames": 353325,
                    "sampleRateHz": 44100,
                    "channels": 2,
                    "encoding": "IEEE float32 WAV",
                    "durationSeconds": 353325 / 44100,
                    "measuredPeakDbFS": -0.104861322,
                    "playbackGain": 1,
                    "sequenceDuration": "ceil(recording duration times composition FPS), preserving complete tail",
                    "replaces": "earlier procedural placeholder",
                    "license": "user-authorized project inclusion; no separate public license supplied",
                },
                "bellAudioEnabled": "optional schoolBells prop, active in HalleSchoolBell and HalleSchoolSunPosition",
            },
            "upstreamDocs": [
                "https://www.remotion.dev/docs/flickering",
                "https://www.remotion.dev/docs/use-current-frame",
                "https://threejs.org/docs/pages/Timer.html",
                "https://threejs.org/docs/pages/DirectionalLight.html",
                "https://github.com/mourner/suncalc",
            ],
        },
        "residentialReconstruction": {
            "buildingIds": RESIDENTIAL_IDS,
            "sourceWallPanels": len(residential_facades),
            "glassStairFaces": sum(
                p["profile"] == "glass-stair" for p in residential_facades
            ),
            "triangularStairBays": 8,
            "sourceWallSelection": "north-facing WallSurface polygons, outward normal Z < -0.5; angled projection faces have abs(normal X) > 0.3",
            "masking": "exact per-building sourceTriangleOffsets; replacement extrusions have real window, basement vent and full-height glazing holes",
            "measured": "seven building footprints, wall outlines, eight stair-bay projections, orientations, base elevations and roofline",
            "estimated": {
                "storeyPitchMeters": 3.18,
                "windowHeightMeters": 1.45,
                "windowWidthsMeters": [1.7, 1.98],
                "renderWallDepthMeters": 0.2,
                "details": "five rows, mixed two/three-pane windows, tan reveals, sills, pleated curtains, selected roller shutters, turquoise half-level stair glazing, entrance joinery/intercom, number-3 address plaque, visible yellow stair rails, gray interlocking approaches, low pale-brick garden edges, hedges and refuse screen",
            },
            "limits": "opening sizes and schedule are scaled photo interpretations, not a measured floor plan or GDR standard. Interior flights/landings only suggest what is visible through glass. No exterior entry steps inferred. Unseen rear and end faces retain conservative source shells; only the number-3 plaque is transcribed.",
            "inspectionCompositions": [
                "HalleResidentialBlock",
                "HalleResidentialEntrance",
            ],
            "folder": "Halle/Residential",
            "referenceKey": "eastResidentialBlockReference",
            "googleGeometryOrImageryEmbedded": False,
        },
        "awoReconstruction": {
            "buildingIds": [
                "DEST_DESTLIKA00098Y3z",
                "DEST_DESTLIKA00098Y3x",
                "DEST_DESTLIKA00098Y3B",
                "DEST_DESTLIKA0000SG4D",
            ],
            "sourceWallProfiles": AWO_WALLS,
            "selectedWallCount": len(awo_facades),
            "architecturalRecord": "https://www.ak-lsa.de/objekt/awo-psychiatriezentrum-halle-saale/",
            "recordConfirms": "2020 three-storey extension with a rounded polygonal leaf-shaped plan, open courtyard and variable-width vertical panels in graded greens",
            "registration": "DOP20 leaf-shaped footprint directly south of the school; source wall vertices, elevations, inner courtyard and roof polygons retained",
            "measured": "new wing top local Y 20.078 m; main wall bases approximately 8.919-8.964 m; low foyer frontage 22.914 m with roof line 13.26 m",
            "observed": "three window rows, narrow and paired charcoal-framed lights, tall narrow glazing band, green strip cladding, pale return/courtyard/older wing, dark foyer, glazed entrance, access stairs/ramp and silver rails",
            "estimated": "window count/spacing, pane sizes, 6 cladding bands, strip widths and albedos, entrance position/width, 0.9 m approach rise, six risers, ramp and planter details; no measured opening/access schedule",
            "retainedPartyWalls": "no lower windows where another source building part adjoins; only exposed upper strips receive openings",
            "materials": "deterministic local geometry and vertex colors; no exterior photo textures or network assets; original survey shell retained outside the 49 selected panels",
            "inspectionViews": [
                "HalleAwoBuilding",
                "HalleAwoFacade",
                "HalleAwoEntrance",
            ],
            "googleGeometryOrImageryEmbedded": False,
        },
        "schoolWestMaterialCorrections": {
            "source": "explicit user annotations on HalleSchoolWestGrounds",
            "aula": "blue window framing on source west wall 23, #557c9c; other school joinery unchanged",
            "utilityShed": {
                "buildingId": "DEST_DESTLIKA0006lQgd",
                "userIdentification": "wooden utility storage room / Schuppen",
                "measured": "original footprint, elevations and roof retained",
                "estimated": "weathered timber tones and vertical board/grain pattern, dark felt-like roof finish",
            },
        },
        "aulaStairCorrection": {
            "placement": "south side near the outer west corner, parallel to the Aula facade; right in HalleSchoolAula",
            "centerDistanceOutFromFacadeMeters": 7.0,
            "evidence": "explicit user correction on annotated Studio previews; later HalleSchoolWest region shifts flight farther from building",
            "targetBrowserRegionXYWH": [510, 426.667, 62.667, 42],
            "targetViewportPixels": [845, 889],
            "frontEdge": "continuous west/front guardrail; no central front stair",
            "dimensions": "interpreted 12-riser flight, 3.6 m width; run now approximately 3.785 m to meet the fan-bench hub line, not surveyed",
            "laterAlignment": "ground ends of terrace and cellar stairways share the transverse line through fan bench local X/Z (-13.3,4.3)",
        },
        "sharedWestSouthEntranceDesign": {
            "source": "references/west-entrance-reference.png",
            "observed": "white-framed glazed double leaves with fixed left/right sidelights, horizontal cross rails and a flush paved approach",
            "userConfirmed": "same door design on south side; no step before these entrances",
            "modelChanges": "shared joinery, no raised approach pads, no projecting bottom frame or foundation strip crossing doorway",
            "estimated": "3.20 m west / 3.24 m south width, 2.40 m height, 0.12 m recess, cross-rail heights, hardware and kick-plate sizes",
            "notModeled": ["vehicle", "people"],
        },
        "northHallwayReconstruction": {
            "level": "main entrance level, explicitly confirmed by user",
            "localWorldFloorY": 10.367,
            "windowRegistration": "existing north middle-row openings; selected panes transparent",
            "observed": [
                "gray-green square tiles and ribbed ivory guide strip",
                "burgundy doors and sills, held-open glazed fire doors",
                "white radiators, noticeboards, linear ceiling fittings, conduit, detector, exit sign and high table",
            ],
            "estimated": "31.9 m length, 2.76 m width, 2.67 m height, eastern-wing placement, interior door schedule, portal and guide-branch positions; no measured interior plan",
            "scope": "one corridor plus a short entrance-lobby floor connection; not full classrooms or entrance circulation",
            "imageOverlaysNotModeled": ["logo", "arrow", "subtitles"],
            "camera": "deterministic 24-second route with 0.15 m obstacle clearance checks",
        },
        "northEntranceHardware": {
            "source": "user-provided entrance and plaque close-ups",
            "signLines": [
                "Landesbildungszentrum",
                "für Blinde und Sehbehinderte",
                "„Hermann von Helmholtz“",
                "Oebisfelder Weg 2",
            ],
            "observed": "three-panel entrance with outer red pull handles, recessed mail slot, separate bell and camera/intercom, linear canopy fittings",
            "accuracy": "hardware positions and sizes are scaled photo estimates",
        },
        "westFacadeReconstruction": {
            "sourceWallIndices": list(WEST_WALLS),
            "sourceOrder": "WallSurface exterior traversal in buildings-lod2.gml, zero-based",
            "sourceWallTrianglesReplacedAtRenderTime": sum(
                len(p["sourceTriangleOffsets"]) for p in west_facades
            ),
            "measured": "wall outlines, gable slopes, orientations, elevations and Aula frontage",
            "westHallUse": "Aula (user-confirmed); no interior modeled",
            "observed": "large subdivided Aula glazing, raised terrace, west corridor entrance, pale mostly solid teaching-block gables",
            "estimated": "ten glazing bays, mullion/transom sections, corridor door dimensions and window bands, terrace depth, tiling, guardrails and twelve-step access flight",
            "terraceHeightEvidence": {
                "source": "DOM1 samples over platform, DGM1 for adjacent terrain",
                "sampleLocalXZ": [
                    [-19, -12],
                    [-21, -12],
                    [-19, -7],
                    [-21, -7],
                    [-19, -2],
                    [-21, -2],
                ],
                "sampleDOMLocalY": [10.80, 10.87, 10.90, 10.84, 10.86, 10.73],
                "approximateDeckLocalY": 10.85,
                "heightUncertaintyMeters": 0.3,
                "caveat": "1 m surface samples; nearby roof edges and objects contaminate DOM. Not a surveyed terrace elevation.",
            },
            "groundsAnnotations": {
                "source": "user-annotated west Google Maps screenshot, 845 x 889 CSS viewport",
                "modeledInWestGrounds": [
                    {
                        "name": "southwest sandbox with green shade",
                        "browserRegionXYWH": [462, 537.333, 137.333, 203.333],
                    },
                    {
                        "name": "second western sandbox",
                        "browserRegionXYWH": [322, 618.667, 117.333, 108.667],
                    },
                ],
                "positions": "original browser regions retained; see westGroundsReconstruction for DOP20 metric registration",
            },
            "referenceUrls": [
                "https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf#page=10",
                "https://www.moderne-regional.de/fachbeitrag-ddr-schulbau/",
            ],
            "visualReference": "user-annotated west oblique image; visual observation only",
            "googleGeometryOrImageryEmbedded": False,
        },
        "southFacadeReconstruction": {
            "sourceWallIndices": list(SOUTH_WALLS),
            "sourceOrder": "WallSurface exterior traversal in buildings-lod2.gml, zero-based",
            "measured": "wall outlines, facade lengths, elevations, orientations and roof junctions",
            "observed": "two bands on southern teaching block, three double-door entrances each flanked by fixed left and right glazing, exposed middle-block classroom rows and pale hall-end returns",
            "estimated": "fifteen window modules, pane counts, opening heights, door dimensions and recesses, hardware, thresholds and cladding joints; pixelated aerial and user confirmation, not an opening survey",
            "entrances": 3,
            "doorLeavesPerEntrance": 2,
            "fixedSidelightsPerEntrance": 2,
            "referenceUrls": [
                "https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf#page=10",
                "https://www.moderne-regional.de/fachbeitrag-ddr-schulbau/",
            ],
            "visualReference": "user-rotated Google Maps south oblique, closer view and annotated screenshot; visual observation only",
            "googleGeometryOrImageryEmbedded": False,
        },
        "glazingRendering": {
            "implementation": "WebGL MeshPhysicalMaterial transmission and local PMREM cubemap reflections; not path tracing",
            "scope": "all explicitly modeled school, entry, courtyard, retained roof-band, hallway, AWO, residential and van panes",
            "geometryCorrections": [
                "north door stiles and rails replace opaque full-leaf upper backing",
                "actual body and gasket apertures at seven van panes",
                "roof source step infill removed only on exact offsets; steps 47/94 glazed, 74 plain white",
                "remaining unrefined school returns use plain plaster instead of painted windows",
            ],
            "dayNight": "identical glass from both sides; lighting contrast determines apparent transparency; modeled corridor lights enabled below solar altitude 4 degrees",
            "limitations": "raster transmission and shared approximate local reflection; most interiors unmodeled; baked aerial shadows remain",
            "documentation": "RENDERING_GLASS.md",
        },
        "southernRoofStepCorrection": {
            "sourceWallIndex": 74,
            "sourceTriangleOffsets": [1917, 1926],
            "appearance": "plain white across complete user-marked from-to span",
            "retainedGlazedSteps": [47, 94],
            "originalSurveyAssetsModified": False,
        },
        "westYardPhotoRefinement": {
            "source": "references/west-van-wall-reference.jpg",
            "originalFile": "IMG20250329100935.jpg",
            "originalSha256": "cba0a3f6cbbb9885d904ee908b21e1ee6e79635db6c575daa62596de3886c6a1",
            "windowWall": 51,
            "windowConfiguration": "four low-profile single lights high on ground floor; 0.60 m high, bottom 2.65 m above source base; rest white",
            "paving": "warm gray 2:1 herringbone pavers, pale slab walking strip and thin muted brown borders, terrain-following",
            "lantern": {
                "centerLocalXZ": [-9.2, 19.1],
                "userCorrection": "moved 2.1 m left in west-looking yard view, closer to school wall",
                "poleHeightMeters": 4.35,
                "northProjectionMeters": 0.18,
                "head": "same SchoolLanternHead mesh as north entrance",
            },
            "inspectionCover": {
                "centerLocalXZ": [-11.8, 13.1],
                "radiusMeters": 0.31,
                "squarePaverCollarMeters": 1.0,
                "grade": "flush with terrain-following paving",
            },
            "estimated": "opening dimensions, paving dimensions/colors/bonds and fixture locations/heights, interpreted from photo and aerial; not a measured site plan",
            "photoOnlyReference": True,
            "originalSurveyAssetsModified": False,
        },
        "transitGlazingReadability": {
            "panes": 7,
            "materials": "physical mildly tinted dielectric glass with scene reflection probe",
            "opaqueBacking": "body and gasket geometry have actual apertures",
            "interior": "interpreted dark lining, dashboard, two front seats and steering wheel; exact upholstery and passenger seating unverified",
            "rubberSeals": "linear paths following actual windshield/cab pane edges, without curve overshoot",
        },
        "uniformSchoolPathTheme": {
            "inventoryFiles": [
                "SCHOOL_PATH_INVENTORY.md",
                "SCHOOL_PATH_INVENTORY.json",
            ],
            "beforeEditWestPolygons": 83,
            "mappedSchoolFootways": 14,
            "centerColumns": 4,
            "centerColor": "#b8b2a7",
            "edgeColor": "#8f766c",
            "junctionColor": "#dedbd0",
            "westWhiteJunctions": 15,
            "footprints": "narrow garden widths retained; centers and grid origins fit four columns",
            "frontage": "south and east circulation plus three south entrance links and south vehicle approach",
            "preserved": "sports, sand, dirt, timber, public roads and neighboring sites",
        },
        "perimeterPlantingRefinement": {
            "source": "later user aerial and Street View references, mapped school enclosure, local DOM1/DGM1",
            "sides": ["west", "south", "east"],
            "heightSupportedCandidates": len(perimeter_trees),
            "candidateHeightMethod": "local DOM1 neighborhood peak minus DGM1; 4-30 m accepted",
            "interpreted": "candidate trunk positions, species, crowns, low foliage and density",
            "clearances": "paths, sandboxes, buildings, duplicate trees; gate corridor includes crown overhang",
            "southGate": {
                "centerLocalX": -15.5,
                "widthMeters": 4.0,
                "state": "closed double gate with a clear planting-free approach beside zebra crossing",
            },
            "originalSurveyAssetsModified": False,
        },
        "entranceJoineryRevision": {
            "reference": "references/entrance-joinery-revision.png",
            "inventoryFiles": [
                "SCHOOL_ENTRANCE_INVENTORY.md",
                "SCHOOL_ENTRANCE_INVENTORY.json",
            ],
            "groups": {"west": 1, "south": 3, "courtyard": 8},
            "activeDoorLeaves": 24,
            "layout": "three transom panes above full-height sidelights and two two-light door leaves; white frames",
            "dimensions": "existing opening widths/heights, recesses, floor connections and source triangle masks retained; drawing sets topology, not surveyed dimensions",
            "handles": "paired red D-shaped pulls on both faces; shared #c52d30 finish",
            "otherGlassEntrances": "red handles only: east gym, east connector, main north and alternative north vestibule",
            "excluded": "solid Aula cellar, north cellar/service and north-ramp doors; interior, vehicle and neighboring-building doors",
            "originalSurveyAssetsModified": False,
        },
        "proceduralFoliage": {
            "generator": "@dgreenheck/ez-tree",
            "exactVersion": "1.1.0",
            "source": "https://github.com/dgreenheck/ez-tree/tree/v1.1.0",
            "geometryLicense": "MIT; foliage/EZ-TREE-LICENSE.txt",
            "geometry": ["foliage/trees.json", "foliage/trees.bin"],
            "variants": 4,
            "detailLevels": 3,
            "textures": "project-authored leaf-0/1/2.png and bark.png from scripts/draw-school-foliage-textures.py; no upstream demo imagery",
            "placement": "existing root/height data and removed-tree/gate filters retained",
            "wind": "shared frame-derived root sway and leaf flutter in surface/depth/distance shaders, not mechanical simulation",
            "renderer": "existing WebGL PCF shadows; no path tracer enabled",
        },
        "southDrivewayCorrection": {
            "centerLocalX": -15.5,
            "straightWidthMeters": 3.2,
            "northLocalZ": 27.6,
            "flareNorthLocalZ": 43.8,
            "gateCenterLocalX": -15.5,
            "gateWidthMeters": 4.0,
            "pavedApronSouthLocalZ": 47,
            "gatePosition": "on retained mapped fence near local Z 44.96",
            "interpretation": "later user correction: move whole gate and driveway east/right of crossing, leaving planted separation; crossing, sandboxes and bench unchanged",
            "reference": {
                "panoramaId": "Ye2iv7P9QBn8cc-shKCbtA",
                "date": "July 2022",
                "headingDegrees": 307.28,
                "observation": "vehicle gate east of crossing, separated by planted fence section",
                "googleImageryEmbedded": False,
            },
        },
        "runningTrackRefinement": {
            "sources": [
                "orthophoto.jpg",
                "user-supplied Google Maps satellite reference",
            ],
            "registrationReport": "references/running-track-registration.json",
            "alignmentOverlay": "references/running-track-alignment.png",
            "centerLocalXZ": [84.1, 1.65],
            "rotationRadians": -0.0274,
            "centerlineExtentMeters": [43.1, 63.5],
            "totalWidthMeters": 3.2,
            "bendCenterlineRadiiMeters": {"north": 5.1, "south": 4.2},
            "surface": "four red straights, four aqua-green bends; follows original terrain triangles",
            "paint": "continuous white center divider plus white transverse entry, midpoint and exit marks on each bend",
            "alignment": "twenty interpreted visible straight-band anchors and six red/green transition anchors; tighter south bends improve source-image fit; compare retained report/overlay",
            "accuracy": "image estimates from 0.2 m DOP20, with tree-shadow/edge uncertainty; no normative track dimensions or survey-accuracy claim",
            "preserved": "source rasters, original tree positions, court/table/bench fixtures; introduced low shrubs kept off lanes",
            "inspectionComposition": "HalleSchoolRunningTrack",
            "originalSurveyAssetsModified": False,
        },
        "perimeterAudit": {
            "report": "SCHOOL_PERIMETER_AUDIT.md",
            "directory": "references/perimeter-audit/",
            "kind": "read-only layout-footprint and independent DOP20/DOM1 canopy review",
            "treeCounts": "99 filtered rendered placements in campus/5m context; 57 canopy candidates/groups, not verified trunks",
            "limitations": "imagery dates unconfirmed; merged/low/occluded crowns and apex/trunk displacement; flags do not authorize placement changes",
            "modelOrSourceAssetsChanged": False,
        },
        "approvedCourtyardNorthTrees": {
            "registration": "references/courtyard-north-tree-registration.json",
            "heights": "references/courtyard-north-tree-heights.json",
            "overlay": "references/courtyard-north-tree-additions.png",
            "preservation": "references/courtyard-north-preservation.json",
            "count": 12,
            "courtyards": 3,
            "north": 9,
            "method": "interpreted DOP20 crown centers; local DOM1 apex peak minus root DGM1, excluding source roof samples",
            "uncertainty": "C004/C007 treated as one broad crown; roots/crown spread interpreted, imagery dates may differ; other audit flags remain manual",
            "existingTreeArraysChanged": False,
            "originalSurveyAssetsModified": False,
        },
        "sportsSideFixtures": {
            "registration": "references/sports-side-fixtures-registration.json",
            "overlay": "references/sports-side-fixtures-alignment.png",
            "benchCenterLocalXZ": [49.25, 7.2],
            "benchFacing": "east (+X), long axis north-south",
            "binCenterLocalXZ": [49.25, 8.65],
            "binSide": "south end, left in SportsTable",
            "coverCenterLocalXZ": [82.0, 5.4],
            "interpretation": "user-corrected bench faces east, bin beside south end; 0.2 m south bench shift for wall clearance; flush gray cover on gravel in Sports; dimensions/materials interpreted from coarse aerial",
            "existingCourtTableBenchesChanged": False,
            "originalSurveyAssetsModified": False,
        },
        "sportsFieldDetails": {
            "cornerGarden": {
                "registration": "references/sports-corner-garden-registration.json",
                "inspectionComposition": "HalleSchoolSportsCorner",
                "layout": "sportsCornerGardenLayout.ts",
                "benches": {
                    "centersLocalXZ": [[51.6, -26.7], [51.6, -24.0]],
                    "lengthMeters": 1.8,
                    "facing": "east, toward sports field",
                    "base": "each leg meets retained terrain",
                },
                "shrubs": {
                    "count": 21,
                    "heightsMeters": [0.55, 1.65],
                    "type": "dense layered low/tall shrubs with existing pinned foliage, deterministic wind and matched shadow deformation",
                },
                "interpretation": "user-marked pocket north of Turnhalle; sizes, bed outline, species and spacing are estimates",
                "preserved": "existing bin, tree roots/heights, path, track, buildings, terrain and gate",
            },
            "schoolLitterBins": {
                "registration": "references/school-litter-bins-registration.json",
                "markerAnchors": "references/school-litter-bin-marker-anchors.json",
                "overlay": "references/school-litter-bins-alignment.png",
                "sharedModel": "LitterBin.tsx",
                "newCopies": 7,
                "totalIncludingOriginalSportsBin": 8,
                "source": "seven user-numbered Google aerial markers, registered to retained DOP20 plan",
                "placement": "terrain-mounted; south entrance apertures, van, fence and car-gate approach kept clear; number 5 beside west end of existing south bench",
                "accuracy": "image/user-guided estimates; no survey claim; no Google image pixels embedded",
                "originalSurveyAssetsModified": False,
            },
            "sources": ["orthophoto.jpg", "later user-marked RunningTrack screenshots"],
            "registrationReport": "references/sports-field-details-registration.json",
            "alignmentOverlay": "references/sports-field-details-alignment.png",
            "longJump": {
                "pitCenterLocalXZ": [91.45, -22],
                "pitWidthLengthMeters": [6.2, 8.3],
                "runwayWidthLengthMeters": [2.4, 25.5],
                "rotationRadians": -0.0274,
                "finishAquaLengthMeters": 5,
                "paint": "continuous white outer lines and center divider",
                "connection": "runway directly joins north sand pit without curb across run-in; gray covered pit in aerial rendered as user-requested sand",
            },
            "trampoline": {
                "centerLocalXZ": [99.2, -2.1],
                "widthLengthMeters": [5, 7.8],
                "borderWidthMeters": 0.28,
                "borderHeightMeters": 0.035,
                "bedHeightMeters": 0.012,
                "finish": "deep brown border; dense black real strand mesh, approximately 16 mm pitch; dark shallow backing; terrain-following, no tall legs",
            },
            "soccerGoals": {
                "centerLocalXZ": [[68.0, 20.0], [94.0, 19.2]],
                "widthHeightDepthMeters": [5, 2, 1.4],
                "orientation": "opposing, across southern field",
                "model": "white frames, open mouths, actual side/roof/back net cords",
            },
            "accuracy": "long-jump outline fitted to interpreted DOP20 anchors; hidden connection, colors, trampoline and goal dimensions/positions are visual estimates, not measured/normative dimensions",
            "preserved": "source rasters/terrain, original tree positions and heights, existing court/table/bench fixtures and outer running loop; introduced low shrubs excluded",
            "unidentifiedFixture": "small white angular object by western sports path; do not assign an identity without ground-level evidence",
            "inspectionCompositions": [
                "HalleSchoolRunningTrack",
                "HalleSchoolTrampoline",
            ],
            "originalSurveyAssetsModified": False,
        },
        "zerbsterSouthScreen": {
            "buildingId": "DEST_DESTLIKA0000SG2W",
            "sourceWallIndex": 4,
            "sourceTriangleOffsets": zerbster_south_facade["sourceTriangleOffsets"],
            "userCount": {"levels": 10, "panelsAcross": 5},
            "panels": 50,
            "panelApertures": "four downward tapered slots, four upward tapered slots and three elongated diamonds; 11 actual holes",
            "references": [
                "references/zerbster-south-street-reference.png",
                "references/zerbster-south-height-reference.png",
                "references/zerbster-screen-panel-reference.png",
            ],
            "observed": "July 2022 user-supplied Street View screenshots and panel close-up; white patterned south end wall northwest of school",
            "measured": "source wall outline, orientation and elevation; main south face approximately 16.75 by 30.43 m",
            "estimated": "panel dimensions fitted to user count; aperture proportions, 0.23 m screen depth, 0.40 m glazing recess, joints, white finish and partial blinds",
            "glazing": "physical dielectric glass behind actual perforated geometry; conservative dark room recess",
            "preserved": "all other source faces, roof and taller rooftop volume; raw survey assets unchanged",
            "referencePixelsUsedAsFacadeTexture": False,
            "originalSurveyAssetsModified": False,
            "inspectionCompositions": [
                "HalleZerbsterSouth",
                "HalleZerbsterScreenDetail",
            ],
        },
        "turnhalleInteriorReconstruction": {
            "date": "2016-03-15",
            "sourceDirectory": "Private source media (not distributed)",
            "inventory": "references/turnhalle-20160315/footage-inventory.json",
            "clipsInventoried": 30,
            "gymClips": 18,
            "gymVideoSeconds": 112.45,
            "preservedFrames": 57,
            "originalStill": "references/turnhalle-20160315/20160315_084818-original.jpg",
            "userSketch": "references/turnhalle-inner-wall-sketch.png",
            "registration": "east hall RoofSurface 34 and facade 110; existing east entry landing; interpreted west corridor allocation 2.1 m",
            "clearRoomApproxMeters": [9.9, 18.0],
            "sharedModel": "SchoolGymInterior.tsx / schoolGymLayout.ts",
            "map": [
                "references/turnhalle-20160315/turnhalle-plan.svg",
                "references/turnhalle-20160315/turnhalle-layout.json",
            ],
            "scope": "permanent glazing, paneling, vents, climbing ladder and cover leaves, raised wall bars, two baskets, court lines, ceiling lights and observed doors",
            "excludedByUser": [
                "occasional mats",
                "vaulting horse/box",
                "springboards",
                "balls and activity props",
                "people and puppets",
                "hanging ropes and upper brackets from first map",
            ],
            "accuracy": "registered visual reconstruction from overlapping frames and still; interior dimensions and offsets estimated; no structure-from-motion or calibrated photogrammetric survey",
            "documentation": "TURNHALLE_INTERIOR.md",
            "originalSurveyAssetsModified": False,
        },
        "schoolBuildingType": {
            "name": "Typenschulbau Halle Atrium",
            "siteIdentification": "user-provided project classification",
            "typeReference": "https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf#page=10",
            "printedPages": [21, 22],
            "historicalReference": {
                "name": "Typ Trauzettel / Trauzettelschule",
                "referenceUrl": "https://www.moderne-regional.de/fachbeitrag-ddr-schulbau/",
                "municipalCorroboration": "https://halle.de/fileadmin/user_upload/gs_andersen_stark3.pdf",
                "chronology": "user proposed 1965/66; the type predates this (first school 1963); exact construction year of this site not independently confirmed",
                "distinction": "not Erfurt Schulbaureihe 66 or the compact Dresden Atrium variant",
            },
            "eastRibbedHallUse": "Turnhalle, confirmed by user on east-view screenshot",
            "westRibbedHallUse": "Aula, confirmed by user on annotated west-view screenshot",
            "use": "architectural consistency; retain measured site geometry and documented renovations over nominal type dimensions",
        },
        "eastFacadeReconstruction": {
            "sourceWallIndices": list(EAST_WALLS),
            "sourceOrder": "WallSurface exterior traversal in buildings-lod2.gml, zero-based",
            "measured": "wall outlines, gable slopes, orientations, elevations and hall bay span",
            "estimated": "ten tall hall glazing bays, solid lower infill, central double doors, split entrance stairs, upper glazed central gable and connector bands; no measured opening schedule",
            "eastHallUse": "Turnhalle (user-confirmed); no interior modeled",
            "reference": "user-rotated Google Maps east oblique and annotated screenshot; visual observation only",
            "googleGeometryOrImageryEmbedded": False,
        },
        "courtyardFacadeReconstruction": {
            "sourceWallIndices": list(COURTYARD_WALLS),
            "sourceOrder": "WallSurface exterior traversal in buildings-lod2.gml, zero-based",
            "sourcePanelCount": len(courtyard_facades),
            "courtyards": 4,
            "sourceWallTrianglesReplacedAtRenderTime": sum(
                len(p["sourceTriangleOffsets"]) for p in courtyard_facades
            ),
            "groupedOpenings": 140,
            "typeReference": "https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf#page=10",
            "measured": "wall outlines, base elevations, orientations and roof junctions",
            "estimated": "two-/three-row profiles, bay counts, glazing subdivisions, sill heights, frame sections and colors; obscured faces inferred from oblique site evidence and type plans",
            "method": "extruded source polygons with fitted holes and recessed glazing; retain unrelated source walls",
            "googleGeometryOrImageryEmbedded": False,
        },
        "schoolRoofReconstruction": {
            "sourceBuilding": "DEST_DESTLIKA0000SG35",
            "hallRoofSurfaceIndices": [11, 34],
            "sourceOrder": "RoofSurface exterior traversal in buildings-lod2.gml, zero-based",
            "sourceTrianglesReplacedAtRenderTime": 12,
            "otherSourceRoofTrianglesRetained": 103,
            "baysPerHall": 10,
            "maximumAddedReliefMeters": 0.395,
            "observedLayoutSources": [
                "orthophoto.jpg",
                "user-provided oblique school view",
            ],
            "referenceUrls": [
                "https://www.kmk.org/fileadmin/Dateien/veroeffentlichungen_beschluesse/1999/1999_01_01-Typenschulbauten-4-Gebaeudekatalog.pdf#page=10",
                "https://bauarchivddr.bbr-server.de/bauarchivddr/archiv/dokumente/2-schulen-atriumtypen.pdf",
                "https://wohn-komplex.de/events/hp-schalen-baukulturelles-erbe-2/",
            ],
            "measured": "hall footprints and underlying roof slopes; other roof surfaces and clerestory step heights",
            "estimated": "hall shell curvature, joint caps, copings, drainage details, membrane finish and clerestory glazing divisions; no confirmed HP subtype",
            "originalSurveyAssetsModified": False,
        },
        "facadeReferences": [
            {
                "url": "https://commons.wikimedia.org/wiki/File:HAL-Neustadt_Helmholtzschule.JPG",
                "author": "Catatine",
                "date": "2019-01-25",
                "side": "north (confirmed by user)",
                "localFile": "north-facade-reference.jpg",
                "license": "CC BY-SA 4.0",
                "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
                "use": "original retained unchanged; complete mural boundary and uncovered edge/bottom pixels for mural-stitched.png",
            },
            {
                "source": "user-supplied north hallway image",
                "localFile": "references/north-hallway-reference.png",
                "level": "main entrance level (user-confirmed)",
                "use": "original retained unchanged; photo-guided corridor reconstruction; source logo/arrow/subtitles not modeled",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-supplied north entrance photograph",
                "localFile": "references/north-entrance-detail-reference.png",
                "use": "original retained unchanged; entrance panels, handles, canopy lights, rails and hardware arrangement; people and logo not modeled",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-supplied north entrance plaque crop",
                "localFile": "references/north-entrance-plaque-reference.png",
                "use": "original retained unchanged; exact sign text, recessed mailbox, bell and intercom",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-supplied west entrance photograph",
                "localFile": "references/west-entrance-reference.png",
                "use": "original retained unchanged; shared west/south door design and step-free approach; vehicle and people ignored",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-supplied window grouping sketch",
                "localFile": "references/window-grouping-reference.png",
                "use": "original retained unchanged; four-over-two grouping on regular west/south/east units; north excluded by user",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-supplied climbing frame sketch",
                "localFile": "references/climbing-frame-sketch.png",
                "use": "original retained unchanged; timber tower, boxed platform, ladder, red rope grid, metal slide and cardinal directions in marked western sand area",
                "license": "user-supplied reference; no additional reuse license asserted",
            },
            {
                "source": "user-confirmed north Google Street View",
                "url": "https://www.google.com/maps/@51.4745102,11.9174375,85a,75y,130.64h,88.04t/data=!3m7!1e1!3m5!1s2YAMLHChpqBeXk5lPqVH_g!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D1.9572192962447872%26panoid%3D2YAMLHChpqBeXk5lPqVH_g%26yaw%3D130.63883969462287!7i16384!8i8192",
                "imageryDate": "2022-07",
                "side": "north (confirmed by user)",
                "observations": [
                    "three white-framed window rows, shorter lower windows",
                    "middle/lower bands stop before the upper band at the western end",
                    "clearer entrance railings, yellow stair nosings, bike hoops, yellow rocks, paving and manhole",
                ],
                "use": "visual reference for subsequent north/grounds refinements; no panorama imagery downloaded or embedded",
            },
            {
                "url": "https://www.sos-helmholtz.bildung-lsa.de/schule/geschichte/",
                "evidence": "school reports entrance artwork as 3 m by 6.5 m; useful photo scale anchor",
            },
            {
                "source": "user-supplied Google Maps oblique screenshot",
                "use": "visual reference for school facade rhythm and roof appearance; no tiles or mesh extracted",
            },
            {
                "source": "user-supplied mural detail photographs",
                "localFiles": [
                    "references/mural-left-detail.png",
                    "references/mural-right-detail.png",
                ],
                "use": "originals retained unchanged; registered detail pixels cover about 85% of mural-stitched.png; no generative fill",
                "registrationReport": "mural-stitch.json",
                "rebuildScript": "scripts/stitch-school-mural.py",
            },
        ],
        "northApproachRegistration": {
            "source": "orthophoto.jpg",
            "imagePixels": [2500, 2500],
            "metersPerPixel": 0.2,
            "pixelOrigin": "top-left; north-up",
            "coverCenterPixels": [1296.8, 1064.2],
            "coverCenterLocalXZ": [9.36, -37.16],
            "rockCentersPixels": [
                [1268.33, 1064.5],
                [1274, 1064.5],
                [1323.5, 1061.67],
                [1316.83, 1061.5],
            ],
            "positionUncertaintyMeters": 0.2,
            "dimensions": "photo estimates; 0.62 m cover diameter; not surveyed fixtures",
        },
        "entrancePaving": {
            "sources": ["orthophoto.jpg", "north-facade-reference.jpg"],
            "method": "photo/aerial interpretation aligned with surveyed facade; terrain-following beveled tile geometry",
            "slabColumns": 14,
            "centralWidthMeters": 7.12,
            "sidewalkWidthMeters": 2.1,
            "brickPitchMeters": [0.105, 0.21],
            "patterns": [
                "square concrete slabs",
                "small brown-gray stone side bands",
                "square small-stone manhole inset",
                "staggered rectangular sidewalk and bike-pad pavers",
                "segmented street curb",
            ],
            "accuracy": "fixture registration follows DOP20; detailed boundaries, tile dimensions, colors and grates remain photographic estimates, not normative or surveyed",
        },
        "measurementPriority": [
            "official georeferenced LoD2/DGM/DOM geometry",
            "other municipal records and building plans",
            "georeferenced imagery and scaled photographs",
            "applicable DDR TGL/DIN standard only when building type is established",
        ],
        "estimates": [
            "north school facade uses explicit photo-derived pane bands, with a shorter lower row; 0.82 m pitch is provisional, not surveyed or norm-derived",
            "north entrance is registered to the surveyed 7.437 m frontage; opening heights, 14 interpreted risers, 2.12 m stair rise, landings and blue rails are photo-based estimates",
            "neutral facade materials on other buildings pending photos",
            "tree crown shapes and radii; heights sampled from DOM1 minus DGM1",
        ],
        "zebraCrossingRefinement": {
            "source": "user-marked July 2022 Street View, panorama 3v9UTXAqt4ThDovjvCJHSw, heading 88.02 degrees; compared with retained DOP20",
            "referenceFile": "references/zebra-crossing-sign-reference.png",
            "centerLocalXZ": [-22.099, 53.932],
            "aerialPixel": [1139.505, 1519.66],
            "roadEastTangentXZ": [0.9994721, -0.0324897],
            "stripeCount": 7,
            "stripeWidthMeters": 0.5,
            "stripeGapMeters": 0.5,
            "stripeLengthMeters": 3.0,
            "signs": {
                "format": "VZ 350, 750 x 750 mm",
                "roadsideCount": 2,
                "curvedMastOverheadCount": 1,
                "bothFaces": True,
                "overheadMinimumRoadClearanceMeters": 5.0,
                "roadsideBottomHeightMeters": 2.1,
                "nominalFlatPlateThicknessMeters": 0.003,
                "overheadBoxDepthMeters": 0.12,
            },
            "dimensionReferences": [
                {
                    "url": "https://www.swarco-dambach-shop.de/fussganger",
                    "supports": "VZ 350-10/-20 and illuminated 350-40, 750 x 750 mm, curved Peitschenmast installation with 5.00 m clearance",
                },
                {
                    "url": "https://anwendungen.bielefeld.de/bi/getfile.asp?id=607028&type=do",
                    "supports": "RMS description of Zeichen 293: 0.50 m stripes, 0.50 m gaps, at least 3.0 m depth",
                },
                {
                    "url": "https://www.dinmedia.de/de/norm/din-en-12899-1/97988189",
                    "supports": "DIN EN 12899-1 covers fixed vertical road traffic signs and essential components; sign format dimensions are recorded separately from manufacturer/VzKat references",
                },
            ],
            "accuracy": "marking center and rotation aerial-registered; nominal sign/stripe dimensions researched; mast curve, roadside post heights, plate details and placement offsets are image estimates; original terrain retained",
            "inspectionComposition": "HalleSchoolZebraCrossing",
            "googleGeometryOrImageryEmbedded": False,
        },
        "tallerApronShrubsRefinement": {
            "source": "later user-marked HalleSchoolApronGarden low bed",
            "count": 5,
            "centerLocalXZ": [
                [-12.6, 21.2],
                [-9.2, 21.25],
                [-13.0, 24.2],
                [-11.3, 25.0],
                [-8.75, 24.1],
            ],
            "estimatedHeightsMeters": [1.45, 1.7, 1.28, 1.55, 1.35],
            "model": "individual irregular green shrubs rise out of retained low groundcover; central tree and original bed/wall boundary preserved",
            "accuracy": "density, species, colors and plant dimensions are visual estimates",
        },
        "noStandardDimensionsUsed": False,
        "noStandardBuildingDimensionsUsed": True,
        "standardDimensionExceptions": ["zebra crossing signs and markings"],
        "limitations": [
            "LoD2 has generalized roof geometry and no surveyed facade openings",
            "aerial image contains existing shadows and perspective displacement on roofs",
            "OSM and state data may have different survey dates; retrieval date is not survey date",
            "500 m crop cuts buildings at the boundary",
            "source height accuracy follows source product specifications; mesh decimals do not imply millimeter accuracy",
        ],
        "files": {
            str(p.relative_to(OUT)).replace("\\", "/"): {
                "bytes": p.stat().st_size,
                "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
            }
            for p in OUT.rglob("*")
            if p.is_file() and p.name != "sources.json"
        },
    }
    private_manifest = private_root() / "neighborhood/sources.json"
    private_manifest.parent.mkdir(parents=True, exist_ok=True)
    private_manifest.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    manifest = public_source_manifest(manifest, OUT)
    (OUT / "sources.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(
        f"Imported {len(buildings)} buildings, {len(trees)} mapped trees, {len(paths)} mapped paths."
    )
    print(
        f"Terrain {heights.min():.2f}–{heights.max():.2f} m; {SIZE} × {SIZE} m; local origin elevation {base} m."
    )


if __name__ == "__main__":
    main()
