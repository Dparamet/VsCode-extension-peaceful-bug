import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    const provider = new ThorfinnProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('thorfinn-view', provider));

    let timeout: any;
    vscode.languages.onDidChangeDiagnostics(() => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
            const activeEditor = vscode.window.activeTextEditor;
            if (!activeEditor) return;
            const diagnostics = vscode.languages.getDiagnostics(activeEditor.document.uri);
            const hasError = diagnostics.some(d => d.severity === vscode.DiagnosticSeverity.Error);
            provider.sendState(hasError ? 'error' : 'peace');
        }, 500); 
    });
}

class ThorfinnProvider implements vscode.WebviewViewProvider {
    private _view?: vscode.WebviewView;
    constructor(private readonly _extensionUri: vscode.Uri) {}

    public resolveWebviewView(webviewView: vscode.WebviewView) {
        this._view = webviewView;
        webviewView.webview.options = { enableScripts: true, localResourceRoots: [this._extensionUri] };
        webviewView.webview.html = this._getHtmlContent(webviewView.webview);
    }

    public sendState(state: string) {
        this._view?.webview.postMessage({ state });
    }

    private _getHtmlContent(webview: vscode.Webview) {
        const peaceFiles = ['peace-1.gif', 'peace-2.gif'];
        const errorFiles = ['error-1.gif', 'error-2.gif'];
        
        const peaceUris = peaceFiles.map(file => webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', file)));
        const errorUris = errorFiles.map(file => webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', file)));
        const peaceMusic = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'peace-music.mp3'));
        const errorMusic = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'error-music.mp3'));

        return `<!DOCTYPE html>
        <html>
        <head>
            <style>
                body { display: flex; flex-direction: column; align-items: center; height: 100vh; margin: 0; background: #1e1e1e; color: white; font-family: sans-serif; overflow: hidden; }
                /* GUI Settings Panel */
                #settings { width: 100%; background: #252526; padding: 10px; box-sizing: border-box; border-bottom: 1px solid #3c3c3c; font-size: 11px; }
                .setting-item { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
                input[type="range"] { width: 60px; accent-color: #7ee7ff; }
                
                /* Mascot Display */
                #display { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; }
                img { width: 85%; max-width: 250px; border-radius: 12px; box-shadow: 0 8px 25px rgba(0,0,0,0.5); }
                h2 { margin-top: 15px; font-size: 1rem; text-align: center; }
                .status-peace { color: #7ee7ff; } .status-error { color: #ff8b8b; }
            </style>
        </head>
        <body>
            <div id="settings">
                <div class="setting-item">
                    <label>🎵 Enable Music</label>
                    <input type="checkbox" id="musicToggle" checked>
                </div>
                <div class="setting-item">
                    <label>🎲 Auto Random</label>
                    <input type="checkbox" id="randomToggle" checked>
                </div>
                <div class="setting-item">
                    <label>🔊 Volume</label>
                    <input type="range" id="volumeSlider" min="0" max="1" step="0.1" value="0.4">
                </div>
            </div>

            <div id="display">
                <img id="m" src="${peaceUris[0]}">
                <h2 id="t" class="status-peace">PEACEFUL CODING</h2>
            </div>

            <audio id="a-p" src="${peaceMusic}" loop></audio>
            <audio id="a-e" src="${errorMusic}" loop></audio>

            <script>
                const img = document.getElementById('m');
                const text = document.getElementById('t');
                const aP = document.getElementById('a-p');
                const aE = document.getElementById('a-e');
                const mToggle = document.getElementById('musicToggle');
                const rToggle = document.getElementById('randomToggle');
                const vSlider = document.getElementById('volumeSlider');

                const pPool = ${JSON.stringify(peaceUris.map(u => u.toString()))};
                const ePool = ${JSON.stringify(errorUris.map(u => u.toString()))};

                let curState = 'peace';

                function updateSound(state) {
                    if (!mToggle.checked) { aP.pause(); aE.pause(); return; }
                    aP.volume = aE.volume = vSlider.value;
                    if (state === 'error') { aP.pause(); aE.play().catch(()=>{}); }
                    else { aE.pause(); aP.play().catch(()=>{}); }
                }

                window.addEventListener('message', event => {
                    curState = event.data.state;
                    const pool = curState === 'error' ? ePool : pPool;
                    
                    if (rToggle.checked) {
                        img.src = pool[Math.floor(Math.random() * pool.length)];
                    } else {
                        img.src = pool[0];
                    }

                    text.innerText = curState === 'error' ? "I HAVE NO ENEMIES" : "PEACEFUL CODING";
                    text.className = curState === 'error' ? "status-error" : "status-peace";
                    updateSound(curState);
                });

                // Interaction to enable sound
                document.body.onclick = () => updateSound(curState);
                vSlider.oninput = () => updateSound(curState);
                mToggle.onchange = () => updateSound(curState);
            </script>
        </body>
        </html>`;
    }
}