# Hangul NFC Fix (Obsidian plugin)

macOS stores Korean file names in decomposed form (NFD). When a vault is synced to Windows, Linux or mobile, names like `한글.md` can show up as `ㅎㅏㄴㄱㅡㄹ.md`, break search, and create duplicate-looking notes. This plugin converts them back to the normal composed form (NFC).

맥에서 만든 노트 이름이 다른 기기에서 'ㅎㅏㄴㄱㅡㄹ'처럼 풀어져 보이거나 검색이 안 될 때, 정상 한글(NFC)로 고쳐 줍니다.

## Commands
- **Fix decomposed Korean file and folder names in the whole vault** — renames through Obsidian, so internal links are updated. Items whose fixed name already exists are skipped.
- **Fix decomposed Korean in the current note (name and text)**
- **Fix decomposed Korean in the selection**

## Settings
- Fix new files automatically (default on)
- Also fix note text when fixing automatically (default off)

Only Korean NFD sequences are changed; other text such as `é` is left alone.

## Support
If this helps, you can support it on [Toonation](https://toon.at/donate/watercoconut).

MIT License
