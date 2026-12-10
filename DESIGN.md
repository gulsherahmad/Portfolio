# Gulsher portfolio: the hike down

## Brief (from the owner)
The landing page is the top of a 3D mountain with trees and a camp site. Scrolling hikes down, stopping where
projects show up. At the bottom, a car opens contact and a balloon takes the visitor back to the top.

## Hiker and balloon
At the summit the hiker sits in a camp chair by the fire, and stands up as the visitor scrolls.
The balloon takes them straight up over the mountain, sets them down, and they walk back to the chair.

## Night
A moon button, top right, switches to night: stars, a moon, shooting stars, fireflies, a lit tent,
campfire, lanterns, headlights and balloon. Day is the default; the choice is remembered on that device.

## Assumptions
- Models are low-poly and built in code (src/scene/). Nothing is downloaded.
- "Stops / inserts / wallshops" are read as trailside stalls with a board, plus a panel with the project.
- Motion: descend and pause. The view holds while a panel is pinned and travels between stops.
- Reduced motion or no WebGL gets a drawn still version with the same stops.

## System
Sky goes from early light at the summit to evening at base camp. Paper panels, pine ink, one trail-blaze accent.
Type: Archivo and Martian Mono. One radius: 14px.

## How it fits together
- src/data/site.ts: projects. Each one becomes a stop, in order.
- src/scene/terrain.ts: mountain and trail shape. props.ts: models. world.ts: scene and camera.
- src/scene/journey.ts: scroll to camera, car, balloon, trail map.
