#!/usr/bin/env python3
"""
Create a heavy PSD test file with lots of junk data for testing PSD Cleaner.
Generates a realistic PSD with multiple layers, big merged image, lots of metadata.
"""

import struct
import os
import random
import sys
from pathlib import Path


def pascal_string(s):
    """Encode a Pascal string (length-prefixed, padded to even)."""
    data = struct.pack('B', len(s)) + s.encode('ascii')
    if len(data) % 2 != 0:
        data += b'\x00'
    return data


def make_resource(rid, data, name=b''):
    """Build an image resource block."""
    block = b'8BIM'
    block += struct.pack('>H', rid)
    block += struct.pack('B', len(name))
    block += name
    if (len(name) + 1) % 2 != 0:
        block += b'\x00'
    block += struct.pack('>I', len(data))
    block += data
    if len(data) % 2 != 0:
        block += b'\x00'
    return block


def make_layer_record(name, top, left, bottom, right, channels=3, opacity=255, visible=True):
    """Build a layer record + channel data with pixel content."""
    width = right - left
    height = bottom - top

    record = b''
    record += struct.pack('>i', top)
    record += struct.pack('>i', left)
    record += struct.pack('>i', bottom)
    record += struct.pack('>i', right)
    record += struct.pack('>H', channels)

    ch_pixel_data_parts = []
    for ch_id in range(channels):
        # Generate random-ish pixel data per channel
        rows_data = bytearray()
        for y in range(height):
            row = bytes([(x * 7 + y * 13 + ch_id * 37 + random.randint(0, 20)) % 256
                         for x in range(width)])
            rows_data += row
        ch_full = struct.pack('>H', 0) + rows_data  # compression=0 (raw)
        ch_pixel_data_parts.append(ch_full)

        record += struct.pack('>h', ch_id)
        record += struct.pack('>I', len(ch_full))

    record += b'8BIM'
    record += b'norm'
    record += struct.pack('B', opacity)
    record += struct.pack('B', 0)  # clipping
    flags = 0 if visible else 2  # bit 1 = invisible
    record += struct.pack('B', flags)
    record += struct.pack('B', 0)  # filler

    # Extra data
    extra = b''
    # Layer mask (empty)
    extra += struct.pack('>I', 0)
    # Blending ranges (empty)
    extra += struct.pack('>I', 0)
    # Layer name (Pascal string padded to 4 bytes)
    name_bytes = name.encode('ascii')
    name_data = struct.pack('B', len(name_bytes)) + name_bytes
    pad = (4 - len(name_data) % 4) % 4
    name_data += b'\x00' * pad
    extra += name_data

    record += struct.pack('>I', len(extra))
    record += extra

    return record, ch_pixel_data_parts


