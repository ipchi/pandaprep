# Panda Teacher video provenance and playback

The speaking teacher uses the owner's supplied `video.MOV`, not a generated or replacement character. The original file is retained unchanged at the repository root. Its SHA-256 is:

```text
12902c77ca3ddb9b6cc03dbc84c4d25fef0c8939a829a1d566b640616d885fcc
```

`public/tutor/panda-teacher.mp4` contains the exact original compressed video stream in a browser-compatible MP4 container. The source already used H.264 High Level 3.1 (`avc1.64001f`), 8-bit `yuv420p`, BT.709 color, square pixels, 576 × 640 pixels, and 30 frames per second, so re-encoding was unnecessary. There is no crop, scale, color conversion, rotation, frame removal, or replacement imagery. The 17,946 frames and 598.2-second duration are preserved. The MP4 is 52,749,195 bytes, with the `moov` metadata before media data for progressive playback.

Only the derived file omits the original audio track: the teacher's speech comes from the live AI audio transport, and the video element must remain muted. The original MOV, including its original audio, is untouched.

Creation command (FFmpeg 9.0.1 available on the implementation computer):

```sh
ffmpeg -i video.MOV -map 0:v:0 -c:v copy -an -movflags +faststart public/tutor/panda-teacher.mp4
ffmpeg -i video.MOV -frames:v 1 -q:v 2 public/tutor/panda-teacher-poster.jpg
```

The poster is the actual first video frame at 576 × 640 pixels, with the panda's mouth closed. It is only a loading/initial image. Keep the supplied in-frame logo and other source marks intact. Existing `public/tutor/panda-teacher.png` belongs to the pre-existing tutor experience and is not the source of this speaking teacher.

The SHA-256 of the compressed video packets is identical for MOV and MP4:

```text
cf3506a66dbd01dd1763d58947b1544afbfe2f1db13631a5e8d17b38004d4fcd
```

This was verified with `ffmpeg -i <file> -map 0:v:0 -c copy -f hash -hash sha256 -` on both files. `node tests/speaking-media.mjs` also checks this payload hash, dimensions, format, duration, poster dimensions, fast-start layout, and source integrity when the MOV is available.

## Interaction requirements

Use `muted`, `playsInline`, and `loop`; call `play()` while live AI audio is speaking and handle its rejected promise. Pause when the AI is silent/listening and retain `currentTime` so speech resumes from the paused frame. Display the video with `object-fit: contain` and preserve the 9:10 aspect ratio to keep the entire source composition visible. An initial Start Conversation gesture provides the appropriate user interaction for browser audio playback, but autoplay restrictions and device changes still need error handling.

The original recording includes scene and camera changes, and its last frame differs from its first. The unchanged video therefore has an inherent visible transition if it reaches the end and loops. No crossfade, cut, or regenerated frames were added because the owner expressly requested that the video remain unchanged. The UI should not promise a visually seamless source loop or phoneme-level lip synchronization. Playback synchronizes the speaking/silent state only. Mobile hardware/browser playback needs physical-device verification; the format is compatible with mainstream H.264-capable browsers.
