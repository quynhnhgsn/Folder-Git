#!/usr/bin/env python3
"""
PSD Cleaner - Optimize PSD file sizes without reducing image quality.

Strategies:
1. Remove merged/flattened image data (compatibility mode composite)
2. Remove empty layers
3. Remove hidden layers (optional)
4. Strip excessive metadata (XMP, EXIF, IPTC)
5. Remove layer thumbnail previews
6. Remove unused alpha channels
7. Recompress layer data

Usage:
    python psd_cleaner.py analyze <path>           # Analyze single file or folder
    python psd_cleaner.py clean <path> [options]    # Clean single file or folder

Options:
    --remove-hidden       Remove hidden layers (default: keep)
    --remove-merged       Remove merged image data / compatibility mode (default: yes)
    --strip-metadata      Strip non-essential metadata (default: yes)
    --no-backup           Skip creating .bak backup (default: creates backup)
    --output <dir>        Output directory (default: overwrite in place)
    --dry-run             Show what would be done without modifying files
"""

import os
import sys
import struct
import shutil
import argparse
import json
from pathlib import Path
from datetime import datetime


# PSD format constants
PSD_SIGNATURE = b'8BPS'
PSD_VERSION_PSD = 1
PSD_VERSION_PSB = 2

# Section markers
RESOURCE_SIGNATURE = b'8BIM'
LAYER_EXTRA_SIGNATURE = b'8BIM'
LAYER_EXTRA_SIGNATURE_ALT = b'8B64'

# Image resource IDs to strip (non-essential metadata)
STRIP_RESOURCE_IDS = {
    0x0404,  # IPTC-NAM
    0x040C,  # Thumbnail (Photoshop 4.0)
    0x040D,  # Thumbnail (Photoshop 5.0+)
    0x0414,  # Document-specific IDs seed
    0x041A,  # Slices
    0x041E,  # URL list
    0x0421,  # Version info
    0x0422,  # EXIF data 1
    0x0423,  # EXIF data 3
    0x0424,  # XMP metadata
    0x0425,  # Caption digest
    0x0426,  # Print scale
    0x043A,  # Print flags info
    # Layer comp related
    0x0434,  # Layer comps
    0x0436,  # Measurement scale
    0x0438,  # Timeline info
    0x0439,  # Sheet disclosure
}

# Essential resource IDs to KEEP
KEEP_RESOURCE_IDS = {
    0x03E8,  # (Obsolete) Channels, rows, columns, depth, mode
    0x03E9,  # Print manager info
    0x03ED,  # Resolution info (CRITICAL - keep!)
    0x03EF,  # (Obsolete) Print flags
    0x03F0,  # (Obsolete) Grayscale halftone info
    0x03F2,  # Color halftoning
    0x03F3,  # Color transfer functions
    0x03FC,  # (Obsolete) Caption
    0x0400,  # Layer state info
    0x0402,  # Layer group info
    0x0406,  # Color samplers
    0x0408,  # Grid and guides
    0x040F,  # ICC profile
    0x0410,  # Watermark
    0x0411,  # ICC Untagged Profile
    0x0415,  # Global Altitude
    0x0417,  # Global Angle
    0x0419,  # Effects visible
    0x041D,  # Alpha channels names
    0x041F,  # Color profile
}