def create_heavy_psd(output_path, width=2048, height=1536, num_layers=8):
    """
    Create a PSD file designed to have lots of removable junk.

    Target structure:
    - 2048x1536 RGB 8-bit (typical large design file)
    - 8 layers with pixel data (some hidden)
    - Large merged/flattened composite image
    - Huge XMP metadata block (~200KB)
    - Large thumbnail (~50KB)
    - EXIF data (~30KB)
    - IPTC data (~10KB)
    - Slices data (~15KB)
    - Version info, layer comps, etc.
    """
    channels = 3
    depth = 8
    random.seed(42)

    print(f"\n  Creating heavy test PSD...")
    print(f"  Dimensions: {width}x{height}")
    print(f"  Layers: {num_layers} (including hidden)")
    print(f"  Color: RGB 8-bit")
    print()

    with open(output_path, 'wb') as f:

        # ══════════ HEADER ══════════
        f.write(b'8BPS')
        f.write(struct.pack('>H', 1))     # PSD version
        f.write(b'\x00' * 6)
        f.write(struct.pack('>H', channels))
        f.write(struct.pack('>I', height))
        f.write(struct.pack('>I', width))
        f.write(struct.pack('>H', depth))
        f.write(struct.pack('>H', 3))     # RGB
        print(f"  [+] Header: 26 B")

        # ══════════ COLOR MODE DATA ══════════
        f.write(struct.pack('>I', 0))

        # ══════════ IMAGE RESOURCES (lots of junk!) ══════════
        resources = bytearray()

        # 1. Resolution info (ESSENTIAL - kept)
        res_data = struct.pack('>HHHHH', 300, 1, 1, 300, 1)  # 300 DPI
        resources += make_resource(0x03ED, res_data)
        print(f"  [+] Resolution info: {len(res_data)} B (essential)")

        # 2. ICC Profile (ESSENTIAL - kept) ~4KB typical
        icc_data = b'\x00' * 4096
        resources += make_resource(0x040F, icc_data)
        print(f"  [+] ICC Profile: 4.0 KB (essential)")

        # 3. Grid and guides (ESSENTIAL - kept)
        grid_data = b'\x00' * 256
        resources += make_resource(0x0408, grid_data)

        # 4. THUMBNAIL ~50KB (JUNK - will be stripped)
        # Simulate a JFIF thumbnail
        thumb_header = struct.pack('>IIIHHii',
                                    1,    # format (1=JFIF)
                                    160,  # thumb width
                                    120,  # thumb height
                                    24,   # bit depth
                                    3,    # planes
                                    160 * 120 * 3,  # data size
                                    160)  # widthbytes
        thumb_pixels = bytes([random.randint(0, 255) for _ in range(50000)])
        thumb_data = thumb_header + thumb_pixels
        resources += make_resource(0x040D, thumb_data)
        print(f"  [+] Thumbnail: {len(thumb_data)/1024:.1f} KB (JUNK)")

        # 5. XMP METADATA ~200KB (JUNK - will be stripped)
        xmp_template = '''<?xpacket begin="\xef\xbb\xbf" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:xmp="http://ns.adobe.com/xap/1.0/"
    xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/"
    xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
    xmlns:tiff="http://ns.adobe.com/tiff/1.0/"
    xmlns:exif="http://ns.adobe.com/exif/1.0/">
    <dc:title><rdf:Alt><rdf:li xml:lang="x-default">Test Heavy PSD File</rdf:li></rdf:Alt></dc:title>
    <dc:description><rdf:Alt><rdf:li xml:lang="x-default">A test file with lots of metadata junk for PSD Cleaner testing.</rdf:li></rdf:Alt></dc:description>
    <dc:creator><rdf:Seq><rdf:li>PSD Cleaner Test Generator</rdf:li></rdf:Seq></dc:creator>
    <xmp:CreatorTool>Adobe Photoshop CC 2024</xmp:CreatorTool>
    <xmp:CreateDate>2024-01-15T10:30:00+07:00</xmp:CreateDate>
    <xmp:ModifyDate>2024-12-20T16:45:22+07:00</xmp:ModifyDate>
    <xmp:MetadataDate>2024-12-20T16:45:22+07:00</xmp:MetadataDate>
    <xmpMM:DocumentID>xmp.did:DEADBEEF-1234-5678-ABCD-TESTING12345</xmpMM:DocumentID>
    <xmpMM:InstanceID>xmp.iid:CAFEBABE-9876-5432-FEDC-TESTING67890</xmpMM:InstanceID>
    <photoshop:ColorMode>3</photoshop:ColorMode>
    <photoshop:ICCProfile>sRGB IEC61966-2.1</photoshop:ICCProfile>
'''
        # Pad XMP to ~200KB with history entries
        xmp_history = ''
        for i in range(500):
            xmp_history += f'''    <xmpMM:History_{i:04d}>
      <stEvt:action>saved</stEvt:action>
      <stEvt:instanceID>xmp.iid:history-{i:04d}-{random.randint(1000,9999)}</stEvt:instanceID>
      <stEvt:when>2024-{random.randint(1,12):02d}-{random.randint(1,28):02d}T{random.randint(0,23):02d}:{random.randint(0,59):02d}:{random.randint(0,59):02d}+07:00</stEvt:when>
      <stEvt:softwareAgent>Adobe Photoshop CC 2024</stEvt:softwareAgent>
    </xmpMM:History_{i:04d}>\n'''

        xmp_full = xmp_template + xmp_history + '''  </rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>'''
        xmp_bytes = xmp_full.encode('utf-8')
        # Pad to exactly ~200KB
        if len(xmp_bytes) < 200000:
            xmp_bytes += b' ' * (200000 - len(xmp_bytes))
        resources += make_resource(0x0424, xmp_bytes)
        print(f"  [+] XMP Metadata: {len(xmp_bytes)/1024:.1f} KB (JUNK)")

        # 6. EXIF DATA ~30KB (JUNK)
        exif_data = bytes([random.randint(0, 255) for _ in range(30000)])
        resources += make_resource(0x0422, exif_data)
        print(f"  [+] EXIF Data: {len(exif_data)/1024:.1f} KB (JUNK)")

        # 7. EXIF DATA 3 ~10KB (JUNK)
        exif3_data = bytes([random.randint(0, 255) for _ in range(10000)])
        resources += make_resource(0x0423, exif3_data)
        print(f"  [+] EXIF Data 3: {len(exif3_data)/1024:.1f} KB (JUNK)")

        # 8. IPTC-NAM ~10KB (JUNK)
        iptc_data = bytes([random.randint(0, 255) for _ in range(10000)])
        resources += make_resource(0x0404, iptc_data)
        print(f"  [+] IPTC Data: {len(iptc_data)/1024:.1f} KB (JUNK)")

        # 9. Slices ~15KB (JUNK)
        slices_data = bytes([random.randint(0, 255) for _ in range(15000)])
        resources += make_resource(0x041A, slices_data)
        print(f"  [+] Slices: {len(slices_data)/1024:.1f} KB (JUNK)")

        # 10. Version info (JUNK)
        ver_data = struct.pack('>I', 2) + b'Adobe Photoshop' + b'\x00' * 500
        resources += make_resource(0x0421, ver_data)
        print(f"  [+] Version Info: {len(ver_data)/1024:.1f} KB (JUNK)")

        # 11. Layer comps ~5KB (JUNK)
        comps_data = bytes([random.randint(0, 255) for _ in range(5000)])
        resources += make_resource(0x0434, comps_data)
        print(f"  [+] Layer Comps: {len(comps_data)/1024:.1f} KB (JUNK)")

        # 12. Caption digest (JUNK)
        digest_data = bytes([random.randint(0, 255) for _ in range(2000)])
        resources += make_resource(0x0425, digest_data)

        # 13. Print scale (JUNK)
        print_data = bytes([random.randint(0, 255) for _ in range(1000)])
        resources += make_resource(0x0426, print_data)

        # 14. URL list (JUNK)
        url_data = bytes([random.randint(0, 255) for _ in range(3000)])
        resources += make_resource(0x041E, url_data)

        # 15. Print flags info (JUNK)
        flags_data = bytes([random.randint(0, 255) for _ in range(500)])
        resources += make_resource(0x043A, flags_data)

        total_junk_kb = (len(thumb_data) + len(xmp_bytes) + len(exif_data) +
                         len(exif3_data) + len(iptc_data) + len(slices_data) +
                         len(ver_data) + len(comps_data) + len(digest_data) +
                         len(print_data) + len(url_data) + len(flags_data)) / 1024
        print(f"  [=] Total metadata junk: {total_junk_kb:.0f} KB")

        f.write(struct.pack('>I', len(resources)))
        f.write(resources)

        # ══════════ LAYERS ══════════
        print()

        layer_configs = [
            ("Background",     0, 0, height, width,    3, 255, True),
            ("Main Artwork",   0, 0, height, width,    3, 255, True),
            ("Text Layer",     100, 200, 300, 1200,    3, 255, True),
            ("Shadow",         50, 50, height-50, width-50, 3, 180, True),
            ("Color Overlay",  0, 0, height//2, width,  3, 128, True),
            ("Hidden Draft",   0, 0, height, width,    3, 255, False),  # hidden!
            ("Hidden Notes",   0, 0, 400, 600,         3, 255, False),  # hidden!
            ("Border",         0, 0, height, width,    3, 200, True),
        ]

        # Only use configured number of layers
        layer_configs = layer_configs[:num_layers]

        layer_info = bytearray()
        layer_info += struct.pack('>h', len(layer_configs))

        all_channel_data = []
        for name, top, left, bottom, right, chs, opacity, visible in layer_configs:
            lw = right - left
            lh = bottom - top
            record, ch_data = make_layer_record(name, top, left, bottom, right,
                                                 chs, opacity, visible)
            layer_info += record
            all_channel_data.extend(ch_data)
            vis_str = "visible" if visible else "HIDDEN"
            size_kb = sum(len(d) for d in ch_data) / 1024
            print(f"  [+] Layer: {name:<20} {lw}x{lh}  {vis_str:<8}  {size_kb:.0f} KB")

        # Append all channel pixel data
        for ch_data in all_channel_data:
            layer_info += ch_data

        layer_section = bytearray()
        layer_section += struct.pack('>I', len(layer_info))
        layer_section += layer_info
        # Global layer mask info (empty)
        layer_section += struct.pack('>I', 0)

        f.write(struct.pack('>I', len(layer_section)))
        f.write(layer_section)

        layers_kb = len(layer_section) / 1024
        print(f"  [=] Total layers data: {layers_kb:.0f} KB")

        # ══════════ MERGED IMAGE DATA (the BIG junk!) ══════════
        print()
        print(f"  [+] Writing merged composite image ({width}x{height}x{channels} channels)...")

        # Raw compression - maximum junk size
        f.write(struct.pack('>H', 0))  # compression: raw

        merged_size = 0
        for ch in range(channels):
            for y in range(height):
                # Generate plausible pixel data with gradients + noise
                row = bytes([
                    min(255, max(0,
                        int(128 + 60 * math.sin(x/100 + ch) + 40 * math.cos(y/80) +
                            random.randint(-15, 15))
                    ))
                    for x in range(width)
                ])
                f.write(row)
                merged_size += len(row)

        print(f"  [+] Merged image data: {merged_size / (1024*1024):.1f} MB (JUNK)")

    # ══════════ SUMMARY ══════════
    total_size = os.path.getsize(output_path)
    junk_size = total_junk_kb * 1024 + merged_size
    junk_pct = junk_size / total_size * 100

    print(f"\n  {'='*55}")
    print(f"  FILE CREATED: {Path(output_path).name}")
    print(f"  {'='*55}")
    print(f"  Total size:        {total_size / (1024*1024):.1f} MB")
    print(f"  Layer data:        {layers_kb / 1024:.1f} MB  (useful)")
    print(f"  Metadata junk:     {total_junk_kb:.0f} KB  (removable)")
    print(f"  Merged composite:  {merged_size / (1024*1024):.1f} MB  (removable)")
    print(f"  {'-'*55}")
    print(f"  Total removable:   {junk_size / (1024*1024):.1f} MB  ({junk_pct:.0f}% of file)")
    print(f"  {'='*55}")
    print(f"\n  Now test with PSD Cleaner:")
    print(f"    python psd_cleaner.py analyze \"{output_path}\"")
    print(f"    python psd_cleaner.py clean \"{output_path}\"")
    print()


# Need math for sin/cos in pixel generation
import math

if __name__ == '__main__':
    output = sys.argv[1] if len(sys.argv) > 1 else str(
        Path.home() / 'Desktop' / 'test_heavy.psd')
    w = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
    h = int(sys.argv[3]) if len(sys.argv) > 3 else 1536
    layers = int(sys.argv[4]) if len(sys.argv) > 4 else 8

    create_heavy_psd(output, w, h, layers)
