#!/usr/bin/env bash
set -euo pipefail

echo "=== DeckStudio Linux Sensor & HID Doctor ==="
echo "Session: ${XDG_SESSION_TYPE:-unknown}"

echo "--- HID / udev ---"
if [ -f /etc/udev/rules.d/70-deckstudio.rules ]; then
  echo "udev rule: INSTALLED (/etc/udev/rules.d/70-deckstudio.rules)"
else
  echo "udev rule: MISSING (sudo cp 70-deckstudio.rules /etc/udev/rules.d/ && sudo udevadm control --reload-rules)"
fi
ls -l /dev/hidraw* 2>/dev/null || echo "No /dev/hidraw* devices found"

echo "--- /dev/uinput ---"
ls -l /dev/uinput 2>/dev/null || echo "/dev/uinput not present"

echo "--- hwmon (CPU Temp) ---"
for d in /sys/class/hwmon/hwmon*; do
  [ -d "$d" ] || continue
  name=$(cat "$d/name" 2>/dev/null || echo "?")
  temp=$(cat "$d/temp1_input" 2>/dev/null || echo "n/a")
  echo "$d ($name): temp1_input=$temp"
done

echo "--- GPU (NVML / DRM) ---"
ldconfig -p 2>/dev/null | grep -q libnvidia-ml.so.1 && echo "NVML: libnvidia-ml.so.1 found" || echo "NVML: not found"
ls /sys/class/drm/card*/device/gpu_busy_percent 2>/dev/null || echo "DRM gpu_busy_percent: not found"

echo "--- Audio & Media ---"
command -v pactl >/dev/null 2>&1 && echo "pactl: OK" || echo "pactl: MISSING (install pipewire-pulse or pulseaudio-utils)"
command -v playerctl >/dev/null 2>&1 && echo "playerctl: OK" || echo "playerctl: MISSING (optional for MPRIS2 media)"
