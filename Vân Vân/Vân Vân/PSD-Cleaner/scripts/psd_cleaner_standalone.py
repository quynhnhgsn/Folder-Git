#!/usr/bin/env python3
"""
PSD Cleaner - Modern GUI & Drag-and-Drop tool.
Optimize PSD/PSB file sizes without reducing image quality.
No external dependencies - pure Python + tkinter.
"""

import os
import sys
import struct
import shutil
import math
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
from pathlib import Path
import threading
import time

# ═══════════════════════════════════════════════════════════════
# PSD BINARY ENGINE
# ═══════════════════════════════════════════════════════════════

PSD_SIGNATURE = b'8BPS'
RESOURCE_SIGNATURE = b'8BIM'

STRIP_RESOURCE_IDS = {
    0x0404, 0x040C, 0x040D, 0x0414, 0x041A, 0x041E, 0x0421,
    0x0422, 0x0423, 0x0424, 0x0425, 0x0426, 0x0434, 0x0436,
    0x0438, 0x0439,
}


def format_size(size_bytes):
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.2f} GB"


def read_psd_header(f):
    sig = f.read(4)
    if sig != PSD_SIGNATURE:
        raise ValueError("Not a valid PSD/PSB file")
    version = struct.unpack('>H', f.read(2))[0]
    if version not in (1, 2):
        raise ValueError(f"Unsupported version: {version}")
    f.read(6)
    channels = struct.unpack('>H', f.read(2))[0]
    height = struct.unpack('>I', f.read(4))[0]
    width = struct.unpack('>I', f.read(4))[0]
    depth = struct.unpack('>H', f.read(2))[0]
    color_mode = struct.unpack('>H', f.read(2))[0]
    modes = {0: 'Bitmap', 1: 'Gray', 2: 'Indexed', 3: 'RGB',
             4: 'CMYK', 7: 'Multi', 8: 'Duotone', 9: 'Lab'}
    return {
        'version': version, 'format': 'PSB' if version == 2 else 'PSD',
        'channels': channels, 'height': height, 'width': width,
        'depth': depth, 'color_mode': modes.get(color_mode, '?'),
    }


def read_image_resources(f):
    length = struct.unpack('>I', f.read(4))[0]
    start = f.tell()
    end = start + length
    resources = []
    while f.tell() < end:
        sig = f.read(4)
        if sig != RESOURCE_SIGNATURE:
            break
        rid = struct.unpack('>H', f.read(2))[0]
        nlen = struct.unpack('B', f.read(1))[0]
        name = f.read(nlen)
        if (nlen + 1) % 2 != 0:
            f.read(1)
        dlen = struct.unpack('>I', f.read(4))[0]
        data = f.read(dlen)
        if dlen % 2 != 0:
            f.read(1)
        resources.append({
            'id': rid, 'name': name, 'name_len': nlen,
            'data': data, 'strippable': rid in STRIP_RESOURCE_IDS,
        })
    f.seek(end)
    return resources, length


def analyze_psd(filepath):
    filepath = Path(filepath)
    total = filepath.stat().st_size
    with open(filepath, 'rb') as f:
        header = read_psd_header(f)
        clen = struct.unpack('>I', f.read(4))[0]
        f.read(clen)
        resources, _ = read_image_resources(f)
        if header['version'] == 2:
            llen = struct.unpack('>Q', f.read(8))[0]
        else:
            llen = struct.unpack('>I', f.read(4))[0]
        f.read(llen)
        mstart = f.tell()
        f.seek(0, 2)
        merged = f.tell() - mstart
    strip = sum(len(r['data']) + 12 for r in resources if r['strippable'])
    savings = strip + merged
    return {
        'header': header, 'total_size': total,
        'merged_size': merged, 'strippable': strip,
        'savings': savings,
        'savings_pct': savings / total * 100 if total > 0 else 0,
    }


