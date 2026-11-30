Source: the Kitlink footer kit, footer-crowd-real-blue-1920.mp4 (the real engraved crowd-at-computers loop used on Kitlink, 1920x594, 60 fps, 5.3 s ping-pong).
Recolour only (no retime, no crop, no stabilise): gray, levels (val-55)*255/178, then map 0..255 to ink #0B0B0A .. bone #ECEAE4.
ffmpeg -vf "format=gray,lut=y='clip((val-55)*255/178,0,255)',format=rgb24,lutrgb=r='11+val*225/255':g='11+val*223/255':b='10+val*218/255'"
Motion check: frame-difference correlation with the source printed in the build log (>= 0.98).
