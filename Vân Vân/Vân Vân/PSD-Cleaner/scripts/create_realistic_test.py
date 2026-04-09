#!/usr/bin/env python3
"""
Create a realistic PSD test file that simulates real Photoshop workflows.

Real PSD files often have:
- Many small layers (text, adjustments, shapes) = small layer data
- A full-resolution merged composite = HUGE
- Lots of metadata from years of edits = large
- Result: merged image is 40-60% of file, metadata 5-10%

This creates that scenario for realistic PSD Cleaner testing.
"""

import struct
import os
import sys
import random
import math
from pathlib import Path


RESOURCE_SIG = b'8BIM'


def make_resource(rid, data, name=b''):
    block = RESOURCE_SIG + struct.pack('>H', rid)
    block += struct.pack('B', len(name)) + name
    if (len(name) + 1) % 2 != 0:
        block += b'\x00'
    block += struct.pack('>I', len(data)) + data
    if len(data) % 2 != 0:
        block += b'\x00'
    return block


def make_small_layer(name, top, left, bottom, right, channels=3, opacity=255, visible=True):
    """Create a small layer (simulating text/adjustment layers)."""
    w = right - left
    h = bottom - top
    record = struct.pack('>iiiiH', top, left, bottom, right, channels)

    ch_parts = []
    for ch_id in range(channels):
        # Small random pixel data
        pixels = bytes([random.randint(0, 255) for _ in range(w * h)])
        ch_full = struct.pack('>H', 0) + pixels  # raw
        ch_parts.append(ch_full)
        record += struct.pack('>hI', ch_id, len(ch_full))

    record += b'8BIMnorm'
    record += struct.pack('BBB', opacity, 0, 0 if visible else 2)
    record += b'\x00'  # filler

    # Extra data: mask(0) + blending(0) + name
    name_b = name.encode('ascii')
    name_data = struct.pack('B', len(name_b)) + name_b
    pad = (4 - len(name_data) % 4) % 4
    name_data += b'\x00' * pad
    extra = struct.pack('>II', 0, 0) + name_data
    record += struct.pack('>I', len(extra)) + extra

    return record, ch_parts


