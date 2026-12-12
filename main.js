/* Hangul NFC Fix — Obsidian plugin (plain JS, no build step) */
'use strict';
const obsidian = require('obsidian');

// 한글 자모(초성 1100–1112, 중성 1161–1175, 종성 11A8–11C2)가 있는지
const DECOMPOSED = /[ᄀ-ᄒ][ᅡ-ᅵ]/;
const needsFix = (s) => typeof s === 'string' && s !== s.normalize('NFC') && DECOMPOSED.test(s);
const fixName = (s) => s.normalize('NFC');

/** 경로의 각 부분이 NFC가 아닌 파일·폴더. 깊은 것부터(자식 먼저) 정렬해 이름을 바꿔도 경로가 깨지지 않게 한다. */
function planRenames(paths) {
  return paths
    .map((p) => {
      const parts = p.split('/');
      const name = parts.pop();
      return needsFix(name) ? { from: p, to: parts.concat(fixName(name)).join('/') } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.from.split('/').length - a.from.split('/').length);
}

const DEFAULTS = { autoFixNewFiles: true, fixContentOnRename: false };

class HangulNfcPlugin extends obsidian.Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());

    this.addCommand({
      id: 'fix-vault-names',
      name: 'Fix decomposed Korean file and folder names in the whole vault',
      callback: () => this.fixVault(),
    });
    this.addCommand({
      id: 'fix-current-note',
      name: 'Fix decomposed Korean in the current note (name and text)',
      checkCallback: (checking) => {
        const f = this.app.workspace.getActiveFile();
        if (!f) return false;
        if (!checking) this.fixFile(f, true);
        return true;
      },
    });
    this.addCommand({
      id: 'fix-selection',
      name: 'Fix decomposed Korean in the selection',
      editorCallback: (editor) => {
        const sel = editor.getSelection();
        if (sel) editor.replaceSelection(sel.normalize('NFC'));
      },
    });

    // 맥에서 동기화되어 들어온 새 파일 자동 수정
    this.app.workspace.onLayoutReady(() => {
      this.registerEvent(this.app.vault.on('create', (f) => {
        if (this.settings.autoFixNewFiles && needsFix(f.name)) this.fixFile(f, false);
      }));
    });

    this.addSettingTab(new HangulNfcSettingTab(this.app, this));
  }

  async fixFile(file, content) {
    let renamed = 0, edited = 0;
    if (needsFix(file.name)) {
      const to = (file.parent && file.parent.path !== '/' ? file.parent.path + '/' : '') + fixName(file.name);
      if (!this.app.vault.getAbstractFileByPath(to)) { await this.app.fileManager.renameFile(file, to); renamed++; }
    }
    if ((content || this.settings.fixContentOnRename) && file.extension === 'md') {
      await this.app.vault.process(file, (text) => { const t = text.normalize('NFC'); if (t !== text) edited++; return t; });
    }
    if (renamed || edited) new obsidian.Notice(`한글 NFC: 이름 ${renamed}개, 본문 ${edited}개 고침`);
    else if (content) new obsidian.Notice('한글 NFC: 고칠 것이 없습니다');
  }

  async fixVault() {
    const all = this.app.vault.getAllLoadedFiles().map((f) => f.path).filter((p) => p && p !== '/');
    const plan = planRenames(all);
    let done = 0, skipped = 0;
    for (const r of plan) {
      const f = this.app.vault.getAbstractFileByPath(r.from);
      if (!f || this.app.vault.getAbstractFileByPath(r.to)) { skipped++; continue; }
      await this.app.fileManager.renameFile(f, r.to); // 링크도 함께 갱신된다
      done++;
    }
    new obsidian.Notice(`한글 NFC: ${done}개 이름을 고쳤습니다` + (skipped ? ` (같은 이름이 있어 ${skipped}개 건너뜀)` : ''));
  }

  async saveSettings() { await this.saveData(this.settings); }
}

class HangulNfcSettingTab extends obsidian.PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new obsidian.Setting(containerEl)
      .setName('Fix new files automatically')
      .setDesc('When a file with a decomposed (NFD) Korean name appears (for example synced from a Mac), rename it to NFC.')
      .addToggle((t) => t.setValue(this.plugin.settings.autoFixNewFiles).onChange(async (v) => { this.plugin.settings.autoFixNewFiles = v; await this.plugin.saveSettings(); }));
    new obsidian.Setting(containerEl)
      .setName('Also fix note text')
      .setDesc('When fixing a file automatically, also normalize its text to NFC.')
      .addToggle((t) => t.setValue(this.plugin.settings.fixContentOnRename).onChange(async (v) => { this.plugin.settings.fixContentOnRename = v; await this.plugin.saveSettings(); }));
  }
}

module.exports = HangulNfcPlugin;
module.exports.needsFix = needsFix;
module.exports.planRenames = planRenames;
