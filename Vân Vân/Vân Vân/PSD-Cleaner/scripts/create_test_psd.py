#!/usr/bin/env python3
"""Create a test PSD file with dummy data to test psd_cleaner.py"""

import struct
import os

def create_test_psd(output_path, width=800, height=600):
    """
    Create a minimal but realistic PSD file with:
    - Header
    - Color mode data (empty)
    - Image resources (with thumbnail + XMP metadata)
    - Layer and mask info (one simple layer)
    - Merged image data (large, strippable)
    """
    channels = 3  # RGB
    depth = 8

    with open(output_path, 'wb') as f:
        # ============ HEADER (26 bytes) ============
        f.write(b'8BPS')                          # Signature
        f.write(struct.pack('>H', 1))             # Version (PSD)
        f.write(b'\x00' * 6)                      # Reserved
        f.write(struct.pack('>H', channels))      # Channels
        f.write(struct.pack('>I', height))         # Height
        f.write(struct.pack('>I', width))          # Width
        f.write(struct.pack('>H', depth))          # Depth
        f.write(struct.pack('>H', 3))             # Color mode (RGB)

        # ============ COLOR MODE DATA ============
        f.write(struct.pack('>I', 0))  # Length = 0

        # ============ IMAGE RESOURCES ============
        resources = bytearray()

        # --- Resolution info (0x03ED) - ESSENTIAL, will be kept ---
        res_data = struct.pack('>HHHHH', 72, 1, 1, 72, 1)  # 72 DPI
        resources += b'8BIM'
        resources += struct.pack('>H', 0x03ED)
        resources += struct.pack('B', 0)  # Pascal string (empty)
        resources += b'\x00'  # Pad
        resources += struct.pack('>I', len(res_data))
        resources += res_data
        if len(res_data) % 2 != 0:
            resources += b'\x00'

        # --- Thumbnail (0x040D) - will be STRIPPED ---
        thumb_data = b'\x00' * 5000  # Fake thumbnail ~5KB
        resources += b'8BIM'
        resources += struct.pack('>H', 0x040D)
        resources += struct.pack('B', 0)
        resources += b'\x00'
        resources += struct.pack('>I', len(thumb_data))
        resources += thumb_data
        if len(thumb_data) % 2 != 0:
            resources += b'\x00'

        # --- XMP metadata (0x0424) - will be STRIPPED ---
        xmp_data = b'<?xpacket begin="?" id="W5M0MpCehiHzreSzNTczkc9d"?>' + b'\x00' * 8000
        resources += b'8BIM'
        resources += struct.pack('>H', 0x0424)
        resources += struct.pack('B', 0)
        resources += b'\x00'
        resources += struct.pack('>I', len(xmp_data))
        resources += xmp_data
        if len(xmp_data) % 2 != 0:
            resources += b'\x00'

        # --- EXIF data (0x0422) - will be STRIPPED ---
        exif_data = b'\x00' * 3000
        resources += b'8BIM'
        resources += struct.pack('>H', 0x0422)
        resources += struct.pack('B', 0)
        resources += b'\x00'
        resources += struct.pack('>I', len(exif_data))
        resources += exif_data
        if len(exif_data) % 2 != 0:
            resources += b'\x00'

        # --- Version info (0x0421) - will be STRIPPED ---
        ver_data = b'\x00' * 500
        resources += b'8BIM'
        resources += struct.pack('>H', 0x0421)
        resources += struct.pack('B', 0)
        resources += b'\x00'
        resources += struct.pack('>I', len(ver_data))
        resources += ver_data
        if len(ver_data) % 2 != 0:
            resources += b'\x00'

        # --- ICC profile (0x040F) - ESSENTIAL, will be kept ---
        icc_data = b'\x00' * 200  # Fake ICC
        resources += b'8BIM'
        resources += struct.pack('>H', 0x040F)
        resources += struct.pack('B', 0)
        resources += b'\x00'
        resources += struct.pack('>I', len(icc_data))
        resources += icc_data
        if len(icc_data) % 2 != 0:
            resources += b'\x00'

        f.write(struct.pack('>I', len(resources)))
        f.write(resources)

        # ============ LAYER AND MASK INFO ============
        layer_section = bytearray()

        # Layer info
        layer_info = bytearray()
        layer_info += struct.pack('>h', 1)  # Layer count (1 layer)

        # Layer record
        layer_info += struct.pack('>i', 0)       # Top
        layer_info += struct.pack('>i', 0)       # Left
        layer_info += struct.pack('>i', height)   # Bottom
        layer_info += struct.pack('>i', width)    # Right

        layer_info += struct.pack('>H', channels)  # Number of channels

        # Channel info (for each channel)
        channel_data_len = width * height  # Raw uncompressed
        for ch_id in range(channels):
            layer_info += struct.pack('>h', ch_id)  # Channel ID
            layer_info += struct.pack('>I', channel_data_len + 2)  # Data length + compression type

        layer_info += b'8BIM'  # Blend mode signature
        layer_info += b'norm'  # Blend mode key (normal)
        layer_info += struct.pack('B', 255)   # Opacity
        layer_info += struct.pack('B', 0)     # Clipping
        layer_info += struct.pack('B', 1)     # Flags (visible)
        layer_info += struct.pack('B', 0)     # Filler

        # Extra data
        extra_data = bytearray()
        # Layer mask data (empty)
        extra_data += struct.pack('>I', 0)
        # Layer blending ranges (empty)
        extra_data += struct.pack('>I', 0)
        # Layer name (Pascal string, padded to multiple of 4)
        name = b'Layer 1'
        extra_data += struct.pack('B', len(name))
        extra_data += name
        # Pad to multiple of 4
        total_name_len = 1 + len(name)
        pad = (4 - total_name_len % 4) % 4
        extra_data += b'\x00' * pad

        layer_info += struct.pack('>I', len(extra_data))
        layer_info += extra_data

        # Channel image data (raw pixels for each channel)
        for ch_id in range(channels):
            layer_info += struct.pack('>H', 0)  # Compression: raw
            # Generate some pixel data (gradient pattern)
            for y in range(height):
                row = bytes([((x + y * ch_id) % 256) for x in range(width)])
                layer_info += row

        # Write layer info with length
        layer_section += struct.pack('>I', len(layer_info))
        layer_section += layer_info

        # Global layer mask info (empty)
        layer_section += struct.pack('>I', 0)

        f.write(struct.pack('>I', len(layer_section)))
        f.write(layer_section)

        # ============ MERGED IMAGE DATA (composite) ============
        # This is the big chunk that psd_cleaner will remove
        f.write(struct.pack('>H', 0))  # Compression: raw

        for ch in range(channels):
            for y in range(height):
                row = bytes([((x + y + ch * 50) % 256) for x in range(width)])
                f.write(row)

    file_size = os.path.getsize(output_path)
    print(f"\n  Test PSD created: {output_path}")
    print(f"  Size: {file_size / (1024*1024):.2f} MB")
    print(f"  Dimensions: {width}x{height}, RGB, 8-bit")
    print(f"  Contains: 1 layer, thumbnail, XMP, EXIF, merged image data")
    print(f"\n  Now try:")
    print(f"    python psd_cleaner.py analyze \"{output_path}\"")
    print(f"    python psd_cleaner.py clean \"{output_path}\" --dry-run")
    print(f"    python psd_cleaner.py clean \"{output_path}\"")
    print()


if __name__ == '__main__':
    import sys
    output = sys.argv[1] if len(sys.argv) > 1 else 'test_sample.psd'
    w = int(sys.argv[2]) if len(sys.argv) > 2 else 800
    h = int(sys.argv[3]) if len(sys.argv) > 3 else 600
    create_test_psd(output, w, h)