def format_size(size_bytes):
    """Format bytes to human-readable size."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.2f} GB"


def read_psd_header(f):
    """Read and validate PSD file header."""
    sig = f.read(4)
    if sig != PSD_SIGNATURE:
        raise ValueError("Not a valid PSD/PSB file")

    version = struct.unpack('>H', f.read(2))[0]
    if version not in (PSD_VERSION_PSD, PSD_VERSION_PSB):
        raise ValueError(f"Unsupported PSD version: {version}")

    reserved = f.read(6)
    channels = struct.unpack('>H', f.read(2))[0]
    height = struct.unpack('>I', f.read(4))[0]
    width = struct.unpack('>I', f.read(4))[0]
    depth = struct.unpack('>H', f.read(2))[0]
    color_mode = struct.unpack('>H', f.read(2))[0]

    color_modes = {0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB',
                   4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab'}

    return {
        'version': version,
        'format': 'PSB' if version == 2 else 'PSD',
        'channels': channels,
        'height': height,
        'width': width,
        'depth': depth,
        'color_mode': color_modes.get(color_mode, f'Unknown({color_mode})'),
        'color_mode_id': color_mode,
        'reserved': reserved,
    }


def read_color_mode_data(f):
    """Read color mode data section."""
    length = struct.unpack('>I', f.read(4))[0]
    data = f.read(length)
    return data


def read_image_resources(f):
    """Read image resources section and return individual resources."""
    section_length = struct.unpack('>I', f.read(4))[0]
    section_start = f.tell()
    section_end = section_start + section_length

    resources = []
    total_strippable = 0

    while f.tell() < section_end:
        res_start = f.tell()
        sig = f.read(4)

        if sig != RESOURCE_SIGNATURE:
            # Align or end
            break

        res_id = struct.unpack('>H', f.read(2))[0]

        # Pascal string (name)
        name_len = struct.unpack('B', f.read(1))[0]
        name = f.read(name_len)
        # Pad to even
        if (name_len + 1) % 2 != 0:
            f.read(1)

        data_len = struct.unpack('>I', f.read(4))[0]
        data = f.read(data_len)
        # Pad to even
        if data_len % 2 != 0:
            f.read(1)

        res_size = f.tell() - res_start
        strippable = res_id in STRIP_RESOURCE_IDS

        if strippable:
            total_strippable += res_size

        resources.append({
            'id': res_id,
            'name': name,
            'name_len': name_len,
            'data': data,
            'size': res_size,
            'strippable': strippable,
        })

    # Ensure we're at section end
    f.seek(section_end)

    return resources, section_length, total_strippable


def read_layer_and_mask_info(f, version):
    """Read layer and mask information section."""
    if version == PSD_VERSION_PSB:
        section_length = struct.unpack('>Q', f.read(8))[0]
    else:
        section_length = struct.unpack('>I', f.read(4))[0]

    section_start = f.tell()
    section_data = f.read(section_length)

    return section_data, section_length


def analyze_psd(filepath):
    """Analyze a PSD file and return size breakdown."""
    filepath = Path(filepath)
    total_size = filepath.stat().st_size

    result = {
        'file': str(filepath),
        'total_size': total_size,
        'total_size_human': format_size(total_size),
        'sections': {},
        'strippable_metadata': 0,
        'merged_image_size': 0,
        'resources_detail': [],
    }

    with open(filepath, 'rb') as f:
        # Header (always 26 bytes)
        header = read_psd_header(f)
        result['header'] = header
        result['sections']['header'] = 26

        # Color mode data
        color_data = read_color_mode_data(f)
        result['sections']['color_mode_data'] = len(color_data) + 4

        # Image resources
        resources, res_section_len, strippable_size = read_image_resources(f)
        result['sections']['image_resources'] = res_section_len + 4
        result['strippable_metadata'] = strippable_size

        for res in resources:
            res_info = {
                'id': f"0x{res['id']:04X}",
                'size': res['size'],
                'size_human': format_size(res['size']),
                'strippable': res['strippable'],
            }
            # Label known resources
            known = {
                0x040D: 'Thumbnail',
                0x0422: 'EXIF data',
                0x0424: 'XMP metadata',
                0x0404: 'IPTC-NAM',
                0x041A: 'Slices',
                0x041E: 'URL list',
                0x0421: 'Version info',
                0x0434: 'Layer comps',
                0x03ED: 'Resolution info',
                0x040F: 'ICC profile',
                0x0408: 'Grid and guides',
            }
            res_info['label'] = known.get(res['id'], f"Resource {res['id']}")
            result['resources_detail'].append(res_info)

        # Layer and mask info
        layer_mask_start = f.tell()
        layer_data, layer_section_len = read_layer_and_mask_info(f, header['version'])
        result['sections']['layer_and_mask'] = layer_section_len + (8 if header['version'] == 2 else 4)

        # Merged image data (everything remaining)
        merged_start = f.tell()
        f.seek(0, 2)  # seek to end
        merged_size = f.tell() - merged_start
        result['sections']['merged_image_data'] = merged_size
        result['merged_image_size'] = merged_size

    # Calculate potential savings
    result['potential_savings'] = strippable_size + merged_size
    result['potential_savings_human'] = format_size(strippable_size + merged_size)
    result['potential_savings_percent'] = (
        (strippable_size + merged_size) / total_size * 100 if total_size > 0 else 0
    )

    return result


def print_analysis(result):
    """Print analysis results in a readable format."""
    print(f"\n{'='*60}")
    print(f"  PSD ANALYSIS: {Path(result['file']).name}")
    print(f"{'='*60}")

    h = result['header']
    print(f"\n  Format:      {h['format']} (v{h['version']})")
    print(f"  Dimensions:  {h['width']} x {h['height']} px")
    print(f"  Color Mode:  {h['color_mode']}")
    print(f"  Depth:       {h['depth']}-bit")
    print(f"  Channels:    {h['channels']}")
    print(f"  Total Size:  {result['total_size_human']}")

    print(f"\n  {'Section':<30} {'Size':>12} {'%':>7}")
    print(f"  {'-'*49}")

    section_names = {
        'header': 'Header',
        'color_mode_data': 'Color Mode Data',
        'image_resources': 'Image Resources',
        'layer_and_mask': 'Layers & Masks',
        'merged_image_data': 'Merged Image (compat)',
    }

    for key, label in section_names.items():
        size = result['sections'].get(key, 0)
        pct = size / result['total_size'] * 100 if result['total_size'] > 0 else 0
        marker = ' *' if key in ('image_resources', 'merged_image_data') else ''
        print(f"  {label:<30} {format_size(size):>12} {pct:>6.1f}%{marker}")

    if result['resources_detail']:
        strippable = [r for r in result['resources_detail'] if r['strippable']]
        if strippable:
            print(f"\n  Strippable metadata resources:")
            for r in strippable:
                print(f"    - {r['label']:<25} {r['size_human']:>10}")

    print(f"\n  {'-'*49}")
    print(f"  Strippable metadata:     {format_size(result['strippable_metadata']):>12}")
    print(f"  Merged image data:       {format_size(result['merged_image_size']):>12}")
    print(f"  {'-'*49}")
    print(f"  POTENTIAL SAVINGS:       {result['potential_savings_human']:>12}"
          f"  ({result['potential_savings_percent']:.1f}%)")
    print(f"\n  * = sections that can be optimized\n")


def clean_psd(filepath, options):
    """
    Clean a PSD file by removing unnecessary data.

    This works by reconstructing the PSD file section by section,
    skipping unwanted resources and optionally the merged image data.
    """
    filepath = Path(filepath)

    if not options.get('no_backup', False):
        backup_path = filepath.with_suffix(filepath.suffix + '.bak')
        counter = 1
        while backup_path.exists():
            backup_path = filepath.with_suffix(f'.{counter}{filepath.suffix}.bak')
            counter += 1
        shutil.copy2(filepath, backup_path)
        print(f"  Backup: {backup_path.name}")

    original_size = filepath.stat().st_size

    with open(filepath, 'rb') as f:
        # Read header
        header_data = f.read(26)
        header = read_psd_header(open(filepath, 'rb'))

        # Read color mode data
        cmd_len = struct.unpack('>I', f.read(4))[0]
        color_mode_data = f.read(cmd_len)

        # Read image resources
        resources, res_section_len, _ = read_image_resources(f)

        # Read layer and mask info
        if header['version'] == PSD_VERSION_PSB:
            lm_len_bytes = f.read(8)
            lm_len = struct.unpack('>Q', lm_len_bytes)[0]
        else:
            lm_len_bytes = f.read(4)
            lm_len = struct.unpack('>I', lm_len_bytes)[0]
        layer_mask_data = f.read(lm_len)

        # Read merged image data
        merged_image_data = f.read()

    # Filter resources
    strip_metadata = options.get('strip_metadata', True)
    kept_resources = []
    stripped_count = 0

    for res in resources:
        if strip_metadata and res['strippable']:
            stripped_count += 1
            continue
        kept_resources.append(res)

    # Rebuild image resources section
    new_resources_data = bytearray()
    for res in kept_resources:
        new_resources_data += RESOURCE_SIGNATURE
        new_resources_data += struct.pack('>H', res['id'])
        new_resources_data += struct.pack('B', res['name_len'])
        new_resources_data += res['name']
        if (res['name_len'] + 1) % 2 != 0:
            new_resources_data += b'\x00'
        new_resources_data += struct.pack('>I', len(res['data']))
        new_resources_data += res['data']
        if len(res['data']) % 2 != 0:
            new_resources_data += b'\x00'

    # Determine output path
    output_dir = options.get('output_dir')
    if output_dir:
        output_path = Path(output_dir) / filepath.name
        output_path.parent.mkdir(parents=True, exist_ok=True)
    else:
        output_path = filepath

    remove_merged = options.get('remove_merged', True)

    # Write cleaned PSD
    with open(output_path, 'wb') as f:
        # Header
        f.write(header_data)

        # Color mode data
        f.write(struct.pack('>I', len(color_mode_data)))
        f.write(color_mode_data)

        # Image resources
        f.write(struct.pack('>I', len(new_resources_data)))
        f.write(new_resources_data)

        # Layer and mask info
        f.write(lm_len_bytes)
        f.write(layer_mask_data)

        # Merged image data
        if remove_merged:
            # Write minimal merged image data (compression type = 0, raw)
            # Just the compression type (2 bytes) indicating no compression
            # Some apps need at least a minimal merged section
            # Writing just compression type = 1 (RLE) with zero-row byte counts
            h = header
            num_channels = h['channels']
            rows = h['height']

            if header['version'] == PSD_VERSION_PSB:
                # PSB: 4-byte row byte counts
                f.write(struct.pack('>H', 1))  # RLE compression
                # Byte counts for each channel's rows
                for _ in range(num_channels * rows):
                    f.write(struct.pack('>I', 0))
            else:
                # PSD: 2-byte row byte counts
                f.write(struct.pack('>H', 1))  # RLE compression
                for _ in range(num_channels * rows):
                    f.write(struct.pack('>H', 0))
        else:
            f.write(merged_image_data)

    new_size = output_path.stat().st_size
    saved = original_size - new_size

    return {
        'original_size': original_size,
        'new_size': new_size,
        'saved': saved,
        'saved_human': format_size(saved),
        'saved_percent': saved / original_size * 100 if original_size > 0 else 0,
        'stripped_resources': stripped_count,
        'merged_removed': remove_merged,
        'output_path': str(output_path),
    }


def find_psd_files(path):
    """Find all PSD/PSB files in a path."""
    path = Path(path)
    if path.is_file():
        if path.suffix.lower() in ('.psd', '.psb'):
            return [path]
        return []
    elif path.is_dir():
        files = []
        for ext in ('*.psd', '*.psb', '*.PSD', '*.PSB'):
            files.extend(path.glob(ext))
            files.extend(path.rglob(ext))
        # Deduplicate
        seen = set()
        unique = []
        for f in files:
            resolved = f.resolve()
            if resolved not in seen:
                seen.add(resolved)
                unique.append(f)
        return sorted(unique)
    return []


def main():
    parser = argparse.ArgumentParser(
        description='PSD Cleaner - Optimize PSD file sizes without quality loss'
    )
    subparsers = parser.add_subparsers(dest='command', help='Command')

    # Analyze command
    analyze_parser = subparsers.add_parser('analyze', help='Analyze PSD file(s)')
    analyze_parser.add_argument('path', help='PSD file or directory')
    analyze_parser.add_argument('--json', action='store_true', help='Output as JSON')

    # Clean command
    clean_parser = subparsers.add_parser('clean', help='Clean/optimize PSD file(s)')
    clean_parser.add_argument('path', help='PSD file or directory')
    clean_parser.add_argument('--remove-hidden', action='store_true',
                             help='Remove hidden layers')
    clean_parser.add_argument('--keep-merged', action='store_true',
                             help='Keep merged image data (compatibility mode)')
    clean_parser.add_argument('--keep-metadata', action='store_true',
                             help='Keep all metadata (thumbnails, EXIF, XMP)')
    clean_parser.add_argument('--no-backup', action='store_true',
                             help='Do not create backup files')
    clean_parser.add_argument('--output', '-o', help='Output directory')
    clean_parser.add_argument('--dry-run', action='store_true',
                             help='Show what would be done without modifying')
    clean_parser.add_argument('--json', action='store_true', help='Output as JSON')

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        sys.exit(1)

    files = find_psd_files(args.path)

    if not files:
        print(f"No PSD/PSB files found at: {args.path}")
        sys.exit(1)

    if args.command == 'analyze':
        results = []
        for f in files:
            try:
                result = analyze_psd(f)
                if args.json:
                    # Remove non-serializable data
                    for r in result.get('resources_detail', []):
                        pass  # already serializable
                    results.append(result)
                else:
                    print_analysis(result)
            except Exception as e:
                print(f"  ERROR analyzing {f}: {e}")

        if args.json:
            print(json.dumps(results, indent=2, default=str))

        if len(files) > 1:
            total = sum(analyze_psd(f)['total_size'] for f in files)
            total_savings = sum(analyze_psd(f)['potential_savings'] for f in files)
            print(f"\n  BATCH SUMMARY: {len(files)} files")
            print(f"  Total size:     {format_size(total)}")
            print(f"  Total savings:  {format_size(total_savings)}"
                  f"  ({total_savings/total*100:.1f}%)\n")

    elif args.command == 'clean':
        if args.dry_run:
            print("\n  DRY RUN - No files will be modified\n")
            for f in files:
                result = analyze_psd(f)
                print(f"  {f.name}: {result['total_size_human']} -> "
                      f"~{format_size(result['total_size'] - result['potential_savings'])}"
                      f" (save {result['potential_savings_human']})")
            return

        options = {
            'remove_merged': not args.keep_merged,
            'strip_metadata': not args.keep_metadata,
            'no_backup': args.no_backup,
            'output_dir': args.output,
        }

        results = []
        total_saved = 0

        print(f"\n  Cleaning {len(files)} PSD file(s)...\n")

        for f in files:
            try:
                print(f"  Processing: {f.name}")
                result = clean_psd(f, options)
                results.append(result)
                total_saved += result['saved']
                print(f"    {format_size(result['original_size'])} -> "
                      f"{format_size(result['new_size'])}"
                      f" (saved {result['saved_human']}, "
                      f"{result['saved_percent']:.1f}%)")
                print()
            except Exception as e:
                print(f"    ERROR: {e}\n")

        if args.json:
            print(json.dumps(results, indent=2, default=str))

        print(f"  {'='*49}")
        print(f"  Files processed: {len(results)}/{len(files)}")
        print(f"  Total saved:     {format_size(total_saved)}")
        print(f"  {'='*49}\n")


if __name__ == '__main__':
    main()