def clean_psd(filepath, backup=True, rm_merged=True, rm_meta=True):
    filepath = Path(filepath)
    orig = filepath.stat().st_size
    if backup:
        bp = filepath.with_suffix(filepath.suffix + '.bak')
        c = 1
        while bp.exists():
            bp = filepath.with_suffix(f'.{c}{filepath.suffix}.bak')
            c += 1
        shutil.copy2(filepath, bp)
        bname = bp.name
    else:
        bname = None

    with open(filepath, 'rb') as f:
        hdata = f.read(26)
        f.seek(0)
        header = read_psd_header(f)
        clen = struct.unpack('>I', f.read(4))[0]
        cdata = f.read(clen)
        resources, _ = read_image_resources(f)
        if header['version'] == 2:
            lbytes = f.read(8)
            llen = struct.unpack('>Q', lbytes)[0]
        else:
            lbytes = f.read(4)
            llen = struct.unpack('>I', lbytes)[0]
        ldata = f.read(llen)
        mdata = f.read()

    kept = [r for r in resources if not (rm_meta and r['strippable'])]
    nres = bytearray()
    for r in kept:
        nres += RESOURCE_SIGNATURE + struct.pack('>H', r['id'])
        nres += struct.pack('B', r['name_len']) + r['name']
        if (r['name_len'] + 1) % 2 != 0:
            nres += b'\x00'
        nres += struct.pack('>I', len(r['data'])) + r['data']
        if len(r['data']) % 2 != 0:
            nres += b'\x00'

    with open(filepath, 'wb') as f:
        f.write(hdata)
        f.write(struct.pack('>I', len(cdata)) + cdata)
        f.write(struct.pack('>I', len(nres)) + nres)
        f.write(lbytes + ldata)
        if rm_merged:
            nch, rows = header['channels'], header['height']
            f.write(struct.pack('>H', 1))
            fmt = '>I' if header['version'] == 2 else '>H'
            for _ in range(nch * rows):
                f.write(struct.pack(fmt, 0))
        else:
            f.write(mdata)

    new = filepath.stat().st_size
    return {
        'original': orig, 'new': new,
        'saved': orig - new,
        'pct': (orig - new) / orig * 100 if orig > 0 else 0,
        'backup': bname,
    }


# ═══════════════════════════════════════════════════════════════
# CLI MODE
# ═══════════════════════════════════════════════════════════════

def cli_process(files):
    total_saved = 0
    for fpath in files:
        p = Path(fpath)
        if not p.exists() or p.suffix.lower() not in ('.psd', '.psb'):
            print(f"  [X] Skip: {fpath}")
            continue
        try:
            info = analyze_psd(p)
            h = info['header']
            print(f"  {p.name}  |  {h['width']}x{h['height']} {h['color_mode']} {h['depth']}bit")
            print(f"  Size: {format_size(info['total_size'])}  |  Potential: -{info['savings_pct']:.0f}%")
            result = clean_psd(p)
            print(f"  {format_size(result['original'])} -> {format_size(result['new'])}  "
                  f"(saved {format_size(result['saved'])}, {result['pct']:.1f}%)")
            if result['backup']:
                print(f"  Backup: {result['backup']}")
            print()
            total_saved += result['saved']
        except Exception as e:
            print(f"  [X] Error: {e}\n")
    if len(files) > 1:
        print(f"  Total saved: {format_size(total_saved)}")


# ═══════════════════════════════════════════════════════════════
# MODERN GUI
# ═══════════════════════════════════════════════════════════════

# Color palette
C = {
    'bg':           '#0f0f1a',
    'surface':      '#1a1a2e',
    'surface2':     '#16213e',
    'card':         '#1e2a4a',
    'card_hover':   '#243356',
    'border':       '#2a3a5c',
    'accent':       '#6c5ce7',
    'accent2':      '#a29bfe',
    'pink':         '#fd79a8',
    'green':        '#00b894',
    'green2':       '#55efc4',
    'orange':       '#fdcb6e',
    'red':          '#ff7675',
    'cyan':         '#74b9ff',
    'text':         '#dfe6e9',
    'text2':        '#b2bec3',
    'text_dim':     '#636e72',
    'white':        '#ffffff',
    'gradient1':    '#6c5ce7',
    'gradient2':    '#e84393',
    'gradient3':    '#00b894',
}


