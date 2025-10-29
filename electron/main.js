const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs').promises

function todosFilePath() {
    return path.join(app.getPath('desktop'), 'todos.json')
}

const createWindow = () => {
    const win = new BrowserWindow({
        width: 300,
        height: 600,
        frame: false,
        titleBarStyle: 'hidden',
        autoHideMenuBar: true, 
        minWidth: 250,
        minHeight: 400,
        movable: true,
        resizable: true,
        minimizable: true,
        maximizable: false,
        fullscreenable: false,
        useContentSize: true,
        transparent: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webSecurity: true
        }
    })
    // win.webContents.openDevTools()
    win.loadURL('http://localhost:3000')
}

app.whenReady().then(() => {
    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})



app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
})

// IPC handlers for window controls
ipcMain.on('window-minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) win.minimize()
})

ipcMain.on('window-close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) win.close()
})

// collapse state tracking (store previous size)
const collapsedMap = new WeakMap()

ipcMain.on('window-toggle-collapse', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return

    const isCollapsed = collapsedMap.has(win)

    if (!isCollapsed) {
        // save current size
        const [w, h] = win.getSize()
        // store previous size and min constraints
        collapsedMap.set(win, { width: w, height: h })
        try {
            // Temporarily lower minimum size so we can shrink below the original minHeight
            try { win.setMinimumSize(100, 36) } catch (e) { /* ignore if not supported */ }
            win.setResizable(false)
            win.setSize(w, 36)
        } catch (e) {
            console.error('Failed to collapse window', e)
        }
        // notify renderer
        win.webContents.send('window-collapse-changed', true)
    } else {
        const prev = collapsedMap.get(win)
        if (prev) {
            try {
                // restore previous size and min constraints
                win.setSize(prev.width, prev.height)
                win.setResizable(true)
                try { win.setMinimumSize(250, 400) } catch (e) { /* ignore */ }
            } catch (e) {
                console.error('Failed to restore window size', e)
            }
        }
        collapsedMap.delete(win)
        win.webContents.send('window-collapse-changed', false)
    }
})

// Todos persistence: read/write JSON file under userData
ipcMain.handle('todos-load', async () => {
    const file = todosFilePath()
    try {
        const raw = await fs.readFile(file, { encoding: 'utf8' })
        const data = JSON.parse(raw)
        if (Array.isArray(data)) return data
        return []
    } catch (e) {
        // file not found or parse error -> return empty list
        return []
    }
})

ipcMain.handle('todos-save', async (event, todos) => {
    const file = todosFilePath();
    console.log('Saving todos to:', file, 'Data:', todos); // 新增
    try {
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, JSON.stringify(todos, null, 2), { encoding: 'utf8' });
        return { ok: true };
    } catch (e) {
        console.error('Failed to save todos', e);
        return { ok: false, error: String(e) };
    }
});