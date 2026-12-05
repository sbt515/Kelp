const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron')
const fs = require('fs')
const path = require('path')

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.quit()

function dataFile() {
  return path.join(app.getPath('userData'), 'kelp-data.json')
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1100,
    minHeight: 720,
    title: 'Kelp',
    backgroundColor: '#f3efe6',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.KELP_DEV === '1') {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

ipcMain.handle('kelp:load', async () => {
  try {
    return fs.readFileSync(dataFile(), 'utf8')
  } catch {
    return null
  }
})

ipcMain.handle('kelp:save', async (_event, data) => {
  const file = dataFile()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, data)
  fs.renameSync(tmp, file)
  return true
})

if (gotLock) {
  Menu.setApplicationMenu(null)
  app.whenReady().then(createWindow)
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  app.on('window-all-closed', () => app.quit())
}