def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def rgb_to_hex(r, g, b):
    return f'#{int(r):02x}{int(g):02x}{int(b):02x}'


def lerp_color(c1, c2, t):
    r1, g1, b1 = hex_to_rgb(c1)
    r2, g2, b2 = hex_to_rgb(c2)
    return rgb_to_hex(r1 + (r2-r1)*t, g1 + (g2-g1)*t, b1 + (b2-b1)*t)


class RoundedButton(tk.Canvas):
    """Custom rounded button with gradient hover effect."""

    def __init__(self, parent, text, command=None, width=160, height=42,
                 color=C['accent'], hover_color=C['accent2'], text_color=C['white'],
                 radius=12, font_size=11, bold=True, **kwargs):
        super().__init__(parent, width=width, height=height,
                         bg=parent['bg'] if isinstance(parent, (tk.Frame, tk.Tk)) else C['bg'],
                         highlightthickness=0, **kwargs)
        self.command = command
        self.color = color
        self.hover_color = hover_color
        self.text_color = text_color
        self.radius = radius
        self.w = width
        self.h = height
        self._text = text
        self._font = ('Segoe UI', font_size, 'bold' if bold else '')
        self._pressed = False
        self._hover = False

        self._draw(color)

        self.bind('<Enter>', self._on_enter)
        self.bind('<Leave>', self._on_leave)
        self.bind('<ButtonPress-1>', self._on_press)
        self.bind('<ButtonRelease-1>', self._on_release)

    def _round_rect(self, x1, y1, x2, y2, r, **kwargs):
        points = [
            x1+r, y1, x1+r, y1, x2-r, y1, x2-r, y1,
            x2, y1, x2, y1+r, x2, y1+r, x2, y2-r,
            x2, y2-r, x2, y2, x2-r, y2, x2-r, y2,
            x1+r, y2, x1+r, y2, x1, y2, x1, y2-r,
            x1, y2-r, x1, y1+r, x1, y1+r, x1, y1,
        ]
        return self.create_polygon(points, smooth=True, **kwargs)

    def _draw(self, fill):
        self.delete('all')
        # Shadow
        self._round_rect(2, 3, self.w-1, self.h, self.radius,
                         fill=lerp_color(fill, '#000000', 0.5), outline='')
        # Main body
        self._round_rect(1, 1, self.w-2, self.h-3, self.radius,
                         fill=fill, outline='')
        # Highlight line at top
        self._round_rect(2, 2, self.w-3, self.h//2, self.radius,
                         fill=lerp_color(fill, '#ffffff', 0.15), outline='')
        # Re-draw lower half
        self.create_rectangle(2, self.h//3, self.w-3, self.h-3,
                              fill=fill, outline='')
        # Text
        self.create_text(self.w//2, self.h//2 - 1,
                         text=self._text, fill=self.text_color,
                         font=self._font)

    def _on_enter(self, e):
        self._hover = True
        self._draw(self.hover_color)

    def _on_leave(self, e):
        self._hover = False
        self._pressed = False
        self._draw(self.color)

    def _on_press(self, e):
        self._pressed = True
        self._draw(lerp_color(self.color, '#000000', 0.2))

    def _on_release(self, e):
        if self._pressed and self._hover and self.command:
            self.command()
        self._pressed = False
        self._draw(self.hover_color if self._hover else self.color)

    def set_enabled(self, enabled):
        if enabled:
            self.bind('<ButtonPress-1>', self._on_press)
            self.bind('<ButtonRelease-1>', self._on_release)
            self._draw(self.color)
        else:
            self.unbind('<ButtonPress-1>')
            self.unbind('<ButtonRelease-1>')
            self._draw(C['text_dim'])