def create_realistic_psd(output_path, width=3840, height=2160):
    """
    Create a 4K PSD (3840x2160) simulating a real design file:
    - 12 layers but mostly SMALL ones (text, icons, adjustments)
    - Only 1-2 full-size layers
    - Massive merged composite (4K * 3 channels = ~24 MB raw)
    - Heavy metadata (~500 KB)
    """
    channels = 3
    random.seed(42)

    print(f"\n  Creating REALISTIC test PSD...")
    print(f"  Simulating: 4K design file with many small layers")
    print(f"  Canvas: {width}x{height} RGB 8-bit\n")

    with open(output_path, 'wb') as f:
        # === HEADER ===
        f.write(b'8BPS')
        f.write(struct.pack('>H', 1))
        f.write(b'\x00' * 6)
        f.write(struct.pack('>H', channels))
        f.write(struct.pack('>I', height))
        f.write(struct.pack('>I', width))
        f.write(struct.pack('>H', 8))   # depth
        f.write(struct.pack('>H', 3))   # RGB

        # === COLOR MODE ===
        f.write(struct.pack('>I', 0))

        # === IMAGE RESOURCES (lots of metadata junk) ===
        res = bytearray()

        # Essential: resolution 300 DPI
        res += make_resource(0x03ED, struct.pack('>HHHHH', 300, 1, 1, 300, 1))
        # Essential: ICC profile (~8KB)
        res += make_resource(0x040F, b'\x00' * 8192)
        # Essential: grid
        res += make_resource(0x0408, b'\x00' * 128)

        # JUNK: Massive thumbnail (~80KB)
        thumb = bytes([random.randint(0, 255) for _ in range(80000)])
        res += make_resource(0x040D, thumb)
        print(f"  [JUNK] Thumbnail: {len(thumb)/1024:.0f} KB")

        # JUNK: XMP metadata (~400KB - realistic for heavily edited files)
        xmp = b'<?xpacket begin="?" id="W5M0MpCehiHzreSzNTczkc9d"?>\n'
        xmp += b'<x:xmpmeta xmlns:x="adobe:ns:meta/">\n'
        for i in range(2000):
            xmp += f'  <history_{i:04d} action="saved" when="2024-{random.randint(1,12):02d}-{random.randint(1,28):02d}"/>\n'.encode()
        xmp += b'</x:xmpmeta>\n<?xpacket end="w"?>'
        xmp += b'\x00' * max(0, 400000 - len(xmp))
        res += make_resource(0x0424, xmp)
        print(f"  [JUNK] XMP metadata: {len(xmp)/1024:.0f} KB")

        # JUNK: EXIF (~50KB)
        exif = bytes([random.randint(0, 255) for _ in range(50000)])
        res += make_resource(0x0422, exif)
        print(f"  [JUNK] EXIF data: {len(exif)/1024:.0f} KB")

        # JUNK: IPTC (~15KB)
        res += make_resource(0x0404, bytes([random.randint(0, 255) for _ in range(15000)]))
        # JUNK: Slices (~20KB)
        res += make_resource(0x041A, bytes([random.randint(0, 255) for _ in range(20000)]))
        # JUNK: Version info
        res += make_resource(0x0421, b'Adobe Photoshop 2024' + b'\x00' * 2000)
        # JUNK: Layer comps (~10KB)
        res += make_resource(0x0434, bytes([random.randint(0, 255) for _ in range(10000)]))
        # JUNK: More metadata
        res += make_resource(0x0423, bytes([random.randint(0, 255) for _ in range(20000)]))
        res += make_resource(0x0425, bytes([random.randint(0, 255) for _ in range(5000)]))
        res += make_resource(0x0426, bytes([random.randint(0, 255) for _ in range(3000)]))
        res += make_resource(0x041E, bytes([random.randint(0, 255) for _ in range(8000)]))
        res += make_resource(0x0438, bytes([random.randint(0, 255) for _ in range(5000)]))
        res += make_resource(0x0439, bytes([random.randint(0, 255) for _ in range(3000)]))

        junk_total = (len(thumb) + len(xmp) + len(exif) + 15000 + 20000 +
                      2020 + 10000 + 20000 + 5000 + 3000 + 8000 + 5000 + 3000)
        print(f"  [JUNK] Total metadata: {junk_total/1024:.0f} KB")

        f.write(struct.pack('>I', len(res)))
        f.write(res)

        # === LAYERS (mostly small!) ===
        print()
        layers_cfg = [
            # name, top, left, bottom, right, visible
            # Only 1 "background" is full-size-ish, rest are small
            ("BG Color",       0, 0, 100, 200,           True),   # tiny solid
            ("Header Text",    50, 100, 120, 1800,        True),   # text: narrow
            ("Logo",           80, 50, 230, 280,          True),   # small icon
            ("Nav Bar",        0, 0, 60, width,           True),   # thin bar
            ("Hero Image",     200, 0, 800, width,        True),   # medium section
            ("CTA Button",     850, 1500, 920, 1900,      True),   # small button
            ("Card 1",         1000, 100, 1300, 700,      True),   # card
            ("Card 2",         1000, 800, 1300, 1400,     True),   # card
            ("Card 3",         1000, 1500, 1300, 2100,    True),   # card
            ("Footer",         height-200, 0, height, width, True), # footer
            ("Draft Overlay",  0, 0, height, width,       False),  # HIDDEN full-size
            ("Notes",          0, 0, 100, 400,            False),  # HIDDEN small
        ]

        layer_info = bytearray()
        layer_info += struct.pack('>h', len(layers_cfg))

        all_ch_data = []
        total_layer_bytes = 0

        for name, t, l, b, r, vis in layers_cfg:
            lw = r - l
            lh = b - t
            rec, ch_parts = make_small_layer(name, t, l, b, r, 3, 255, vis)
            layer_info += rec
            all_ch_data.extend(ch_parts)
            size = sum(len(c) for c in ch_parts)
            total_layer_bytes += size
            tag = "HIDDEN" if not vis else "visible"
            print(f"  Layer: {name:<20} {lw:>5}x{lh:<5} {tag:<8} {size/1024:.0f} KB")

        for cd in all_ch_data:
            layer_info += cd

        layer_section = struct.pack('>I', len(layer_info)) + layer_info
        layer_section += struct.pack('>I', 0)  # global mask

        f.write(struct.pack('>I', len(layer_section)))
        f.write(layer_section)

        print(f"\n  Total layer data: {total_layer_bytes/(1024*1024):.1f} MB")

        # === MERGED IMAGE (THE BIG ONE!) ===
        # 4K * 3 channels = ~24 MB raw!
        print(f"\n  Writing 4K merged composite ({width}x{height}x3)...")
        print(f"  This is the BIG junk - please wait...")

        f.write(struct.pack('>H', 0))  # raw compression

        merged_bytes = 0
        for ch in range(channels):
            for y in range(height):
                row = bytes([
                    min(255, max(0, int(
                        140 + 50 * math.sin(x / 120.0 + ch * 2.1)
                        + 30 * math.cos(y / 90.0 + ch * 1.7)
                        + random.randint(-10, 10)
                    )))
                    for x in range(width)
                ])
                f.write(row)
                merged_bytes += width

        print(f"  Merged image: {merged_bytes/(1024*1024):.1f} MB")

    # === SUMMARY ===
    total_size = os.path.getsize(output_path)
    removable = junk_total + merged_bytes
    removable_pct = removable / total_size * 100

    print(f"\n  {'='*55}")
    print(f"  FILE: {Path(output_path).name}")
    print(f"  {'='*55}")
    print(f"  Total size:        {total_size/(1024*1024):.1f} MB")
    print(f"  {'-'*55}")
    print(f"  Layer data:        {total_layer_bytes/(1024*1024):.1f} MB   (keep)")
    print(f"  Metadata junk:     {junk_total/1024:.0f} KB        (remove)")
    print(f"  Merged composite:  {merged_bytes/(1024*1024):.1f} MB  (remove)")
    print(f"  {'-'*55}")
    print(f"  REMOVABLE:         {removable/(1024*1024):.1f} MB   ({removable_pct:.0f}% of file)")
    print(f"  AFTER CLEAN:       ~{total_layer_bytes/(1024*1024):.1f} MB")
    print(f"  {'='*55}")
    print()


if __name__ == '__main__':
    output = sys.argv[1] if len(sys.argv) > 1 else str(
        Path.home() / 'Desktop' / 'test_realistic_4K.psd')
    create_realistic_psd(output)
