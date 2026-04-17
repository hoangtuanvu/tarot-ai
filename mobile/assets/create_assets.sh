#!/bin/bash
# Create a simple icon (1024x1024) using base64 encoded minimal PNG
# Purple square icon
echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==" | base64 -d > temp.png
sips -z 1024 1024 temp.png --setProperty hasAlpha false --out icon.png
rm temp.png

# Create splash (1284x2778)
echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==" | base64 -d > temp.png
sips -z 2778 1284 temp.png --setProperty hasAlpha false --out splash.png
rm temp.png

ls -lh icon.png splash.png
