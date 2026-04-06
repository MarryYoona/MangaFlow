export const fileService = {
  getDefaultPath: () => window.fileAPI.getDefaultPath(),
  readDir: (path: string) => window.fileAPI.readDir(path),
  deepSearch: (basePath: string, query: string) => window.fileAPI.deepSearch(basePath, query),
  createFolder: (basePath: string) => window.fileAPI.createFolder(basePath),
  rename: (fullPath: string, newName: string) => window.fileAPI.rename(fullPath, newName),
  deleteItems: (paths: string[]) => window.fileAPI.deleteItems(paths),
  pasteItems: (op: 'copy' | 'cut', src: string[], dest: string) => window.fileAPI.pasteItems(op, src, dest),
  openPath: (path: string) => window.fileAPI.openPath(path),
  pathExists: (path: string) => window.fileAPI.pathExists(path),
  selectDirectory: () => window.fileAPI.selectDirectory(),
  separator: () => window.fileAPI.separator || '/'
}