class GradientBar(tk.Canvas):
    """Animated gradient progress bar."""

    def __init__(self, parent, width=400, height=8, **kwargs):
        super().__init__(parent, width=width, height=height,
                         bg=C['surface'], highlightthickness=0, **kwargs)
        self.w = width
        self.h = height
        self._progress = 0
        self._anim_offset = 0
        self._animating = False
        self._draw()

    def _draw(self):
        self.delete('all')
        # Track
        self.create_rectangle(0, 0, self.w, self.h, fill=C['surface2'], outline='')
        # Fill
        if self._progress > 0:
            fw = int(self.w * min(self._progress, 1.0))
            steps = max(1, fw // 3)
            for i in range(steps):
                x = i * 3
                t = ((i + self._anim_offset) % steps) / steps
                if t < 0.5:
                    col = lerp_color(C['accent'], C['pink'], t * 2)
                else:
                    col = lerp_color(C['pink'], C['green'], (t - 0.5) * 2)
                self.create_rectangle(x, 0, min(x+3, fw), self.h,
                                      fill=col, outline='')

    def set_progress(self, value):
        self._progress = value
        self._draw()

    def start_animation(self):
        self._animating = True
        self._animate()

    def stop_animation(self):
        self._animating = False

    def _animate(self):
        if not self._animating:
            return
        self._anim_offset += 1
        self._draw()
        self.after(50, self._animate)


class StatsCard(tk.Canvas):
    """Stat display card with icon and value."""

    def __init__(self, parent, icon, label, value="0", color=C['accent'],
                 width=180, height=80, **kwargs):
        super().__init__(parent, width=width, height=height,
                         bg=parent['bg'] if isinstance(parent, tk.Frame) else C['bg'],
                         highlightthickness=0, **kwargs)
        self.w = width
        self.h = height
        self.color = color
        self._icon = icon
        self._label = label
        self._value = value
        self._draw()

    def _draw(self):
        self.delete('all')
        r = 10
        # Card background
        pts = [
            r, 0, r, 0, self.w-r, 0, self.w-r, 0,
            self.w, 0, self.w, r, self.w, r, self.w, self.h-r,
            self.w, self.h-r, self.w, self.h, self.w-r, self.h, self.w-r, self.h,
            r, self.h, r, self.h, 0, self.h, 0, self.h-r,
            0, self.h-r, 0, r, 0, r, 0, 0,
        ]
        self.create_polygon(pts, smooth=True, fill=C['card'], outline=C['border'])
        # Color accent bar on left
        self.create_rectangle(0, 10, 4, self.h-10, fill=self.color, outline='')
        # Icon
        self.create_text(22, 22, text=self._icon, font=('Segoe UI', 16),
                         fill=self.color, anchor='w')
        # Label
        self.create_text(22, 48, text=self._label,
                         font=('Segoe UI', 9), fill=C['text2'], anchor='w')
        # Value
        self.create_text(22, 66, text=self._value,
                         font=('Segoe UI', 14, 'bold'), fill=C['white'], anchor='w')

    def set_value(self, value):
        self._value = value
        self._draw()


class FileCard(tk.Frame):
    """Individual file display card."""

    def __init__(self, parent, filename, info_text, size_text, savings_text, **kwargs):
        super().__init__(parent, bg=C['card'], **kwargs)
        self.configure(highlightbackground=C['border'], highlightthickness=1)

        inner = tk.Frame(self, bg=C['card'])
        inner.pack(fill='x', padx=12, pady=8)

        # File icon + name
        top = tk.Frame(inner, bg=C['card'])
        top.pack(fill='x')

        tk.Label(top, text='\u25a3', font=('Segoe UI', 14),
                 fg=C['cyan'], bg=C['card']).pack(side='left', padx=(0, 8))

        name_frame = tk.Frame(top, bg=C['card'])
        name_frame.pack(side='left', fill='x', expand=True)
        tk.Label(name_frame, text=filename, font=('Segoe UI', 10, 'bold'),
                 fg=C['white'], bg=C['card'], anchor='w').pack(fill='x')
        tk.Label(name_frame, text=info_text, font=('Segoe UI', 8),
                 fg=C['text2'], bg=C['card'], anchor='w').pack(fill='x')

        # Size info on right
        right = tk.Frame(top, bg=C['card'])
        right.pack(side='right')
        tk.Label(right, text=size_text, font=('Consolas', 10, 'bold'),
                 fg=C['orange'], bg=C['card']).pack(anchor='e')
        tk.Label(right, text=savings_text, font=('Segoe UI', 8),
                 fg=C['green'], bg=C['card']).pack(anchor='e')

        # Status label (updated during cleaning)
        self.status_label = tk.Label(inner, text='', font=('Segoe UI', 8),
                                     fg=C['text_dim'], bg=C['card'], anchor='w')
        self.status_label.pack(fill='x', pady=(4, 0))

    def set_status(self, text, color=C['green']):
        self.status_label.configure(text=text, fg=color)


class PSDCleanerGUI:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("PSD Cleaner")
        self.root.geometry("800x680")
        self.root.minsize(700, 550)
        self.root.configure(bg=C['bg'])

        # Try to set dark title bar on Windows
        try:
            from ctypes import windll, c_int, byref, sizeof
            hwnd = windll.user32.GetParent(self.root.winfo_id())
            DWMWA_USE_IMMERSIVE_DARK_MODE = 20
            windll.dwmapi.DwmSetWindowAttribute(
                hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE,
                byref(c_int(1)), sizeof(c_int))
        except Exception:
            pass

        self.files = []       # list of file paths
        self.file_cards = {}  # path -> FileCard widget
        self.total_original = 0
        self.total_saved = 0

        self._build_header()
        self._build_stats()
        self._build_toolbar()
        self._build_options()
        self._build_file_area()
        self._build_action_bar()

    # ── Header ──────────────────────────────────────────────

    def _build_header(self):
        header = tk.Frame(self.root, bg=C['bg'])
        header.pack(fill='x', padx=24, pady=(18, 0))

        # Gradient title using canvas
        tc = tk.Canvas(header, width=300, height=36, bg=C['bg'], highlightthickness=0)
        tc.pack(side='left', anchor='w')
        # Draw gradient text effect
        tc.create_text(2, 18, text="PSD", font=('Segoe UI', 22, 'bold'),
                       fill=C['accent'], anchor='w')
        tc.create_text(68, 18, text="Cleaner", font=('Segoe UI', 22, 'bold'),
                       fill=C['pink'], anchor='w')

        # Version badge
        badge = tk.Canvas(header, width=50, height=22, bg=C['bg'], highlightthickness=0)
        badge.pack(side='left', anchor='s', padx=(8, 0), pady=(0, 4))
        badge.create_rectangle(0, 2, 50, 20, fill=C['accent'], outline='')
        badge.create_text(25, 11, text="v2.0", font=('Segoe UI', 8, 'bold'),
                          fill=C['white'])

        # Subtitle
        sub = tk.Frame(self.root, bg=C['bg'])
        sub.pack(fill='x', padx=24)
        tk.Label(sub,
                 text="Giam dung luong PSD/PSB ma khong lam giam chat luong hinh anh",
                 font=('Segoe UI', 10), fg=C['text2'], bg=C['bg']).pack(anchor='w')

    # ── Stats Cards ─────────────────────────────────────────

    def _build_stats(self):
        frame = tk.Frame(self.root, bg=C['bg'])
        frame.pack(fill='x', padx=24, pady=(14, 0))

        self.stat_files = StatsCard(frame, '\u25a6', 'SO FILE', '0',
                                     color=C['cyan'], width=170, height=78)
        self.stat_files.pack(side='left', padx=(0, 10))

        self.stat_size = StatsCard(frame, '\u25c9', 'TONG DUNG LUONG', '0 B',
                                    color=C['orange'], width=190, height=78)
        self.stat_size.pack(side='left', padx=(0, 10))

        self.stat_savings = StatsCard(frame, '\u2193', 'DU KIEN GIAM', '0 B',
                                       color=C['green'], width=190, height=78)
        self.stat_savings.pack(side='left', padx=(0, 10))

        self.stat_pct = StatsCard(frame, '%', 'TY LE GIAM', '0%',
                                   color=C['pink'], width=150, height=78)
        self.stat_pct.pack(side='left')

    # ── Toolbar ─────────────────────────────────────────────

    def _build_toolbar(self):
        bar = tk.Frame(self.root, bg=C['bg'])
        bar.pack(fill='x', padx=24, pady=(14, 0))

        RoundedButton(bar, "+ Them File PSD", command=self.add_files,
                      width=160, height=38, color=C['accent'],
                      hover_color=C['accent2'], radius=10, font_size=10).pack(side='left', padx=(0, 8))

        RoundedButton(bar, "+ Them Folder", command=self.add_folder,
                      width=150, height=38, color=C['surface2'],
                      hover_color=C['card_hover'],
                      text_color=C['text'], radius=10, font_size=10).pack(side='left', padx=(0, 8))

        RoundedButton(bar, "Xoa Tat Ca", command=self.clear_files,
                      width=120, height=38, color=C['surface2'],
                      hover_color='#3d1f1f',
                      text_color=C['red'], radius=10, font_size=10).pack(side='right')

    # ── Options ─────────────────────────────────────────────

    def _build_options(self):
        frame = tk.Frame(self.root, bg=C['bg'])
        frame.pack(fill='x', padx=24, pady=(10, 0))

        self.var_backup = tk.BooleanVar(value=True)
        self.var_merged = tk.BooleanVar(value=True)
        self.var_meta = tk.BooleanVar(value=True)

        style = ttk.Style()
        style.theme_use('clam')
        style.configure('Dark.TCheckbutton',
                        font=('Segoe UI', 9),
                        foreground=C['text2'],
                        background=C['bg'],
                        focuscolor=C['bg'],
                        indicatorcolor=C['surface2'],
                        indicatorrelief='flat')
        style.map('Dark.TCheckbutton',
                  background=[('active', C['bg'])],
                  indicatorcolor=[('selected', C['accent'])])

        ttk.Checkbutton(frame, text="Tao backup (.bak)",
                        variable=self.var_backup,
                        style='Dark.TCheckbutton').pack(side='left', padx=(0, 20))
        ttk.Checkbutton(frame, text="Xoa merged image (tiet kiem nhieu nhat)",
                        variable=self.var_merged,
                        style='Dark.TCheckbutton').pack(side='left', padx=(0, 20))
        ttk.Checkbutton(frame, text="Xoa metadata thua",
                        variable=self.var_meta,
                        style='Dark.TCheckbutton').pack(side='left')

    # ── File List Area ──────────────────────────────────────

    def _build_file_area(self):
        container = tk.Frame(self.root, bg=C['bg'])
        container.pack(fill='both', expand=True, padx=24, pady=(10, 0))

        # Scrollable frame
        self.file_canvas = tk.Canvas(container, bg=C['surface'],
                                      highlightthickness=1,
                                      highlightbackground=C['border'])
        scrollbar = tk.Scrollbar(container, orient='vertical',
                                  command=self.file_canvas.yview,
                                  troughcolor=C['surface'],
                                  bg=C['border'], activebackground=C['accent'])
        self.file_canvas.configure(yscrollcommand=scrollbar.set)

        scrollbar.pack(side='right', fill='y')
        self.file_canvas.pack(side='left', fill='both', expand=True)

        self.file_inner = tk.Frame(self.file_canvas, bg=C['surface'])
        self.file_canvas.create_window((0, 0), window=self.file_inner, anchor='nw')
        self.file_inner.bind('<Configure>',
                             lambda e: self.file_canvas.configure(
                                 scrollregion=self.file_canvas.bbox('all')))

        # Bind mousewheel
        def _on_mousewheel(event):
            self.file_canvas.yview_scroll(int(-1*(event.delta/120)), "units")
        self.file_canvas.bind_all("<MouseWheel>", _on_mousewheel)

        # Drop zone placeholder
        self.drop_zone = tk.Frame(self.file_inner, bg=C['surface'])
        self.drop_zone.pack(fill='both', expand=True, pady=40)

        dz_canvas = tk.Canvas(self.drop_zone, width=300, height=120,
                               bg=C['surface'], highlightthickness=0)
        dz_canvas.pack()

        # Dashed border effect
        dz_canvas.create_rectangle(10, 10, 290, 110,
                                    outline=C['border'], width=2, dash=(6, 4))
        # Icon
        dz_canvas.create_text(150, 40, text='\u21e7',
                               font=('Segoe UI', 24), fill=C['text_dim'])
        dz_canvas.create_text(150, 72, text='Them file PSD de bat dau',
                               font=('Segoe UI', 10), fill=C['text_dim'])
        dz_canvas.create_text(150, 92, text='Bam nut "Them File PSD" phia tren',
                               font=('Segoe UI', 8), fill=C['text_dim'])

    # ── Action Bar ──────────────────────────────────────────

    def _build_action_bar(self):
        bar = tk.Frame(self.root, bg=C['bg'])
        bar.pack(fill='x', padx=24, pady=(10, 0))

        # Progress bar
        self.progress = GradientBar(bar, width=750, height=6)
        self.progress.pack(fill='x', pady=(0, 8))

        btn_frame = tk.Frame(self.root, bg=C['bg'])
        btn_frame.pack(fill='x', padx=24, pady=(0, 16))

        self.clean_btn = RoundedButton(
            btn_frame, "DON RAC PSD", command=self.start_clean,
            width=750, height=48, color='#6c5ce7',
            hover_color='#a29bfe', radius=12, font_size=14)
        self.clean_btn.pack(fill='x')

        # Status
        self.status_var = tk.StringVar(value="San sang - them file PSD de bat dau")
        tk.Label(btn_frame, textvariable=self.status_var,
                 font=('Segoe UI', 9), fg=C['text_dim'],
                 bg=C['bg']).pack(anchor='w', pady=(6, 0))

    # ── File Management ─────────────────────────────────────

    def _add_file_card(self, filepath):
        p = Path(filepath)
        try:
            info = analyze_psd(p)
        except Exception as e:
            return

        h = info['header']
        info_text = f"{h['width']}x{h['height']}  |  {h['color_mode']}  |  {h['depth']}-bit  |  {h['format']}"
        size_text = format_size(info['total_size'])
        savings_text = f"co the giam ~{info['savings_pct']:.0f}%"

        card = FileCard(self.file_inner, p.name, info_text, size_text, savings_text)
        card.pack(fill='x', padx=8, pady=(4, 0))
        self.file_cards[filepath] = card

    def _update_stats(self):
        total_size = 0
        total_savings = 0
        for f in self.files:
            try:
                info = analyze_psd(f)
                total_size += info['total_size']
                total_savings += info['savings']
            except Exception:
                pass

        self.total_original = total_size
        pct = total_savings / total_size * 100 if total_size > 0 else 0

        self.stat_files.set_value(str(len(self.files)))
        self.stat_size.set_value(format_size(total_size))
        self.stat_savings.set_value(format_size(total_savings))
        self.stat_pct.set_value(f"{pct:.1f}%")

    def _hide_drop_zone(self):
        self.drop_zone.pack_forget()

    def _show_drop_zone(self):
        self.drop_zone.pack(fill='both', expand=True, pady=40)

    def add_files(self):
        paths = filedialog.askopenfilenames(
            title="Chon file PSD/PSB",
            filetypes=[("PSD/PSB files", "*.psd *.psb"), ("All files", "*.*")]
        )
        if not paths:
            return
        if self.files == [] and paths:
            self._hide_drop_zone()

        for p in paths:
            if p not in self.files:
                self.files.append(p)
                self._add_file_card(p)

        self._update_stats()
        self.status_var.set(f"{len(self.files)} file da them - san sang don rac")

    def add_folder(self):
        folder = filedialog.askdirectory(title="Chon folder chua file PSD")
        if not folder:
            return
        folder = Path(folder)
        count = 0
        first = len(self.files) == 0

        for ext in ('*.psd', '*.psb', '*.PSD', '*.PSB'):
            for p in folder.rglob(ext):
                pstr = str(p)
                if pstr not in self.files:
                    self.files.append(pstr)
                    count += 1

        if first and count > 0:
            self._hide_drop_zone()

        # Add cards for new files
        for f in self.files:
            if f not in self.file_cards:
                self._add_file_card(f)

        self._update_stats()
        self.status_var.set(f"Tim thay {count} file PSD trong {folder.name}/")

    def clear_files(self):
        self.files.clear()
        for card in self.file_cards.values():
            card.destroy()
        self.file_cards.clear()
        self._show_drop_zone()
        self.total_saved = 0
        self.total_original = 0
        self.progress.set_progress(0)
        self.stat_files.set_value('0')
        self.stat_size.set_value('0 B')
        self.stat_savings.set_value('0 B')
        self.stat_pct.set_value('0%')
        self.status_var.set("San sang - them file PSD de bat dau")

    # ── Cleaning ────────────────────────────────────────────

    def start_clean(self):
        if not self.files:
            messagebox.showinfo("PSD Cleaner",
                                "Chua co file nao!\nHay them file PSD truoc khi don rac.")
            return
        self.clean_btn.set_enabled(False)
        self.progress.set_progress(0)
        self.progress.start_animation()
        thread = threading.Thread(target=self._do_clean, daemon=True)
        thread.start()

    def _do_clean(self):
        total = len(self.files)
        total_saved = 0
        success = 0

        for i, fpath in enumerate(self.files):
            p = Path(fpath)
            card = self.file_cards.get(fpath)

            if card:
                self.root.after(0, card.set_status, 'Dang xu ly...', C['orange'])

            self.root.after(0, self.status_var.set,
                            f"Dang don rac... ({i+1}/{total})")
            self.root.after(0, self.progress.set_progress, (i + 0.5) / total)

            try:
                result = clean_psd(
                    p,
                    backup=self.var_backup.get(),
                    rm_merged=self.var_merged.get(),
                    rm_meta=self.var_meta.get(),
                )
                total_saved += result['saved']
                success += 1
                status = (f"{format_size(result['original'])} -> {format_size(result['new'])}  "
                          f"|  Da giam {format_size(result['saved'])} ({result['pct']:.1f}%)")
                if card:
                    self.root.after(0, card.set_status, status, C['green'])
            except Exception as e:
                if card:
                    self.root.after(0, card.set_status, f'Loi: {e}', C['red'])

            self.root.after(0, self.progress.set_progress, (i + 1) / total)

        self.total_saved = total_saved
        pct = total_saved / self.total_original * 100 if self.total_original > 0 else 0

        def _finish():
            self.progress.stop_animation()
            self.progress.set_progress(1.0)
            self.clean_btn.set_enabled(True)
            self.stat_savings.set_value(format_size(total_saved))
            self.stat_pct.set_value(f"{pct:.1f}%")
            self._update_stats()
            self.status_var.set(
                f"Hoan tat! {success}/{total} file  |  "
                f"Tong da giam: {format_size(total_saved)} ({pct:.1f}%)")

        self.root.after(0, _finish)

    def run(self):
        self.root.mainloop()


# ═══════════════════════════════════════════════════════════════
# ENTRY POINT
# ═══════════════════════════════════════════════════════════════

if __name__ == '__main__':
    if len(sys.argv) > 1:
        cli_process(sys.argv[1:])
    else:
        app = PSDCleanerGUI()
        app.run()
