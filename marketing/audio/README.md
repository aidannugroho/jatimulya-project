# Pipeline audio

Voiceover dibuat terpisah dari render Remotion agar video tanpa narasi tetap bisa dipublish.

## Lisensi

- Pakai **ElevenLabs Starter** atau paket berlisensi komersial. Paket Free tidak mencakup penggunaan komersial.
- Musik latar harus berasal dari pustaka suara Instagram atau sumber royalty-free dengan lisensi yang masih berlaku. Jangan memotong musik dari Reels orang lain.
- Jangan membuat testimoni suara palsu.

## Menjalankan

```bash
# Windows PowerShell
$env:ELEVENLABS_API_KEY = "<dari secret manager, bukan repo>"
# opsional: $env:ELEVENLABS_VOICE_ID = "<voice id>"
# opsional: $env:MUSIC_BED = "C:\path\bed-royalty-free.mp3"
node marketing/audio/pipeline.mjs
```

Hasil: `marketing/audio/out/<slot_id>.m4a`. Jika sudah punya voiceover berlisensi, set `VOICE_INPUT` ke file tersebut agar tidak memanggil ElevenLabs.

Alternatif lebih murah: Google Cloud Text-to-Speech. Jangan menaruh service account JSON di repo; gunakan variabel lingkungan atau secret manager.
