# Editing with the tools on this computer

Look first at what is there: `ffmpeg -version`, `ffprobe -version`, a transcriber (`whisper`, `whisper-cli`, `mlx_whisper`), and any video project the user already has, for example HyperFrames or Remotion. Use what they use. If something is missing, say what it is and ask before you install it. Never write over the original clips.

**Know the clips.**

    ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate:stream_side_data=rotation:format=duration -of json clip.mp4
    ffmpeg -i clip.mp4 -vf "fps=1,scale=240:-2,tile=6x5" -frames:v 1 -update 1 sheet.png

Open the sheet and look. For a long clip lower `fps` so that the sheet covers all of it.

**Know the words.** A transcriber with word times decides the cuts of a talking video. For captions and for Spark's script write them as `{ "clip.mp4": [{ "word": "Hi", "start": 0.1, "end": 0.4 }] }`. An empty list means that nobody speaks. Without a transcriber, silence still shows where sentences end:

    ffmpeg -i clip.mp4 -af silencedetect=noise=-35dB:d=0.35 -f null -

**Cut.** Write the list of pieces first (file, from, to, why), then make it in one pass with `trim`, `atrim`, `setpts`, `asetpts` and `concat`. Cutting by stream copy lands on key frames, not where you asked. Give each piece of sound a fade of 0.01 s at both ends, or the cuts click. Bring all pieces to the same size, frame rate and sample rate before `concat`:

    [0:v]trim=1.2:3.4,setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1[v0];
    [0:a]atrim=1.2:3.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=2.19:d=0.01,aresample=48000[a0]

Move the crop to where the person is (`crop=1080:1920:x:0`); the middle is only a guess. Footage in HDR (`color_transfer` is `arib-std-b67` or `smpte2084`) has to be converted to SDR, or it looks washed out.

**Text.** Draw captions and titles with whatever renders text well here: the user's own video project, or `drawtext` or `subtitles` if `ffmpeg -filters` lists them, or transparent PNGs laid over with `overlay`. Look at a full-size frame of every text.

**Sound.** Music under a voice: start around -20 dB, or lower it while they speak with `sidechaincompress`. Finish with `loudnorm=I=-14:TP=-1.5:LRA=11`. Only music the user has the right to use.

**Finish.**

    ffmpeg ... -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart final.mp4

Then check the file itself with `ffprobe` and with frames taken from it, open it for the user, and tell them where it is.

**Into Spark.** To post it: `upload_video`, then send the file to the address it gives. For versions of it: `start_local_work` with task `finished`, then Spark's script with the file. Without words from a transcriber Spark cannot make versions here, because it would cut into sentences.
