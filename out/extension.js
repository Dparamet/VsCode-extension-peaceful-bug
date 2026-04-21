"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
const vscode = __importStar(require("vscode"));
function activate(context) {
    const provider = new ThorfinnProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('thorfinn-view', provider));
    let timeout;
    vscode.languages.onDidChangeDiagnostics(() => {
        if (timeout)
            clearTimeout(timeout);
        timeout = setTimeout(() => {
            const activeEditor = vscode.window.activeTextEditor;
            if (!activeEditor)
                return;
            const diagnostics = vscode.languages.getDiagnostics(activeEditor.document.uri);
            const hasError = diagnostics.some(d => d.severity === vscode.DiagnosticSeverity.Error);
            provider.sendState(hasError ? 'error' : 'peace');
        }, 500);
    });
}
class ThorfinnProvider {
    constructor(_extensionUri) {
        this._extensionUri = _extensionUri;
    }
    resolveWebviewView(webviewView) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        webviewView.webview.html = this._getHtmlContent(webviewView.webview);
    }
    sendState(state) {
        if (this._view) {
            this._view.webview.postMessage({ state });
        }
    }
    _getHtmlContent(webview) {
        const peaceFiles = ['peace-1.gif', 'peace-2.gif'];
        const errorFiles = ['error-1.gif', 'error-2.gif'];
        const peaceUris = peaceFiles.map(file => webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', file)));
        const errorUris = errorFiles.map(file => webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', file)));
        // --- เพิ่ม Path ของเสียง ---
        const peaceMusicUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'peace-music.mp3'));
        const errorMusicUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'error-music.mp3'));
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        display: flex; flex-direction: column; align-items: center; justify-content: center;
                        height: 100vh; margin: 0; background: #1e1e1e; color: white; font-family: sans-serif;
                        cursor: pointer; /* ให้รู้ว่ากดได้ */
                    }
                    img {
                        width: 85%; max-width: 280px; border-radius: 12px;
                        box-shadow: 0 8px 25px rgba(0,0,0,0.5);
                        transition: all 0.3s ease;
                    }
                    h2 { margin-top: 20px; font-size: 1.1rem; text-align: center; }
                    .status-peace { color: #7ee7ff; }
                    .status-error { color: #ff8b8b; }
                    #hint { font-size: 10px; color: #555; margin-top: 10px; }
                </style>
            </head>
            <body>
                <img id="m" src="${peaceUris[0]}">
                <h2 id="t" class="status-peace">PEACEFUL CODING</h2>
                <div id="hint">Click to enable sound 🎵</div>

                <audio id="a-peace" src="${peaceMusicUri}" loop></audio>
                <audio id="a-error" src="${errorMusicUri}" loop></audio>

                <script>
                    const img = document.getElementById('m');
                    const text = document.getElementById('t');
                    const aPeace = document.getElementById('a-peace');
                    const aError = document.getElementById('a-error');
                    
                    const peacePool = ${JSON.stringify(peaceUris.map(u => u.toString()))};
                    const errorPool = ${JSON.stringify(errorUris.map(u => u.toString()))};

                    let currentState = 'peace';
                    aPeace.volume = 0.4;
                    aError.volume = 0.4;

                    function updateMusic(state) {
                        if (state === 'error') {
                            aPeace.pause();
                            aError.play().catch(e => console.log("Sound blocked, click UI first"));
                        } else {
                            aError.pause();
                            aPeace.play().catch(e => console.log("Sound blocked, click UI first"));
                        }
                    }

                    window.addEventListener('message', event => {
                        currentState = event.data.state;
                        if (currentState === 'error') {
                            const randomError = errorPool[Math.floor(Math.random() * errorPool.length)];
                            img.src = randomError;
                            text.innerText = "I HAVE NO ENEMIES";
                            text.className = "status-error";
                        } else {
                            const randomPeace = peacePool[Math.floor(Math.random() * peacePool.length)];
                            img.src = randomPeace;
                            text.innerText = "PEACEFUL CODING";
                            text.className = "status-peace";
                        }
                        updateMusic(currentState);
                    });

                    // ทริคแก้ Autoplay: ต้องให้ User คลิกทีนึงก่อนเพลงถึงจะเริ่ม
                    document.body.onclick = () => {
                        updateMusic(currentState);
                        document.getElementById('hint').style.display = 'none';
                    };
                </script>
            </body>
            </html>
        `;
    }
}
//# sourceMappingURL=extension.js.map